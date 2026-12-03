import crypto from 'crypto';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';

// Load Firebase projectId safely from firebase-applet-config.json
let firebaseProjectId = '';
try {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    firebaseProjectId = cfg.projectId || '';
  }
} catch {
  // Ignore if config not present during static check
}

const BOOTSTRAP_ADMIN_EMAILS = new Set([
  'usitakatelvin@gmail.com',
  'plugpointsandaccessories@gmail.com',
]);

export interface VerifiedAuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isBootstrapAdmin: boolean;
}

export interface AuthenticatedRequest extends Request {
  authUser?: VerifiedAuthUser;
}

// Cache Google's public x509 certificates for Firebase ID token verification
let certCache: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase public verification certificates');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  certCache = { certs, expiresAt: now + maxAgeMs };
  return certs;
}

function base64UrlDecode(input: string): Buffer {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(normalized, 'base64');
}

export async function verifyFirebaseToken(token: string): Promise<VerifiedAuthUser> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(base64UrlDecode(headerB64).toString('utf-8')) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf-8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token algorithm');
  }
  const certs = await getGooglePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Unknown token signing key');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  const signature = base64UrlDecode(sigB64);
  const isValidSig = verifier.verify(cert, signature);
  if (!isValidSig) {
    throw new Error('Invalid Firebase ID token signature');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Firebase ID token expired');
  }
  if (firebaseProjectId) {
    if (payload.aud !== firebaseProjectId) {
      throw new Error('Token audience mismatch');
    }
    if (payload.iss !== `https://securetoken.google.com/${firebaseProjectId}`) {
      throw new Error('Token issuer mismatch');
    }
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('Missing subject in token');
  }

  const email = (payload.email || '').toLowerCase();
  return {
    uid: payload.sub,
    email,
    emailVerified: payload.email_verified === true,
    isBootstrapAdmin: payload.email_verified === true && BOOTSTRAP_ADMIN_EMAILS.has(email),
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing Authorization Bearer token' });
      return;
    }
    const token = authHeader.slice(7).trim();
    const user = await verifyFirebaseToken(token);
    if (!user.emailVerified) {
      res.status(403).json({ error: 'Please verify your email address before performing this action.' });
      return;
    }
    req.authUser = user;
    next();
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : 'Invalid authentication token',
    });
  }
}

// Local temporary upload directory for preview before Cloudinary env vars are provided
const LOCAL_UPLOAD_DIR = path.resolve('/tmp', 'plugpoints-uploads');
fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });

// Server-side verified Credably webhook log (persisted in /tmp for session continuity)
const WEBHOOK_LOG_PATH = path.resolve('/tmp', 'plugpoints-credably-webhooks.json');

export interface CredablyWebhookRecord {
  credablyRef: string;
  orderId: string;
  status: string;
  amount: number;
  currency: string;
  timestamp: number;
  receivedAt: string;
  signatureVerified: boolean;
}

