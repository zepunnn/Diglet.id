import type { FFBucket, FFMethodDefinition, FFMethodId, FFBucketSplit, UserProfile } from '../types/finance';

export interface CategoryMeta {
  name: string;
  defaultBucket: FFBucket;
  color: string;
}

export const EXPENSE_CATEGORIES: CategoryMeta[] = [
  { name: 'Makan & Minum', defaultBucket: 'needs', color: '#0EA5E9' },
  { name: 'Kebutuhan Pokok', defaultBucket: 'needs', color: '#0284C7' },
  { name: 'Tagihan & WiFi', defaultBucket: 'needs', color: '#38BDF8' },
  { name: 'Transportasi', defaultBucket: 'needs', color: '#0369A1' },
  { name: 'Kesehatan', defaultBucket: 'needs', color: '#06B6D4' },
  { name: 'Hiburan & Hobi', defaultBucket: 'wants', color: '#F59E0B' },
  { name: 'Sedekah / Donasi', defaultBucket: 'charity', color: '#10B981' },
  { name: 'Investasi', defaultBucket: 'invest', color: '#6366F1' },
  { name: 'Dana Darurat', defaultBucket: 'emergency', color: '#14B8A6' },
  { name: 'Lainnya', defaultBucket: 'wants', color: '#64748B' },
];

export const INCOME_CATEGORIES: CategoryMeta[] = [
  { name: 'Kiriman Orang Tua', defaultBucket: 'income', color: '#0284C7' },
  { name: 'Gaji / Freelance', defaultBucket: 'income', color: '#0EA5E9' },
  { name: 'Usaha / Jualan', defaultBucket: 'income', color: '#10B981' },
  { name: 'Bonus / THR', defaultBucket: 'income', color: '#F59E0B' },
  { name: 'Investasi / Dividen', defaultBucket: 'income', color: '#6366F1' },
  { name: 'Lainnya', defaultBucket: 'income', color: '#64748B' },
];

export const FF_BUCKET_META: Record<
  Exclude<FFBucket, 'income'>,
  { label: string; color: string; bgSoft: string; hint: string }
> = {
  needs: {
    label: 'Kebutuhan Pokok',
    color: '#0284C7',
    bgSoft: 'bg-sky-50 text-sky-900 border-sky-200',
    hint: 'Makan, tempat tinggal, listrik, WiFi, transport harian',
  },
  wants: {
    label: 'Gaya Hidup & Hobi',
    color: '#F59E0B',
    bgSoft: 'bg-amber-50 text-amber-900 border-amber-200',
    hint: 'Nongkrong, hobi, langganan hiburan, self-reward',
  },
  charity: {
    label: 'Sedekah & Berbagi',
    color: '#10B981',
    bgSoft: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    hint: 'Zakat, infaq, donasi, membantu keluarga/sesama',
  },
  invest: {
    label: 'Investasi',
    color: '#6366F1',
    bgSoft: 'bg-indigo-50 text-indigo-900 border-indigo-200',
    hint: 'Reksa dana, saham, SBN, emas, aset produktif',
  },
  emergency: {
    label: 'Dana Darurat',
    color: '#14B8A6',
    bgSoft: 'bg-teal-50 text-teal-900 border-teal-200',
    hint: 'Simpanan likuid khusus kondisi mendadak 6-12x pengeluaran',
  },
};

