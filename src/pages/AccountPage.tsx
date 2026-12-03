import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  LogOut,
  Package,
  Receipt,
  RefreshCw,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import {
  CredablyTransaction,
  Order,
  PaymentReceipt,
  SaveToBuyPlan,
  formatNaira,
  formatTimestamp,
} from '../types/store';
import { AuthGateCard } from '../components/AuthGateCard';
import { ReceiptUploadForm } from '../components/ReceiptUploadForm';
import { ProductImage } from '../components/ProductImage';
import { OperationType, handleFirestoreError } from '../lib/firestoreError';

type AccountTab = 'save_to_buy' | 'orders' | 'receipts' | 'credably' | 'profile';

export function AccountPage() {
  const { user, profile, isEmailVerified, saveCustomerProfile, logout, getIdToken } = useAuth();
  const [activeTab, setActiveTab] = useState<AccountTab>('save_to_buy');

  const [orders, setOrders] = useState<Order[]>([]);
  const [plans, setPlans] = useState<SaveToBuyPlan[]>([]);
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [credablyTxs, setCredablyTxs] = useState<CredablyTransaction[]>([]);

  // Inline Receipt Upload Modal / Drawer Target
  const [uploadTarget, setUploadTarget] = useState<{
    paymentType: 'buy_now' | 'save_to_buy';
    targetId: string;
    targetLabel: string;
    suggestedAmount: number;
    productId?: string;
    productName?: string;
    installmentNumber?: number;
    currentPendingAmount?: number;
  } | null>(null);

  // Profile editing state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [credablyCheckMsg, setCredablyCheckMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setPhone(profile.phone || '');
      setAddress(profile.address || '');
      setCity(profile.city || 'Ikeja');
      setStateName(profile.state || 'Lagos');
    }
  }, [profile]);

  useEffect(() => {
    if (!user || !isEmailVerified) return;

    const unsubOrders = onSnapshot(
      query(collection(db, 'orders'), where('customerId', '==', user.uid)),
      (snap) => setOrders(snap.docs.map((d) => d.data() as Order)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    const unsubPlans = onSnapshot(
      query(collection(db, 'saveToBuyPlans'), where('customerId', '==', user.uid)),
      (snap) => setPlans(snap.docs.map((d) => d.data() as SaveToBuyPlan)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'saveToBuyPlans')
    );

    const unsubReceipts = onSnapshot(
      query(collection(db, 'receipts'), where('customerId', '==', user.uid)),
      (snap) => setReceipts(snap.docs.map((d) => d.data() as PaymentReceipt)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'receipts')
    );

    const unsubCredably = onSnapshot(
      query(collection(db, 'credablyTransactions'), where('customerId', '==', user.uid)),
      (snap) => setCredablyTxs(snap.docs.map((d) => d.data() as CredablyTransaction)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'credablyTransactions')
    );

    return () => {
      unsubOrders();
      unsubPlans();
      unsubReceipts();
      unsubCredably();
    };
  }, [user, isEmailVerified]);

  if (!user || !isEmailVerified) {
    return (
      <div className="bg-[#FAFAFA] min-h-screen py-14 px-4">
        <AuthGateCard
          title="Customer Account Portal"
          subtitle="Sign in or register to manage your orders, receipts, and Save to Buy plans."
        />
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      await saveCustomerProfile({
        fullName,
        phone,
        address,
        city,
        state: stateName,
      });
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCancelPendingOrder = async (order: Order) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        orderStatus: 'cancelled',
        paymentStatus: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleVerifyCredably = async (reference: string) => {
    setCredablyCheckMsg('Checking your financing application status...');
    const token = await getIdToken();
    const resp = await fetch(`/api/credably/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${token || ''}` },
    });
    const data = (await resp.json()) as { status?: string; message?: string; error?: string };
    setCredablyCheckMsg(
      data.status
        ? `Application status: ${data.status}`
        : 'Could not retrieve your application status right now.'
    );
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Account Header */}
        <div className="bg-[#0B0B0D] text-white rounded-2xl p-6 sm:p-8 border border-[#D4AF37]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#D4AF37]">Customer Dashboard</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Welcome, {profile?.fullName || user.displayName || user.email}
            </h1>
            <p className="text-xs text-zinc-400">{user.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/save-to-buy"
              className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-xs font-semibold hover:bg-[#E5C354] transition-colors whitespace-nowrap"
            >
              + New Save to Buy Plan
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 rounded-lg border border-zinc-700 text-zinc-200 text-xs font-semibold hover:bg-zinc-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <div className="text-xs text-zinc-500">Save to Buy Plans</div>
            <div className="font-mono text-2xl font-bold text-[#111113] tabular-nums mt-1">
              {plans.length}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <div className="text-xs text-zinc-500">Total Orders</div>
            <div className="font-mono text-2xl font-bold text-[#111113] tabular-nums mt-1">
              {orders.length}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <div className="text-xs text-zinc-500">Verified Save-to-Buy Paid</div>
            <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1">
              {formatNaira(plans.reduce((acc, p) => acc + p.amountPaid, 0))}
            </div>
          </div>
          <div className="bg-white border border-zinc-200 rounded-xl p-4">
            <div className="text-xs text-zinc-500">Uploaded Receipts</div>
            <div className="font-mono text-2xl font-bold text-[#111113] tabular-nums mt-1">
              {receipts.length}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-3">
          {[
            { id: 'save_to_buy' as AccountTab, label: 'Save to Buy Plans', icon: Wallet },
            { id: 'orders' as AccountTab, label: 'Orders & Tracking', icon: Package },
            { id: 'receipts' as AccountTab, label: 'Receipts & Transfers', icon: Receipt },
            { id: 'credably' as AccountTab, label: 'Buy Now, Pay Later', icon: CreditCard },
            { id: 'profile' as AccountTab, label: 'Profile & Address', icon: UserIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setUploadTarget(null);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#111113] text-[#D4AF37]'
                    : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active Receipt Upload Drawer */}
        {uploadTarget && (
          <div className="bg-white border-2 border-[#D4AF37] rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <div className="text-xs font-semibold text-[#9A7414]">Make Bank Transfer &amp; Upload Proof</div>
                <h2 className="font-display text-lg font-bold text-[#111113]">
                  {uploadTarget.targetLabel}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUploadTarget(null)}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-700 hover:bg-zinc-100 cursor-pointer"
              >
                Close
              </button>
            </div>
            <ReceiptUploadForm
              paymentType={uploadTarget.paymentType}
              targetId={uploadTarget.targetId}
              targetLabel={uploadTarget.targetLabel}
              suggestedAmount={uploadTarget.suggestedAmount}
              productId={uploadTarget.productId}
              productName={uploadTarget.productName}
              installmentNumber={uploadTarget.installmentNumber}
              currentPendingAmount={uploadTarget.currentPendingAmount}
              onSuccess={() => setUploadTarget(null)}
            />
          </div>
        )}

        {/* TAB 1: SAVE TO BUY PLANS */}
        {activeTab === 'save_to_buy' && (
          <div className="space-y-5">
            {plans.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center space-y-3">
                <h2 className="font-display text-lg font-bold text-[#111113]">
                  No Save to Buy Plans Yet
                </h2>
                <p className="text-sm text-zinc-600 max-w-md mx-auto">
                  Start paying small-small on any TV, refrigerator, fan, air conditioner, or kitchen appliance at your convenience.
                </p>
                <Link
                  to="/save-to-buy"
                  className="inline-block px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-xs font-semibold"
                >
                  Start a Save to Buy Plan
                </Link>
              </div>
            ) : (
              plans.map((plan) => {
                const progress = Math.min(
                  100,
                  Math.round((plan.amountPaid / Math.max(1, plan.totalAmount)) * 100)
                );
                const planReceipts = receipts.filter((r) => r.targetId === plan.id);
                const isDueSoon =
                  plan.status !== 'completed' &&
                  plan.status !== 'cancelled' &&
                  plan.nextDueDate <= todayIso;

                return (
                  <div
                    key={plan.id}
                    className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-100 pb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-16 rounded-lg overflow-hidden bg-zinc-100 shrink-0">
                          <ProductImage src={plan.productImage} alt={plan.productName} />
                        </div>
                        <div>
                          <div className="text-xs text-zinc-500">
                            <span className="font-mono font-semibold text-[#111113]">{plan.planNumber}</span>
                            <span className="mx-1.5">·</span>
                            <span className="capitalize">{plan.frequency} Plan</span>
                            <span className="mx-1.5">·</span>
                            <span className="capitalize font-semibold text-[#9A7414]">
                              {plan.status.replace('_', ' ')}
                            </span>
                          </div>
                          <h3 className="font-display text-lg font-bold text-[#111113]">
                            {plan.productName} (Qty {plan.quantity})
                          </h3>
                          <div className="text-xs text-zinc-500">
                            Delivery: {plan.deliveryStatus.replace(/_/g, ' ')}
                          </div>
                        </div>
                      </div>

                      {plan.status !== 'completed' && plan.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() =>
                            setUploadTarget({
                              paymentType: 'save_to_buy',
                              targetId: plan.id,
                              targetLabel: `${plan.planNumber} — Installment #${plan.installmentsPaid + 1}`,
                              suggestedAmount:
                                plan.amountPaid === 0
                                  ? plan.initialDeposit
                                  : Math.min(plan.installmentAmount, plan.outstandingBalance),
                              productId: plan.productId,
                              productName: plan.productName,
                              installmentNumber: plan.installmentsPaid + 1,
                              currentPendingAmount: plan.pendingAmount,
                            })
                          }
                          className="px-4 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-xs font-semibold hover:bg-[#E5C354] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {plan.amountPaid === 0
                            ? 'Pay Initial Deposit & Upload Receipt'
                            : 'Pay Next Installment & Upload Receipt'}
                        </button>
                      )}
                    </div>

                    {isDueSoon && (
                      <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>
                          Payment Reminder: Installment due on <strong className="font-mono">{plan.nextDueDate}</strong> ({formatNaira(plan.installmentAmount)}).
                        </span>
                      </div>
                    )}

                    {/* Financial Progress Metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-xs">
                      <div>
                        <div className="text-zinc-500">Plan Total</div>
                        <div className="font-mono text-sm font-bold text-[#111113] tabular-nums">
                          {formatNaira(plan.totalAmount)}
                        </div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Verified Paid</div>
                        <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                          {formatNaira(plan.amountPaid)}
                        </div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Awaiting Approval</div>
                        <div className="font-mono text-sm font-bold text-amber-700 tabular-nums">
                          {formatNaira(plan.pendingAmount)}
                        </div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Outstanding Balance</div>
                        <div className="font-mono text-sm font-bold text-[#111113] tabular-nums">
                          {formatNaira(plan.outstandingBalance)}
                        </div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Next Due Date</div>
                        <div className="font-mono text-sm font-semibold text-[#111113]">
                          {plan.status === 'completed' ? 'Paid in Full' : plan.nextDueDate}
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-zinc-600">
                          Installments Verified: <strong className="font-mono">{plan.installmentsPaid} / {plan.installmentsTotal}</strong>
                        </span>
                        <span className="font-mono font-bold text-[#111113] tabular-nums">{progress}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-zinc-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#D4AF37] transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    {/* Attached Installment Receipts */}
                    {planReceipts.length > 0 && (
                      <div className="pt-3 border-t border-zinc-100 space-y-2">
                        <div className="text-xs font-semibold text-zinc-700">
                          Installment Receipt History ({planReceipts.length})
                        </div>
                        <div className="space-y-2">
                          {planReceipts.map((r) => (
                            <div
                              key={r.id}
                              className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                            >
                              <div>
                                <span className="font-mono font-semibold text-[#111113]">
                                  {formatNaira(r.amount)}
                                </span>
                                <span className="mx-2 text-zinc-400">·</span>
                                <span>{r.selectedBank}</span>
                                <span className="mx-2 text-zinc-400">·</span>
                                <span className="font-mono text-zinc-600">Ref: {r.transactionReference}</span>
                                <span className="mx-2 text-zinc-400">·</span>
                                <span className="text-zinc-500">{r.paymentDate}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span
                                  className={`font-semibold capitalize ${
                                    r.status === 'approved'
                                      ? 'text-emerald-700'
                                      : r.status === 'rejected'
                                      ? 'text-red-600'
                                      : 'text-amber-700'
                                  }`}
                                >
                                  {r.status === 'pending' ? 'Pending Verification' : r.status}
                                </span>
                                {r.status === 'rejected' && r.rejectionReason && (
                                  <span className="text-red-600">({r.rejectionReason})</span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: ORDERS & TRACKING */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center space-y-3">
                <h2 className="font-display text-lg font-bold text-[#111113]">No Orders Yet</h2>
                <Link
                  to="/shop"
                  className="inline-block px-5 py-2.5 rounded-lg bg-[#111113] text-white text-xs font-semibold"
                >
                  Browse Storefront
                </Link>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                    <div>
                      <div className="text-xs text-zinc-500">
                        <span className="font-mono font-bold text-[#111113]">{order.orderNumber}</span>
                        <span className="mx-2">·</span>
                        <span>{formatTimestamp(order.createdAt)}</span>
                        <span className="mx-2">·</span>
                        <span>{order.paymentMethod === 'credably' ? 'Buy Now, Pay Later' : 'Bank Transfer'}</span>
                      </div>
                      <div className="text-xs text-zinc-600 mt-1">
                        Payment: <strong className="capitalize">{order.paymentStatus.replace(/_/g, ' ')}</strong>
                        <span className="mx-2">·</span>
                        Order: <strong className="capitalize">{order.orderStatus}</strong>
                        <span className="mx-2">·</span>
                        Delivery: <strong className="capitalize">{order.deliveryStatus.replace(/_/g, ' ')}</strong>
                      </div>
                    </div>

                    <div className="font-mono text-lg font-bold text-[#111113] tabular-nums">
                      {formatNaira(order.totalAmount)}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {order.itemsSummary.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs text-zinc-700">
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatNaira(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {order.trackingNote && (
                    <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-700">
                      <strong>Tracking Update:</strong> {order.trackingNote}
                    </div>
                  )}

                  {order.paymentStatus === 'rejected' && order.adminNote && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                      <strong>Receipt Rejected:</strong> {order.adminNote}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {order.paymentMethod === 'buy_now' &&
                      (order.paymentStatus === 'rejected' ||
                        (order.paymentStatus === 'awaiting_verification' && !order.latestReceiptId)) && (
                        <button
                          type="button"
                          onClick={() =>
                            setUploadTarget({
                              paymentType: 'buy_now',
                              targetId: order.id,
                              targetLabel: `Order ${order.orderNumber}`,
                              suggestedAmount: order.totalAmount,
                            })
                          }
                          className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
                        >
                          {order.paymentStatus === 'rejected'
                            ? 'Upload Corrected Receipt'
                            : 'Upload Payment Receipt'}
                        </button>
                      )}

                    {order.orderStatus === 'pending' &&
                      order.paymentStatus !== 'verified' &&
                      order.paymentStatus !== 'credably_approved' && (
                        <button
                          type="button"
                          onClick={() => void handleCancelPendingOrder(order)}
                          className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-600 hover:text-red-600 cursor-pointer"
                        >
                          Cancel Order
                        </button>
                      )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: RECEIPTS & TRANSFERS */}
        {activeTab === 'receipts' && (
          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            {receipts.length === 0 ? (
              <div className="p-10 text-center text-sm text-zinc-600">
                You have not uploaded any bank transfer receipts yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Date</th>
                      <th className="py-3 px-4 font-semibold">Target</th>
                      <th className="py-3 px-4 font-semibold">Bank &amp; Account</th>
                      <th className="py-3 px-4 font-semibold">Reference</th>
                      <th className="py-3 px-4 font-semibold">Amount</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold">Proof</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {receipts.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 px-4 font-mono">{r.paymentDate}</td>
                        <td className="py-3 px-4 font-medium text-[#111113]">{r.targetLabel}</td>
                        <td className="py-3 px-4">
                          {r.selectedBank} ({r.accountNumber})
                        </td>
                        <td className="py-3 px-4 font-mono">{r.transactionReference}</td>
                        <td className="py-3 px-4 font-mono font-bold tabular-nums">
                          {formatNaira(r.amount)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-semibold capitalize ${
                              r.status === 'approved'
                                ? 'text-emerald-700'
                                : r.status === 'rejected'
                                ? 'text-red-600'
                                : 'text-amber-700'
                            }`}
                          >
                            {r.status}
                          </span>
                          {r.status === 'rejected' && r.rejectionReason && (
                            <div className="text-[11px] text-red-600 mt-0.5">
                              Reason: {r.rejectionReason}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <a
                            href={r.receiptImageUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#9A7414] font-semibold hover:underline"
                          >
                            View
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: BUY NOW, PAY LATER */}
        {activeTab === 'credably' && (
          <div className="space-y-4">
            {credablyCheckMsg && (
              <div className="p-4 rounded-xl bg-white border border-[#D4AF37] text-xs font-medium text-[#111113]">
                {credablyCheckMsg}
              </div>
            )}
            {credablyTxs.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center space-y-3">
                <h2 className="font-display text-lg font-bold text-[#111113]">
                  No Buy Now, Pay Later Applications Yet
                </h2>
                <p className="text-sm text-zinc-600">
                  Add an appliance to your cart and choose Buy Now, Pay Later at checkout to view available repayment options.
                </p>
              </div>
            ) : (
              credablyTxs.map((tx) => (
                <div
                  key={tx.id}
                  className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-zinc-500">
                      Order <strong className="font-mono text-[#111113]">{tx.orderId}</strong>
                      {tx.credablyRef && (
                        <>
                          <span className="mx-2">·</span>
                          <span>Ref: <strong className="font-mono">{tx.credablyRef}</strong></span>
                        </>
                      )}
                    </div>
                    <div className="font-mono text-lg font-bold text-[#111113] tabular-nums">
                      {formatNaira(tx.amount)} ({tx.tenureMonths} Months)
                    </div>
                    <div className="text-xs text-zinc-600">
                      Status: <strong className="capitalize">{tx.status}</strong>
                      {tx.statusMessage && ` — ${tx.statusMessage.replace(/credably/gi, 'financing provider')}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {tx.credablyRef && (
                      <button
                        type="button"
                        onClick={() => void handleVerifyCredably(tx.credablyRef!)}
                        className="px-3.5 py-2 rounded-lg border border-zinc-300 text-xs font-semibold hover:bg-zinc-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Check Status
                      </button>
                    )}
                    {tx.checkoutUrl && tx.status === 'pending' && (
                      <a
                        href={tx.checkoutUrl}
                        className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        Resume Application
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 5: PROFILE & ADDRESS */}
        {activeTab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-zinc-200 rounded-xl p-6 max-w-2xl space-y-5"
          >
            <h2 className="font-display text-lg font-bold text-[#111113]">
              Customer Profile &amp; Default Delivery Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">State</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
            </div>

            {profileSaved && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Profile saved successfully.
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 rounded-lg bg-[#111113] text-white text-sm font-semibold hover:bg-[#D4AF37] hover:text-black transition-colors cursor-pointer"
              >
                {savingProfile ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
