import { ForbiddenException } from '@nestjs/common';
import { WithdrawalsService } from './withdrawals.service';
import { PrismaService } from '../../database/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('WithdrawalsService (compliance & maker-checker)', () => {
  const mockPrisma = {
    platformSetting: { findMany: jest.fn() },
    withdrawal: { findUnique: jest.fn(), findMany: jest.fn(), update: jest.fn() },
    user: { findUnique: jest.fn() },
    bankAccount: { findFirst: jest.fn() },
    $transaction: jest.fn(),
  } as unknown as PrismaService;
  const mockLedger = {
    reserveForWithdrawal: jest.fn(),
    settleWithdrawal: jest.fn(),
    reverseWithdrawalReservation: jest.fn(),
  } as unknown as LedgerService;
  const mockAudit = { log: jest.fn() } as unknown as AuditService;
  const mockNotif = { sendInApp: jest.fn() } as unknown as NotificationsService;

  const service = new WithdrawalsService(mockPrisma, mockLedger, mockAudit, mockNotif);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('blocks withdrawals during 24h security cooldown after password/2FA change', async () => {
    (mockPrisma.platformSetting.findMany as jest.Mock).mockResolvedValue([]);
    (mockPrisma.withdrawal.findUnique as jest.Mock).mockResolvedValue(null);
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'u1',
      email: 'u1@test.local',
      withdrawalHoldUntil: new Date(Date.now() + 3600_000),
      kycProfile: { tier: 2 },
    });

    await expect(
      service.requestWithdrawal('u1', {
        bankAccountId: 'b1',
        amount: 10000,
        currency: 'USD',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('prevents the same admin from performing both first and second approvals on high-value withdrawals', async () => {
    (mockPrisma.$transaction as jest.Mock).mockImplementation(async (fn) => fn(mockPrisma));
    (mockPrisma.withdrawal.findUnique as jest.Mock).mockResolvedValue({
      id: 'w1',
      userId: 'u1',
      status: 'PROCESSING',
      requiresDualApproval: true,
      firstApprovedBy: 'admin-1',
      netAmount: BigInt(6000000),
      currency: 'USD',
      reference: 'WDR-1',
      user: { email: 'u1@test.local' },
    });

    await expect(
      service.approveWithdrawal('w1', 'admin-1', 'admin1@teslainvest.local'),
    ).rejects.toThrow(ForbiddenException);
  });
});

