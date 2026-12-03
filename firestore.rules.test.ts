/**
 * Security Rule Verification Suite for Plugpoints and Accessories Ltd
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 * Run with Firebase Emulator Suite (`@firebase/rules-unit-testing`).
 */
export const DIRTY_DOZEN_CASES = [
  { name: '01_self_admin_creation', path: 'admins/attackerUid', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '02_shadow_field_injection', path: 'users/customerUid', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '03_unverified_email_write', path: 'orders/ord_1', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '04_order_identity_spoofing', path: 'orders/ord_2', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '05_self_approved_order', path: 'orders/ord_3', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '06_self_credited_save_to_buy', path: 'saveToBuyPlans/plan_1', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '07_customer_approves_receipt', path: 'receipts/rec_1', op: 'update', expected: 'PERMISSION_DENIED' },
  { name: '08_orphan_receipt_injection', path: 'receipts/rec_2', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '09_cross_tenant_pii_read', path: 'users/otherUid', op: 'get', expected: 'PERMISSION_DENIED' },
  { name: '10_oversized_path_id', path: `orders/${'a'.repeat(200)}`, op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '11_timestamp_spoofing', path: 'receipts/rec_3', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '12_terminal_state_mutation', path: 'orders/ord_delivered', op: 'update', expected: 'PERMISSION_DENIED' }
] as const;
