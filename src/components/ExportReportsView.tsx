import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  FF_BUCKET_META,
  formatCompactIDR,
  formatDateID,
  formatIDR,
  formatMonthLabelID,
  resolveFFMethodMeta,
  resolveFFSplit,
} from '../data/financeConfig';
import { buildCategoryBreakdown } from './Charts';
import type {
  AiSummaryRecord,
  FFBucketSplit,
  TransactionRecord,
  UserProfile,
} from '../types/finance';

interface ExportReportsViewProps {
  profile: UserProfile;
  transactions: TransactionRecord[];
  summaries: AiSummaryRecord[];
  onSaveSummary: (summary: Omit<AiSummaryRecord, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
}

export const ExportReportsView: React.FC<ExportReportsViewProps> = ({
  profile,
  transactions,
  summaries,
  onSaveSummary,
}) => {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const availableMonths = useMemo(() => {
    const set = new Set<string>([defaultMonth]);
    for (const tx of transactions) {
      if (tx.date && tx.date.length >= 7) {
        set.add(tx.date.slice(0, 7));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions, defaultMonth]);

  const monthLabel = useMemo(() => formatMonthLabelID(selectedMonth), [selectedMonth]);

  const monthlyTransactions = useMemo(
    () => transactions.filter((t) => t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  const monthStats = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    for (const tx of monthlyTransactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        incomeCount += 1;
      } else {
        totalExpense += tx.amount;
        expenseCount += 1;
      }
    }

    return {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      incomeCount,
      expenseCount,
    };
  }, [monthlyTransactions]);

  const matchedSummary = useMemo(
    () => summaries.find((s) => s.periodLabel.toLowerCase() === monthLabel.toLowerCase()) || null,
    [summaries, monthLabel]
  );

  const handleDownloadSpreadsheet = async (format: 'xlsx' | 'csv') => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (monthlyTransactions.length === 0) {
      setErrorMsg(`Belum ada catatan pemasukan atau pengeluaran pada bulan ${monthLabel}.`);
      return;
    }

    const { downloadMonthlySpreadsheet: dlXlsx, downloadMonthlyCSV: dlCsv } = await import(
      '../utils/exportReports'
    );

    if (format === 'xlsx') {
      dlXlsx({
        monthKey: selectedMonth,
        monthLabel,
        profile,
        transactions: monthlyTransactions,
      });
      setSuccessMsg(`Spreadsheet Excel untuk ${monthLabel} berhasil diunduh.`);
    } else {
      dlCsv({
        monthKey: selectedMonth,
        transactions: monthlyTransactions,
      });
      setSuccessMsg(`File CSV untuk ${monthLabel} berhasil diunduh.`);
    }
  };

  const requestFreshAiAnalysis = async () => {
    const incomeBreakdown = buildCategoryBreakdown(monthlyTransactions, 'income');
    const expenseBreakdown = buildCategoryBreakdown(monthlyTransactions, 'expense');
    const split = resolveFFSplit(profile);
    const methodMeta = resolveFFMethodMeta(profile.ffMethodId);

    const ffBreakdown = (Object.keys(FF_BUCKET_META) as Array<keyof FFBucketSplit>)
      .filter((k) => split[k] > 0)
      .map((k) => {
        const actualAmount = monthlyTransactions
          .filter((t) => t.type === 'expense' && t.ffBucket === k)
          .reduce((acc, t) => acc + t.amount, 0);
        return {
          label: FF_BUCKET_META[k].label,
          targetPct: split[k],
          targetAmount: Math.round((monthStats.totalIncome * split[k]) / 100),
          actualAmount,
        };
      });

    const response = await fetch('/api/ai/summary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: profile.username,
        periodLabel: monthLabel,
        totalIncome: monthStats.totalIncome,
        totalExpense: monthStats.totalExpense,
        balance: monthStats.balance,
        topIncomeCategories: incomeBreakdown.items.slice(0, 5).map((i) => ({
          category: i.category,
          amount: i.amount,
          percent: Number(i.percent.toFixed(1)),
        })),
        topExpenseCategories: expenseBreakdown.items.slice(0, 6).map((i) => ({
          category: i.category,
          amount: i.amount,
          percent: Number(i.percent.toFixed(1)),
        })),
        ffMethodName: methodMeta.name,
        ffBreakdown,
        recentNotes: monthlyTransactions.slice(0, 20).map((t) => ({
          type: t.type,
          category: t.category,
          note: t.note,
          amount: t.amount,
          date: t.date,
        })),
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error || 'Gagal membuat analisis AI untuk bulan ini.');
    }

    const analysisRecord = {
      periodLabel: monthLabel,
      headline: String(data.headline || `Analisis Keuangan ${monthLabel}`).slice(0, 200),
      summaryText: String(data.summaryText || '').slice(0, 3000),
      topInsight: String(data.topInsight || '').slice(0, 1000),
      ffAdvice: String(data.ffAdvice || '').slice(0, 1000),
      savingTip: String(data.savingTip || '').slice(0, 1000),
      futureRoadmap: String(
        data.futureRoadmap || data.savingTip || 'Terus catat transaksi dan jaga rasio alokasi.'
      ).slice(0, 2500),
      totalIncome: monthStats.totalIncome,
      totalExpense: monthStats.totalExpense,
    };

    await onSaveSummary(analysisRecord);
    return analysisRecord;
  };

