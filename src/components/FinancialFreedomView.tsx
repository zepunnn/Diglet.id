import React, { useEffect, useMemo, useState } from 'react';
import { Check, SlidersHorizontal } from 'lucide-react';
import {
  FF_BUCKET_META,
  FF_METHODS,
  formatIDR,
  resolveFFMethodMeta,
  resolveFFSplit,
} from '../data/financeConfig';
import type { FFBucketSplit, FFMethodId, TransactionRecord, UserProfile } from '../types/finance';

interface FinancialFreedomViewProps {
  profile: UserProfile;
  transactions: TransactionRecord[];
  periodIncome: number;
  periodLabel: string;
  onSaveMethod: (methodId: FFMethodId, customSplit: FFBucketSplit) => Promise<void>;
}

export const FinancialFreedomView: React.FC<FinancialFreedomViewProps> = ({
  profile,
  transactions,
  periodIncome,
  periodLabel,
  onSaveMethod,
}) => {
  const [selectedId, setSelectedId] = useState<FFMethodId>(profile.ffMethodId);
  const [customSplit, setCustomSplit] = useState<FFBucketSplit>({
    needs: profile.customNeedsPct,
    wants: profile.customWantsPct,
    charity: profile.customCharityPct,
    invest: profile.customInvestPct,
    emergency: profile.customEmergencyPct,
  });
  const [useSimIncome, setUseSimIncome] = useState(periodIncome === 0);
  const [simIncomeInput, setSimIncomeInput] = useState('5000000');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedId(profile.ffMethodId);
    setCustomSplit({
      needs: profile.customNeedsPct,
      wants: profile.customWantsPct,
      charity: profile.customCharityPct,
      invest: profile.customInvestPct,
      emergency: profile.customEmergencyPct,
    });
  }, [profile]);

  const activeSplit = useMemo(() => {
    if (selectedId === 'custom') return customSplit;
    return resolveFFMethodMeta(selectedId).split;
  }, [selectedId, customSplit]);

  const customTotal =
    customSplit.needs +
    customSplit.wants +
    customSplit.charity +
    customSplit.invest +
    customSplit.emergency;

  const baseIncome = useMemo(() => {
    if (useSimIncome) {
      return Number(simIncomeInput.replace(/[^0-9]/g, '')) || 0;
    }
    return periodIncome;
  }, [useSimIncome, simIncomeInput, periodIncome]);

  const actualByBucket = useMemo(() => {
    const sums: Record<keyof FFBucketSplit, number> = {
      needs: 0,
      wants: 0,
      charity: 0,
      invest: 0,
      emergency: 0,
    };
    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.ffBucket !== 'income') {
        sums[tx.ffBucket] += tx.amount;
      }
    }
    return sums;
  }, [transactions]);

  const handleSelectMethod = async (id: FFMethodId) => {
    setSelectedId(id);
    setErrorMsg(null);
    setSavedNotice(null);

    if (id !== 'custom') {
      setSaving(true);
      try {
        await onSaveMethod(id, customSplit);
        setSavedNotice('Metode Financial Freedom berhasil disimpan.');
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan metode.');
      } finally {
        setSaving(false);
      }
    }
  };

  const handleSaveCustom = async () => {
    setErrorMsg(null);
    setSavedNotice(null);
    if (customTotal !== 100) {
      setErrorMsg(`Total persentase custom harus tepat 100% (saat ini ${customTotal}%).`);
      return;
    }
    setSaving(true);
    try {
      await onSaveMethod('custom', customSplit);
      setSavedNotice('Alokasi custom 100% berhasil disimpan ke profil.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan alokasi custom.');
    } finally {
      setSaving(false);
    }
  };

  const savedSplit = resolveFFSplit(profile);

  return (
    <div className="space-y-6">
      {/* Header & Income Basis Control */}
      <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Alokasi Dana Financial Freedom
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Pilih pembagian dana yang paling cocok untuk ritme hidupmu—mulai dari metode 70/10/10/10
              hingga aturan populer lainnya atau atur persentase sendiri.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-sky-50 p-1 self-start dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setUseSimIncome(false)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                !useSimIncome
                  ? 'bg-white text-sky-900 shadow-xs dark:bg-slate-900 dark:text-sky-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Pakai Pemasukan ({periodLabel})
            </button>
            <button
              type="button"
              onClick={() => setUseSimIncome(true)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                useSimIncome
                  ? 'bg-white text-sky-900 shadow-xs dark:bg-slate-900 dark:text-sky-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Simulasi Nominal
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-4 border-t border-sky-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Basis Dana yang Dialokasikan
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatIDR(baseIncome)}
            </p>
          </div>

          {useSimIncome && (
            <div className="w-full sm:w-64">
              <label
                htmlFor="ff-sim-income"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Ubah Nominal Simulasi (Rp)
              </label>
              <input
                id="ff-sim-income"
                type="text"
                inputMode="numeric"
                value={simIncomeInput}
                onChange={(e) => setSimIncomeInput(e.target.value.replace(/[^0-9]/g, ''))}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-200 bg-sky-50/40 px-3.5 py-2 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-sky-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-500"
              />
            </div>
          )}
        </div>
      </section>

      {savedNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
          {savedNotice}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Method Selector Grid */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {FF_METHODS.map((method) => {
          const isSelected = selectedId === method.id;
          const isPersisted = profile.ffMethodId === method.id;
          return (
            <button
              key={method.id}
              type="button"
              disabled={saving}
              onClick={() => void handleSelectMethod(method.id)}
              className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'border-sky-500 bg-sky-50/70 shadow-xs dark:border-sky-400 dark:bg-sky-950/40'
                  : 'border-sky-100 bg-white hover:border-sky-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300">
                    {method.shortRatio}
                  </span>
                  {isPersisted && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Aktif
                    </span>
                  )}
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  {method.name}
                </h3>
                <p className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {method.sourceRef}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {method.description}
                </p>
              </div>

              {method.id !== 'custom' ? (
                <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  {(Object.keys(method.split) as Array<keyof FFBucketSplit>).map((bucket) => {
                    const pct = method.split[bucket];
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={bucket}
                        style={{
                          width: `${pct}%`,
                          backgroundColor: FF_BUCKET_META[bucket].color,
                        }}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Atur persentase di bawah</span>
                </div>
              )}
            </button>
          );
        })}
      </section>

      {/* Custom Percentage Configurator */}
      {selectedId === 'custom' && (
        <section className="rounded-2xl border border-sky-200 bg-white p-5 shadow-xs dark:border-sky-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Sesuaikan Rasio Kustom
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Atur setiap pos agar total seluruh pembagian tepat 100%
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`font-mono text-sm font-bold tabular-nums ${
                  customTotal === 100
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                Total: {customTotal}%
              </span>
              <button
                type="button"
                disabled={saving || customTotal !== 100}
                onClick={() => void handleSaveCustom()}
                className="min-h-[40px] rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-600 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Rasio Custom'}
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {(Object.keys(FF_BUCKET_META) as Array<keyof FFBucketSplit>).map((key) => (
              <div
                key={key}
                className="rounded-xl border border-slate-100 bg-sky-50/40 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
              >
                <label
                  htmlFor={`custom-${key}`}
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  {FF_BUCKET_META[key].label}
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    id={`custom-${key}`}
                    type="number"
                    min={0}
                    max={100}
                    value={customSplit[key]}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                      setCustomSplit((prev) => ({ ...prev, [key]: val }));
                    }}
                    className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-sky-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-sky-500"
                  />
                  <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                    %
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Allocation Breakdown Table & Actual Comparison */}
      <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Rincian Target vs Realisasi Pos Dana
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Membandingkan jatah ideal ({resolveFFMethodMeta(profile.ffMethodId).shortRatio}) dengan
              catatan transaksimu pada {periodLabel}
            </p>
          </div>
          {selectedId !== profile.ffMethodId && selectedId === 'custom' && (
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
              Preview rasio kustom (belum disimpan)
            </span>
          )}
        </div>

        <div className="mt-5 divide-y divide-sky-100 dark:divide-slate-800">
          {(Object.keys(FF_BUCKET_META) as Array<keyof FFBucketSplit>).map((bucket) => {
            const pct = (selectedId === profile.ffMethodId ? savedSplit : activeSplit)[bucket];
            if (pct === 0 && actualByBucket[bucket] === 0) return null;
            const meta = FF_BUCKET_META[bucket];
            const targetAmount = (baseIncome * pct) / 100;
            const actualAmount = actualByBucket[bucket];
            const progress = targetAmount > 0 ? Math.min((actualAmount / targetAmount) * 100, 100) : 0;
            const isOver =
              bucket === 'needs' || bucket === 'wants'
                ? targetAmount > 0 && actualAmount > targetAmount
                : false;
            const isMet =
              bucket === 'charity' || bucket === 'invest' || bucket === 'emergency'
                ? targetAmount > 0 && actualAmount >= targetAmount
                : false;

            let statusText = 'Dalam batas wajar';
            let statusColor = 'text-slate-600 dark:text-slate-400';
            if (targetAmount === 0 && actualAmount > 0) {
              statusText = 'Di luar alokasi metode';
              statusColor = 'text-amber-700 dark:text-amber-400';
            } else if (isOver) {
              statusText = `Melebihi target ${formatIDR(actualAmount - targetAmount)}`;
              statusColor = 'text-rose-600 dark:text-rose-400';
            } else if (isMet) {
              statusText = 'Target tercapai';
              statusColor = 'text-emerald-700 dark:text-emerald-400';
            } else if (bucket === 'charity' || bucket === 'invest' || bucket === 'emergency') {
              statusText =
                targetAmount > 0
                  ? `Kurang ${formatIDR(Math.max(0, targetAmount - actualAmount))}`
                  : 'Belum ada target';
              statusColor = 'text-sky-700 dark:text-sky-300';
            } else if (targetAmount > 0) {
              statusText = `Sisa ruang ${formatIDR(Math.max(0, targetAmount - actualAmount))}`;
              statusColor = 'text-sky-700 dark:text-sky-300';
            }

            return (
              <div key={bucket} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: meta.color }}
                        aria-hidden="true"
                      />
                      <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                        {meta.label}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-600">·</span>
                      <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                        {pct}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{meta.hint}</p>
                  </div>

                  <div className="flex items-baseline gap-4 sm:text-right">
                    <div>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">Target Ideal</p>
                      <p className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatIDR(targetAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">Tercatat</p>
                      <p className="font-mono text-sm font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        {formatIDR(actualAmount)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${progress}%`,
                        backgroundColor: isOver ? '#E11D48' : meta.color,
                      }}
                    />
                  </div>
                  <span className={`text-xs font-medium whitespace-nowrap ${statusColor}`}>
                    {statusText}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
