export const BUSINESS_INFO = {
  name: 'Plugpoints and Accessories Ltd',
  shortName: 'Plugpoints',
  address: '19 Allen Avenue, Ikeja, Lagos, Nigeria.',
  phone: '07063833861',
  email: 'Plugpointsandaccessories@gmail.com',
  logoUrl: '/assets/aistudio/IMG-20261203-WA0012_45595e29.jpg',
  lagosDeliveryFee: 7500,
  interstateDeliveryFee: 18500,
} as const;

export const BANK_ACCOUNTS = [
  {
    id: 'moniepoint',
    label: 'Account 1',
    accountName: 'Plugpoints And Accessories Ltd',
    accountNumber: '5123079161',
    bankName: 'Moniepoint MFB' as const,
  },
  {
    id: 'globus',
    label: 'Account 2',
    accountName: 'Plugpoints And Accessories Ltd',
    accountNumber: '1000507236',
    bankName: 'Globus Bank' as const,
  },
] as const;

export type BankName = 'Moniepoint MFB' | 'Globus Bank';

export const PRODUCT_CATEGORIES = [
  'Televisions',
  'Refrigerators',
  'Fans',
  'Blenders',
  'Washing Machines',
  'Air Conditioners',
  'Stabilizers',
  'Kitchen Appliances',
  'Electronics & Accessories',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category: ProductCategory;
  price: number;
  compareAtPrice?: number;
  stock: number;
  sku: string;
  imageUrl: string;
  highlights: string[];
  shortDescription: string;
  description: string;
  warranty: string;
  featured: boolean;
  saveToBuyEligible: boolean;
  credablyEligible: boolean;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomerProfile {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminUser {
  uid: string;
  email: string;
  name: string;
  role: 'super_admin' | 'manager';
  addedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItemSummary {
  productId: string;
  name: string;
  sku: string;
  imageUrl: string;
  price: number;
  quantity: number;
}

export type DeliveryMethod = 'lagos_dispatch' | 'interstate_shipping' | 'ikeja_pickup';
export type PaymentMethod = 'buy_now' | 'credably';
export type OrderPaymentStatus =
  | 'awaiting_verification'
  | 'verified'
  | 'rejected'
  | 'credably_initiated'
  | 'credably_approved'
  | 'credably_declined'
  | 'cancelled';

export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type DeliveryStatus =
  | 'awaiting_payment'
  | 'preparing'
  | 'dispatched'
  | 'in_transit'
  | 'ready_for_pickup'
  | 'delivered';

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryState: string;
  deliveryMethod: DeliveryMethod;
  itemsSummary: OrderItemSummary[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: OrderPaymentStatus;
  orderStatus: OrderStatus;
  deliveryStatus: DeliveryStatus;
  selectedBank?: BankName;
  latestReceiptId?: string;
  credablyRef?: string;
  credablyStatus?: string;
  checkoutUrl?: string;
  trackingNote?: string;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type InstallmentFrequency = 'daily' | 'weekly' | 'monthly';
export type SaveToBuyStatus = 'awaiting_deposit' | 'active' | 'completed' | 'overdue' | 'cancelled';
export type SaveToBuyDeliveryStatus =
  | 'locked_until_paid'
  | 'ready_to_dispatch'
  | 'dispatched'
  | 'delivered';

export interface SaveToBuyPlan {
  id: string;
  planNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  totalAmount: number;
  initialDeposit: number;
  installmentAmount: number;
  frequency: InstallmentFrequency;
  installmentsTotal: number;
  installmentsPaid: number;
  amountPaid: number;
  pendingAmount: number;
  outstandingBalance: number;
  nextDueDate: string;
  status: SaveToBuyStatus;
  deliveryStatus: SaveToBuyDeliveryStatus;
  deliveryAddress: string;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ReceiptStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentReceipt {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  paymentType: 'buy_now' | 'save_to_buy';
  targetId: string;
  targetLabel: string;
  productId?: string;
  productName?: string;
  installmentNumber?: number;
  amount: number;
  selectedBank: BankName;
  accountNumber: '5123079161' | '1000507236';
  transactionReference: string;
  paymentDate: string;
  receiptImageUrl: string;
  status: ReceiptStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CredablyTransaction {
  id: string;
  orderId: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  tenureMonths: number;
  credablyRef?: string;
  checkoutUrl?: string;
  status: 'initiated' | 'pending' | 'approved' | 'declined' | 'settled' | 'failed';
  downPaymentRequired: boolean;
  webhookVerified: boolean;
  statusMessage?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function formatNaira(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₦${safe.toLocaleString('en-NG')}`;
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  if (typeof ts === 'string') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? ts : d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return '—';
}
