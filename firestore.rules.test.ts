/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Payloads)
 * Intended for verification against Firestore Emulator (@firebase/rules-unit-testing)
 * or structural validation of diglet.id invariants.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    id: 'DD-01-unauthenticated-read-write',
    description: 'Unauthenticated client attempts to read/write /users/userA/transactions/tx1',
    auth: null,
    path: '/users/userA/transactions/tx1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02-cross-user-read',
    description: 'User B attempts to list /users/userA/transactions',
    auth: { uid: 'userB' },
    path: '/users/userA/transactions',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03-cross-user-write',
    description: 'User B attempts to create transaction under /users/userA/transactions/tx1',
    auth: { uid: 'userB' },
    path: '/users/userA/transactions/tx1',
    payload: { userId: 'userB', type: 'expense', amount: 10000, category: 'Makan & Minum', note: 'test', date: '2026-11-26', ffBucket: 'needs' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04-identity-spoofing',
    description: 'User A attempts to create transaction with userId: userB',
    auth: { uid: 'userA' },
    path: '/users/userA/transactions/tx1',
    payload: { userId: 'userB', type: 'expense', amount: 10000, category: 'Makan & Minum', note: 'spoof', date: '2026-11-26', ffBucket: 'needs' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05-ghost-field-injection',
    description: 'User A injects shadow field isAdmin: true into profile',
    auth: { uid: 'userA' },
    path: '/users/userA',
    payload: { uid: 'userA', username: 'Ash', email: 'ash@diglet.id', authProvider: 'google', ffMethodId: '70-10-10-10', customNeedsPct: 70, customWantsPct: 0, customCharityPct: 10, customInvestPct: 10, customEmergencyPct: 10, isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06-negative-amount',
    description: 'User A attempts to log negative expense amount',
    auth: { uid: 'userA' },
    path: '/users/userA/transactions/tx1',
    payload: { userId: 'userA', type: 'expense', amount: -50000, category: 'Makan & Minum', note: 'negative', date: '2026-11-26', ffBucket: 'needs' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07-oversized-note-or-bad-id',
    description: 'User A attempts oversized note (>200 chars) or invalid doc ID',
    auth: { uid: 'userA' },
    path: '/users/userA/transactions/bad.id!',
    payload: { userId: 'userA', type: 'expense', amount: 5000, category: 'Makan & Minum', note: 'x'.repeat(250), date: '2026-11-26', ffBucket: 'needs' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08-forged-timestamp',
    description: 'User A supplies client-side forged createdAt timestamp != request.time',
    auth: { uid: 'userA' },
    path: '/users/userA/transactions/tx1',
    payload: { userId: 'userA', type: 'expense', amount: 5000, category: 'Makan & Minum', note: 'forged', date: '2026-11-26', ffBucket: 'needs', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09-immutable-field-tamper',
    description: 'User A tries to change authProvider or createdAt on profile update',
    auth: { uid: 'userA' },
    path: '/users/userA',
    payload: { authProvider: 'password' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10-invalid-ff-percentage-sum',
    description: 'User A sets custom Financial Freedom split summing to 150%',
    auth: { uid: 'userA' },
    path: '/users/userA',
    payload: { ffMethodId: 'custom', customNeedsPct: 70, customWantsPct: 30, customCharityPct: 20, customInvestPct: 20, customEmergencyPct: 10 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11-invalid-enum-type',
    description: 'User A supplies unsupported transaction type or ffBucket',
    auth: { uid: 'userA' },
    path: '/users/userA/transactions/tx1',
    payload: { userId: 'userA', type: 'transfer', amount: 15000, category: 'Lainnya', note: 'enum bypass', date: '2026-11-26', ffBucket: 'crypto' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12-pii-list-scraping',
    description: 'Authenticated user attempts blanket list on /users collection',
    auth: { uid: 'userA' },
    path: '/users',
    expected: 'PERMISSION_DENIED',
  },
];
