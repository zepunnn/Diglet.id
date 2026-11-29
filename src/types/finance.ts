import type { Timestamp } from 'firebase/firestore';

export type TransactionType = 'income' | 'expense';

export type FFBucket = 'needs' | 'wants' | 'charity' | 'invest' | 'emergency' | 'income';

export type FFMethodId =
  | '70-10-10-10'
  | '50-30-20'
  | '60-20-10-10'
  | '50-20-20-10'
  | '40-30-20-10'
  | 'custom';

export const BLUEPRINT_LIMITS = {
  MAX_USERNAME_LEN: 40,
  MIN_USERNAME_LEN: 2,
  MAX_EMAIL_LEN: 120,
  MAX_CATEGORY_LEN: 50,
  MAX_NOTE_LEN: 200,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  MAX_AMOUNT: 100_000_000_000,
} as const;

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  authProvider: 'google' | 'password';
  ffMethodId: FFMethodId;
  customNeedsPct: number;
  customWantsPct: number;
  customCharityPct: number;
  customInvestPct: number;
  customEmergencyPct: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  date: string; // YYYY-MM-DD
  ffBucket: FFBucket;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AiSummaryRecord {
  id: string;
  userId: string;
  periodLabel: string;
  headline: string;
  summaryText: string;
  topInsight: string;
  ffAdvice: string;
  savingTip: string;
  futureRoadmap?: string;
  totalIncome: number;
  totalExpense: number;
  createdAt?: Timestamp;
}

export interface FFBucketSplit {
  needs: number;
  wants: number;
  charity: number;
  invest: number;
  emergency: number;
}

export interface FFMethodDefinition {
  id: FFMethodId;
  name: string;
  shortRatio: string;
  sourceRef: string;
  description: string;
  split: FFBucketSplit;
}
