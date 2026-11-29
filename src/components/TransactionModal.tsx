import React, { useEffect, useState } from 'react';
import { X, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  FF_BUCKET_META,
  INCOME_CATEGORIES,
  formatIDR,
  getDefaultBucketForCategory,
  getTodayDateStr,
} from '../data/financeConfig';
import { BLUEPRINT_LIMITS, type FFBucket, type TransactionRecord, type TransactionType } from '../types/finance';

interface TransactionModalProps {
  isOpen: boolean;
  editingTx: TransactionRecord | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: string;
    note: string;
    date: string;
    ffBucket: FFBucket;
  }) => Promise<void>;
}

const QUICK_AMOUNTS = [15000, 25000, 50000, 100000, 500000];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingTx,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0].name);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayDateStr());
  const [ffBucket, setFfBucket] = useState<FFBucket>('needs');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTx) {
      setType(editingTx.type);
      setAmountInput(String(editingTx.amount));
      setCategory(editingTx.category);
      setNote(editingTx.note);
      setDate(editingTx.date);
      setFfBucket(editingTx.ffBucket);
    } else {
      setType('expense');
      setAmountInput('');
      setCategory(EXPENSE_CATEGORIES[0].name);
      setNote('');
      setDate(getTodayDateStr());
      setFfBucket('needs');
    }
    setError(null);
  }, [isOpen, editingTx]);

  if (!isOpen) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const defaultCat = nextType === 'income' ? INCOME_CATEGORIES[0].name : EXPENSE_CATEGORIES[0].name;
    setCategory(defaultCat);
    setFfBucket(getDefaultBucketForCategory(defaultCat, nextType));
  };

  const handleCategoryChange = (catName: string) => {
    setCategory(catName);
    setFfBucket(getDefaultBucketForCategory(catName, type));
  };

  const parsedAmount = Number(amountInput.replace(/[^0-9]/g, ''));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > BLUEPRINT_LIMITS.MAX_AMOUNT) {
      setError('Masukkan nominal angka positif yang valid.');
      return;
    }

    const trimmedNote = note.trim();
    if (!trimmedNote || trimmedNote.length > BLUEPRINT_LIMITS.MAX_NOTE_LEN) {
      setError(`Keterangan detail wajib diisi (maksimal ${BLUEPRINT_LIMITS.MAX_NOTE_LEN} karakter).`);
      return;
    }

    if (!BLUEPRINT_LIMITS.DATE_PATTERN.test(date)) {
      setError('Format tanggal harus YYYY-MM-DD.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: editingTx?.id,
        type,
        amount: parsedAmount,
        category,
        note: trimmedNote,
        date,
        ffBucket: type === 'income' ? 'income' : ffBucket,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/55 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-sky-100 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:max-w-lg sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet drag indicator */}
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {editingTx ? 'Ubah Catatan Transaksi' : 'Catat Pemasukan / Pengeluaran'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-sky-50 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          {/* Type Switch */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-sky-50 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                type === 'expense'
                  ? 'bg-white text-amber-700 shadow-xs dark:bg-slate-900 dark:text-amber-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              <span>Pengeluaran</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                type === 'income'
                  ? 'bg-white text-sky-700 shadow-xs dark:bg-slate-900 dark:text-sky-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
              <span>Pemasukan</span>
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
              {error}
            </div>
          )}

          {/* Amount */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="tx-amount" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Nominal (Rupiah)
              </label>
              {parsedAmount > 0 && (
                <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                  {formatIDR(parsedAmount)}
                </span>
              )}
            </div>
            <input
              id="tx-amount"
              type="text"
              inputMode="numeric"
              required
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Contoh: 45000"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-200 bg-sky-50/30 px-3.5 py-2.5 font-mono text-base font-semibold text-slate-900 tabular-nums placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500 dark:focus:bg-slate-800"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmountInput(String((parsedAmount || 0) + val))}
                  className="rounded-lg border border-sky-100 bg-sky-50/70 px-2.5 py-1 font-mono text-[11px] font-medium text-sky-800 hover:bg-sky-100 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300 dark:hover:bg-slate-700 cursor-pointer tabular-nums"
                >
                  +{(val / 1000).toLocaleString('id-ID')}rb
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {type === 'income' ? 'Sumber Pemasukan' : 'Jenis Pengeluaran'}
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {categories.map((cat) => {
                const selected = category === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => handleCategoryChange(cat.name)}
                    className={`min-h-[40px] rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors truncate cursor-pointer ${
                      selected
                        ? 'border-sky-500 bg-sky-50 text-sky-900 font-semibold dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-sky-200 hover:bg-sky-50/40 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manual Detail Note */}
          <div>
            <label htmlFor="tx-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Keterangan Detail (ketik manual)
            </label>
            <input
              id="tx-note"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.MAX_NOTE_LEN}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                type === 'income'
                  ? 'Contoh: Gaji bulanan, proyek desain logo'
                  : 'Contoh: Makan siang ayam bakar, bayar WiFi kos, hobi rakit model'
              }
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-sky-50/30 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500 dark:focus:bg-slate-800"
            />
            <p className="mt-1 text-right text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums">
              {note.length}/{BLUEPRINT_LIMITS.MAX_NOTE_LEN}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Date */}
            <div>
              <label htmlFor="tx-date" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Tanggal
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-sky-50/30 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:border-sky-500 dark:focus:bg-slate-800"
              />
            </div>

            {/* Financial Freedom Bucket (only for expenses) */}
            {type === 'expense' && (
              <div>
                <label htmlFor="tx-bucket" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Pos Financial Freedom
                </label>
                <select
                  id="tx-bucket"
                  value={ffBucket}
                  onChange={(e) => setFfBucket(e.target.value as FFBucket)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-sky-50/30 px-3 py-2 text-sm text-slate-900 focus:border-sky-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-500"
                >
                  {(Object.keys(FF_BUCKET_META) as Array<keyof typeof FF_BUCKET_META>).map((key) => (
                    <option key={key} value={key}>
                      {FF_BUCKET_META[key].label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] flex-1 rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-600 disabled:opacity-60 sm:flex-none cursor-pointer"
            >
              {saving ? 'Menyimpan...' : editingTx ? 'Simpan Perubahan' : 'Simpan Catatan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
