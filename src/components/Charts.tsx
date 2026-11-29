import React, { useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCompactIDR, formatIDR, getCategoryColor } from '../data/financeConfig';
import type { TransactionRecord } from '../types/finance';

export interface BreakdownItem {
  category: string;
  amount: number;
  percent: number;
  color: string;
  count: number;
}

export function buildCategoryBreakdown(
  transactions: TransactionRecord[],
  type: 'income' | 'expense'
): { total: number; items: BreakdownItem[] } {
  const filtered = transactions.filter((t) => t.type === type);
  const total = filtered.reduce((acc, item) => acc + item.amount, 0);
  const map = new Map<string, { amount: number; count: number }>();

  for (const tx of filtered) {
    const cur = map.get(tx.category) || { amount: 0, count: 0 };
    map.set(tx.category, { amount: cur.amount + tx.amount, count: cur.count + 1 });
  }

  const items: BreakdownItem[] = Array.from(map.entries())
    .map(([category, data]) => ({
      category,
      amount: data.amount,
      count: data.count,
      percent: total > 0 ? (data.amount / total) * 100 : 0,
      color: getCategoryColor(category, type),
    }))
    .sort((a, b) => b.amount - a.amount);

  return { total, items };
}

interface DonutTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: BreakdownItem }>;
}

const DonutTooltip: React.FC<DonutTooltipProps> = ({ active, payload }) => {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;

  return (
    <div className="rounded-xl border border-sky-100 bg-white/95 px-3 py-2 shadow-lg backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/95">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-xs"
          style={{ backgroundColor: item.color }}
          aria-hidden="true"
        />
        <span className="font-display text-xs font-bold text-slate-900 dark:text-slate-100">
          {item.category}
        </span>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-3 font-mono text-xs tabular-nums">
        <span className="font-semibold text-slate-700 dark:text-slate-200">
          {formatIDR(item.amount)}
        </span>
        <span className="font-bold text-sky-600 dark:text-sky-400">
          {item.percent.toFixed(1)}%
        </span>
      </div>
      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
        {item.count} transaksi
      </p>
    </div>
  );
};

interface DonutBreakdownCardProps {
  title: string;
  subtitle: string;
  emptyLabel: string;
  total: number;
  items: BreakdownItem[];
}