  const handleDownloadPdf = async (forceRegenerate = false) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (monthlyTransactions.length === 0) {
      setErrorMsg(`Belum ada transaksi pada ${monthLabel} untuk dianalisis ke dalam PDF.`);
      return;
    }

    setGeneratingPdf(true);
    try {
      let analysis:
        | Pick<
            AiSummaryRecord,
            'headline' | 'summaryText' | 'topInsight' | 'ffAdvice' | 'savingTip' | 'futureRoadmap'
          >
        | null = matchedSummary;

      if (!analysis || forceRegenerate || !analysis.futureRoadmap) {
        analysis = await requestFreshAiAnalysis();
      }

      const { downloadAiFinancialFreedomPdf: dlPdf } = await import('../utils/exportReports');
      dlPdf({
        monthKey: selectedMonth,
        monthLabel,
        profile,
        transactions: monthlyTransactions,
        aiAnalysis: analysis,
      });

      setSuccessMsg(`Laporan PDF analisis AI untuk ${monthLabel} berhasil diunduh.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat laporan PDF.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Month Selection & Summary Header */}
      <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Unduh Laporan Keuangan Bulanan
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Pilih bulan yang diinginkan untuk mengunduh catatan pemasukan & pengeluaran dalam
              format spreadsheet atau PDF analisis AI Financial Freedom.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
            <label
              htmlFor="export-month-picker"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Pilih Bulan:
            </label>
            <div className="relative">
              <Calendar
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-600 dark:text-sky-400"
                aria-hidden="true"
              />
              <input
                id="export-month-picker"
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) {
                    setSelectedMonth(e.target.value);
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }
                }}
                className="min-h-[44px] rounded-xl border border-sky-200 bg-sky-50/40 pl-9 pr-3.5 py-2 font-mono text-sm font-semibold text-slate-900 focus:border-sky-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Quick Month Shortcuts */}
        {availableMonths.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-sky-100 pt-4 dark:border-slate-800">
            <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              Bulan tercatat:
            </span>
            {availableMonths.slice(0, 8).map((mKey) => (
              <button
                key={mKey}
                type="button"
                onClick={() => {
                  setSelectedMonth(mKey);
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedMonth === mKey
                    ? 'bg-sky-500 text-white'
                    : 'bg-sky-50 text-sky-800 hover:bg-sky-100 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700'
                }`}
              >
                {formatMonthLabelID(mKey)}
              </button>
            ))}
          </div>
        )}

        {/* Selected Month Metrics Strip */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-sky-100 pt-5 dark:border-slate-800 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Pemasukan ({monthLabel})</p>
            <p className="mt-1 font-mono text-lg font-bold text-sky-700 dark:text-sky-300 tabular-nums">
              {formatIDR(monthStats.totalIncome)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {monthStats.incomeCount} catatan masuk
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Pengeluaran ({monthLabel})</p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatIDR(monthStats.totalExpense)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {monthStats.expenseCount} catatan keluar
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Saldo Bersih</p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatIDR(monthStats.balance)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Skema {resolveFFMethodMeta(profile.ffMethodId).shortRatio}
            </p>
          </div>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
            aria-hidden="true"
          />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
          {successMsg}
        </div>
      )}

      {/* Dual Export Options */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Option A: Spreadsheet (.xlsx / .csv) */}
        <section className="flex flex-col justify-between rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Spreadsheet Catatan Keuangan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Format Excel (.xlsx) & CSV · {monthLabel}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Berisi rincian lengkap catatan bulan <strong>{monthLabel}</strong> dalam 4 sheet
              terstruktur: <strong>Ringkasan Bulanan</strong>, <strong>Daftar Pemasukan</strong>,{' '}
              <strong>Daftar Pengeluaran</strong> (lengkap dengan keterangan manual dan pos
              Financial Freedom), serta <strong>Semua Transaksi</strong>.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleDownloadSpreadsheet('xlsx')}
              disabled={monthlyTransactions.length === 0}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              <span>Unduh Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadSpreadsheet('csv')}
              disabled={monthlyTransactions.length === 0}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
            >
              <span>Unduh CSV</span>
            </button>
          </div>
        </section>

        {/* Option B: PDF Analisis AI & Rencana Financial Freedom */}
        <section className="flex flex-col justify-between rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  PDF Analisis AI & Financial Freedom
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Strategi jangka panjang & saran ke depan · {monthLabel}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Dokumen PDF siap simpan berisi rangkuman AI atas pemasukan & pengeluaran bulan{' '}
              <strong>{monthLabel}</strong>, perbandingan target skema{' '}
              <strong>{resolveFFMethodMeta(profile.ffMethodId).shortRatio}</strong> vs realisasi,
              serta langkah konkret menuju Financial Freedom dan saran untuk bulan berikutnya.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={generatingPdf || monthlyTransactions.length === 0}
              onClick={() => void handleDownloadPdf(false)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-600 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {generatingPdf ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Menyiapkan PDF AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {matchedSummary ? 'Unduh PDF Analisis AI' : 'Buat & Unduh PDF AI'}
                  </span>
                </>
              )}
            </button>

            {matchedSummary && (
              <button
                type="button"
                disabled={generatingPdf || monthlyTransactions.length === 0}
                onClick={() => void handleDownloadPdf(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer"
                title="Analisa ulang bulan ini lalu unduh PDF terbaru"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Perbarui AI & Unduh</span>
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Preview of AI Analysis if available for selected month */}
      {matchedSummary && (
        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">
            Pratinjau Analisis AI Tersimpan · {monthLabel}
          </p>
          <h3 className="mt-1.5 font-display text-base font-bold text-slate-900 dark:text-slate-100">
            {matchedSummary.headline}
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {matchedSummary.futureRoadmap || matchedSummary.ffAdvice}
          </p>
        </section>
      )}

      {/* Preview Table of Monthly Transactions */}
      <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Pratinjau Isi Catatan · {monthLabel}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Total {monthlyTransactions.length} baris pemasukan & pengeluaran yang akan diekspor
            </p>
          </div>
        </div>

        {monthlyTransactions.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-sky-200 bg-sky-50/40 p-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
            Tidak ada catatan keuangan pada bulan {monthLabel}. Pilih bulan lain di atas atau catat
            transaksi terlebih dahulu.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-sky-100 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Tanggal</th>
                  <th className="py-2.5 pr-4 font-semibold">Tipe</th>
                  <th className="py-2.5 pr-4 font-semibold">Kategori</th>
                  <th className="py-2.5 pr-4 font-semibold">Keterangan Detail</th>
                  <th className="py-2.5 text-right font-semibold">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-50 dark:divide-slate-800/70">
                {monthlyTransactions.slice(0, 12).map((tx) => (
                  <tr key={tx.id} className="hover:bg-sky-50/40 dark:hover:bg-slate-800/50">
                    <td className="py-2.5 pr-4 font-mono text-slate-600 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDateID(tx.date)}
                    </td>
                    <td className="py-2.5 pr-4 font-medium whitespace-nowrap">
                      <span
                        className={
                          tx.type === 'income'
                            ? 'text-sky-700 dark:text-sky-300'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {tx.category}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300 max-w-[240px] truncate">
                      {tx.note}
                    </td>
                    <td className="py-2.5 text-right font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCompactIDR(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {monthlyTransactions.length > 12 && (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Menampilkan 12 dari {monthlyTransactions.length} baris. Seluruh data akan disertakan
                saat file diunduh.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
