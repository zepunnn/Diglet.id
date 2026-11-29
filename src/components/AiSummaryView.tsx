import React, { useState } from 'react';
import { Sparkles, RefreshCw, Trash2, AlertCircle } from 'lucide-react';
import {
  FF_BUCKET_META,
  formatDateID,
  formatIDR,
  resolveFFMethodMeta,
  resolveFFSplit,
} from '../data/financeConfig';
import { buildCategoryBreakdown } from './Charts';
import type { AiSummaryRecord, FFBucketSplit, TransactionRecord, UserProfile } from '../types/finance';

interface AiSummaryViewProps {
  profile: UserProfile;
  transactions: TransactionRecord[];
  summaries: AiSummaryRecord[];
  periodLabel: string;
  totalIncome: number;
  totalExpense: number;
  onSaveSummary: (summary: Omit<AiSummaryRecord, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  onDeleteSummary: (id: string) => Promise<void>;
}

export const AiSummaryView: React.FC<AiSummaryViewProps> = ({
  profile,
  transactions,
  summaries,
  periodLabel,
  totalIncome,
  totalExpense,
  onSaveSummary,
  onDeleteSummary,
}) => {
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const latestSummary = summaries[0] || null;

  const handleGenerateSummary = async () => {
    setErrorMsg(null);
    if (transactions.length === 0) {
      setErrorMsg(
        'Catat minimal 1 pemasukan atau pengeluaran terlebih dahulu agar AI dapat merangkum datamu.'
      );
      return;
    }

    setGenerating(true);
    try {
      const incomeBreakdown = buildCategoryBreakdown(transactions, 'income');
      const expenseBreakdown = buildCategoryBreakdown(transactions, 'expense');
      const split = resolveFFSplit(profile);
      const methodMeta = resolveFFMethodMeta(profile.ffMethodId);

      const ffBreakdown = (Object.keys(FF_BUCKET_META) as Array<keyof FFBucketSplit>)
        .filter((k) => split[k] > 0)
        .map((k) => {
          const actualAmount = transactions
            .filter((t) => t.type === 'expense' && t.ffBucket === k)
            .reduce((acc, t) => acc + t.amount, 0);
          return {
            label: FF_BUCKET_META[k].label,
            targetPct: split[k],
            targetAmount: Math.round((totalIncome * split[k]) / 100),
            actualAmount,
          };
        });

      const response = await fetch('/api/ai/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: profile.username,
          periodLabel,
          totalIncome,
          totalExpense,
          balance: totalIncome - totalExpense,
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
          recentNotes: transactions.slice(0, 15).map((t) => ({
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
        throw new Error(data?.error || 'Gagal membuat rangkuman AI.');
      }

      await onSaveSummary({
        periodLabel,
        headline: String(data.headline || 'Ringkasan Keuanganmu').slice(0, 200),
        summaryText: String(data.summaryText || '').slice(0, 3000),
        topInsight: String(data.topInsight || '').slice(0, 1000),
        ffAdvice: String(data.ffAdvice || '').slice(0, 1000),
        savingTip: String(data.savingTip || '').slice(0, 1000),
        futureRoadmap: String(
          data.futureRoadmap ||
            data.savingTip ||
            'Pertahankan pencatatan rutin dan alokasi investasi berkala.'
        ).slice(0, 2500),
        totalIncome,
        totalExpense,
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Card with Diglett Companion */}
      <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <img
              src="/src/assets/images/diglett_mascot_sky_1795763607049.jpg"
              alt="Diglet Advisor"
              className="h-16 w-16 shrink-0 rounded-2xl border border-sky-200 object-cover dark:border-slate-700"
              referrerPolicy="no-referrer"
            />
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                Rangkuman Cerdas Diglet AI
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Analisa santai dari catatan manualmu untuk periode{' '}
                <strong className="font-semibold text-slate-800 dark:text-slate-100">
                  {periodLabel}
                </strong>
                .
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerateSummary()}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-600 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {generating ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Menganalisa...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{latestSummary ? 'Buat Rangkuman Baru' : 'Buat Rangkuman AI'}</span>
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
              aria-hidden="true"
            />
            <span>{errorMsg}</span>
          </div>
        )}
      </section>

      {/* Latest Summary Showcase */}
      {!latestSummary ? (
        <section className="rounded-2xl border border-dashed border-sky-200 bg-white/80 p-8 text-center dark:border-slate-700 dark:bg-slate-900/70">
          <p className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Belum ada rangkuman AI tersimpan
          </p>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Klik tombol <strong>Buat Rangkuman AI</strong> di atas setelah mencatat beberapa
            pemasukan atau pengeluaran untuk melihat evaluasi sumber terbesar dan saran Financial Freedom.
          </p>
        </section>
      ) : (
        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-100 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{latestSummary.periodLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Masuk {formatIDR(latestSummary.totalIncome)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Keluar {formatIDR(latestSummary.totalExpense)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void onDeleteSummary(latestSummary.id)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hapus</span>
            </button>
          </div>

          <h3 className="mt-5 font-display text-xl font-extrabold text-slate-900 dark:text-slate-100 [text-wrap:balance]">
            {latestSummary.headline}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {latestSummary.summaryText}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-4 dark:border-sky-900/50 dark:bg-sky-950/30">
              <p className="font-display text-xs font-bold text-sky-900 dark:text-sky-300">
                Pemasukan & Pengeluaran Terbesar
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {latestSummary.topInsight}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <p className="font-display text-xs font-bold text-emerald-900 dark:text-emerald-300">
                Evaluasi Financial Freedom
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {latestSummary.ffAdvice}
              </p>
            </div>
            <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
              <p className="font-display text-xs font-bold text-amber-900 dark:text-amber-300">
                Langkah Santai Berikutnya
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {latestSummary.savingTip}
              </p>
            </div>
          </div>

          {latestSummary.futureRoadmap && (
            <div className="mt-5 rounded-xl border border-sky-100 bg-sky-50/30 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="font-display text-xs font-bold text-slate-900 dark:text-slate-100">
                Rencana Menuju Financial Freedom & Saran Ke Depannya
              </p>
              <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {latestSummary.futureRoadmap}
              </p>
            </div>
          )}
        </section>
      )}

      {/* History List */}
      {summaries.length > 1 && (
        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Riwayat Rangkuman Sebelumnya
          </h3>
          <div className="mt-4 divide-y divide-sky-100 dark:divide-slate-800">
            {summaries.slice(1).map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{item.periodLabel}</span>
                    {item.createdAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {formatDateID(item.createdAt.toDate().toISOString().slice(0, 10))}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                    {item.headline}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.summaryText}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteSummary(item.id)}
                  className="self-start rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 cursor-pointer shrink-0"
                >
                  Hapus
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
