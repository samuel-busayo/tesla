import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { InvestmentsService } from './investments.service';
import { resolveStarterRewardTier } from './starter-plans.config';
import { PrismaService } from '../../database/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('InvestmentsService (unit business rules)', () => {
  const mockPrisma = {
    platformSetting: { findUnique: jest.fn() },
    investment: { findUnique: jest.fn(), count: jest.fn() },
    user: { findUnique: jest.fn() },
    investmentProduct: { findUnique: jest.fn() },
    $transaction: jest.fn(),
  } as unknown as PrismaService;
  const mockLedger = {
    recordInvestment: jest.fn(),
    ensurePlatformAccount: jest.fn(),
    ensureUserLedgerAccounts: jest.fn(),
    postTransaction: jest.fn(),
  } as unknown as LedgerService;
  const mockAudit = { log: jest.fn() } as unknown as AuditService;
  const mockNotif = { sendInApp: jest.fn() } as unknown as NotificationsService;

  const service = new InvestmentsService(mockPrisma, mockLedger, mockAudit, mockNotif);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('resolves starter Elite & Diamond reward tiers deterministically', () => {
    expect(resolveStarterRewardTier(50_00, 'USD')).toBeNull();
    expect(resolveStarterRewardTier(100_00, 'EUR')).toBeNull();
    expect(resolveStarterRewardTier(100_00, 'USD')?.tierLabel).toBe('Elite 100');
    expect(resolveStarterRewardTier(100_00, 'USD')?.welcomeBonusMinor).toBe(10_00);
    expect(resolveStarterRewardTier(500_00, 'USD')?.welcomeBonusMinor).toBe(35_00);
    expect(resolveStarterRewardTier(5000_00, 'USD')?.tierLabel).toBe('Diamond 5,000');
    expect(resolveStarterRewardTier(5000_00, 'USD')?.welcomeBonusMinor).toBe(250_00);
    expect(resolveStarterRewardTier(50000_00, 'USD')?.welcomeBonusMinor).toBe(500_00);
  });

  it('rejects subscription if terms are not accepted', async () => {
    await expect(
      service.create('user-1', {
        productId: 'prod-1',
        amount: 50000,
        acceptTerms: false,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces suitability warning when conservative investor selects HIGH risk fund without acknowledgment', async () => {
    (mockPrisma.platformSetting.findUnique as jest.Mock).mockResolvedValue({ value: false });
    (mockPrisma.investment.findUnique as jest.Mock).mockResolvedValue(null);
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'user-1',
      email: 'c@test.local',
      riskTolerance: 'CONSERVATIVE',
    });
    (mockPrisma.investmentProduct.findUnique as jest.Mock).mockResolvedValue({
      id: 'prod-high',
      slug: 'ai-fund',
      name: 'AI Fund',
      status: 'ACTIVE',
      isPublic: true,
      currency: 'USD',
      minAmount: BigInt(10000),
      maxAmount: null,
      durationDays: 365,
      returnRate: new Prisma.Decimal(14.5),
      feeRate: new Prisma.Decimal(1.0),
      riskLevel: 'HIGH',
      totalSlots: null,
      subscriptionOpenAt: null,
      subscriptionCloseAt: null,
      terms: [{ id: 'term-1', version: 1 }],
      _count: { investments: 0 },
    });

    await expect(
      service.create('user-1', {
        productId: 'prod-high',
        amount: 100000,
        acceptTerms: true,
        acknowledgeRiskMismatch: false,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('credits one-time starter reward bonus on qualifying first USD subscription', async () => {
    (mockPrisma.platformSetting.findUnique as jest.Mock).mockResolvedValue({ value: false });
    (mockPrisma.investment.findUnique as jest.Mock).mockResolvedValue(null);
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'user-new',
      email: 'new@test.local',
      riskTolerance: 'MODERATE',
    });
    (mockPrisma.investmentProduct.findUnique as jest.Mock).mockResolvedValue({
      id: 'prod-clean',
      slug: 'gigafactory-clean-energy-fund',
      name: 'Gigafactory Clean Energy Growth Fund',
      status: 'ACTIVE',
      isPublic: true,
      currency: 'USD',
      minAmount: BigInt(50000),
      maxAmount: null,
      durationDays: 180,
      returnRate: new Prisma.Decimal(11.75),
      feeRate: new Prisma.Decimal(1.0),
      riskLevel: 'MEDIUM',
      totalSlots: null,
      subscriptionOpenAt: null,
      subscriptionCloseAt: null,
      terms: [{ id: 'term-1', version: 1 }],
      _count: { investments: 0 },
    });

    const mockTx = {
      investment: {
        create: jest.fn().mockResolvedValue({
          id: 'inv-1',
          userId: 'user-new',
          productId: 'prod-clean',
          amount: BigInt(50000),
          currency: 'USD',
          status: 'ACTIVE',
          returnRate: new Prisma.Decimal(11.75),
          expectedReturn: BigInt(2897),
          actualReturn: BigInt(0),
          feeAmount: BigInt(500),
          reference: 'INV-TEST-1',
          product: {
            id: 'prod-clean',
            minAmount: BigInt(50000),
            maxAmount: null,
            returnRate: new Prisma.Decimal(11.75),
            feeRate: new Prisma.Decimal(1.0),
          },
        }),
        count: jest.fn().mockResolvedValue(0),
      },
      referral: { findFirst: jest.fn().mockResolvedValue(null) },
      platformSetting: { findUnique: jest.fn().mockResolvedValue({ value: true }) },
      ledgerTransaction: { findUnique: jest.fn().mockResolvedValue(null) },
    };

    (mockPrisma.$transaction as jest.Mock).mockImplementation(async (cb) => cb(mockTx));
    (mockLedger.ensurePlatformAccount as jest.Mock).mockResolvedValue({ id: 'acct-float' });
    (mockLedger.ensureUserLedgerAccounts as jest.Mock).mockResolvedValue({
      wallet: { id: 'acct-wallet' },
    });

    const result = await service.create('user-new', {
      productId: 'prod-clean',
      amount: 50000,
      acceptTerms: true,
    });

    expect(result.starterReward).toEqual({
      tierId: 'elite-500',
      tierLabel: 'Elite 500',
      bonusAmountMinor: 3500,
      currency: 'USD',
    });
    expect(mockLedger.postTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: 'welcome-reward:user-new',
        sourceType: 'STARTER_REWARD',
      }),
      mockTx,
    );
  });
});

