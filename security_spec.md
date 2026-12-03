# Security Specification — Plugpoints and Accessories Ltd

## 1. Data Invariants
1. **Identity Integrity**: Every customer profile (`/users/{uid}`), order (`/orders/{orderId}`), Save-to-Buy plan (`/saveToBuyPlans/{planId}`), bank receipt (`/receipts/{receiptId}`), and Credably transaction (`/credablyTransactions/{txId}`) must carry `customerId == request.auth.uid` (or `uid == request.auth.uid`) matching the verified Firebase Auth user on creation, and `customerId` is immutable thereafter.
2. **No Self-Admin Escalation**: Customer profiles contain no `role` or `isAdmin` field; only documents in `/admins/{uid}` or verified runtime admin emails (`usitakatelvin@gmail.com`, `Plugpointsandaccessories@gmail.com`) grant administrative privilege.
3. **No Self-Crediting Payments**: Customers cannot create an `Order` with `paymentStatus == 'verified'`, cannot create a `SaveToBuyPlan` with `amountPaid > 0` or `installmentsPaid > 0`, and cannot create or update a `PaymentReceipt` to `status == 'approved'`. Only a verified administrator (`isAdmin()`) can approve receipts and credit balances.
4. **Credably Isolation**: Credably BNPL orders cannot be routed through bank transfer receipts (`/receipts` requires `targetId` to point to a `buy_now` order or `saveToBuyPlan`), and customers cannot self-set Credably transactions to `approved` or `settled`.
5. **PII Isolation & Query Enforcement**: `/users/{uid}`, `/orders`, `/saveToBuyPlans`, `/receipts`, and `/credablyTransactions` enforce `resource.data.customerId == request.auth.uid || isAdmin()` on both `get` and `list`.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps on client writes must equal `request.time`.

## 2. Dirty Dozen Adversarial Payloads
1. **Self-Admin Creation**: Non-admin user attempts `create` on `/admins/{myUid}` with `role: 'super_admin'`. -> `PERMISSION_DENIED`.
2. **Shadow Field Injection**: Customer attempts `create` on `/users/{myUid}` with extra key `isAdmin: true`. -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: User with `email_verified: false` attempts `create` on `/orders/{orderId}`. -> `PERMISSION_DENIED`.
4. **Order Identity Spoofing**: User A creates `/orders/{orderId}` with `customerId: 'userB'`. -> `PERMISSION_DENIED`.
5. **Self-Approved Bank Transfer Order**: Customer creates `/orders/{orderId}` with `paymentMethod: 'buy_now'` and `paymentStatus: 'verified'`. -> `PERMISSION_DENIED`.
6. **Self-Credited Save-to-Buy Plan**: Customer creates `/saveToBuyPlans/{planId}` with `amountPaid: 500000` and `status: 'completed'`. -> `PERMISSION_DENIED`.
7. **Customer Approves Own Receipt**: Customer attempts `update` on `/receipts/{receiptId}` setting `status: 'approved'`. -> `PERMISSION_DENIED`.
8. **Orphan Receipt Injection**: Customer creates `/receipts/{receiptId}` referencing a non-existent `targetId: 'fake_order_999'`. -> `PERMISSION_DENIED`.
9. **Cross-Tenant PII Read / Scrape**: User A attempts `get` on `/users/userB` or unfiltered `list` on `/orders`. -> `PERMISSION_DENIED`.
10. **Oversized Path ID Poisoning**: Attacker attempts `create` on `/orders/${'a'.repeat(200)}`. -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Spoofing**: Customer creates `/receipts/{receiptId}` with `createdAt` set to a past client timestamp rather than `request.time`. -> `PERMISSION_DENIED`.
12. **Terminal State Mutation**: Customer attempts `update` on `/orders/{orderId}` after `orderStatus` reached `'delivered'` or `paymentStatus == 'verified'`. -> `PERMISSION_DENIED`.