export const DonutBreakdownCard: React.FC<DonutBreakdownCardProps> = ({
  title,
  subtitle,
  emptyLabel,
  total,
  items,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chartData = useMemo(() => items.map((item) => ({ ...item })), [items]);
  const activeItem = hoveredIdx !== null ? items[hoveredIdx] : items[0] || null;

  return (
    <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
        {total > 0 && (
          <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 tabular-nums whitespace-nowrap">
            {formatCompactIDR(total)}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-6 flex h-48 items-center justify-center rounded-xl border border-dashed border-sky-200 bg-sky-50/40 px-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
          {emptyLabel}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 items-center gap-6 sm:grid-cols-12">
          {/* Interactive Recharts Donut */}
          <div className="relative mx-auto h-48 w-48 sm:col-span-5">
            <ResponsiveContainer width="100%" height={192}>
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={80}
                  paddingAngle={chartData.length > 1 ? 2 : 0}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                  animationDuration={450}
                  onMouseEnter={(_, idx) => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={(_, idx) => setHoveredIdx((prev) => (prev === idx ? null : idx))}
                >
                  {chartData.map((item, idx) => (
                    <Cell
                      key={item.category}
                      fill={item.color}
                      fillOpacity={hoveredIdx === null || hoveredIdx === idx ? 1 : 0.35}
                      className="cursor-pointer outline-none transition-opacity duration-150"
                    />
                  ))}
                </Pie>
                <Tooltip content={<DonutTooltip />} wrapperStyle={{ zIndex: 20, outline: 'none' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-8 text-center">
              <span className="max-w-[92px] truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {activeItem ? activeItem.category : 'Total'}
              </span>
              <span className="mt-0.5 font-mono text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {activeItem ? `${activeItem.percent.toFixed(1)}%` : '0%'}
              </span>
            </div>
          </div>

          {/* Ranked Breakdown Bars */}
          <div className="space-y-3 sm:col-span-7">
            {items.slice(0, 5).map((item, idx) => {
              const isHighlighted = hoveredIdx === idx;
              return (
                <div
                  key={item.category}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => setHoveredIdx((prev) => (prev === idx ? null : idx))}
                  className={`rounded-lg px-2 py-1 transition-colors cursor-pointer ${
                    isHighlighted ? 'bg-sky-50/80 dark:bg-slate-800/80' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-xs"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {item.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        {formatCompactIDR(item.amount)}
                      </span>
                      <span className="w-11 text-right font-semibold text-slate-900 dark:text-slate-100">
                        {item.percent.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(item.percent, 2)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
            {items.length > 5 && (
              <p className="px-2 text-[11px] text-slate-500 dark:text-slate-400">
                +{items.length - 5} kategori lainnya total{' '}
                <span className="font-mono font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                  {formatIDR(items.slice(5).reduce((s, x) => s + x.amount, 0))}
                </span>
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

interface CashflowTrendChartProps {
  transactions: TransactionRecord[];
}

export const CashflowTrendChart: React.FC<CashflowTrendChartProps> = ({ transactions }) => {
  const dailySeries = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const tx of transactions) {
      const cur = map.get(tx.date) || { income: 0, expense: 0 };
      if (tx.type === 'income') cur.income += tx.amount;
      else cur.expense += tx.amount;
      map.set(tx.date, cur);
    }

    const sortedDates = Array.from(map.keys()).sort().slice(-7);
    return sortedDates.map((date) => {
      const vals = map.get(date)!;
      const parts = date.split('-');
      const shortDate = parts.length === 3 ? `${parts[2]}/${parts[1]}` : date;
      return { date, shortDate, ...vals };
    });
  }, [transactions]);

  const maxVal = useMemo(() => {
    let m = 0;
    for (const d of dailySeries) {
      if (d.income > m) m = d.income;
      if (d.expense > m) m = d.expense;
    }
    return m || 1;
  }, [dailySeries]);

  return (
    <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Arus Kas Harian Terakhir
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Perbandingan pemasukan dan pengeluaran pada 7 tanggal transaksi terakhir
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" aria-hidden="true" />
            Pemasukan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" aria-hidden="true" />
            Pengeluaran
          </span>
        </div>
      </div>

      {dailySeries.length === 0 ? (
        <div className="mt-5 flex h-40 items-center justify-center rounded-xl border border-dashed border-sky-200 bg-sky-50/40 px-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
          Grafik arus kas akan muncul setelah kamu mencatat transaksi pertama.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-7 items-end gap-2 sm:gap-4 h-44 pt-4">
          {dailySeries.map((day) => {
            const incomeHeight = Math.round((day.income / maxVal) * 100);
            const expenseHeight = Math.round((day.expense / maxVal) * 100);
            return (
              <div key={day.date} className="flex h-full flex-col items-center justify-end gap-2">
                <div className="flex h-full w-full items-end justify-center gap-1 sm:gap-1.5">
                  <div
                    className="w-3 sm:w-4 rounded-t-md bg-sky-500 transition-all duration-300"
                    style={{ height: `${day.income > 0 ? Math.max(incomeHeight, 6) : 0}%` }}
                    title={`Masuk ${day.shortDate}: ${formatIDR(day.income)}`}
                  />
                  <div
                    className="w-3 sm:w-4 rounded-t-md bg-amber-400 transition-all duration-300"
                    style={{ height: `${day.expense > 0 ? Math.max(expenseHeight, 6) : 0}%` }}
                    title={`Keluar ${day.shortDate}: ${formatIDR(day.expense)}`}
                  />
                </div>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {day.shortDate}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
