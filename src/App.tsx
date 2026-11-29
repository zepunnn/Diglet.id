import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { useTheme } from './hooks/useTheme';
import { AuthScreen } from './components/AuthScreen';
import { Dashboard } from './components/Dashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/PWAInstallButton';
import type {
  AiSummaryRecord,
  FFBucket,
  FFBucketSplit,
  FFMethodId,
  TransactionRecord,
  TransactionType,
  UserProfile,
} from './types/finance';

function DigletAppContent() {
  const { theme, toggleTheme } = useTheme();
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [summaries, setSummaries] = useState<AiSummaryRecord[]>([]);
  const [profileLoading, setProfileLoading] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(null);
        setTransactions([]);
        setSummaries([]);
      }
    });
    return () => unsub();
  }, []);

  // Ensure user profile exists and attach real-time listeners once authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const uid = firebaseUser.uid;
    const userDocRef = doc(db, 'users', uid);
    let active = true;

    const ensureProfile = async () => {
      setProfileLoading(true);
      try {
        const snap = await getDoc(userDocRef);
        if (!snap.exists()) {
          const isGoogle = firebaseUser.providerData.some((p) => p.providerId === 'google.com');
          const rawName =
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            'DigletUser';
          const cleanUsername = rawName.trim().slice(0, 40);
          const safeUsername = cleanUsername.length >= 2 ? cleanUsername : 'DigletUser';
          const safeEmail = (firebaseUser.email || `${uid}@diglet.local`).slice(0, 120);

          await setDoc(userDocRef, {
            uid,
            username: safeUsername,
            email: safeEmail,
            authProvider: isGoogle ? 'google' : 'password',
            ffMethodId: '70-10-10-10',
            customNeedsPct: 70,
            customWantsPct: 0,
            customCharityPct: 10,
            customInvestPct: 10,
            customEmergencyPct: 10,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        if (active) {
          try {
            handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
          } catch (wrapped) {
            setFatalError(wrapped as Error);
          }
        }
      } finally {
        if (active) setProfileLoading(false);
      }
    };

    void ensureProfile();

    const unsubProfile = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    );

    const txColPath = `users/${uid}/transactions`;
    const txQuery = query(collection(db, txColPath), where('userId', '==', uid));
    const unsubTx = onSnapshot(
      txQuery,
      (snapshot) => {
        const list: TransactionRecord[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TransactionRecord, 'id'>),
        }));
        list.sort((a, b) => {
          const dateDiff = b.date.localeCompare(a.date);
          if (dateDiff !== 0) return dateDiff;
          const aSec = (a.createdAt as Timestamp | undefined)?.seconds || 0;
          const bSec = (b.createdAt as Timestamp | undefined)?.seconds || 0;
          return bSec - aSec;
        });
        setTransactions(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, txColPath);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    );

    const sumColPath = `users/${uid}/aiSummaries`;
    const sumQuery = query(collection(db, sumColPath), where('userId', '==', uid));
    const unsubSum = onSnapshot(
      sumQuery,
      (snapshot) => {
        const list: AiSummaryRecord[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AiSummaryRecord, 'id'>),
        }));
        list.sort((a, b) => {
          const aSec = (a.createdAt as Timestamp | undefined)?.seconds || 0;
          const bSec = (b.createdAt as Timestamp | undefined)?.seconds || 0;
          return bSec - aSec;
        });
        setSummaries(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, sumColPath);
        } catch (wrapped) {
          setFatalError(wrapped as Error);
        }
      }
    );

    return () => {
      active = false;
      unsubProfile();
      unsubTx();
      unsubSum();
    };
  }, [authReady, firebaseUser]);

  const handleSaveTransaction = async (payload: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: string;
    note: string;
    date: string;
    ffBucket: FFBucket;
  }) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const basePath = `users/${uid}/transactions`;

    if (payload.id) {
      const ref = doc(db, basePath, payload.id);
      try {
        await updateDoc(ref, {
          type: payload.type,
          amount: payload.amount,
          category: payload.category,
          note: payload.note,
          date: payload.date,
          ffBucket: payload.ffBucket,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `${basePath}/${payload.id}`);
      }
    } else {
      try {
        await addDoc(collection(db, basePath), {
          userId: uid,
          type: payload.type,
          amount: payload.amount,
          category: payload.category,
          note: payload.note,
          date: payload.date,
          ffBucket: payload.ffBucket,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, basePath);
      }
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!firebaseUser) return;
    const path = `users/${firebaseUser.uid}/transactions/${id}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleSaveFFMethod = async (methodId: FFMethodId, customSplit: FFBucketSplit) => {
    if (!firebaseUser) return;
    const path = `users/${firebaseUser.uid}`;
    try {
      await updateDoc(doc(db, path), {
        ffMethodId: methodId,
        customNeedsPct: customSplit.needs,
        customWantsPct: customSplit.wants,
        customCharityPct: customSplit.charity,
        customInvestPct: customSplit.invest,
        customEmergencyPct: customSplit.emergency,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSaveSummary = async (
    summary: Omit<AiSummaryRecord, 'id' | 'userId' | 'createdAt'>
  ) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const basePath = `users/${uid}/aiSummaries`;
    try {
      await addDoc(collection(db, basePath), {
        userId: uid,
        periodLabel: summary.periodLabel,
        headline: summary.headline,
        summaryText: summary.summaryText,
        topInsight: summary.topInsight,
        ffAdvice: summary.ffAdvice,
        savingTip: summary.savingTip,
        futureRoadmap: summary.futureRoadmap || summary.savingTip,
        totalIncome: summary.totalIncome,
        totalExpense: summary.totalExpense,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, basePath);
    }
  };

  const handleDeleteSummary = async (id: string) => {
    if (!firebaseUser) return;
    const path = `users/${firebaseUser.uid}/aiSummaries/${id}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const isAuthenticated = Boolean(firebaseUser && profile);

  if (!authReady || (firebaseUser && (profileLoading || !profile))) {
    return (
      <div className="sky-canvas flex min-h-screen items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <img
            src="/icon.svg"
            alt="diglet.id"
            className="h-12 w-12 rounded-2xl shadow-sm"
            referrerPolicy="no-referrer"
          />
          <p className="font-display text-sm font-semibold text-sky-900 dark:text-sky-200">
            Menyiapkan dompet digitalmu...
          </p>
        </div>
      </div>
    );
  }

  const protectedDashboardElement =
    isAuthenticated && profile ? (
      <Dashboard
        profile={profile}
        transactions={transactions}
        summaries={summaries}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSaveTransaction={handleSaveTransaction}
        onDeleteTransaction={handleDeleteTransaction}
        onSaveFFMethod={handleSaveFFMethod}
        onSaveSummary={handleSaveSummary}
        onDeleteSummary={handleDeleteSummary}
      />
    ) : (
      <Navigate to="/" replace />
    );

  return (
    <>
      <Routes>
        <Route
          path="/"
          element={isAuthenticated ? <Navigate to="/home" replace /> : <AuthScreen />}
        />
        <Route path="/home" element={protectedDashboardElement} />
        <Route path="/transaksi" element={protectedDashboardElement} />
        <Route path="/financial-freedom" element={protectedDashboardElement} />
        <Route path="/analisa-ai" element={protectedDashboardElement} />
        <Route path="/unduh-laporan" element={protectedDashboardElement} />
        <Route
          path="*"
          element={<Navigate to={isAuthenticated ? '/home' : '/'} replace />}
        />
      </Routes>
      <OfflineIndicator />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <DigletAppContent />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
