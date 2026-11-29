# Security Specification — diglet.id

## 1. Data Invariants
1. **Strict Owner Isolation**: Every user profile (`/users/{userId}`), transaction (`/users/{userId}/transactions/{transactionId}`), and AI summary (`/users/{userId}/aiSummaries/{summaryId}`) is strictly private to `request.auth.uid == userId`.
2. **Master Gate**: Subcollections (`transactions`, `aiSummaries`) verify parent `/users/{userId}` existence on single-doc create/update/delete, and `allow list` validates `resource.data.userId == request.auth.uid` directly without `get()` lookups.
3. **Zero Ghost Fields**: All documents enforce exact `keys().hasAll(...) && keys().hasOnly(...)` on `create` and `affectedKeys().hasOnly(...)` on `update`.
4. **Immutable Ownership & Creation Timestamps**: `uid`, `userId`, `authProvider`, and `createdAt` cannot be modified after creation.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.
6. **Financial Freedom Percentage Sum Integrity**: Custom Financial Freedom buckets (`customNeedsPct + customWantsPct + customCharityPct + customInvestPct + customEmergencyPct`) must each be `[0, 100]` and sum to `100`.
7. **PII Isolation**: Email addresses live only in `/users/{userId}`, readable solely by `isOwner(userId)` (`allow list` on `/users` is denied).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading or writing `/users/userA/transactions/tx1` with `auth == null`.
2. **Cross-User Read**: User B (`uid: "userB"`) calling `get` or `list` on `/users/userA/transactions`.
3. **Cross-User Write**: User B writing to `/users/userA/transactions/tx1` even if `userId: "userB"` is injected.
4. **Identity Spoofing on Create**: User A creating `/users/userA/transactions/tx1` with `userId: "userB"`.
5. **Shadow / Ghost Field Injection**: User A creating a profile or transaction with an extra field `{ isAdmin: true }` or `{ role: "superuser" }`.
6. **Negative or Zero Monetary Amount**: User A creating a transaction with `amount: -50000` or `amount: 0` or `amount: "10000"`.
7. **Resource Exhaustion (1MB Note / Oversized ID)**: User A creating a transaction with a 150-char document ID or 500-char `note` (> 200 maxLength) or invalid regex ID `../admin`.
8. **Client-Forged Timestamp**: User A creating or updating a document with a backdated `createdAt` or `updatedAt` != `request.time`.
9. **Immutable Field Tampering**: User A updating `createdAt`, `uid`, or `authProvider` on `/users/userA`, or `userId` on a transaction.
10. **Invalid Financial Freedom Split**: User A updating `ffMethodId: "custom"` with percentages summing to 150 instead of 100.
11. **Invalid Enum Value**: User A creating a transaction with `type: "transfer"` or `ffBucket: "crypto"`.
12. **PII Directory Scraping**: Any authenticated user calling `list` on `/users` collection to enumerate user emails.
