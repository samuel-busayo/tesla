// Financial types

export type Currency = 'USD' | 'EUR' | 'GBP' | 'NGN';
export type DepositStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
export type WithdrawalStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REJECTED' | 'REVERSED';
export type LedgerTransactionType =
  | 'DEPOSIT'
  | 'INVESTMENT'
  | 'RETURN'
  | 'FEE'
  | 'WITHDRAWAL_RESERVATION'
  | 'WITHDRAWAL_SETTLEMENT'
  | 'WITHDRAWAL_REVERSAL'
  | 'REFUND'
  | 'ADJUSTMENT'
  | 'TRANSFER';

// Money is always represented as integer minor units (e.g., cents for USD/EUR/GBP, kobo for NGN)
export interface Money {
  amount: number; // integer, minor units
  currency: Currency;
}

export interface WalletSummary {
  currency: Currency;
  walletBalance: Money;
  totalInvested: Money;
  totalReturns: Money;
  reservedBalance: Money;
  availableBalance: Money;
}

export interface MultiCurrencyWalletSummary {
  primaryCurrency: Currency;
  consolidatedUsd: Money;
  wallets: WalletSummary[];
}

export interface Deposit {
  id: string;
  userId: string;
  amount: number;
  currency: Currency;
  status: DepositStatus;
  provider: string;
  providerRef?: string;
  reference: string;
  authorizationUrl?: string;
  confirmedAt?: string;
  createdAt: string;
}

export interface Withdrawal {
  id: string;
  userId: string;
  bankAccountId: string;
  amount: number;
  fee: number;
  netAmount: number;
  currency: Currency;
  status: WithdrawalStatus;
  reference: string;
  rejectionReason?: string;
  requestedAt: string;
  completedAt?: string;
  bankAccount?: Pick<BankAccount, 'id' | 'bankName' | 'accountNumber' | 'accountName' | 'currency'>;
}

export interface BankAccount {
  id: string;
  userId: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  currency: Currency;
  isVerified: boolean;
  isPrimary: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: LedgerTransactionType;
  description: string;
  amount: number;
  currency: Currency;
  status: string;
  reference: string;
  sourceType?: string;
  sourceId?: string;
  postedAt?: string;
  createdAt: string;
}

export interface PortfolioSummary {
  wallet: WalletSummary;
  wallets: WalletSummary[];
  consolidatedUsd: Money;
  activeInvestments: number;
  totalInvestments: number;
  performanceData: PerformanceDataPoint[];
  allocationData: AllocationItem[];
}

export interface PerformanceDataPoint {
  date: string;
  value: number;
}

export interface AllocationItem {
  name: string;
  value: number;
  percentage: number;
}