function readWebhookLog(): CredablyWebhookRecord[] {
  try {
    if (!fs.existsSync(WEBHOOK_LOG_PATH)) return [];
    const raw = fs.readFileSync(WEBHOOK_LOG_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeWebhookLog(records: CredablyWebhookRecord[]) {
  try {
    fs.writeFileSync(WEBHOOK_LOG_PATH, JSON.stringify(records.slice(0, 200), null, 2));
  } catch {
    // Non-fatal in read-only edge runtimes
  }
}

function getCredablyConfig() {
  const baseUrl = (process.env.CREDABLY_API_BASE_URL || 'https://api.credably.ng/v1').replace(/\/+$/, '');
  const merchantId = (process.env.CREDABLY_MERCHANT_ID || '').trim();
  const publicKey = (process.env.CREDABLY_PUBLIC_KEY || '').trim();
  const secretKey = (process.env.CREDABLY_SECRET_KEY || '').trim();
  const webhookSecret = (process.env.CREDABLY_WEBHOOK_SECRET || '').trim();
  const downPaymentRequired = process.env.CREDABLY_DOWNPAYMENT_REQUIRED === 'true';

  const isConfigured = Boolean(merchantId && secretKey);
  return {
    baseUrl,
    merchantId,
    publicKey,
    secretKey,
    webhookSecret,
    downPaymentRequired,
    isConfigured,
  };
}

function getCloudinaryConfig() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  const isConfigured = Boolean(cloudName && apiKey && apiSecret);
  return { cloudName, apiKey, apiSecret, isConfigured };
}

function isAllowedCredablyUrl(baseUrl: string): boolean {
  try {
    const parsed = new URL(baseUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'api.credably.ng' || host.endsWith('.credably.ng');
  } catch {
    return false;
  }
}

export function createApiRouter() {
  const router = express.Router();

  // Capture raw body for webhook HMAC verification while parsing JSON
  router.use(
    express.json({
      limit: '8mb',
      verify: (req: Request & { rawBody?: Buffer }, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  // Public integration readiness status (never leaks secret values)
  router.get('/config/integrations', (_req, res) => {
    const cloudinary = getCloudinaryConfig();
    const credably = getCredablyConfig();
    res.json({
      cloudinaryConfigured: cloudinary.isConfigured,
      credablyConfigured: credably.isConfigured,
      credablyDownPaymentRequired: credably.downPaymentRequired,
      credablyPublicKey: credably.publicKey || null,
    });
  });

  // Cloudinary signature generator for direct signed browser uploads
  router.post('/cloudinary/sign', requireAuth, (req: AuthenticatedRequest, res) => {
    const { cloudName, apiKey, apiSecret, isConfigured } = getCloudinaryConfig();
    if (!isConfigured) {
      res.status(503).json({
        error: 'CLOUDINARY_NOT_CONFIGURED',
        message:
          'Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured.',
      });
      return;
    }

    const folderInput = typeof req.body?.folder === 'string' ? req.body.folder : 'plugpoints/general';
    const safeFolder = folderInput.replace(/[^a-zA-Z0-9_\-/]/g, '').slice(0, 64) || 'plugpoints/general';
    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${safeFolder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

    res.json({
      cloudName,
      apiKey,
      timestamp,
      folder: safeFolder,
      signature,
    });
  });

  // Image upload endpoint (uploads to Cloudinary when configured; safe preview storage otherwise)
  router.post('/upload/image', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { dataUrl, folder } = req.body as { dataUrl?: unknown; folder?: unknown };
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        res.status(400).json({ error: 'Invalid image payload. Expected base64 data URI.' });
        return;
      }

      const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are supported.' });
        return;
      }

      const mimeType = match[1];
      const base64Data = match[2];
      const buffer = Buffer.from(base64Data, 'base64');
      if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Image file size must be under 5MB.' });
        return;
      }

      const safeFolder =
        typeof folder === 'string'
          ? folder.replace(/[^a-zA-Z0-9_\-/]/g, '').slice(0, 64) || 'plugpoints'
          : 'plugpoints';

      const cloudinary = getCloudinaryConfig();
      if (cloudinary.isConfigured) {
        const timestamp = Math.floor(Date.now() / 1000);
        const signatureBase = `folder=${safeFolder}&timestamp=${timestamp}${cloudinary.apiSecret}`;
        const signature = crypto.createHash('sha1').update(signatureBase).digest('hex');

        const form = new FormData();
        form.append('file', dataUrl);
        form.append('api_key', cloudinary.apiKey);
        form.append('timestamp', String(timestamp));
        form.append('folder', safeFolder);
        form.append('signature', signature);

        const cloudResp = await fetch(
          `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudinary.cloudName)}/image/upload`,
          { method: 'POST', body: form }
        );
        const cloudData = (await cloudResp.json()) as {
          secure_url?: string;
          public_id?: string;
          error?: { message?: string };
        };
        if (!cloudResp.ok || !cloudData.secure_url) {
          res.status(502).json({
            error: 'CLOUDINARY_UPLOAD_FAILED',
            message: cloudData.error?.message || 'Cloudinary rejected the image upload.',
          });
          return;
        }

        res.json({
          url: cloudData.secure_url,
          publicId: cloudData.public_id,
          storage: 'cloudinary',
        });
        return;
      }

      // Preview fallback when Cloudinary env vars are not yet added
      const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
      const filename = `${crypto.randomUUID()}.${ext}`;
      const resolvedPath = path.resolve(LOCAL_UPLOAD_DIR, filename);
      if (!resolvedPath.startsWith(LOCAL_UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path' });
        return;
      }
      fs.writeFileSync(resolvedPath, buffer);

      res.json({
        url: `/api/uploads/${filename}`,
        storage: 'preview_local',
        warning:
          'Cloudinary credentials are not configured yet; file saved temporarily for preview. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET for permanent cloud storage.',
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Upload processing failed',
      });
    }
  });

  // Serve preview-uploaded images safely with path confinement
  router.get('/uploads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename || '');
    if (!/^[a-f0-9\-]+\.(jpg|png|webp)$/i.test(filename)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    const resolvedPath = path.resolve(LOCAL_UPLOAD_DIR, filename);
    if (!resolvedPath.startsWith(LOCAL_UPLOAD_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Uploaded image not found' });
      return;
    }
    res.sendFile(resolvedPath);
  });

  // Credably BNPL: Initialize real checkout session
  router.post('/credably/initialize', requireAuth, async (req: AuthenticatedRequest, res) => {
    const credably = getCredablyConfig();
    if (!credably.isConfigured) {
      res.status(503).json({
        error: 'CREDABLY_NOT_CONFIGURED',
        message:
          'Credably BNPL API credentials (CREDABLY_MERCHANT_ID, CREDABLY_SECRET_KEY, CREDABLY_WEBHOOK_SECRET) are not configured on the server yet. Add your merchant keys in Settings -> Secrets to initiate live Credably financing.',
      });
      return;
    }
    if (!isAllowedCredablyUrl(credably.baseUrl)) {
      res.status(500).json({ error: 'Invalid Credably API base URL configuration' });
      return;
    }

    const { orderId, orderNumber, amount, tenureMonths, customer, items } = req.body as {
      orderId?: unknown;
      orderNumber?: unknown;
      amount?: unknown;
      tenureMonths?: unknown;
      customer?: { fullName?: string; email?: string; phone?: string; address?: string };
      items?: Array<{ name: string; quantity: number; price: number }>;
    };

    if (
      typeof orderId !== 'string' ||
      !/^[a-zA-Z0-9_\-]{3,128}$/.test(orderId) ||
      typeof amount !== 'number' ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      res.status(400).json({ error: 'Invalid Credably checkout order payload' });
      return;
    }

    const safeTenure =
      typeof tenureMonths === 'number' && [3, 6, 12].includes(tenureMonths) ? tenureMonths : 3;
    const appOrigin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');

    try {
      const apiResp = await fetch(`${credably.baseUrl}/checkout/initialize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${credably.secretKey}`,
          'x-merchant-id': credably.merchantId,
        },
        body: JSON.stringify({
          merchantId: credably.merchantId,
          orderId,
          orderReference: typeof orderNumber === 'string' ? orderNumber : orderId,
          amount: Math.round(amount),
          currency: 'NGN',
          tenureMonths: safeTenure,
          customer: {
            name: customer?.fullName || '',
            email: customer?.email || req.authUser?.email || '',
            phone: customer?.phone || '',
            address: customer?.address || '',
          },
          items: Array.isArray(items) ? items.slice(0, 30) : [],
          callbackUrl: `${appOrigin}/checkout?credablyOrderId=${encodeURIComponent(orderId)}`,
          webhookUrl: `${appOrigin}/api/credably/webhook`,
        }),
      });

      const payload = (await apiResp.json()) as {
        status?: string;
        message?: string;
        data?: {
          checkoutUrl?: string;
          authorizationUrl?: string;
          reference?: string;
          credablyRef?: string;
          downPaymentRequired?: boolean;
        };
        checkoutUrl?: string;
        reference?: string;
        credablyRef?: string;
      };

      if (!apiResp.ok) {
        res.status(apiResp.status >= 400 ? apiResp.status : 502).json({
          error: 'CREDABLY_API_ERROR',
          message: payload.message || 'Credably API rejected the checkout initialization request.',
        });
        return;
      }

      const checkoutUrl = payload.data?.checkoutUrl || payload.data?.authorizationUrl || payload.checkoutUrl || '';
      const credablyRef = payload.data?.credablyRef || payload.data?.reference || payload.credablyRef || payload.reference || '';

      if (!checkoutUrl || !credablyRef) {
        res.status(502).json({
          error: 'CREDABLY_INVALID_RESPONSE',
          message: 'Credably API did not return a valid checkout URL and reference.',
        });
        return;
      }

      res.json({
        credablyRef,
        checkoutUrl,
        status: payload.status || 'initiated',
        downPaymentRequired: Boolean(
          payload.data?.downPaymentRequired ?? credably.downPaymentRequired
        ),
      });
    } catch (err) {
      res.status(502).json({
        error: 'CREDABLY_UNREACHABLE',
        message:
          err instanceof Error
            ? `Failed to reach Credably API: ${err.message}`
            : 'Failed to reach Credably API.',
      });
    }
  });

  // Credably BNPL: Server-side transaction verification
  router.get('/credably/verify/:reference', requireAuth, async (req: AuthenticatedRequest, res) => {
    const reference = req.params.reference || '';
    if (!/^[a-zA-Z0-9_\-]{3,128}$/.test(reference)) {
      res.status(400).json({ error: 'Invalid Credably reference format' });
      return;
    }

    const webhookEvents = readWebhookLog();
    const webhookMatch = webhookEvents.find(
      (evt) => evt.credablyRef === reference || evt.orderId === reference
    );

    const credably = getCredablyConfig();
    if (!credably.isConfigured) {
      res.status(503).json({
        error: 'CREDABLY_NOT_CONFIGURED',
        message: 'Credably merchant credentials are not configured on the server.',
        webhookEvent: webhookMatch || null,
      });
      return;
    }
    if (!isAllowedCredablyUrl(credably.baseUrl)) {
      res.status(500).json({ error: 'Invalid Credably API base URL' });
      return;
    }

    try {
      const verifyResp = await fetch(
        `${credably.baseUrl}/transactions/verify/${encodeURIComponent(reference)}`,
        {
          headers: {
            Authorization: `Bearer ${credably.secretKey}`,
            'x-merchant-id': credably.merchantId,
          },
        }
      );
      const data = (await verifyResp.json()) as {
        status?: string;
        message?: string;
        data?: { status?: string; amount?: number; credablyRef?: string; orderId?: string };
      };

      if (!verifyResp.ok) {
        res.status(verifyResp.status).json({
          error: 'CREDABLY_VERIFY_FAILED',
          message: data.message || 'Unable to verify transaction with Credably.',
          webhookEvent: webhookMatch || null,
        });
        return;
      }

      res.json({
        reference,
        status: data.data?.status || data.status || 'pending',
        amount: data.data?.amount || null,
        orderId: data.data?.orderId || webhookMatch?.orderId || null,
        webhookVerified: Boolean(webhookMatch?.signatureVerified),
        webhookEvent: webhookMatch || null,
      });
    } catch (err) {
      res.status(502).json({
        error: 'CREDABLY_VERIFY_UNREACHABLE',
        message: err instanceof Error ? err.message : 'Unable to reach Credably verification API.',
      });
    }
  });

  // Credably BNPL: Official signed webhook receiver (HMAC SHA-256)
  router.post('/credably/webhook', (req: Request & { rawBody?: Buffer }, res) => {
    const credably = getCredablyConfig();
    if (!credably.webhookSecret) {
      res.status(503).json({ error: 'Webhook secret not configured' });
      return;
    }

    const headerSig =
      (req.headers['x-credably-signature'] as string | undefined) ||
      (req.headers['x-signature'] as string | undefined) ||
      (typeof req.body?.signature === 'string' ? req.body.signature : '');

    if (!headerSig) {
      res.status(401).json({ error: 'Missing Credably webhook signature' });
      return;
    }

    const rawBuffer = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
    const expectedHex = crypto
      .createHmac('sha256', credably.webhookSecret)
      .update(rawBuffer)
      .digest('hex');

    const incomingBuf = Buffer.from(headerSig.trim().toLowerCase(), 'utf-8');
    const expectedBuf = Buffer.from(expectedHex.toLowerCase(), 'utf-8');

    if (
      incomingBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(incomingBuf, expectedBuf)
    ) {
      res.status(401).json({ error: 'Invalid Credably webhook signature' });
      return;
    }

    const { orderId, credablyRef, status, amount, currency, timestamp } = req.body as {
      orderId?: string;
      credablyRef?: string;
      status?: string;
      amount?: number;
      currency?: string;
      timestamp?: number;
    };

    if (!orderId || !credablyRef || !status) {
      res.status(400).json({ error: 'Incomplete Credably webhook payload' });
      return;
    }

    const existing = readWebhookLog();
    const alreadyRecorded = existing.some(
      (item) => item.credablyRef === credablyRef && item.status === status
    );

    if (!alreadyRecorded) {
      existing.unshift({
        orderId: String(orderId),
        credablyRef: String(credablyRef),
        status: String(status),
        amount: Number(amount || 0),
        currency: String(currency || 'NGN'),
        timestamp: Number(timestamp || Math.floor(Date.now() / 1000)),
        receivedAt: new Date().toISOString(),
        signatureVerified: true,
      });
      writeWebhookLog(existing);
    }

    res.status(200).json({ received: true, idempotent: alreadyRecorded });
  });

  // Admin-only endpoint to read verified Credably webhook events
  router.get('/credably/events', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.authUser?.isBootstrapAdmin) {
      res.status(403).json({ error: 'Administrator privileges required' });
      return;
    }
    res.json({ events: readWebhookLog() });
  });

  return router;
}
