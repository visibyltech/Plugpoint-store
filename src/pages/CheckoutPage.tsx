import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCatalog } from '../context/CatalogContext';
import {
  BUSINESS_INFO,
  DeliveryMethod,
  InstallmentFrequency,
  BankName,
  formatNaira,
} from '../types/store';
import { AuthGateCard } from '../components/AuthGateCard';
import { ReceiptUploadForm } from '../components/ReceiptUploadForm';
import { BankAccountsDisplay } from '../components/BankAccountsDisplay';
import { ProductImage } from '../components/ProductImage';
import { OperationType, handleFirestoreError } from '../lib/firestoreError';

type CheckoutMode = 'save_to_buy' | 'credably' | 'buy_now';

export function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, isEmailVerified, isAdmin, getIdToken } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const { products, isCloudSynced, seedCatalogToFirestore } = useCatalog();

  const initialModeParam = searchParams.get('mode');
  const initialMode: CheckoutMode =
    initialModeParam === 'credably'
      ? 'credably'
      : initialModeParam === 'buy_now'
      ? 'buy_now'
      : 'save_to_buy';

  const [mode, setMode] = useState<CheckoutMode>(initialMode);
  const [integrations, setIntegrations] = useState<{
    cloudinaryConfigured: boolean;
    credablyConfigured: boolean;
    credablyDownPaymentRequired: boolean;
  } | null>(null);

  // Delivery & customer contact fields
  const [fullName, setFullName] = useState(profile?.fullName || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [city, setCity] = useState(profile?.city || 'Ikeja');
  const [stateName, setStateName] = useState(profile?.state || 'Lagos');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('lagos_dispatch');
  const [selectedBank, setSelectedBank] = useState<BankName>('Moniepoint MFB');

  // Save to Buy configurator state
  const paramProductId = searchParams.get('productId');
  const paramQty = Number(searchParams.get('qty') || 1);
  const paramFreq = searchParams.get('freq') as InstallmentFrequency | null;
  const paramCount = Number(searchParams.get('count') || 0);
  const paramDep = Number(searchParams.get('dep') || 0);

  const eligibleSaveProducts = useMemo(
    () => products.filter((p) => p.active && p.saveToBuyEligible && p.stock > 0),
    [products]
  );

  const [saveProductId, setSaveProductId] = useState<string>(
    paramProductId || items[0]?.product.id || eligibleSaveProducts[0]?.id || ''
  );
  const [saveQty, setSaveQty] = useState<number>(Math.max(1, paramQty || 1));
  const [frequency, setFrequency] = useState<InstallmentFrequency>(
    paramFreq && ['daily', 'weekly', 'monthly'].includes(paramFreq) ? paramFreq : 'weekly'
  );
  const [installmentsTotal, setInstallmentsTotal] = useState<number>(
    paramCount > 1 ? paramCount : 12
  );
  const [depositPercent, setDepositPercent] = useState<number>(
    paramDep >= 10 && paramDep <= 50 ? paramDep : 20
  );

  // Credably state
  const [credablyTenure, setCredablyTenure] = useState<3 | 6 | 12>(3);
  const [credablyResult, setCredablyResult] = useState<{
    orderId: string;
    orderNumber: string;
    credablyRef: string;
    checkoutUrl: string;
    downPaymentRequired: boolean;
  } | null>(null);
  const [credablyError, setCredablyError] = useState<string | null>(null);
  const [credablyVerifyResult, setCredablyVerifyResult] = useState<string | null>(null);

  // Active Created Order / Plan awaiting receipt upload
  const [createdOrder, setCreatedOrder] = useState<{
    id: string;
    orderNumber: string;
    totalAmount: number;
  } | null>(null);

  const [createdPlan, setCreatedPlan] = useState<{
    id: string;
    planNumber: string;
    productId: string;
    productName: string;
    initialDeposit: number;
  } | null>(null);

  const [receiptSubmittedId, setReceiptSubmittedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      if (!fullName) setFullName(profile.fullName || '');
      if (!phone) setPhone(profile.phone || '');
      if (!address) setAddress(profile.address || '');
      if (profile.city) setCity(profile.city);
      if (profile.state) setStateName(profile.state);
    }
  }, [profile]);

  useEffect(() => {
    fetch('/api/config/integrations')
      .then((r) => r.json())
      .then((d) => setIntegrations(d))
      .catch(() => null);
  }, []);

  // Handle Credably callback verification if redirected back from Credably
  const credablyCallbackOrderId = searchParams.get('credablyOrderId');
  const credablyCallbackRef = searchParams.get('reference') || searchParams.get('credablyRef');
  useEffect(() => {
    if (!credablyCallbackRef || !user) return;
    getIdToken().then(async (token) => {
      if (!token) return;
      const resp = await fetch(`/api/credably/verify/${encodeURIComponent(credablyCallbackRef)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await resp.json()) as { status?: string; message?: string };
      setCredablyVerifyResult(
        data.status
          ? `Credably verification status for ${credablyCallbackRef}: ${data.status}`
          : data.message || 'Checked Credably transaction status.'
      );
    });
  }, [credablyCallbackRef, credablyCallbackOrderId, user, getIdToken]);

  const deliveryFee =
    deliveryMethod === 'ikeja_pickup'
      ? 0
      : deliveryMethod === 'lagos_dispatch'
      ? BUSINESS_INFO.lagosDeliveryFee
      : BUSINESS_INFO.interstateDeliveryFee;

  const cartOrderTotal = subtotal + deliveryFee;

  const selectedSaveProduct =
    eligibleSaveProducts.find((p) => p.id === saveProductId) || eligibleSaveProducts[0];
  const savePlanTotal = (selectedSaveProduct?.price || 0) * saveQty;
  const saveInitialDeposit = Math.round((savePlanTotal * depositPercent) / 100);
  const saveInstallmentAmount = Math.ceil(
    Math.max(0, savePlanTotal - saveInitialDeposit) / Math.max(1, installmentsTotal)
  );

  const durationOptions =
    frequency === 'daily' ? [30, 60, 90] : frequency === 'weekly' ? [4, 8, 12, 24] : [2, 3, 6, 12];

  const handleFrequencyChange = (next: InstallmentFrequency) => {
    setFrequency(next);
    if (next === 'daily') setInstallmentsTotal(30);
    else if (next === 'weekly') setInstallmentsTotal(12);
    else setInstallmentsTotal(3);
  };

  const validateDeliveryFields = () => {
    if (fullName.trim().length < 2) return 'Please enter your full name.';
    if (phone.trim().length < 5) return 'Please enter a valid Nigerian phone number.';
    if (deliveryMethod !== 'ikeja_pickup' && address.trim().length < 5) {
      return 'Please enter your street delivery address.';
    }
    return null;
  };

  // --- Handler 1: Buy Now, Pay Now (Bank Transfer) ---
  const handleCreateBuyNowOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isEmailVerified) { setFormError('Preview mode is available without signing in. Sign in with a verified customer account to submit a real order.'); return; }
    setFormError(null);
    const err = validateDeliveryFields();
    if (err) {
      setFormError(err);
      return;
    }
    if (items.length === 0) {
      setFormError('Your shopping cart is empty. Add products before checking out.');
      return;
    }

    setSubmitting(true);
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const orderNumber = `PP-${Date.now().toString().slice(-6)}`;
    const effectiveAddress =
      deliveryMethod === 'ikeja_pickup'
        ? `Pickup: ${BUSINESS_INFO.address}`
        : address.trim();

    try {
      await setDoc(doc(db, 'orders', orderId), {
        id: orderId,
        orderNumber,
        customerId: user.uid,
        customerName: fullName.trim().slice(0, 120),
        customerEmail: (user.email || '').slice(0, 180),
        customerPhone: phone.trim().slice(0, 32),
        deliveryAddress: effectiveAddress.slice(0, 320),
        deliveryCity: city.trim().slice(0, 80) || 'Lagos',
        deliveryState: stateName.trim().slice(0, 80) || 'Lagos',
        deliveryMethod,
        itemsSummary: items.map((i) => ({
          productId: i.product.id,
          name: i.product.name,
          sku: i.product.sku,
          imageUrl: i.product.imageUrl,
          price: i.product.price,
          quantity: i.quantity,
        })),
        subtotal,
        deliveryFee,
        totalAmount: cartOrderTotal,
        paymentMethod: 'buy_now',
        paymentStatus: 'awaiting_verification',
        orderStatus: 'pending',
        deliveryStatus: 'awaiting_payment',
        selectedBank,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      clearCart();
      setCreatedOrder({ id: orderId, orderNumber, totalAmount: cartOrderTotal });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
    } finally {
      setSubmitting(false);
    }
  };

  // --- Handler 2: Save to Buy (Pay Small Small) ---
  const handleCreateSaveToBuyPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isEmailVerified || !selectedSaveProduct) { setFormError('Preview mode is available without signing in. Sign in with a verified customer account to create a real Save to Buy plan.'); return; }
    setFormError(null);
    const err = validateDeliveryFields();
    if (err) {
      setFormError(err);
      return;
    }

    if (!isCloudSynced && isAdmin) {
      await seedCatalogToFirestore();
    }

    setSubmitting(true);
    const planId = `stb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const planNumber = `STB-${Date.now().toString().slice(-6)}`;
    const nextDue = new Date();
    nextDue.setDate(
      nextDue.getDate() + (frequency === 'daily' ? 1 : frequency === 'weekly' ? 7 : 30)
    );

    const effectiveAddress =
      deliveryMethod === 'ikeja_pickup'
        ? `Pickup: ${BUSINESS_INFO.address}`
        : `${address.trim()}, ${city.trim()}, ${stateName.trim()}`;

    try {
      await setDoc(doc(db, 'saveToBuyPlans', planId), {
        id: planId,
        planNumber,
        customerId: user.uid,
        customerName: fullName.trim().slice(0, 120),
        customerEmail: (user.email || '').slice(0, 180),
        customerPhone: phone.trim().slice(0, 32),
        productId: selectedSaveProduct.id,
        productName: selectedSaveProduct.name.slice(0, 180),
        productImage: selectedSaveProduct.imageUrl.slice(0, 2000),
        quantity: saveQty,
        totalAmount: savePlanTotal,
        initialDeposit: saveInitialDeposit,
        installmentAmount: saveInstallmentAmount,
        frequency,
        installmentsTotal,
        installmentsPaid: 0,
        amountPaid: 0,
        pendingAmount: 0,
        outstandingBalance: savePlanTotal,
        nextDueDate: nextDue.toISOString().slice(0, 10),
        status: 'awaiting_deposit',
        deliveryStatus: 'locked_until_paid',
        deliveryAddress: effectiveAddress.slice(0, 320),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setCreatedPlan({
        id: planId,
        planNumber,
        productId: selectedSaveProduct.id,
        productName: selectedSaveProduct.name,
        initialDeposit: saveInitialDeposit,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `saveToBuyPlans/${planId}`);
    } finally {
      setSubmitting(false);
    }
  };

  // --- Handler 3: Credably BNPL ---
  const handleStartCredably = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);
    setCredablyError(null);
    const err = validateDeliveryFields();
    if (err) {
      setFormError(err);
      return;
    }
    if (items.length === 0) {
      setFormError('Add items to your shopping cart first to finance with Credably BNPL.');
      return;
    }

    setSubmitting(true);
    const orderId = `crd_ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const txId = `crd_tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const orderNumber = `PP-CRD-${Date.now().toString().slice(-5)}`;
    const effectiveAddress =
      deliveryMethod === 'ikeja_pickup'
        ? `Pickup: ${BUSINESS_INFO.address}`
        : address.trim();

    try {
      await setDoc(doc(db, 'orders', orderId), {
        id: orderId,
        orderNumber,
        customerId: user.uid,
        customerName: fullName.trim().slice(0, 120),
        customerEmail: (user.email || '').slice(0, 180),
        customerPhone: phone.trim().slice(0, 32),
        deliveryAddress: effectiveAddress.slice(0, 320),
        deliveryCity: city.trim().slice(0, 80) || 'Lagos',
        deliveryState: stateName.trim().slice(0, 80) || 'Lagos',
        deliveryMethod,
        itemsSummary: items.map((i) => ({
          productId: i.product.id,
          name: i.product.name,
          sku: i.product.sku,
          imageUrl: i.product.imageUrl,
          price: i.product.price,
          quantity: i.quantity,
        })),
        subtotal,
        deliveryFee,
        totalAmount: cartOrderTotal,
        paymentMethod: 'credably',
        paymentStatus: 'credably_initiated',
        orderStatus: 'pending',
        deliveryStatus: 'awaiting_payment',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'credablyTransactions', txId), {
        id: txId,
        orderId,
        customerId: user.uid,
        customerName: fullName.trim().slice(0, 120),
        customerEmail: (user.email || '').slice(0, 180),
        amount: cartOrderTotal,
        tenureMonths: credablyTenure,
        status: 'initiated',
        downPaymentRequired: Boolean(integrations?.credablyDownPaymentRequired),
        webhookVerified: false,
        statusMessage: 'Initializing Credably BNPL session',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const token = await getIdToken();
      const apiResp = await fetch('/api/credably/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || ''}`,
        },
        body: JSON.stringify({
          orderId,
          orderNumber,
          amount: cartOrderTotal,
          tenureMonths: credablyTenure,
          customer: {
            fullName: fullName.trim(),
            email: user.email || '',
            phone: phone.trim(),
            address: effectiveAddress,
          },
          items: items.map((i) => ({
            name: i.product.name,
            quantity: i.quantity,
            price: i.product.price,
          })),
        }),
      });

      const apiData = (await apiResp.json()) as {
        credablyRef?: string;
        checkoutUrl?: string;
        status?: string;
        downPaymentRequired?: boolean;
        error?: string;
        message?: string;
      };

      if (!apiResp.ok || !apiData.checkoutUrl || !apiData.credablyRef) {
        const msg =
          apiData.message ||
          'Unable to initiate Credably BNPL checkout. Ensure Credably merchant keys are configured.';
        await updateDoc(doc(db, 'credablyTransactions', txId), {
          status: 'failed',
          statusMessage: msg.slice(0, 320),
          updatedAt: serverTimestamp(),
        });
        setCredablyError(msg);
        return;
      }

      await updateDoc(doc(db, 'orders', orderId), {
        credablyRef: apiData.credablyRef,
        credablyStatus: apiData.status || 'initiated',
        checkoutUrl: apiData.checkoutUrl,
        updatedAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'credablyTransactions', txId), {
        credablyRef: apiData.credablyRef,
        checkoutUrl: apiData.checkoutUrl,
        status: 'pending',
        statusMessage: 'Credably session created — awaiting customer financing completion',
        updatedAt: serverTimestamp(),
      });

      clearCart();
      setCredablyResult({
        orderId,
        orderNumber,
        credablyRef: apiData.credablyRef,
        checkoutUrl: apiData.checkoutUrl,
        downPaymentRequired: Boolean(apiData.downPaymentRequired),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `credablyTransactions/${txId}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (false) {
    return (
      <div className="bg-[#FAFAFA] min-h-screen py-14 px-4">
        <div className="max-w-3xl mx-auto space-y-6 text-center mb-8">
          <h1 className="font-display text-3xl font-bold text-[#111113]">
            Sign In to Complete Your Checkout
          </h1>
          <p className="text-sm text-zinc-600">
            Your orders, Save to Buy installment balances, Credably applications, and payment receipts are securely tied to your verified Plugpoints account.
          </p>
        </div>
        <AuthGateCard />
      </div>
    );
  }

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="border-b border-zinc-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#9A7414]">Plugpoints Secure Checkout</p>
            <h1 className="font-display text-3xl font-bold text-[#111113] mt-1">
              Choose How You Want to Pay
            </h1>
          </div>
          <Link to="/account" className="text-xs font-semibold text-[#111113] underline underline-offset-4">
            View My Orders &amp; Save to Buy Plans
          </Link>
        </div>

        <div className="rounded-xl border border-[#D4AF37]/40 bg-[#FFF9E8] px-4 py-3 text-xs text-zinc-700">
          <strong className="text-[#80600F]">Preview access:</strong> You can explore checkout, choose a payment option, view both business bank accounts and enter delivery details without signing in. To create a real order, upload a receipt or start a live Credably application, a verified customer account is still required so the transaction can be securely attached to its owner.
        </div>

        {credablyVerifyResult && (
          <div className="p-4 rounded-xl bg-white border border-[#D4AF37] text-sm text-[#111113] flex items-center justify-between gap-4">
            <span>{credablyVerifyResult}</span>
            <Link to="/account" className="text-xs font-semibold text-[#9A7414] underline">
              Go to Account
            </Link>
          </div>
        )}

        {/* Receipt Submitted Confirmation */}
        {receiptSubmittedId && (
          <div className="bg-white border border-emerald-300 rounded-2xl p-8 max-w-2xl mx-auto text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-700" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#111113]">
              Payment Receipt Submitted for Verification
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Receipt <strong className="font-mono">{receiptSubmittedId}</strong> has been sent to Plugpoints Administration. Your order or Save to Buy balance remains pending until an administrator verifies your transfer.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/account')}
                className="px-6 py-3 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#D4AF37] hover:text-black transition-colors cursor-pointer"
              >
                Track Status in Account Dashboard
              </button>
              <Link
                to="/shop"
                className="px-5 py-3 rounded-lg border border-zinc-300 text-sm font-medium text-zinc-800"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        )}

        {/* Step 2 for Buy Now Order -> Bank Accounts + Receipt Upload */}
        {!receiptSubmittedId && createdOrder && (
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-4">
              <div>
                <div className="text-xs font-semibold text-[#9A7414]">
                  Order Created · Pending Payment Verification
                </div>
                <h2 className="font-display text-2xl font-bold text-[#111113]">
                  Order {createdOrder.orderNumber}
                </h2>
              </div>
              <div className="font-mono text-xl font-bold text-[#111113] tabular-nums">
                {formatNaira(createdOrder.totalAmount)}
              </div>
            </div>

            <ReceiptUploadForm
              paymentType="buy_now"
              targetId={createdOrder.id}
              targetLabel={`Order ${createdOrder.orderNumber}`}
              suggestedAmount={createdOrder.totalAmount}
              onSuccess={(receiptId) => setReceiptSubmittedId(receiptId)}
            />
          </div>
        )}

        {/* Step 2 for Save to Buy Plan -> Initial Deposit Receipt Upload */}
        {!receiptSubmittedId && createdPlan && (
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 max-w-4xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-4">
              <div>
                <div className="text-xs font-semibold text-[#9A7414]">
                  Save to Buy Plan Created · Awaiting Initial Deposit
                </div>
                <h2 className="font-display text-2xl font-bold text-[#111113]">
                  {createdPlan.planNumber} — {createdPlan.productName}
                </h2>
              </div>
              <div className="text-right">
                <div className="text-xs text-zinc-500">Initial Deposit Due</div>
                <div className="font-mono text-xl font-bold text-[#111113] tabular-nums">
                  {formatNaira(createdPlan.initialDeposit)}
                </div>
              </div>
            </div>

            <ReceiptUploadForm
              paymentType="save_to_buy"
              targetId={createdPlan.id}
              targetLabel={`Save to Buy ${createdPlan.planNumber} (Initial Deposit)`}
              suggestedAmount={createdPlan.initialDeposit}
              productId={createdPlan.productId}
              productName={createdPlan.productName}
              installmentNumber={1}
              currentPendingAmount={0}
              onSuccess={(receiptId) => setReceiptSubmittedId(receiptId)}
            />
          </div>
        )}

        {/* Step 2 for Credably BNPL -> Genuine Credably Checkout Launch */}
        {!receiptSubmittedId && credablyResult && (
          <div className="bg-white border border-[#D4AF37] rounded-2xl p-8 max-w-2xl mx-auto space-y-5">
            <div className="text-xs font-semibold text-[#9A7414]">
              Credably Financing Session Ready
            </div>
            <h2 className="font-display text-2xl font-bold text-[#111113]">
              Complete Your Application on Credably
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Order <strong className="font-mono">{credablyResult.orderNumber}</strong> (Ref:{' '}
              <strong className="font-mono">{credablyResult.credablyRef}</strong>) has been registered with Credably. Proceed to Credably’s secure assessment portal to complete verification and approval.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={credablyResult.checkoutUrl}
                className="px-6 py-3 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-sm font-semibold hover:bg-[#E5C354] inline-flex items-center gap-2"
              >
                Proceed to Credably Checkout
                <ExternalLink className="w-4 h-4" />
              </a>
              <Link
                to="/account"
                className="px-5 py-3 rounded-lg border border-zinc-300 text-sm font-medium text-zinc-800"
              >
                View Status in Dashboard
              </Link>
            </div>
          </div>
        )}

        {/* Main Checkout Workspace */}
        {!receiptSubmittedId && !createdOrder && !createdPlan && !credablyResult && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Mode Switcher + Customer Details + Mode Form */}
            <div className="lg:col-span-8 space-y-6">
              {/* 3 Purchase Mode Tabs (Save to Buy & Credably prioritized) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMode('save_to_buy');
                    setFormError(null);
                  }}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    mode === 'save_to_buy'
                      ? 'bg-[#0B0B0D] text-white border-[#D4AF37] ring-2 ring-[#D4AF37]/30'
                      : 'bg-white text-[#111113] border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Wallet className={`w-4 h-4 ${mode === 'save_to_buy' ? 'text-[#D4AF37]' : 'text-[#9A7414]'}`} />
                    <span className="text-[11px] font-semibold text-[#D4AF37]">Priority</span>
                  </div>
                  <div className="font-display text-sm font-bold">Save to Buy</div>
                  <div className={`text-xs mt-0.5 ${mode === 'save_to_buy' ? 'text-zinc-300' : 'text-zinc-500'}`}>
                    Pay Small Small (Daily/Weekly/Monthly)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('credably');
                    setFormError(null);
                  }}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    mode === 'credably'
                      ? 'bg-[#0B0B0D] text-white border-[#D4AF37] ring-2 ring-[#D4AF37]/30'
                      : 'bg-white text-[#111113] border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <CreditCard className={`w-4 h-4 ${mode === 'credably' ? 'text-[#D4AF37]' : 'text-[#9A7414]'}`} />
                    <span className="text-[11px] font-semibold text-[#D4AF37]">BNPL</span>
                  </div>
                  <div className="font-display text-sm font-bold">Credably BNPL</div>
                  <div className={`text-xs mt-0.5 ${mode === 'credably' ? 'text-zinc-300' : 'text-zinc-500'}`}>
                    Buy Now, Pay Later financing
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('buy_now');
                    setFormError(null);
                  }}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    mode === 'buy_now'
                      ? 'bg-[#0B0B0D] text-white border-[#D4AF37] ring-2 ring-[#D4AF37]/30'
                      : 'bg-white text-[#111113] border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Building2 className={`w-4 h-4 ${mode === 'buy_now' ? 'text-[#D4AF37]' : 'text-[#9A7414]'}`} />
                    <span className="text-[11px] font-medium text-zinc-400">Full Payment</span>
                  </div>
                  <div className="font-display text-sm font-bold">Buy Now, Pay Now</div>
                  <div className={`text-xs mt-0.5 ${mode === 'buy_now' ? 'text-zinc-300' : 'text-zinc-500'}`}>
                    Instant Bank Transfer + Receipt
                  </div>
                </button>
              </div>

              {(mode === 'buy_now' || mode === 'save_to_buy') && (
                <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF6] p-4 sm:p-5 space-y-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A7414]">Bank transfer details</p>
                    <p className="text-xs text-zinc-600 mt-1">Choose either official Plugpoints account. These details are used for full payment and Save to Buy deposits.</p>
                  </div>
                  <BankAccountsDisplay selectedBank={selectedBank} onSelectBank={setSelectedBank} />
                </div>
              )}

              {/* Delivery & Contact Form */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5">
                <h2 className="font-display text-lg font-bold text-[#111113]">
                  Customer &amp; Delivery Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="080..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                {/* Delivery Method */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-zinc-700">Fulfillment Option</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    {[
                      {
                        id: 'lagos_dispatch' as DeliveryMethod,
                        label: 'Lagos Express Dispatch',
                        fee: formatNaira(BUSINESS_INFO.lagosDeliveryFee),
                      },
                      {
                        id: 'interstate_shipping' as DeliveryMethod,
                        label: 'Interstate Delivery',
                        fee: formatNaira(BUSINESS_INFO.interstateDeliveryFee),
                      },
                      {
                        id: 'ikeja_pickup' as DeliveryMethod,
                        label: 'Ikeja Showroom Pickup',
                        fee: 'Free',
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDeliveryMethod(opt.id)}
                        className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                          deliveryMethod === opt.id
                            ? 'border-[#111113] bg-zinc-900 text-white'
                            : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                        }`}
                      >
                        <div className="font-semibold">{opt.label}</div>
                        <div className="font-mono text-[11px] text-[#D4AF37] mt-0.5">{opt.fee}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {deliveryMethod !== 'ikeja_pickup' && (
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Street Delivery Address
                      </label>
                      <input
                        type="text"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House number, street, landmark"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">City</label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">State</label>
                      <select
                        required
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 bg-white text-sm focus:outline-none focus:border-[#D4AF37]"
                      >
                        {['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara'].map((state) => <option key={state} value={state}>{state}</option>)}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Mode-Specific Panel */}
              {mode === 'save_to_buy' && (
                <form
                  onSubmit={handleCreateSaveToBuyPlan}
                  className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#111113]">
                        Configure Save to Buy (Pay Small Small) Plan
                      </h2>
                      <p className="text-xs text-zinc-500">
                        Upload your initial deposit receipt immediately after creating your plan.
                      </p>
                    </div>
                  </div>

                  {!isCloudSynced && !isAdmin && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                      Catalog cloud sync pending: an administrator must sign in once to publish starter products to Firestore before new Save to Buy plans can link to a cloud product ID.
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Appliance for Save to Buy
                      </label>
                      <select
                        value={selectedSaveProduct?.id || ''}
                        onChange={(e) => setSaveProductId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 bg-white text-sm focus:outline-none focus:border-[#D4AF37]"
                      >
                        {eligibleSaveProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} — {formatNaira(p.price)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Quantity</label>
                      <input
                        type="number"
                        min={1}
                        max={selectedSaveProduct?.stock || 10}
                        value={saveQty}
                        onChange={(e) => setSaveQty(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 font-mono text-sm focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">Frequency</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['daily', 'weekly', 'monthly'] as InstallmentFrequency[]).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => handleFrequencyChange(f)}
                            className={`py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                              frequency === f
                                ? 'bg-[#111113] text-[#D4AF37]'
                                : 'bg-zinc-100 text-zinc-700'
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Installment Count
                      </label>
                      <select
                        value={installmentsTotal}
                        onChange={(e) => setInstallmentsTotal(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg border border-zinc-300 bg-white font-mono text-sm"
                      >
                        {durationOptions.map((c) => (
                          <option key={c} value={c}>
                            {c} {frequency === 'daily' ? 'days' : frequency === 'weekly' ? 'weeks' : 'months'}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        Initial Deposit (%)
                      </label>
                      <select
                        value={depositPercent}
                        onChange={(e) => setDepositPercent(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg border border-zinc-300 bg-white font-mono text-sm"
                      >
                        {[10, 20, 25, 30, 40, 50].map((pct) => (
                          <option key={pct} value={pct}>
                            {pct}% ({formatNaira((savePlanTotal * pct) / 100)})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-zinc-50 border border-zinc-200 rounded-xl p-4 text-xs">
                    <div>
                      <div className="text-zinc-500">Total Plan Value</div>
                      <div className="font-mono text-base font-bold text-[#111113] tabular-nums">
                        {formatNaira(savePlanTotal)}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500">Initial Deposit Due Now</div>
                      <div className="font-mono text-base font-bold text-[#9A7414] tabular-nums">
                        {formatNaira(saveInitialDeposit)}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500">Subsequent Installment</div>
                      <div className="font-mono text-base font-bold text-[#111113] tabular-nums">
                        {formatNaira(saveInstallmentAmount)} / {frequency.replace('ly', '')}
                      </div>
                    </div>
                  </div>

                  {formError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !selectedSaveProduct}
                    className="w-full py-3.5 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-sm font-semibold hover:bg-[#E5C354] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting
                      ? 'Creating Save to Buy Plan...'
                      : 'Create Plan & Proceed to Bank Deposit Upload'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {mode === 'credably' && (
                <form
                  onSubmit={handleStartCredably}
                  className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5"
                >
                  <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#111113]">
                        Credably Buy Now, Pay Later (BNPL)
                      </h2>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        Direct API financing powered by Credably Nigeria. Credably manages credit scoring, approval, and repayment scheduling.
                      </p>
                    </div>
                    <ShieldCheck className="w-5 h-5 text-[#9A7414] shrink-0" />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-zinc-700">
                      Preferred Repayment Tenure
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                      {([3, 6, 12] as const).map((months) => (
                        <button
                          key={months}
                          type="button"
                          onClick={() => setCredablyTenure(months)}
                          className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                            credablyTenure === months
                              ? 'bg-[#0B0B0D] text-white border-[#D4AF37]'
                              : 'bg-zinc-50 text-[#111113] border-zinc-200'
                          }`}
                        >
                          <div className="font-display text-sm font-bold">{months} Months</div>
                          <div className="font-mono text-xs text-[#D4AF37] tabular-nums mt-0.5">
                            ~{formatNaira(Math.ceil(cartOrderTotal / months))}/mo
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {integrations && !integrations.credablyConfigured && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                      <div className="font-semibold">Credably Merchant API Keys Required</div>
                      <p>
                        Server integration is wired to <code className="font-mono">/api/credably/initialize</code> and <code className="font-mono">/api/credably/webhook</code>, awaiting your <code className="font-mono">CREDABLY_MERCHANT_ID</code>, <code className="font-mono">CREDABLY_SECRET_KEY</code>, and <code className="font-mono">CREDABLY_WEBHOOK_SECRET</code> environment variables. Approvals are never simulated.
                      </p>
                    </div>
                  )}

                  {credablyError && (
                    <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{credablyError}</span>
                    </div>
                  )}

                  {formError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || items.length === 0}
                    className="w-full py-3.5 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#D4AF37] hover:text-black transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting
                      ? 'Connecting to Credably API...'
                      : `Apply via Credably (${formatNaira(cartOrderTotal)})`}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {mode === 'buy_now' && (
                <form
                  onSubmit={handleCreateBuyNowOrder}
                  className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5"
                >
                  <div className="border-b border-zinc-100 pb-4">
                    <h2 className="font-display text-lg font-bold text-[#111113]">
                      Buy Now, Pay Now — Direct Bank Transfer
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      You will see both Moniepoint MFB and Globus Bank accounts on the next step to complete your transfer and upload your receipt. Orders remain pending until verified by our admin team.
                    </p>
                  </div>

                  {formError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || items.length === 0}
                    className="w-full py-3.5 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-sm font-semibold hover:bg-[#E5C354] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting
                      ? 'Creating Order...'
                      : `Place Order (${formatNaira(cartOrderTotal)}) & Upload Payment Receipt`}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>

            {/* Right Sidebar: Order / Plan Summary */}
            <aside className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-6 space-y-4 lg:sticky lg:top-24">
              <h2 className="font-display text-base font-bold text-[#111113]">
                {mode === 'save_to_buy' ? 'Save to Buy Summary' : 'Cart Summary'}
              </h2>

              {mode === 'save_to_buy' && selectedSaveProduct ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-14 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                      <ProductImage
                        src={selectedSaveProduct.imageUrl}
                        alt={selectedSaveProduct.name}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#111113] line-clamp-2">
                        {selectedSaveProduct.name}
                      </div>
                      <div className="text-xs text-zinc-500">Qty: {saveQty}</div>
                    </div>
                  </div>
                  <div className="space-y-2 text-xs border-t border-zinc-100 pt-3">
                    <div className="flex justify-between">
                      <span className="text-zinc-600">Total Value</span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatNaira(savePlanTotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600">Initial Deposit ({depositPercent}%)</span>
                      <span className="font-mono font-bold text-[#9A7414] tabular-nums">
                        {formatNaira(saveInitialDeposit)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600">Schedule</span>
                      <span className="font-medium capitalize">
                        {installmentsTotal} {frequency} payments
                      </span>
                    </div>
                  </div>
                </div>
              ) : items.length === 0 ? (
                <div className="text-xs text-zinc-500 space-y-3 py-2">
                  <p>No items in your shopping cart yet.</p>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-1.5 text-[#9A7414] font-semibold underline"
                  >
                    Browse Products
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {items.map(({ product, quantity }) => (
                      <div key={product.id} className="flex items-center gap-3">
                        <div className="w-12 h-10 rounded overflow-hidden bg-zinc-100 shrink-0">
                          <ProductImage src={product.imageUrl} alt={product.name} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[#111113] truncate">
                            {product.name}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            Qty {quantity} × {formatNaira(product.price)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2 text-xs border-t border-zinc-100 pt-3">
                    <div className="flex justify-between">
                      <span className="text-zinc-600">Subtotal</span>
                      <span className="font-mono tabular-nums">{formatNaira(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600">Delivery</span>
                      <span className="font-mono tabular-nums">
                        {deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-[#111113] pt-2 border-t border-zinc-100">
                      <span>Total</span>
                      <span className="font-mono tabular-nums">{formatNaira(cartOrderTotal)}</span>
                    </div>
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
