import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  Download,
  LayoutGrid,
  ListOrdered,
  LogOut,
  Moon,
  Pencil,
  PieChart,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import type { ThemeMode } from '../hooks/useTheme';
import {
  FF_BUCKET_META,
  formatCompactIDR,
  formatDateID,
  formatIDR,
  resolveFFMethodMeta,
} from '../data/financeConfig';
import type {
  AiSummaryRecord,
  FFBucket,
  FFBucketSplit,
  FFMethodId,
  TransactionRecord,
  TransactionType,
  UserProfile,
} from '../types/finance';
import { CashflowTrendChart, DonutBreakdownCard, buildCategoryBreakdown } from './Charts';
import { FinancialFreedomView } from './FinancialFreedomView';
import { AiSummaryView } from './AiSummaryView';
import { ExportReportsView } from './ExportReportsView';
import { TransactionModal } from './TransactionModal';
import { PWAInstallButton } from './PWAInstallButton';
import { SiteFooter } from './SiteFooter';

type ActiveTab = 'overview' | 'transactions' | 'freedom' | 'ai' | 'export';
type PeriodFilter = 'this-month' | 'last-month' | 'all';

interface DashboardProps {
  profile: UserProfile;
  transactions: TransactionRecord[];
  summaries: AiSummaryRecord[];
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSaveTransaction: (payload: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: string;
    note: string;
    date: string;
    ffBucket: FFBucket;
  }) => Promise<void>;
  onDeleteTransaction: (id: string) => Promise<void>;
  onSaveFFMethod: (methodId: FFMethodId, customSplit: FFBucketSplit) => Promise<void>;
  onSaveSummary: (summary: Omit<AiSummaryRecord, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  onDeleteSummary: (id: string) => Promise<void>;
}

