// Investment types

export type InvestmentStatus = 'PENDING' | 'ACTIVE' | 'MATURED' | 'CANCELLED' | 'FAILED';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type ReturnType = 'FIXED' | 'VARIABLE' | 'RANGE';
export type ReturnFrequency = 'MATURITY' | 'MONTHLY' | 'QUARTERLY';

export interface InvestmentProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  currency: string;
  minAmount: number;
  maxAmount?: number;
  durationDays: number;
  returnRate: number;
  returnType: ReturnType;
  returnFrequency: ReturnFrequency;
  riskLevel: RiskLevel;
  status: string;
  isPublic: boolean;
  subscriptionOpenAt?: string;
  subscriptionCloseAt?: string;
  feeRate: number;
  createdAt: string;
}

export interface Investment {
  id: string;
  userId: string;
  product: InvestmentProduct;
  amount: number;
  currency: string;
  status: InvestmentStatus;
  startDate?: string;
  maturityDate?: string;
  returnRate: number;
  expectedReturn?: number;
  actualReturn?: number;
  feeAmount?: number;
  reference: string;
  createdAt: string;
}

export interface InvestmentReturn {
  id: string;
  investmentId: string;
  amount: number;
  currency: string;
  period?: string;
  status: string;
  postedAt?: string;
  createdAt: string;
}
