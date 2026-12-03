import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  BarChart3,
  Check,
  CreditCard,
  ExternalLink,
  ImagePlus,
  LogOut,
  Package,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import {
  AdminUser,
  CredablyTransaction,
  CustomerProfile,
  DeliveryStatus,
  Order,
  OrderStatus,
  PRODUCT_CATEGORIES,
  PaymentReceipt,
  Product,
  ProductCategory,
  SaveToBuyDeliveryStatus,
  SaveToBuyPlan,
  formatNaira,
  formatTimestamp,
} from '../types/store';
import { AuthGateCard } from '../components/AuthGateCard';
import { ProductImage } from '../components/ProductImage';
import { OperationType, handleFirestoreError } from '../lib/firestoreError';

type AdminTab =
  | 'analytics'
  | 'receipts'
  | 'products'
  | 'orders'
  | 'save_to_buy'
  | 'credably'
  | 'customers';

interface CredablyWebhookEvent {
  credablyRef: string;
  orderId: string;
  status: string;
  amount: number;
  currency: string;
  receivedAt: string;
  signatureVerified: boolean;
}

export function AdminPage() {
  const { user, isAdmin, isEmailVerified, logout, getIdToken } = useAuth();
  const { products, isCloudSynced, seedCatalogToFirestore } = useCatalog();

  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [orders, setOrders] = useState<Order[]>([]);
  const [plans, setPlans] = useState<SaveToBuyPlan[]>([]);
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [credablyTxs, setCredablyTxs] = useState<CredablyTransaction[]>([]);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [webhookEvents, setWebhookEvents] = useState<CredablyWebhookEvent[]>([]);
  const [integrations, setIntegrations] = useState<{
    cloudinaryConfigured: boolean;
    credablyConfigured: boolean;
  } | null>(null);

  const [receiptFilter, setReceiptFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [inspectReceipt, setInspectReceipt] = useState<PaymentReceipt | null>(null);
  const [rejectionInputs, setRejectionInputs] = useState<Record<string, string>>({});
  const [adminToast, setAdminToast] = useState<string | null>(null);

  // Product Form Modal
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [uploadingProdImg, setUploadingProdImg] = useState(false);

  // New Admin UID Form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  const showToast = (msg: string) => {
    setAdminToast(msg);
    setTimeout(() => setAdminToast(null), 3500);
  };

  useEffect(() => {
    fetch('/api/config/integrations')
      .then((r) => r.json())
      .then((d) => setIntegrations(d))
      .catch(() => null);
  }, []);

  useEffect(() => {
    if (!user || !isAdmin) return;

    const uOrders = onSnapshot(
      collection(db, 'orders'),
      (s) => setOrders(s.docs.map((d) => d.data() as Order)),
      (e) => handleFirestoreError(e, OperationType.LIST, 'orders')
    );
    const uPlans = onSnapshot(
      collection(db, 'saveToBuyPlans'),
      (s) => setPlans(s.docs.map((d) => d.data() as SaveToBuyPlan)),
      (e) => handleFirestoreError(e, OperationType.LIST, 'saveToBuyPlans')
    );
    const uReceipts = onSnapshot(
      collection(db, 'receipts'),
      (s) => setReceipts(s.docs.map((d) => d.data() as PaymentReceipt)),
      (e) => handleFirestoreError(e, OperationType.LIST, 'receipts')
    );
    const uCredably = onSnapshot(
      collection(db, 'credablyTransactions'),
      (s) => setCredablyTxs(s.docs.map((d) => d.data() as CredablyTransaction)),
      (e) => handleFirestoreError(e, OperationType.LIST, 'credablyTransactions')
    );
    const uCustomers = onSnapshot(
      collection(db, 'users'),
      (s) => setCustomers(s.docs.map((d) => d.data() as CustomerProfile)),
      (e) => handleFirestoreError(e, OperationType.LIST, 'users')
    );
    const uAdmins = onSnapshot(
      collection(db, 'admins'),
      (s) => setAdmins(s.docs.map((d) => d.data() as AdminUser)),
      (e) => handleFirestoreError(e, OperationType.LIST, 'admins')
    );

    getIdToken().then(async (token) => {
      if (!token) return;
      const resp = await fetch('/api/credably/events', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.ok) {
        const d = (await resp.json()) as { events?: CredablyWebhookEvent[] };
        setWebhookEvents(d.events || []);
      }
    });

    return () => {
      uOrders();
      uPlans();
      uReceipts();
      uCredably();
      uCustomers();
      uAdmins();
    };
  }, [user, isAdmin, getIdToken]);

  // Analytics Metrics
  const analytics = useMemo(() => {
    const buyNowRevenue = orders
      .filter((o) => o.paymentMethod === 'buy_now' && o.paymentStatus === 'verified')
      .reduce((acc, o) => acc + o.totalAmount, 0);
    const credablyRevenue = orders
      .filter((o) => o.paymentMethod === 'credably' && o.paymentStatus === 'credably_approved')
      .reduce((acc, o) => acc + o.totalAmount, 0);
    const saveToBuyCollected = plans.reduce((acc, p) => acc + p.amountPaid, 0);
    const pendingReceiptsCount = receipts.filter((r) => r.status === 'pending').length;
    const lowStockCount = products.filter((p) => p.stock <= 5).length;

    const paymentChannelChart = [
      { channel: 'Buy Now', amount: buyNowRevenue },
      { channel: 'Save to Buy', amount: saveToBuyCollected },
      { channel: 'Credably BNPL', amount: credablyRevenue },
    ];

    const categoryStockChart = PRODUCT_CATEGORIES.map((cat) => ({
      category: cat.split(' ')[0],
      stock: products.filter((p) => p.category === cat).reduce((a, p) => a + p.stock, 0),
    }));

    return {
      totalVerifiedRevenue: buyNowRevenue + credablyRevenue + saveToBuyCollected,
      buyNowRevenue,
      credablyRevenue,
      saveToBuyCollected,
      pendingReceiptsCount,
      lowStockCount,
      paymentChannelChart,
      categoryStockChart,
    };
  }, [orders, plans, receipts, products]);

  // Gate 1: Not signed in
  if (!user || !isEmailVerified) {
    return (
      <div className="bg-[#0B0B0D] min-h-screen py-16 px-4">
        <AuthGateCard
          title="Plugpoints Admin Login"
          subtitle="Authorized store administrators only. Sign in with your verified admin account."
          allowRegistration={false}
        />
      </div>
    );
  }

  // Gate 2: Signed in, not an Admin
  if (!isAdmin) {
    return (
      <div className="bg-[#0B0B0D] min-h-[80vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-[#151519] border border-zinc-800 rounded-2xl p-8 text-center space-y-5 text-white">
          <div className="w-12 h-12 mx-auto rounded-full bg-red-500/10 border border-red-500/40 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-red-400" />
          </div>
          <h1 className="font-display text-xl font-bold">Administrator Access Required</h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            You are signed in as <strong className="text-white">{user.email}</strong>, which does not have store administrator privileges. Sign out and sign in with an authorized Plugpoints administrator account.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-xs font-semibold hover:bg-[#E5C354] cursor-pointer"
          >
            Sign Out &amp; Switch Account
          </button>
        </div>
      </div>
    );
  }

  // --- Receipt Verification Handlers ---
  const handleApproveReceipt = async (receipt: PaymentReceipt) => {
    if (!user) return;
    try {
      const batch = writeBatch(db);
      const rRef = doc(db, 'receipts', receipt.id);

      batch.update(rRef, {
        status: 'approved',
        reviewedBy: user.uid,
        reviewedAt: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });

      if (receipt.paymentType === 'buy_now') {
        batch.update(doc(db, 'orders', receipt.targetId), {
          paymentStatus: 'verified',
          orderStatus: 'confirmed',
          deliveryStatus: 'preparing',
          updatedAt: serverTimestamp(),
        });
      } else {
        const plan = plans.find((p) => p.id === receipt.targetId);
        if (plan) {
          const newAmountPaid = Math.min(plan.totalAmount, plan.amountPaid + receipt.amount);
          const newOutstanding = Math.max(0, plan.totalAmount - newAmountPaid);
          const newPending = Math.max(0, plan.pendingAmount - receipt.amount);
          const newInstallmentsPaid = Math.min(
            plan.installmentsTotal,
            plan.installmentsPaid + 1
          );
          const isCompleted = newOutstanding <= 0;

          const nextDate = new Date();
          nextDate.setDate(
            nextDate.getDate() +
              (plan.frequency === 'daily' ? 1 : plan.frequency === 'weekly' ? 7 : 30)
          );

          batch.update(doc(db, 'saveToBuyPlans', plan.id), {
            amountPaid: newAmountPaid,
            outstandingBalance: newOutstanding,
            pendingAmount: newPending,
            installmentsPaid: newInstallmentsPaid,
            nextDueDate: isCompleted ? 'Completed' : nextDate.toISOString().slice(0, 10),
            status: isCompleted ? 'completed' : 'active',
            deliveryStatus: isCompleted ? 'ready_to_dispatch' : 'locked_until_paid',
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
      setInspectReceipt(null);
      showToast(`Receipt ${receipt.transactionReference} approved and credited.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `receipts/${receipt.id}`);
    }
  };

  const handleRejectReceipt = async (receipt: PaymentReceipt) => {
    if (!user) return;
    const reason = (rejectionInputs[receipt.id] || '').trim() || 'Transfer not found on bank statement';
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'receipts', receipt.id), {
        status: 'rejected',
        rejectionReason: reason.slice(0, 400),
        reviewedBy: user.uid,
        reviewedAt: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });

      if (receipt.paymentType === 'buy_now') {
        batch.update(doc(db, 'orders', receipt.targetId), {
          paymentStatus: 'rejected',
          adminNote: reason.slice(0, 400),
          updatedAt: serverTimestamp(),
        });
      } else {
        const plan = plans.find((p) => p.id === receipt.targetId);
        if (plan) {
          batch.update(doc(db, 'saveToBuyPlans', plan.id), {
            pendingAmount: Math.max(0, plan.pendingAmount - receipt.amount),
            adminNote: `Receipt ${receipt.transactionReference} rejected: ${reason}`.slice(0, 400),
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
      setInspectReceipt(null);
      showToast(`Receipt ${receipt.transactionReference} rejected.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `receipts/${receipt.id}`);
    }
  };

  // --- Product Management Handlers ---
  const handleProductImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingProdImg(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });
      const token = await getIdToken();
      const resp = await fetch('/api/upload/image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || ''}`,
        },
        body: JSON.stringify({ dataUrl, folder: 'plugpoints/products' }),
      });
      const result = (await resp.json()) as { url?: string; warning?: string; error?: string };
      if (!resp.ok || !result.url) {
        throw new Error(result.error || 'Upload failed');
      }
      setEditingProduct((prev) => (prev ? { ...prev, imageUrl: result.url } : null));
      showToast(result.warning || 'Product image uploaded to Cloudinary.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploadingProdImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const isNew = !editingProduct.id;
    const id = editingProduct.id || `prod_${Date.now()}`;
    const rawName = (editingProduct.name || '').trim();
    const slug =
      (editingProduct.slug || rawName)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || id;

    const payload: Record<string, unknown> = {
      id,
      name: rawName.slice(0, 160),
      slug: slug.slice(0, 180),
      brand: (editingProduct.brand || 'Plugpoints').trim().slice(0, 80),
      category: editingProduct.category || 'Electronics & Accessories',
      price: Math.max(100, Number(editingProduct.price || 0)),
      compareAtPrice: Number(editingProduct.compareAtPrice || 0),
      stock: Math.max(0, Number(editingProduct.stock ?? 0)),
      sku: (editingProduct.sku || `PP-${Date.now().toString().slice(-5)}`).trim().slice(0, 64),
      imageUrl: (editingProduct.imageUrl || '/images/products/tv-smart-led.jpg').trim().slice(0, 2000),
      highlights: (editingProduct.highlights || ['Official Manufacturer Warranty']).slice(0, 10),
      shortDescription: (editingProduct.shortDescription || rawName).trim().slice(0, 320),
      description: (editingProduct.description || rawName).trim().slice(0, 4000),
      warranty: (editingProduct.warranty || '1 Year Official Warranty').trim().slice(0, 120),
      featured: Boolean(editingProduct.featured),
      saveToBuyEligible: editingProduct.saveToBuyEligible !== false,
      credablyEligible: editingProduct.credablyEligible !== false,
      active: editingProduct.active !== false,
      updatedAt: serverTimestamp(),
    };

    try {
      if (isNew) {
        await setDoc(doc(db, 'products', id), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, 'products', id), payload);
      }
      setEditingProduct(null);
      showToast(`Product "${rawName}" saved to Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `products/${id}`);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'products', productId));
      showToast('Product removed from catalog.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
    }
  };

  // --- Order & Delivery Handlers ---
  const handleUpdateOrder = async (
    orderId: string,
    updates: { orderStatus?: OrderStatus; deliveryStatus?: DeliveryStatus; trackingNote?: string }
  ) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      showToast('Order updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleUpdatePlanDelivery = async (planId: string, deliveryStatus: SaveToBuyDeliveryStatus) => {
    try {
      await updateDoc(doc(db, 'saveToBuyPlans', planId), {
        deliveryStatus,
        updatedAt: serverTimestamp(),
      });
      showToast('Save to Buy delivery updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `saveToBuyPlans/${planId}`);
    }
  };

  // --- Credably Sync Handler ---
  const handleReconcileCredablyWebhook = async (evt: CredablyWebhookEvent) => {
    const approved = evt.status === 'success' || evt.status === 'approved' || evt.status === 'settled';
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', evt.orderId), {
        paymentStatus: approved ? 'credably_approved' : 'credably_declined',
        orderStatus: approved ? 'confirmed' : 'pending',
        deliveryStatus: approved ? 'preparing' : 'awaiting_payment',
        credablyRef: evt.credablyRef,
        credablyStatus: evt.status,
        updatedAt: serverTimestamp(),
      });

      const tx = credablyTxs.find((t) => t.orderId === evt.orderId || t.credablyRef === evt.credablyRef);
      if (tx) {
        batch.update(doc(db, 'credablyTransactions', tx.id), {
          status: approved ? 'approved' : 'declined',
          webhookVerified: evt.signatureVerified,
          statusMessage: `Synced from verified Credably webhook (${evt.status})`,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast(`Credably webhook event ${evt.credablyRef} synced.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `orders/${evt.orderId}`);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    try {
      await setDoc(doc(db, 'admins', newAdminUid.trim()), {
        uid: newAdminUid.trim(),
        email: newAdminEmail.trim(),
        name: newAdminName.trim() || 'Store Manager',
        role: 'manager',
        addedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      showToast('Administrator access granted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `admins/${newAdminUid}`);
    }
  };

  const filteredReceipts = receipts.filter((r) =>
    receiptFilter === 'all' ? true : r.status === receiptFilter
  );

  return (
    <div className="bg-[#FAFAFA] min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Admin Header */}
        <div className="bg-[#0B0B0D] text-white rounded-2xl p-6 border border-[#D4AF37]/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#D4AF37]">
              Plugpoints Merchant Operations
            </div>
            <h1 className="font-display text-2xl font-bold">Store Administration Dashboard</h1>
            <p className="text-xs text-zinc-400">
              Signed in as {user.email} · Cloudinary:{' '}
              {integrations?.cloudinaryConfigured ? 'Connected' : 'Not configured'} · Financing: {' '}
              {integrations?.credablyConfigured ? 'Connected' : 'Not configured'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!isCloudSynced && (
              <button
                type="button"
                onClick={() => void seedCatalogToFirestore()}
                className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-xs font-semibold cursor-pointer"
              >
                Publish 18 Starter Products
              </button>
            )}
            <button
              type="button"
              onClick={() => void logout()}
              className="px-4 py-2 rounded-lg border border-zinc-700 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>

        {adminToast && (
          <div className="p-3.5 rounded-xl bg-[#0B0B0D] text-[#D4AF37] text-xs font-semibold border border-[#D4AF37]/40">
            {adminToast}
          </div>
        )}

        {/* Admin Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-3">
          {[
            { id: 'analytics' as AdminTab, label: 'Sales & Analytics', icon: BarChart3 },
            {
              id: 'receipts' as AdminTab,
              label: `Receipt Approvals (${analytics.pendingReceiptsCount})`,
              icon: Receipt,
            },
            { id: 'products' as AdminTab, label: 'Products & Inventory', icon: Package },
            { id: 'orders' as AdminTab, label: 'Orders & Delivery', icon: Package },
            { id: 'save_to_buy' as AdminTab, label: 'Save to Buy Plans', icon: Wallet },
            { id: 'credably' as AdminTab, label: 'BNPL Applications', icon: CreditCard },
            { id: 'customers' as AdminTab, label: 'Customers & Staff', icon: Users },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#111113] text-[#D4AF37]'
                    : 'bg-white border border-zinc-200 text-zinc-700 hover:border-zinc-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* 1. ANALYTICS & REPORTS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="text-xs text-zinc-500">Verified Revenue</div>
                <div className="font-mono text-xl font-bold text-[#111113] tabular-nums mt-1">
                  {formatNaira(analytics.totalVerifiedRevenue)}
                </div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="text-xs text-zinc-500">Pending Receipts</div>
                <div className="font-mono text-xl font-bold text-amber-700 tabular-nums mt-1">
                  {analytics.pendingReceiptsCount}
                </div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="text-xs text-zinc-500">Save to Buy Pool</div>
                <div className="font-mono text-xl font-bold text-emerald-700 tabular-nums mt-1">
                  {formatNaira(analytics.saveToBuyCollected)}
                </div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="text-xs text-zinc-500">Registered Customers</div>
                <div className="font-mono text-xl font-bold text-[#111113] tabular-nums mt-1">
                  {customers.length}
                </div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="text-xs text-zinc-500">Low Stock Items (≤5)</div>
                <div className="font-mono text-xl font-bold text-red-600 tabular-nums mt-1">
                  {analytics.lowStockCount}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-[#111113]">
                  Verified Collections by Purchase Channel (₦)
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.paymentChannelChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                      <XAxis dataKey="channel" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val) => formatNaira(Number(val ?? 0))} />
                      <Bar dataKey="amount" fill="#D4AF37" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-[#111113]">
                  Available Stock Units by Category
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.categoryStockChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                      <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="stock" fill="#111113" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. BANK TRANSFER & RECEIPT VERIFICATION */}
        {activeTab === 'receipts' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['pending', 'approved', 'rejected', 'all'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setReceiptFilter(status)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    receiptFilter === status
                      ? 'bg-[#111113] text-[#D4AF37]'
                      : 'bg-white border border-zinc-200 text-zinc-700'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {filteredReceipts.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-500">
                No receipts in "{receiptFilter}" status.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReceipts.map((r) => (
                  <div
                    key={r.id}
                    className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <button
                        type="button"
                        onClick={() => setInspectReceipt(r)}
                        className="w-20 h-20 rounded-lg overflow-hidden border border-zinc-200 shrink-0 cursor-pointer"
                      >
                        <img
                          src={r.receiptImageUrl}
                          alt="Transfer receipt"
                          className="w-full h-full object-cover"
                        />
                      </button>

                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-base font-bold text-[#111113] tabular-nums">
                            {formatNaira(r.amount)}
                          </span>
                          <span className="text-zinc-400">·</span>
                          <span className="font-semibold text-[#9A7414]">
                            {r.paymentType === 'save_to_buy' ? 'Save to Buy' : 'Buy Now'}
                          </span>
                          <span className="text-zinc-400">·</span>
                          <span className="font-semibold capitalize">{r.status}</span>
                        </div>
                        <div className="font-medium text-[#111113]">
                          {r.customerName} ({r.customerEmail})
                        </div>
                        <div className="text-zinc-600">
                          Target: <strong>{r.targetLabel}</strong> · Paid to{' '}
                          <strong>{r.selectedBank}</strong> ({r.accountNumber})
                        </div>
                        <div className="font-mono text-zinc-500">
                          Ref: {r.transactionReference} · Date: {r.paymentDate}
                        </div>
                        {r.status === 'rejected' && r.rejectionReason && (
                          <div className="text-red-600 font-medium">
                            Rejection reason: {r.rejectionReason}
                          </div>
                        )}
                      </div>
                    </div>

                    {r.status === 'pending' && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={rejectionInputs[r.id] || ''}
                          onChange={(e) =>
                            setRejectionInputs((prev) => ({ ...prev, [r.id]: e.target.value }))
                          }
                          placeholder="Rejection reason (if rejecting)"
                          className="px-3 py-2 rounded-lg border border-zinc-300 text-xs w-full sm:w-52"
                        />
                        <button
                          type="button"
                          onClick={() => void handleApproveReceipt(r)}
                          className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve &amp; Credit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRejectReceipt(r)}
                          className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Receipt Lightbox Modal */}
        {inspectReceipt && (
          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#111113]">
                  Receipt Proof — {inspectReceipt.transactionReference}
                </h3>
                <button
                  type="button"
                  onClick={() => setInspectReceipt(null)}
                  className="p-2 rounded-lg hover:bg-zinc-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img
                src={inspectReceipt.receiptImageUrl}
                alt="Full receipt proof"
                className="w-full max-h-[65vh] object-contain rounded-lg bg-zinc-100"
              />
            </div>
          </div>
        )}

        {/* 3. PRODUCTS & INVENTORY MANAGEMENT */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-[#111113]">
                Catalog &amp; Inventory ({products.length} items)
              </h2>
              <button
                type="button"
                onClick={() =>
                  setEditingProduct({
                    name: '',
                    brand: '',
                    category: 'Televisions',
                    price: 0,
                    compareAtPrice: 0,
                    stock: 10,
                    sku: '',
                    imageUrl: '/images/products/tv-smart-led.jpg',
                    highlights: ['Official Manufacturer Warranty'],
                    shortDescription: '',
                    description: '',
                    warranty: '1 Year Official Warranty',
                    featured: false,
                    saveToBuyEligible: true,
                    credablyEligible: true,
                    active: true,
                  })
                }
                className="px-4 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0B0D] text-xs font-semibold hover:bg-[#E5C354] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add New Product
              </button>
            </div>

            {editingProduct && (
              <form
                onSubmit={handleSaveProduct}
                className="bg-white border-2 border-[#D4AF37] rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                  <h3 className="font-display text-lg font-bold text-[#111113]">
                    {editingProduct.id ? 'Edit Product' : 'Create Product'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingProduct(null)}
                    className="text-xs text-zinc-500 hover:text-black cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Product Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editingProduct.name || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, name: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Brand</label>
                    <input
                      type="text"
                      required
                      value={editingProduct.brand || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, brand: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Category</label>
                    <select
                      value={editingProduct.category || 'Televisions'}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          category: e.target.value as ProductCategory,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
                    >
                      {PRODUCT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Price (₦)
                    </label>
                    <input
                      type="number"
                      required
                      min={100}
                      value={editingProduct.price || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Stock Quantity
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={editingProduct.stock ?? 0}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">SKU</label>
                    <input
                      type="text"
                      required
                      value={editingProduct.sku || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, sku: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 font-mono text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Product Image URL or Cloudinary Upload
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={editingProduct.imageUrl || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                        }
                        className="flex-1 px-3 py-2 rounded-lg border border-zinc-300 text-xs font-mono"
                      />
                      <label className="px-3 py-2 rounded-lg bg-zinc-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                        <ImagePlus className="w-3.5 h-3.5 text-[#D4AF37]" />
                        {uploadingProdImg ? 'Uploading...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleProductImageUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Short Description
                    </label>
                    <input
                      type="text"
                      required
                      value={editingProduct.shortDescription || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          shortDescription: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Warranty
                    </label>
                    <input
                      type="text"
                      required
                      value={editingProduct.warranty || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, warranty: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      Full Description
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={editingProduct.description || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, description: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-5 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.featured)}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, featured: e.target.checked })
                      }
                    />
                    Featured on Homepage
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.saveToBuyEligible !== false}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          saveToBuyEligible: e.target.checked,
                        })
                      }
                    />
                    Save to Buy Eligible
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.credablyEligible !== false}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          credablyEligible: e.target.checked,
                        })
                      }
                    />
                    Credably BNPL Eligible
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.active !== false}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, active: e.target.checked })
                      }
                    />
                    Active in Storefront
                  </label>
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#111113] text-white text-xs font-semibold hover:bg-[#D4AF37] hover:text-black cursor-pointer"
                >
                  Save Product
                </button>
              </form>
            )}

            <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Product</th>
                      <th className="py-3 px-4 font-semibold">Category</th>
                      <th className="py-3 px-4 font-semibold">SKU</th>
                      <th className="py-3 px-4 font-semibold">Price</th>
                      <th className="py-3 px-4 font-semibold">Stock</th>
                      <th className="py-3 px-4 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-10 rounded overflow-hidden bg-zinc-100 shrink-0">
                              <ProductImage src={p.imageUrl} alt={p.name} />
                            </div>
                            <span className="font-semibold text-[#111113] max-w-xs truncate">
                              {p.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">{p.category}</td>
                        <td className="py-3 px-4 font-mono">{p.sku}</td>
                        <td className="py-3 px-4 font-mono font-semibold tabular-nums">
                          {formatNaira(p.price)}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          <span className={p.stock <= 5 ? 'text-red-600 font-bold' : ''}>
                            {p.stock}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              className="p-1.5 rounded border border-zinc-200 hover:bg-zinc-100 cursor-pointer"
                              aria-label={`Edit ${p.name}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteProduct(p.id)}
                              className="p-1.5 rounded border border-zinc-200 text-red-600 hover:bg-red-50 cursor-pointer"
                              aria-label={`Delete ${p.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 4. ORDERS & DELIVERY MANAGEMENT */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-500">
                No customer orders placed yet.
              </div>
            ) : (
              orders.map((o) => (
                <div
                  key={o.id}
                  className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                    <div className="text-xs space-y-0.5">
                      <div className="font-mono font-bold text-sm text-[#111113]">
                        {o.orderNumber} · {formatNaira(o.totalAmount)}
                      </div>
                      <div className="text-zinc-600">
                        {o.customerName} · {o.customerPhone} · {o.deliveryAddress}, {o.deliveryCity}
                      </div>
                      <div className="text-zinc-500">
                        Method: <strong>{o.paymentMethod}</strong> · Payment:{' '}
                        <strong>{o.paymentStatus}</strong> · Created: {formatTimestamp(o.createdAt)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <select
                        value={o.orderStatus}
                        onChange={(e) =>
                          void handleUpdateOrder(o.id, {
                            orderStatus: e.target.value as OrderStatus,
                          })
                        }
                        className="px-3 py-2 rounded-lg border border-zinc-300 bg-white"
                      >
                        {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map(
                          (st) => (
                            <option key={st} value={st}>
                              Order: {st}
                            </option>
                          )
                        )}
                      </select>

                      <select
                        value={o.deliveryStatus}
                        onChange={(e) =>
                          void handleUpdateOrder(o.id, {
                            deliveryStatus: e.target.value as DeliveryStatus,
                          })
                        }
                        className="px-3 py-2 rounded-lg border border-zinc-300 bg-white"
                      >
                        {[
                          'awaiting_payment',
                          'preparing',
                          'dispatched',
                          'in_transit',
                          'ready_for_pickup',
                          'delivered',
                        ].map((dst) => (
                          <option key={dst} value={dst}>
                            Delivery: {dst.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 5. SAVE TO BUY PLANS */}
        {activeTab === 'save_to_buy' && (
          <div className="space-y-4">
            {plans.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-500">
                No active Save to Buy plans yet.
              </div>
            ) : (
              plans.map((p) => (
                <div
                  key={p.id}
                  className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="font-mono font-bold text-sm text-[#111113]">
                      {p.planNumber} · {p.productName}
                    </div>
                    <div className="text-zinc-600">
                      Customer: {p.customerName} ({p.customerPhone}) · {p.frequency} ({p.installmentsPaid}/{p.installmentsTotal})
                    </div>
                    <div className="font-mono text-zinc-700">
                      Paid: <strong className="text-emerald-700">{formatNaira(p.amountPaid)}</strong> ·
                      Balance: <strong>{formatNaira(p.outstandingBalance)}</strong> · Status:{' '}
                      <strong className="capitalize">{p.status}</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={p.deliveryStatus}
                      onChange={(e) =>
                        void handleUpdatePlanDelivery(
                          p.id,
                          e.target.value as SaveToBuyDeliveryStatus
                        )
                      }
                      className="px-3 py-2 rounded-lg border border-zinc-300 bg-white"
                    >
                      {['locked_until_paid', 'ready_to_dispatch', 'dispatched', 'delivered'].map(
                        (st) => (
                          <option key={st} value={st}>
                            Delivery: {st.replace(/_/g, ' ')}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 6. CREDABLY BNPL & WEBHOOKS */}
        {activeTab === 'credably' && (
          <div className="space-y-6">
            <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#111113]">
                  Verified Financing Events
                </h2>
                <button
                  type="button"
                  onClick={async () => {
                    const token = await getIdToken();
                    const resp = await fetch('/api/credably/events', {
                      headers: { Authorization: `Bearer ${token || ''}` },
                    });
                    if (resp.ok) {
                      const d = (await resp.json()) as { events?: CredablyWebhookEvent[] };
                      setWebhookEvents(d.events || []);
                      showToast('Refreshed Credably webhook log.');
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-zinc-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh Webhooks
                </button>
              </div>
              {webhookEvents.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  No verified webhook notifications received at <code className="font-mono">/api/credably/webhook</code> yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {webhookEvents.map((evt, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold">{evt.credablyRef}</span> · Order{' '}
                        <span className="font-mono">{evt.orderId}</span> ·{' '}
                        <strong>{evt.status}</strong> ({formatNaira(evt.amount)})
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleReconcileCredablyWebhook(evt)}
                        className="px-3 py-1.5 rounded-lg bg-[#111113] text-[#D4AF37] text-xs font-semibold cursor-pointer"
                      >
                        Sync to Order
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#111113]">
                BNPL Applications ({credablyTxs.length})
              </h2>
              {credablyTxs.length === 0 ? (
                <p className="text-xs text-zinc-500">No Buy Now, Pay Later applications recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {credablyTxs.map((tx) => (
                    <div
                      key={tx.id}
                      className="p-3 rounded-lg border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#111113]">
                          {tx.customerName} ({tx.customerEmail}) — {formatNaira(tx.amount)} ({tx.tenureMonths}m)
                        </div>
                        <div className="font-mono text-zinc-500">
                          Order: {tx.orderId} · Ref: {tx.credablyRef || 'Pending'} · Status: {tx.status}
                        </div>
                      </div>
                      {tx.checkoutUrl && (
                        <a
                          href={tx.checkoutUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#9A7414] font-semibold"
                        >
                          Financing Provider URL <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 7. CUSTOMERS & ADMIN STAFF */}
        {activeTab === 'customers' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-zinc-100 font-display text-base font-bold text-[#111113]">
                Registered Customers ({customers.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Name</th>
                      <th className="py-3 px-4 font-semibold">Email</th>
                      <th className="py-3 px-4 font-semibold">Phone</th>
                      <th className="py-3 px-4 font-semibold">City / State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {customers.map((c) => (
                      <tr key={c.uid}>
                        <td className="py-3 px-4 font-semibold text-[#111113]">{c.fullName}</td>
                        <td className="py-3 px-4">{c.email}</td>
                        <td className="py-3 px-4 font-mono">{c.phone || '—'}</td>
                        <td className="py-3 px-4">
                          {c.city}, {c.state}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 space-y-4">
              <h2 className="font-display text-base font-bold text-[#111113]">
                Store Administrators ({admins.length})
              </h2>
              <form onSubmit={handleAddAdmin} className="space-y-3">
                <input
                  type="text"
                  required
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="Firebase User UID"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 font-mono text-xs"
                />
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="Staff Email"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs"
                />
                <input
                  type="text"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Staff Name"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-[#111113] text-white text-xs font-semibold cursor-pointer"
                >
                  Grant Admin Access
                </button>
              </form>
              <div className="space-y-2 pt-2 border-t border-zinc-100 text-xs">
                {admins.map((a) => (
                  <div key={a.uid} className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold">{a.name}</div>
                      <div className="text-zinc-500">{a.email}</div>
                    </div>
                    <span className="font-mono text-[11px] text-[#9A7414]">{a.role}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
