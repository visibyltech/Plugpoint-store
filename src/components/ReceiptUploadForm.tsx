import { useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { AlertCircle, CheckCircle2, ImagePlus, Upload } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { BANK_ACCOUNTS, BankName, formatNaira } from '../types/store';
import { BankAccountsDisplay } from './BankAccountsDisplay';
import { OperationType, handleFirestoreError } from '../lib/firestoreError';

interface ReceiptUploadFormProps {
  paymentType: 'buy_now' | 'save_to_buy';
  targetId: string;
  targetLabel: string;
  suggestedAmount: number;
  productId?: string;
  productName?: string;
  installmentNumber?: number;
  currentPendingAmount?: number;
  onSuccess: (receiptId: string) => void;
}

export function ReceiptUploadForm({
  paymentType,
  targetId,
  targetLabel,
  suggestedAmount,
  productId,
  productName,
  installmentNumber,
  currentPendingAmount = 0,
  onSuccess,
}: ReceiptUploadFormProps) {
  const { user, profile, getIdToken } = useAuth();

  const [selectedBank, setSelectedBank] = useState<BankName>('Moniepoint MFB');
  const [amount, setAmount] = useState<string>(String(Math.round(suggestedAmount)));
  const [transactionReference, setTransactionReference] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [receiptImageUrl, setReceiptImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedAccount =
    BANK_ACCOUNTS.find((a) => a.bankName === selectedBank) || BANK_ACCOUNTS[0];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadNotice(null);

    if (!file.type.startsWith('image/')) {
      setError('Please upload a JPG, PNG, or WebP screenshot or photo of your transfer receipt.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Receipt image must be smaller than 5MB.');
      return;
    }

    setUploadingImage(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read selected file.'));
        reader.readAsDataURL(file);
      });

      const token = await getIdToken();
      if (!token) throw new Error('Authentication required to upload receipt.');

      const resp = await fetch('/api/upload/image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl, folder: 'plugpoints/receipts' }),
      });

      const result = (await resp.json()) as {
        url?: string;
        storage?: string;
        warning?: string;
        error?: string;
        message?: string;
      };

      if (!resp.ok || !result.url) {
        throw new Error(result.message || result.error || 'Receipt image upload failed.');
      }

      setReceiptImageUrl(result.url);
      if (result.warning) {
        setUploadNotice(result.warning);
      } else {
        setUploadNotice('Receipt image uploaded securely to Cloudinary.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload receipt image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid transfer amount greater than ₦0.');
      return;
    }
    if (transactionReference.trim().length < 3) {
      setError('Enter the bank transaction reference / session ID from your receipt.');
      return;
    }
    if (!receiptImageUrl.trim()) {
      setError('Please upload your payment receipt image before submitting.');
      return;
    }

    setSubmitting(true);
    const receiptId = `rcp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    try {
      const receiptPayload: Record<string, unknown> = {
        id: receiptId,
        customerId: user.uid,
        customerName: (profile?.fullName || user.displayName || 'Plugpoints Customer').slice(0, 120),
        customerEmail: (user.email || '').slice(0, 180),
        paymentType,
        targetId,
        targetLabel: targetLabel.slice(0, 180),
        amount: Math.round(numericAmount),
        selectedBank: selectedAccount.bankName,
        accountNumber: selectedAccount.accountNumber,
        transactionReference: transactionReference.trim().slice(0, 120),
        paymentDate: paymentDate.slice(0, 40),
        receiptImageUrl: receiptImageUrl.trim().slice(0, 2000),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (productId) receiptPayload.productId = productId.slice(0, 128);
      if (productName) receiptPayload.productName = productName.slice(0, 180);
      if (typeof installmentNumber === 'number') {
        receiptPayload.installmentNumber = installmentNumber;
      }

      await setDoc(doc(db, 'receipts', receiptId), receiptPayload);

      if (paymentType === 'buy_now') {
        await updateDoc(doc(db, 'orders', targetId), {
          latestReceiptId: receiptId,
          selectedBank: selectedAccount.bankName,
          paymentStatus: 'awaiting_verification',
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, 'saveToBuyPlans', targetId), {
          pendingAmount: Math.round(currentPendingAmount + numericAmount),
          updatedAt: serverTimestamp(),
        });
      }

      onSuccess(receiptId);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `receipts/${receiptId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <BankAccountsDisplay selectedBank={selectedBank} onSelectBank={setSelectedBank} />

      <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 pb-3">
          <div>
            <h4 className="font-display text-sm font-bold text-[#111113]">
              Upload Payment Receipt Proof
            </h4>
            <p className="text-xs text-zinc-500">
              Attached to: <strong>{targetLabel}</strong> · Expected: <strong className="font-mono">{formatNaira(suggestedAmount)}</strong>
            </p>
          </div>
          <span className="text-xs font-medium text-[#9A7414]">
            Admin verifies before crediting
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Amount Transferred (₦)
            </label>
            <input
              type="number"
              min={100}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 bg-white font-mono text-sm focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Destination Bank Paid Into
            </label>
            <select
              value={selectedBank}
              onChange={(e) => setSelectedBank(e.target.value as BankName)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 bg-white text-sm focus:outline-none focus:border-[#D4AF37]"
            >
              {BANK_ACCOUNTS.map((acct) => (
                <option key={acct.id} value={acct.bankName}>
                  {acct.bankName} — {acct.accountNumber}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Transaction Reference / Session ID
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              placeholder="e.g. MP-20261203-88412"
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 bg-white font-mono text-sm focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Payment Date
            </label>
            <input
              type="date"
              required
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 bg-white text-sm focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>

        {/* Image Uploader */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-zinc-700">
            Receipt Screenshot or Photo
          </label>

          <label className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border-2 border-dashed border-zinc-300 bg-white hover:border-[#D4AF37] transition-colors cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0">
                <ImagePlus className="w-5 h-5 text-zinc-600" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#111113]">
                  {uploadingImage
                    ? 'Uploading receipt image...'
                    : receiptImageUrl
                    ? 'Receipt image ready — click to replace'
                    : 'Choose receipt image (JPG, PNG, WebP)'}
                </div>
                <div className="text-[11px] text-zinc-500">Maximum file size 5MB</div>
              </div>
            </div>
            <span className="px-3 py-1.5 rounded-lg bg-zinc-100 text-xs font-semibold text-zinc-800 inline-flex items-center gap-1.5 shrink-0">
              <Upload className="w-3.5 h-3.5" />
              Select File
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {receiptImageUrl && (
            <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white border border-zinc-200">
              <img
                src={receiptImageUrl}
                alt="Uploaded receipt preview"
                className="w-14 h-14 rounded object-cover border border-zinc-200"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Receipt Attached
                </div>
                <div className="text-[11px] text-zinc-500 truncate">{receiptImageUrl}</div>
              </div>
            </div>
          )}

          {uploadNotice && (
            <p className="text-[11px] text-zinc-600 leading-relaxed">{uploadNotice}</p>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || uploadingImage}
          className="w-full py-3 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#D4AF37] hover:text-black transition-colors cursor-pointer disabled:opacity-50"
        >
          {submitting ? 'Submitting Receipt for Verification...' : 'Submit Payment Receipt for Admin Verification'}
        </button>
      </div>
    </form>
  );
}
