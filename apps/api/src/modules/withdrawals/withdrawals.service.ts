import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../database/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  SupportedCurrency,
  bigIntToNumber,
  calculateBpsMinor,
  convertCurrencyMinor,
  convertToUsdMinor,
} from '../../common/utils/money.util';
import { paginated } from '../../common/interceptors/transform.interceptor';
import { CreateWithdrawalDto } from './dto/create-withdrawal.dto';

@Injectable()
export class WithdrawalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private async assertWithdrawalsAllowed() {
    const flags = await this.prisma.platformSetting.findMany({
      where: { key: { in: ['MAINTENANCE_MODE', 'PAUSE_WITHDRAWALS'] } },
    });
    for (const f of flags) {
      if (f.value === true) {
        throw new ServiceUnavailableException({
          code: 'SERVICE_UNAVAILABLE',
          message: 'Withdrawals are temporarily paused for platform maintenance',
        });
      }
    }
  }

  async requestWithdrawal(userId: string, dto: CreateWithdrawalDto, ipAddress?: string) {
    await this.assertWithdrawalsAllowed();

    const idempotencyKey = dto.idempotencyKey || `wd:req:${userId}:${uuidv4()}`;
    const existing = await this.prisma.withdrawal.findUnique({ where: { idempotencyKey } });
    if (existing) {
      return this.serializeWithdrawal(existing);
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { kycProfile: true },
    });
    if (!user) throw new NotFoundException('User not found');

    if (user.withdrawalHoldUntil && user.withdrawalHoldUntil > new Date()) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: `Withdrawals are temporarily held until ${user.withdrawalHoldUntil.toISOString()} due to a recent security change.`,
      });
    }

    const currency = (dto.currency || 'USD') as SupportedCurrency;
    const bankAccount = await this.prisma.bankAccount.findFirst({
      where: { id: dto.bankAccountId, userId, isActive: true },
    });
    if (!bankAccount) {
      throw new NotFoundException('Bank account not found');
    }
    if (!bankAccount.isVerified) {
      throw new BadRequestException('Please verify this bank account before requesting a withdrawal');
    }
    if (bankAccount.currency !== currency) {
      throw new BadRequestException(`Bank account currency (${bankAccount.currency}) does not match ${currency}`);
    }

    const settings = await this.prisma.platformSetting.findMany({
      where: {
        key: {
          in: [
            'MIN_WITHDRAWAL_MINOR',
            'WITHDRAWAL_FEE_BPS',
            'DUAL_APPROVAL_THRESHOLD_MINOR',
            'TIER1_DAILY_WITHDRAWAL_LIMIT_MINOR',
            'TIER2_DAILY_WITHDRAWAL_LIMIT_MINOR',
          ],
        },
      },
    });
    const getSetting = (k: string, def: number) =>
      Number(settings.find((s) => s.key === k)?.value ?? def);

    const amountMinor = BigInt(dto.amount);
    const minUsdMinor = BigInt(getSetting('MIN_WITHDRAWAL_MINOR', 2500));
    const minInCurrency = convertCurrencyMinor(minUsdMinor, 'USD', currency);
    if (amountMinor < minInCurrency) {
      throw new BadRequestException({
        code: 'INVALID_AMOUNT',
        message: `Minimum withdrawal is ${Number(minInCurrency) / 100} ${currency}`,
      });
    }

    const feeBps = getSetting('WITHDRAWAL_FEE_BPS', 50);
    const fee = calculateBpsMinor(amountMinor, feeBps);
    const netAmount = amountMinor - fee;
    if (netAmount <= BigInt(0)) {
      throw new BadRequestException('Withdrawal amount is too small after fees');
    }

    // Tiered daily withdrawal limit
    const tier = user.kycProfile?.tier ?? 1;
    const dailyCapUsd =
      tier >= 2
        ? getSetting('TIER2_DAILY_WITHDRAWAL_LIMIT_MINOR', 25000000)
        : getSetting('TIER1_DAILY_WITHDRAWAL_LIMIT_MINOR', 500000);

    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const todayWithdrawals = await this.prisma.withdrawal.findMany({
      where: {
        userId,
        requestedAt: { gte: todayStart },
        status: { in: ['PENDING', 'PROCESSING', 'COMPLETED'] },
      },
      select: { amount: true, currency: true },
    });
    const todayUsd = todayWithdrawals.reduce(
      (sum, w) => sum + convertToUsdMinor(w.amount, w.currency),
      0,
    );
    const proposedUsd = convertToUsdMinor(amountMinor, currency);
    if (todayUsd + proposedUsd > dailyCapUsd) {
      throw new ForbiddenException({
        code: 'WITHDRAWAL_LIMIT',
        message: `Daily KYC Tier ${tier} withdrawal limit exceeded`,
      });
    }

    const dualThresholdUsd = getSetting('DUAL_APPROVAL_THRESHOLD_MINOR', 5000000);
    const requiresDualApproval = proposedUsd >= dualThresholdUsd;
    const reference = `WDR-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;

    const created = await this.prisma.$transaction(
      async (tx) => {
        const withdrawal = await tx.withdrawal.create({
          data: {
            userId,
            bankAccountId: bankAccount.id,
            amount: amountMinor,
            fee,
            netAmount,
            currency,
            status: 'PENDING',
            provider: 'BANK_TRANSFER',
            reference,
            idempotencyKey,
            requiresDualApproval,
          },
          include: { bankAccount: true },
        });

        await this.ledger.reserveForWithdrawal(
          {
            withdrawalId: withdrawal.id,
            userId,
            amount: amountMinor,
            fee,
            currency,
            reference,
          },
          tx,
        );

        await this.audit.log(
          {
            actorId: userId,
            actorEmail: user.email,
            action: 'FINANCIAL.WITHDRAWAL_REQUESTED',
            module: 'withdrawals',
            targetType: 'Withdrawal',
            targetId: withdrawal.id,
            ipAddress,
            afterState: {
              reference,
              amount: amountMinor.toString(),
              fee: fee.toString(),
              netAmount: netAmount.toString(),
              currency,
              requiresDualApproval,
            },
          },
          tx,
        );

        return withdrawal;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.notifications.sendInApp({
      userId,
      title: 'Withdrawal Requested',
      body: `Withdrawal ${reference} for ${(Number(netAmount) / 100).toFixed(2)} ${currency} has been reserved and queued for approval.`,
      data: { withdrawalId: created.id, reference },
    });

    return this.serializeWithdrawal(created);
  }

  async approveWithdrawal(withdrawalId: string, adminId: string, adminEmail: string, ipAddress?: string) {
    const result = await this.prisma.$transaction(
      async (tx) => {
        const w = await tx.withdrawal.findUnique({
          where: { id: withdrawalId },
          include: { user: true },
        });
        if (!w) throw new NotFoundException('Withdrawal not found');
        if (w.status !== 'PENDING' && w.status !== 'PROCESSING') {
          throw new BadRequestException(`Cannot approve withdrawal in status ${w.status}`);
        }

        // Maker-checker dual approval for high-value withdrawals
        if (w.requiresDualApproval && !w.firstApprovedBy) {
          const staged = await tx.withdrawal.update({
            where: { id: w.id },
            data: {
              status: 'PROCESSING',
              firstApprovedBy: adminId,
              firstApprovedAt: new Date(),
            },
          });

          await this.audit.log(
            {
              actorId: adminId,
              actorEmail: adminEmail,
              action: 'FINANCIAL.WITHDRAWAL_FIRST_APPROVAL',
              module: 'withdrawals',
              targetType: 'Withdrawal',
              targetId: w.id,
              ipAddress,
            },
            tx,
          );

          return { stage: 'AWAITING_SECOND_APPROVAL', withdrawal: staged };
        }

        if (w.requiresDualApproval && w.firstApprovedBy === adminId) {
          throw new ForbiddenException(
            'High-value withdrawals require approval from a second distinct administrator',
          );
        }

        const completed = await tx.withdrawal.update({
          where: { id: w.id },
          data: {
            status: 'COMPLETED',
            approvedBy: adminId,
            approvedAt: new Date(),
            processedAt: new Date(),
            completedAt: new Date(),
            providerRef: `PAYOUT-${uuidv4().slice(0, 10).toUpperCase()}`,
          },
        });

        await this.ledger.settleWithdrawal(
          {
            withdrawalId: w.id,
            userId: w.userId,
            netAmount: w.netAmount,
            currency: w.currency,
            reference: w.reference,
            adminId,
          },
          tx,
        );

        await this.audit.log(
          {
            actorId: adminId,
            actorEmail: adminEmail,
            action: 'FINANCIAL.WITHDRAWAL_APPROVED',
            module: 'withdrawals',
            targetType: 'Withdrawal',
            targetId: w.id,
            ipAddress,
            afterState: { status: 'COMPLETED', netAmount: w.netAmount.toString() },
          },
          tx,
        );

        return { stage: 'COMPLETED', withdrawal: completed };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    if (result.stage === 'COMPLETED') {
      await this.notifications.sendInApp({
        userId: result.withdrawal.userId,
        title: 'Withdrawal Settled',
        body: `Your withdrawal ${result.withdrawal.reference} has been approved and disbursed.`,
      });
    }

    return {
      stage: result.stage,
      withdrawal: this.serializeWithdrawal(result.withdrawal),
    };
  }

  async rejectWithdrawal(
    withdrawalId: string,
    reason: string,
    adminId: string,
    adminEmail: string,
    ipAddress?: string,
  ) {
    const rejected = await this.prisma.$transaction(
      async (tx) => {
        const w = await tx.withdrawal.findUnique({ where: { id: withdrawalId } });
        if (!w) throw new NotFoundException('Withdrawal not found');
        if (w.status !== 'PENDING' && w.status !== 'PROCESSING') {
          throw new BadRequestException(`Cannot reject withdrawal in status ${w.status}`);
        }

        const updated = await tx.withdrawal.update({
          where: { id: w.id },
          data: {
            status: 'REJECTED',
            rejectionReason: reason,
            processedAt: new Date(),
          },
        });

        await this.ledger.reverseWithdrawalReservation(
          {
            withdrawalId: w.id,
            userId: w.userId,
            netAmount: w.netAmount,
            fee: w.fee,
            currency: w.currency,
            reference: w.reference,
            reason,
            actorId: adminId,
          },
          tx,
        );

        await this.audit.log(
          {
            actorId: adminId,
            actorEmail: adminEmail,
            action: 'FINANCIAL.WITHDRAWAL_REJECTED',
            module: 'withdrawals',
            targetType: 'Withdrawal',
            targetId: w.id,
            ipAddress,
            afterState: { status: 'REJECTED', reason },
          },
          tx,
        );

        return updated;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.notifications.sendInApp({
      userId: rejected.userId,
      title: 'Withdrawal Rejected & Refunded',
      body: `Your withdrawal ${rejected.reference} was rejected (${reason}). Reserved funds have been restored to your wallet.`,
    });

    return this.serializeWithdrawal(rejected);
  }

  async listForUser(userId: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.WithdrawalWhereInput = { userId };

    const [items, total] = await Promise.all([
      this.prisma.withdrawal.findMany({
        where,
        include: {
          bankAccount: { select: { id: true, bankName: true, accountNumber: true, accountName: true, currency: true } },
        },
        orderBy: { requestedAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.withdrawal.count({ where }),
    ]);

    return paginated(items.map((w) => this.serializeWithdrawal(w)), total, safePage, safeLimit);
  }

  async getForUser(userId: string, id: string) {
    const w = await this.prisma.withdrawal.findFirst({
      where: { id, userId },
      include: { bankAccount: true },
    });
    if (!w) throw new NotFoundException('Withdrawal not found');
    return this.serializeWithdrawal(w);
  }

  serializeWithdrawal<T extends { amount: bigint; fee: bigint; netAmount: bigint }>(w: T) {
    return {
      ...w,
      amount: bigIntToNumber(w.amount),
      fee: bigIntToNumber(w.fee),
      netAmount: bigIntToNumber(w.netAmount),
    };
  }
}

