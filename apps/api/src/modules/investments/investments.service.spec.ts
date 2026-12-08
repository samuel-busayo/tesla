import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { InvestmentsService } from './investments.service';
import { PrismaService } from '../../database/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('InvestmentsService (unit business rules)', () => {
  const mockPrisma = {
    platformSetting: { findUnique: jest.fn() },
    investment: { findUnique: jest.fn() },
    user: { findUnique: jest.fn() },
    investmentProduct: { findUnique: jest.fn() },
  } as unknown as PrismaService;
  const mockLedger = {} as LedgerService;
  const mockAudit = { log: jest.fn() } as unknown as AuditService;
  const mockNotif = { sendInApp: jest.fn() } as unknown as NotificationsService;

  const service = new InvestmentsService(mockPrisma, mockLedger, mockAudit, mockNotif);

  beforeEach(() => {
    jest.clearAllMocks();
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
});