export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  transactions,
  summaries,
  theme,
  onToggleTheme,
  onSaveTransaction,
  onDeleteTransaction,
  onSaveFFMethod,
  onSaveSummary,
  onDeleteSummary,
}) => {
  const location = useLocation();
  const [period, setPeriod] = useState<PeriodFilter>('this-month');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionRecord | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const activeTab: ActiveTab = useMemo(() => {
    switch (location.pathname) {
      case '/transaksi':
        return 'transactions';
      case '/financial-freedom':
        return 'freedom';
      case '/analisa-ai':
        return 'ai';
      case '/unduh-laporan':
        return 'export';
      case '/home':
      default:
        return 'overview';
    }
  }, [location.pathname]);

  useEffect(() => {
    const titleMap: Record<ActiveTab, string> = {
      overview: 'Ringkasan — diglet.id',
      transactions: 'Transaksi — diglet.id',
      freedom: 'Financial Freedom — diglet.id',
      ai: 'Analisa AI — diglet.id',
      export: 'Unduh Laporan — diglet.id',
    };
    document.title = titleMap[activeTab];
    setAccountMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  // Transaction tab filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const now = new Date();
  const thisMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthPrefix = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;

  const periodLabel = useMemo(() => {
    if (period === 'this-month') {
      return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(now);
    }
    if (period === 'last-month') {
      return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
        lastMonthDate
      );
    }
    return 'Semua Waktu';
  }, [period]);

  const periodTransactions = useMemo(() => {
    if (period === 'this-month') {
      return transactions.filter((t) => t.date.startsWith(thisMonthPrefix));
    }
    if (period === 'last-month') {
      return transactions.filter((t) => t.date.startsWith(lastMonthPrefix));
    }
    return transactions;
  }, [transactions, period, thisMonthPrefix, lastMonthPrefix]);

  const metrics = useMemo(() => {
    let income = 0;
    let expense = 0;
    let futureAllocation = 0;

    for (const tx of periodTransactions) {
      if (tx.type === 'income') {
        income += tx.amount;
      } else {
        expense += tx.amount;
        if (tx.ffBucket === 'invest' || tx.ffBucket === 'emergency' || tx.ffBucket === 'charity') {
          futureAllocation += tx.amount;
        }
      }
    }

    return {
      income,
      expense,
      balance: income - expense,
      futureAllocation,
    };
  }, [periodTransactions]);

  const incomeBreakdown = useMemo(
    () => buildCategoryBreakdown(periodTransactions, 'income'),
    [periodTransactions]
  );

  const expenseBreakdown = useMemo(
    () => buildCategoryBreakdown(periodTransactions, 'expense'),
    [periodTransactions]
  );

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const tx of periodTransactions) {
      set.add(tx.category);
    }
    return Array.from(set).sort();
  }, [periodTransactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodTransactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (
        q &&
        !tx.note.toLowerCase().includes(q) &&
        !tx.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [periodTransactions, searchQuery, typeFilter, categoryFilter]);

  const activeFFMethod = resolveFFMethodMeta(profile.ffMethodId);

  const openNewTransaction = () => {
    setEditingTx(null);
    setModalOpen(true);
  };

  const openEditTransaction = (tx: TransactionRecord) => {
    setEditingTx(tx);
    setModalOpen(true);
  };

  const navItems: Array<{
    id: ActiveTab;
    path: string;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'overview',
      path: '/home',
      label: 'Ringkasan',
      mobileLabel: 'Ringkasan',
      icon: <LayoutGrid className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: 'transactions',
      path: '/transaksi',
      label: 'Transaksi',
      mobileLabel: 'Transaksi',
      icon: <ListOrdered className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: 'freedom',
      path: '/financial-freedom',
      label: 'Financial Freedom',
      mobileLabel: 'Freedom',
      icon: <PieChart className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: 'ai',
      path: '/analisa-ai',
      label: 'Analisa AI',
      mobileLabel: 'Analisa AI',
      icon: <Sparkles className="h-5 w-5" aria-hidden="true" />,
    },
    {
      id: 'export',
      path: '/unduh-laporan',
      label: 'Unduh Laporan',
      mobileLabel: 'Unduh',
      icon: <Download className="h-5 w-5" aria-hidden="true" />,
    },
  ];

  const isDark = theme === 'dark';

  return (
    <div className="sky-canvas min-h-screen pb-24 md:pb-12 transition-colors">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-sky-100 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 md:h-16">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/home"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src="/icon.svg"
              alt="Logo diglet.id"
              className="h-8 w-8 rounded-lg shadow-xs"
              referrerPolicy="no-referrer"
            />
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              diglet.id
            </span>
          </Link>

          {/* Zone 2: Desktop Single-Line Navigation */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  className={`border-b-2 py-5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-sky-500 text-sky-700 dark:border-sky-400 dark:text-sky-300'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Theme Toggle + Account Menu */}
          <div className="relative flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openNewTransaction}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-sky-600 whitespace-nowrap shrink-0 cursor-pointer sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Catat</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              aria-pressed={isDark}
              title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sky-100 bg-sky-50/70 text-slate-700 transition-colors hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700 shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={() => setAccountMenuOpen((o) => !o)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-sky-100 bg-sky-50/70 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-sky-100/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              aria-expanded={accountMenuOpen}
              aria-label="Menu akun"
            >
              <span className="max-w-19.5 truncate sm:max-w-27.5">{profile.username}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            </button>

            {accountMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setAccountMenuOpen(false)}
                />
                <div className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-sky-100 bg-white p-4 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {profile.username}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                    {profile.email}
                  </p>

                  <div className="mt-3 border-t border-sky-100 pt-3 flex flex-col gap-2 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={onToggleTheme}
                      className="flex min-h-10 w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-sky-50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        {isDark ? (
                          <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                        ) : (
                          <Moon className="h-4 w-4 text-sky-600" aria-hidden="true" />
                        )}
                        <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                        {isDark ? 'Gelap' : 'Terang'}
                      </span>
                    </button>

                    <PWAInstallButton />

                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        void signOut(auth);
                      }}
                      className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>Keluar Akun</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Workspace Toolbar: Greeting + Period Filter */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Halo, {profile.username}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{periodLabel}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Skema {activeFFMethod.shortRatio}</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{periodTransactions.length} catatan</span>
            </p>
          </div>

          {activeTab !== 'export' && (
            <div className="inline-flex items-center gap-1 rounded-xl border border-sky-100 bg-white p-1 self-start shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              {(
                [
                  { id: 'this-month', label: 'Bulan Ini' },
                  { id: 'last-month', label: 'Bulan Lalu' },
                  { id: 'all', label: 'Semua' },
                ] as Array<{ id: PeriodFilter; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPeriod(opt.id)}
                  className={`min-h-9 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    period === opt.id
                      ? 'bg-sky-500 text-white'
                      : 'text-slate-600 hover:bg-sky-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* 4-Column KPI Strip */}
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl sky-hero-gradient p-5 text-white shadow-sm">
                <p className="text-xs font-medium text-sky-100">Saldo Bersih Periode</p>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                  {formatIDR(metrics.balance)}
                </p>
                <p className="mt-2 text-xs text-sky-100">
                  {metrics.balance >= 0 ? 'Arus kas positif dan terjaga' : 'Pengeluaran melebihi pemasukan'}
                </p>
              </div>

              <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Total Pemasukan
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatIDR(metrics.income)}
                </p>
                <p className="mt-2 text-xs text-sky-700 dark:text-sky-300 font-medium">
                  {incomeBreakdown.items[0]
                    ? `Terbesar: ${incomeBreakdown.items[0].category} (${incomeBreakdown.items[0].percent.toFixed(0)}%)`
                    : 'Belum ada pemasukan'}
                </p>
              </div>

              <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Total Pengeluaran
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatIDR(metrics.expense)}
                </p>
                <p className="mt-2 text-xs text-amber-700 dark:text-amber-400 font-medium">
                  {expenseBreakdown.items[0]
                    ? `Terbesar: ${expenseBreakdown.items[0].category} (${expenseBreakdown.items[0].percent.toFixed(0)}%)`
                    : 'Belum ada pengeluaran'}
                </p>
              </div>

              <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Alokasi Masa Depan & Berbagi
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatIDR(metrics.futureAllocation)}
                </p>
                <Link
                  to="/financial-freedom"
                  className="mt-2 inline-block text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
                >
                  Atur metode Financial Freedom →
                </Link>
              </div>
            </section>

            {/* Dual Percentage Donut Charts */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <DonutBreakdownCard
                title="Persentase Pengeluaran Terbesar"
                subtitle="Proporsi pengeluaran berdasarkan jenis kebutuhan"
                emptyLabel="Belum ada pengeluaran tercatat pada periode ini."
                total={expenseBreakdown.total}
                items={expenseBreakdown.items}
              />
              <DonutBreakdownCard
                title="Sumber Pemasukan Terbesar"
                subtitle="Kontribusi sumber pemasukan terhadap total dana masuk"
                emptyLabel="Belum ada pemasukan tercatat pada periode ini."
                total={incomeBreakdown.total}
                items={incomeBreakdown.items}
              />
            </div>

            {/* Cashflow Trend + Recent Transactions Split */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <CashflowTrendChart transactions={periodTransactions} />
              </div>

              <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:col-span-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    Catatan Terbaru
                  </h3>
                  <Link
                    to="/transaksi"
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
                  >
                    Lihat semua
                  </Link>
                </div>

                {periodTransactions.length === 0 ? (
                  <div className="mt-5 rounded-xl border border-dashed border-sky-200 bg-sky-50/40 p-6 text-center dark:border-slate-700 dark:bg-slate-800/40">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Dompet masih kosong di periode ini.
                    </p>
                    <button
                      type="button"
                      onClick={openNewTransaction}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-600 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Catat Transaksi Pertama</span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 divide-y divide-sky-100 dark:divide-slate-800">
                    {periodTransactions.slice(0, 5).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              tx.type === 'income'
                                ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300'
                                : 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                            }`}
                          >
                            {tx.type === 'income' ? (
                              <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {tx.note}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {tx.category} · {formatDateID(tx.date)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                            tx.type === 'income'
                              ? 'text-sky-700 dark:text-sky-300'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatCompactIDR(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: TRANSACTIONS LEDGER */}
        {activeTab === 'transactions' && (
          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Daftar Pemasukan & Pengeluaran
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Menampilkan {filteredTransactions.length} dari {periodTransactions.length} catatan
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:w-56 sm:flex-none">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari catatan (wifi, makan...)"
                    className="min-h-10 w-full rounded-xl border border-slate-200 bg-sky-50/30 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500 dark:focus:bg-slate-800"
                  />
                </div>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
                  aria-label="Filter tipe transaksi"
                  className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-sky-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-sky-500"
                >
                  <option value="all">Semua Tipe</option>
                  <option value="income">Pemasukan</option>
                  <option value="expense">Pengeluaran</option>
                </select>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter kategori"
                  className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-sky-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-sky-500"
                >
                  <option value="all">Semua Kategori</option>
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <Link
                  to="/unduh-laporan"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unduh Laporan</span>
                </Link>
              </div>
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-sky-200 bg-sky-50/40 p-10 text-center dark:border-slate-700 dark:bg-slate-800/40">
                <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                  Belum ada catatan yang cocok
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Tambahkan catatan pemasukan atau pengeluaran baru atau ubah kata kunci pencarianmu.
                </p>
                <button
                  type="button"
                  onClick={openNewTransaction}
                  className="mt-4 inline-flex min-h-10.5 items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-600 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Catatan</span>
                </button>
              </div>
            ) : (
              <div className="mt-5 divide-y divide-sky-100 dark:divide-slate-800">
                {filteredTransactions.map((tx) => {
                  const bucketLabel =
                    tx.type === 'expense' && tx.ffBucket !== 'income'
                      ? FF_BUCKET_META[tx.ffBucket]?.label
                      : 'Pemasukan';
                  return (
                    <div
                      key={tx.id}
                      className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            tx.type === 'income'
                              ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300'
                              : 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                          }`}
                        >
                          {tx.type === 'income' ? (
                            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {tx.note}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            <span>{tx.category}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{formatDateID(tx.date)}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{bucketLabel}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${
                            tx.type === 'income'
                              ? 'text-sky-700 dark:text-sky-300'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatIDR(tx.amount)}
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditTransaction(tx)}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-sky-50 hover:text-sky-700 dark:hover:bg-slate-800 dark:hover:text-sky-300 cursor-pointer"
                            aria-label={`Ubah ${tx.note}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteTransaction(tx.id)}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 cursor-pointer"
                            aria-label={`Hapus ${tx.note}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: FINANCIAL FREEDOM */}
        {activeTab === 'freedom' && (
          <FinancialFreedomView
            profile={profile}
            transactions={periodTransactions}
            periodIncome={metrics.income}
            periodLabel={periodLabel}
            onSaveMethod={onSaveFFMethod}
          />
        )}

        {/* TAB 4: AI SUMMARY */}
        {activeTab === 'ai' && (
          <AiSummaryView
            profile={profile}
            transactions={periodTransactions}
            summaries={summaries}
            periodLabel={periodLabel}
            totalIncome={metrics.income}
            totalExpense={metrics.expense}
            onSaveSummary={onSaveSummary}
            onDeleteSummary={onDeleteSummary}
          />
        )}

        {/* TAB 5: EXPORT REPORTS */}
        {activeTab === 'export' && (
          <ExportReportsView
            profile={profile}
            transactions={transactions}
            summaries={summaries}
            onSaveSummary={onSaveSummary}
          />
        )}
      </main>

      <SiteFooter compact />

      {/* Mobile Fixed Bottom Navigation (Ergonomic Thumb Zone <= 64px) */}
      <nav
        aria-label="Navigasi seluler"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-sky-100 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden pb-safe"
      >
        <div className="grid h-15 grid-cols-5 items-center">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <Link
                key={item.id}
                to={item.path}
                className={`flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.icon}
                <span>{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        isOpen={modalOpen}
        editingTx={editingTx}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={onSaveTransaction}
      />
    </div>
  );
};