export const FF_METHODS: FFMethodDefinition[] = [
  {
    id: '70-10-10-10',
    name: 'Metode 70 / 10 / 10 / 10 (Diglet Seimbang)',
    shortRatio: '70 · 10 · 10 · 10',
    sourceRef: 'Referensi Pilihan Kamu',
    description:
      '70% Kebutuhan Pokok, 10% Sedekah, 10% Investasi, dan 10% Dana Darurat. Cocok untuk membangun pondasi keuangan yang berkah dan stabil.',
    split: { needs: 70, wants: 0, charity: 10, invest: 10, emergency: 10 },
  },
  {
    id: '50-30-20',
    name: 'Metode 50 / 30 / 20 (Aturan Klasik Populer)',
    shortRatio: '50 · 30 · 20',
    sourceRef: 'Elizabeth Warren — All Your Worth',
    description:
      '50% Kebutuhan Pokok, 30% Gaya Hidup & Hobi, dan 20% Masa Depan (10% Investasi + 10% Dana Darurat). Seimbang antara nikmati hidup dan menabung.',
    split: { needs: 50, wants: 30, charity: 0, invest: 10, emergency: 10 },
  },
  {
    id: '60-20-10-10',
    name: 'Metode 60 / 20 / 10 / 10 (The 60% Solution)',
    shortRatio: '60 · 20 · 10 · 10',
    sourceRef: 'Richard Jenkins',
    description:
      '60% Kebutuhan & Komitmen Tetap, 20% Investasi Jangka Panjang, 10% Dana Darurat, dan 10% Hiburan / Berbagi.',
    split: { needs: 60, wants: 10, charity: 0, invest: 20, emergency: 10 },
  },
  {
    id: '50-20-20-10',
    name: 'Metode 50 / 20 / 20 / 10 (Berkah & Proteksi)',
    shortRatio: '50 · 20 · 20 · 10',
    sourceRef: 'Perencanaan Keuangan Syariah',
    description:
      '50% Kebutuhan Pokok, 20% Investasi Produktif, 20% Dana Darurat, dan 10% Sedekah. Fokus pada keamanan dana dan keberkahan.',
    split: { needs: 50, wants: 0, charity: 10, invest: 20, emergency: 20 },
  },
  {
    id: '40-30-20-10',
    name: 'Metode 40 / 30 / 20 / 10 (Akselerasi FIRE)',
    shortRatio: '40 · 30 · 20 · 10',
    sourceRef: 'Komunitas Financial Independence',
    description:
      '40% Kebutuhan Hemat, 30% Investasi Agresif, 20% Dana Darurat, dan 10% Sedekah & Pengembangan Diri untuk percepatan pensiun dini.',
    split: { needs: 40, wants: 0, charity: 10, invest: 30, emergency: 20 },
  },
  {
    id: 'custom',
    name: 'Metode Custom (Atur Sendiri)',
    shortRatio: 'Kustom 100%',
    sourceRef: 'Preferensi Pribadi',
    description:
      'Sesuaikan persentase tiap pos secara bebas sesuai fase hidup dan target Financial Freedom pribadimu.',
    split: { needs: 60, wants: 10, charity: 10, invest: 10, emergency: 10 },
  },
];

export function resolveFFSplit(profile: Pick<
  UserProfile,
  'ffMethodId' | 'customNeedsPct' | 'customWantsPct' | 'customCharityPct' | 'customInvestPct' | 'customEmergencyPct'
>): FFBucketSplit {
  if (profile.ffMethodId === 'custom') {
    return {
      needs: profile.customNeedsPct,
      wants: profile.customWantsPct,
      charity: profile.customCharityPct,
      invest: profile.customInvestPct,
      emergency: profile.customEmergencyPct,
    };
  }
  const found = FF_METHODS.find((m) => m.id === profile.ffMethodId);
  return found ? found.split : FF_METHODS[0].split;
}

export function resolveFFMethodMeta(methodId: FFMethodId): FFMethodDefinition {
  return FF_METHODS.find((m) => m.id === methodId) || FF_METHODS[0];
}

export function getCategoryColor(category: string, type: 'income' | 'expense'): string {
  const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const found = list.find((c) => c.name === category)?.color;
  if (found) return found;
  if (type === 'income') {
    if (category === 'Gaji') return '#0284C7';
    if (category === 'Freelance') return '#0EA5E9';
  }
  return '#38BDF8';
}

export function getDefaultBucketForCategory(category: string, type: 'income' | 'expense'): FFBucket {
  if (type === 'income') return 'income';
  return EXPENSE_CATEGORIES.find((c) => c.name === category)?.defaultBucket || 'needs';
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatCompactIDR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${(abs / 1_000).toFixed(0)}rb`;
  }
  return formatIDR(amount);
}

export function formatDateID(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatMonthLabelID(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
