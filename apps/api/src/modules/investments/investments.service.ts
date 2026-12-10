import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InvestmentStatus, Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../database/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  SUPPORTED_CURRENCIES,
  bigIntToNumber,
  calculateBpsMinor,
  calculateFeeMinor,
  calculateProRataReturnMinor,
} from '../../common/utils/money.util';
import { paginated } from '../../common/interceptors/transform.interceptor';
import {
  CreateInvestmentDto,
  CreateRecurringPlanDto,
  UpdateRecurringPlanDto,
} from './dto/investment.dto';
import { STARTER_REWARD_TIERS, resolveStarterRewardTier } from './starter-plans.config';

@Injectable()
export class InvestmentsService {
  private readonly logger = new Logger(InvestmentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) { }

  async create(userId: string, dto: CreateInvestmentDto, ipAddress?: string) {
    if (!dto.acceptTerms) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'You must accept the fund offering terms and risk disclosure',
      });
    }

    const maintenance = await this.prisma.platformSetting.findUnique({
      where: { key: 'MAINTENANCE_MODE' },
    });
    if (maintenance?.value === true) {
      throw new ServiceUnavailableException('Platform is currently in maintenance mode');
    }

    const idempotencyKey = dto.idempotencyKey || `inv:${userId}:${uuidv4()}`;
    const existing = await this.prisma.investment.findUnique({
      where: { idempotencyKey },
      include: { product: true },
    });
    if (existing) {
      return {
        ...this.serializeInvestment(existing),
        starterReward: null,
      };
    }

    const [user, product] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.investmentProduct.findUnique({
        where: { id: dto.productId },
        include: {
          terms: { where: { isActive: true }, orderBy: { version: 'desc' }, take: 1 },
          _count: { select: { investments: { where: { status: { in: ['ACTIVE', 'MATURED'] } } } } },
        },
      }),
    ]);

    if (!user) throw new NotFoundException('User not found');
    if (!product) throw new NotFoundException('Investment fund not found');
    if (product.status !== 'ACTIVE' || !product.isPublic) {
      throw new BadRequestException('This fund is not currently open for subscriptions');
    }

    const now = new Date();
    if (product.subscriptionOpenAt && now < product.subscriptionOpenAt) {
      throw new BadRequestException('Fund subscription window has not opened yet');
    }
    if (product.subscriptionCloseAt && now > product.subscriptionCloseAt) {
      throw new BadRequestException('Fund subscription window has closed');
    }
    if (product.totalSlots !== null && product._count.investments >= product.totalSlots) {
      throw new BadRequestException('All subscription slots for this fund are filled');
    }

    // Suitability mismatch protection
    if (
      product.riskLevel === 'HIGH' &&
      user.riskTolerance === 'CONSERVATIVE' &&
      !dto.acknowledgeRiskMismatch
    ) {
      throw new ForbiddenException({
        code: 'SUITABILITY_WARNING',
        message:
          'This HIGH risk fund exceeds your CONSERVATIVE risk profile. Pass acknowledgeRiskMismatch=true to confirm.',
      });
    }

    const amountMinor = BigInt(dto.amount);
    if (amountMinor < product.minAmount) {
      throw new BadRequestException({
        code: 'INVALID_AMOUNT',
        message: `Minimum subscription is ${Number(product.minAmount) / 100} ${product.currency}`,
      });
    }
    if (product.maxAmount !== null && amountMinor > product.maxAmount) {
      throw new BadRequestException({
        code: 'INVALID_AMOUNT',
        message: `Maximum subscription is ${Number(product.maxAmount) / 100} ${product.currency}`,
      });
    }

    const feeAmount = calculateFeeMinor(amountMinor, product.feeRate.toString());
    const expectedReturn = calculateProRataReturnMinor(
      amountMinor,
      product.returnRate.toString(),
      product.durationDays,
    );
    const maturityDate = new Date(now.getTime() + product.durationDays * 86400_000);
    const reference = `INV-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;
    const activeTerm = product.terms[0];

    const created = await this.prisma.$transaction(
      async (tx) => {
        const inv = await tx.investment.create({
          data: {
            userId,
            productId: product.id,
            amount: amountMinor,
            currency: product.currency,
            status: 'ACTIVE',
            startDate: now,
            maturityDate,
            returnRate: product.returnRate,
            expectedReturn,
            actualReturn: BigInt(0),
            feeAmount,
            autoReinvest: dto.autoReinvest ?? false,
            acceptedTermId: activeTerm?.id ?? null,
            acceptedTermVersion: activeTerm?.version ?? null,
            termsAcceptedAt: now,
            reference,
            idempotencyKey,
            events: {
              create: [
                {
                  type: 'CREATED',
                  description: `Subscribed to ${product.name}`,
                  performedBy: userId,
                },
                {
                  type: 'ACTIVATED',
                  description: `Allocated ${(Number(amountMinor) / 100).toFixed(2)} ${product.currency} to fund pool`,
                  performedBy: userId,
                },
              ],
            },
          },
          include: { product: true },
        });

        await this.ledger.recordInvestment(
          {
            investmentId: inv.id,
            userId,
            principalAmount: amountMinor,
            feeAmount,
            currency: product.currency,
            productName: product.name,
            reference,
          },
          tx,
        );

        await this.audit.log(
          {
            actorId: userId,
            actorEmail: user.email,
            action: 'FINANCIAL.INVESTMENT_CREATED',
            module: 'investments',
            targetType: 'Investment',
            targetId: inv.id,
            ipAddress,
            afterState: {
              reference,
              productSlug: product.slug,
              amount: amountMinor.toString(),
              feeAmount: feeAmount.toString(),
              currency: product.currency,
              autoReinvest: inv.autoReinvest,
            },
          },
          tx,
        );

        // Process qualifying referral reward if applicable
        await this.processPendingReferralReward(userId, tx);

        // Process one-time first-subscription starter welcome bonus if eligible
        const starterReward = await this.processStarterRewardBonus(
          userId,
          user.email,
          product.currency,
          amountMinor,
          inv.id,
          tx,
        );

        return { inv, starterReward };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.notifications.sendInApp({
      userId,
      title: 'Fund Subscription Confirmed',
      body: `You subscribed ${(Number(amountMinor) / 100).toFixed(2)} ${product.currency} to ${product.name}.`,
      data: { investmentId: created.inv.id, reference },
    });

    if (created.starterReward) {
      await this.notifications.sendInApp({
        userId,
        title: `Welcome Reward Credited (+$${(created.starterReward.bonusAmountMinor / 100).toFixed(2)} USD)`,
        body: `Your first qualifying subscription unlocked the ${created.starterReward.tierLabel} starter bonus in your USD wallet.`,
        data: {
          investmentId: created.inv.id,
          tierId: created.starterReward.tierId,
          bonusAmountMinor: created.starterReward.bonusAmountMinor,
        },
      });
    }

    return {
      ...this.serializeInvestment(created.inv),
      starterReward: created.starterReward,
    };
  }

  async getStarterRewardStatus(userId: string) {
    const rewardIdempotencyKey = `welcome-reward:${userId}`;
    const [enabledSetting, existingTx, priorInvestmentCount] = await Promise.all([
      this.prisma.platformSetting.findUnique({ where: { key: 'WELCOME_REWARD_ENABLED' } }),
      this.prisma.ledgerTransaction.findUnique({
        where: { idempotencyKey: rewardIdempotencyKey },
        include: { entries: true },
      }),
      this.prisma.investment.count({
        where: {
          userId,
          status: { in: ['ACTIVE', 'MATURED', 'CANCELLED'] },
        },
      }),
    ]);

    const enabled = enabledSetting ? enabledSetting.value !== false : true;
    const creditEntry = existingTx?.entries.find((e) => e.entryType === 'CREDIT');
    const meta = (existingTx?.metadata ?? null) as { tierLabel?: string } | null;

    return {
      enabled,
      eligible: enabled && !existingTx && priorInvestmentCount === 0,
      hasInvestedBefore: priorInvestmentCount > 0,
      claimedAmountMinor: creditEntry ? bigIntToNumber(creditEntry.amount) : null,
      claimedTier: meta?.tierLabel ?? null,
      claimedAt: existingTx?.postedAt?.toISOString() ?? null,
      tiers: STARTER_REWARD_TIERS,
    };
  }

  private async processStarterRewardBonus(
    userId: string,
    userEmail: string,
    currency: string,
    amountMinor: bigint,
    investmentId: string,
    tx: Prisma.TransactionClient,
  ): Promise<{ tierId: string; tierLabel: string; bonusAmountMinor: number; currency: 'USD' } | null> {
    const setting = await tx.platformSetting.findUnique({
      where: { key: 'WELCOME_REWARD_ENABLED' },
    });
    if (setting?.value === false) return null;

    const tier = resolveStarterRewardTier(Number(amountMinor), currency);
    if (!tier || tier.welcomeBonusMinor <= 0) return null;

    const rewardIdempotencyKey = `welcome-reward:${userId}`;
    const [existingRewardTx, priorCount] = await Promise.all([
      tx.ledgerTransaction.findUnique({ where: { idempotencyKey: rewardIdempotencyKey } }),
      tx.investment.count({
        where: {
          userId,
          id: { not: investmentId },
          status: { in: ['ACTIVE', 'MATURED', 'CANCELLED'] },
        },
      }),
    ]);

    if (existingRewardTx || priorCount > 0) return null;

    const bonusMinor = BigInt(tier.welcomeBonusMinor);
    const floatAccount = await this.ledger.ensurePlatformAccount('PLATFORM_FLOAT', 'USD', tx);
    const { wallet } = await this.ledger.ensureUserLedgerAccounts(userId, 'USD', tx);

    await this.ledger.postTransaction(
      {
        idempotencyKey: rewardIdempotencyKey,
        description: `Starter welcome bonus (${tier.tierLabel}) on first qualifying subscription`,
        currency: 'USD',
        type: 'ADJUSTMENT',
        sourceType: 'STARTER_REWARD',
        sourceId: investmentId,
        createdBy: userId,
        metadata: { tierId: tier.id, tierLabel: tier.tierLabel },
        entries: [
          {
            accountId: floatAccount.id,
            entryType: 'DEBIT',
            amount: bonusMinor,
            description: `Promotional starter bonus funded (${tier.tierLabel})`,
          },
          {
            accountId: wallet.id,
            entryType: 'CREDIT',
            amount: bonusMinor,
            description: `Credited USD welcome bonus (${tier.tierLabel})`,
          },
        ],
      },
      tx,
    );

    await this.audit.log(
      {
        actorId: userId,
        actorEmail: userEmail,
        action: 'PROMOTION.STARTER_REWARD_CREDITED',
        module: 'investments',
        targetType: 'Investment',
        targetId: investmentId,
        afterState: {
          tierId: tier.id,
          tierLabel: tier.tierLabel,
          bonusAmountMinor: tier.welcomeBonusMinor,
        },
      },
      tx,
    );

    return {
      tierId: tier.id,
      tierLabel: tier.tierLabel,
      bonusAmountMinor: tier.welcomeBonusMinor,
      currency: 'USD',
    };
  }

  private async processPendingReferralReward(referredUserId: string, tx: Prisma.TransactionClient) {
    const referral = await tx.referral.findFirst({
      where: { referredId: referredUserId, status: 'PENDING' },
    });
    if (!referral) return;

    const rewardSetting = await tx.platformSetting.findUnique({
      where: { key: 'REFERRAL_REWARD_MINOR' },
    });
    const rewardMinor = BigInt(Number(rewardSetting?.value ?? 2500));
    if (rewardMinor <= BigInt(0)) return;

    const floatAccount = await this.ledger.ensurePlatformAccount('PLATFORM_FLOAT', 'USD', tx);
    const { wallet } = await this.ledger.ensureUserLedgerAccounts(referral.referrerId, 'USD', tx);

    await this.ledger.postTransaction(
      {
        idempotencyKey: `referral:${referral.id}:reward`,
        description: `Referral bonus credited for qualifying investor subscription`,
        currency: 'USD',
        type: 'ADJUSTMENT',
        sourceType: 'REFERRAL',
        sourceId: referral.id,
        createdBy: referral.referrerId,
        entries: [
          {
            accountId: floatAccount.id,
            entryType: 'DEBIT',
            amount: rewardMinor,
            description: 'Promotional referral bonus funded',
          },
          {
            accountId: wallet.id,
            entryType: 'CREDIT',
            amount: rewardMinor,
            description: 'Credited USD referral reward',
          },
        ],
      },
      tx,
    );

    await tx.referral.update({
      where: { id: referral.id },
      data: { status: 'REWARDED', rewardAmount: rewardMinor, rewardedAt: new Date() },
    });
  }

  async earlyExit(userId: string, investmentId: string, ipAddress?: string) {
    const existing = await this.prisma.investment.findFirst({
      where: { id: investmentId, userId },
      include: { product: true, user: true },
    });
    if (!existing) throw new NotFoundException('Investment not found');
    if (existing.status !== 'ACTIVE') {
      throw new BadRequestException(`Cannot exit investment in status ${existing.status}`);
    }
    if (!existing.product.allowEarlyExit) {
      throw new ForbiddenException('Early redemption is not permitted on this fund');
    }

    const now = new Date();
    const start = existing.startDate ?? existing.createdAt;
    const elapsedDays = Math.max(1, Math.floor((now.getTime() - start.getTime()) / 86400_000));
    const accruedReturn = calculateProRataReturnMinor(
      existing.amount,
      existing.returnRate.toString(),
      Math.min(elapsedDays, existing.product.durationDays),
    );
    const penalty = calculateBpsMinor(existing.amount, existing.product.earlyExitPenaltyBps);

    const updated = await this.prisma.$transaction(
      async (tx) => {
        if (accruedReturn > BigInt(0)) {
          const retRecord = await tx.investmentReturn.create({
            data: {
              investmentId: existing.id,
              amount: accruedReturn,
              currency: existing.currency,
              period: `EARLY_EXIT_DAY_${elapsedDays}`,
              status: 'POSTED',
              postedAt: now,
            },
          });

          await this.ledger.postInvestmentReturn(
            {
              returnId: retRecord.id,
              investmentId: existing.id,
              userId,
              amount: accruedReturn,
              currency: existing.currency,
              productName: existing.product.name,
              period: `Pro-rata (${elapsedDays}d)`,
            },
            tx,
          );
        }

        await this.ledger.settleInvestmentPrincipal(
          {
            investmentId: existing.id,
            userId,
            principalAmount: existing.amount,
            penaltyAmount: penalty,
            currency: existing.currency,
            productName: existing.product.name,
            idempotencySuffix: 'early-exit',
            description: `Early redemption of ${existing.product.name} (${existing.reference})`,
          },
          tx,
        );

        const inv = await tx.investment.update({
          where: { id: existing.id },
          data: {
            status: 'CANCELLED',
            actualReturn: accruedReturn,
            penaltyAmount: penalty,
            earlyExitedAt: now,
            events: {
              create: {
                type: 'CANCELLED',
                description: `Early exit settled after ${elapsedDays} days (penalty ${(Number(penalty) / 100).toFixed(2)} ${existing.currency})`,
                performedBy: userId,
              },
            },
          },
          include: { product: true },
        });

        await this.audit.log(
          {
            actorId: userId,
            actorEmail: existing.user.email,
            action: 'FINANCIAL.INVESTMENT_EARLY_EXIT',
            module: 'investments',
            targetType: 'Investment',
            targetId: inv.id,
            ipAddress,
          },
          tx,
        );

        return inv;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.notifications.sendInApp({
      userId,
      title: 'Early Redemption Completed',
      body: `Early exit for ${existing.product.name} (${existing.reference}) settled to your ${existing.currency} wallet.`,
    });

    return this.serializeInvestment(updated);
  }

  async toggleAutoReinvest(userId: string, investmentId: string, autoReinvest: boolean) {
    const existing = await this.prisma.investment.findFirst({
      where: { id: investmentId, userId },
    });
    if (!existing) throw new NotFoundException('Investment not found');
    if (existing.status !== 'ACTIVE') {
      throw new BadRequestException('Auto-reinvest can only be toggled on active investments');
    }

    const updated = await this.prisma.investment.update({
      where: { id: investmentId },
      data: { autoReinvest },
      include: { product: true },
    });
    return this.serializeInvestment(updated);
  }

  async listForUser(userId: string, status?: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.InvestmentWhereInput = {
      userId,
      ...(status && status !== 'ALL' ? { status: status as InvestmentStatus } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.investment.findMany({
        where,
        include: { product: true },
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.investment.count({ where }),
    ]);

    return paginated(items.map((i) => this.serializeInvestment(i)), total, safePage, safeLimit);
  }

  async getForUser(userId: string, id: string) {
    const inv = await this.prisma.investment.findFirst({
      where: { id, userId },
      include: {
        product: true,
        events: { orderBy: { occurredAt: 'desc' } },
        returns: { orderBy: { createdAt: 'desc' } },
        maturity: true,
      },
    });
    if (!inv) throw new NotFoundException('Investment not found');

    return {
      ...this.serializeInvestment(inv),
      events: inv.events,
      returns: inv.returns.map((r) => ({ ...r, amount: bigIntToNumber(r.amount) })),
      maturity: inv.maturity
        ? {
          ...inv.maturity,
          principalAmount: bigIntToNumber(inv.maturity.principalAmount),
          returnAmount: bigIntToNumber(inv.maturity.returnAmount),
          totalAmount: bigIntToNumber(inv.maturity.totalAmount),
        }
        : null,
    };
  }

  // ─── Recurring DCA Plans ────────────────────────────────
  async listRecurringPlans(userId: string) {
    const plans = await this.prisma.recurringPlan.findMany({
      where: { userId },
      include: { product: { select: { id: true, name: true, slug: true, currency: true, returnRate: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return plans.map((p) => ({
      ...p,
      amount: bigIntToNumber(p.amount),
      product: { ...p.product, returnRate: Number(p.product.returnRate) },
    }));
  }

  async createRecurringPlan(userId: string, dto: CreateRecurringPlanDto) {
    const product = await this.prisma.investmentProduct.findUnique({ where: { id: dto.productId } });
    if (!product || product.status !== 'ACTIVE') {
      throw new NotFoundException('Active investment fund not found');
    }
    const amountMinor = BigInt(dto.amount);
    if (amountMinor < product.minAmount) {
      throw new BadRequestException(`Minimum recurring amount is ${Number(product.minAmount) / 100} ${product.currency}`);
    }

    const nextRunAt = this.computeNextRunDate(new Date(), dto.frequency);
    const created = await this.prisma.recurringPlan.create({
      data: {
        userId,
        productId: product.id,
        amount: amountMinor,
        currency: product.currency,
        frequency: dto.frequency,
        status: 'ACTIVE',
        nextRunAt,
      },
      include: { product: { select: { id: true, name: true, slug: true, currency: true, returnRate: true } } },
    });

    return {
      ...created,
      amount: bigIntToNumber(created.amount),
      product: { ...created.product, returnRate: Number(created.product.returnRate) },
    };
  }

  async updateRecurringPlan(userId: string, id: string, dto: UpdateRecurringPlanDto) {
    const plan = await this.prisma.recurringPlan.findFirst({ where: { id, userId } });
    if (!plan) throw new NotFoundException('Recurring plan not found');
    const updated = await this.prisma.recurringPlan.update({
      where: { id },
      data: { status: dto.status },
    });
    return { ...updated, amount: bigIntToNumber(updated.amount) };
  }

  // ─── Scheduled Settlement & Snapshot Jobs ────────────────
  @Cron(CronExpression.EVERY_HOUR)
  async settleDueInvestments() {
    const due = await this.prisma.investment.findMany({
      where: { status: 'ACTIVE', maturityDate: { lte: new Date() } },
      include: { product: true },
      take: 50,
    });

    let settledCount = 0;
    for (const inv of due) {
      try {
        await this.settleSingleMaturedInvestment(inv.id);
        settledCount++;
      } catch (err) {
        this.logger.error(`Failed settling investment ${inv.id}: ${(err as Error).message}`);
      }
    }
    return { settledCount };
  }

  async settleSingleMaturedInvestment(investmentId: string) {
    return this.prisma.$transaction(
      async (tx) => {
        const inv = await tx.investment.findUnique({
          where: { id: investmentId },
          include: { product: true },
        });
        if (!inv || inv.status !== 'ACTIVE') return null;

        const returnAmount =
          inv.expectedReturn ??
          calculateProRataReturnMinor(inv.amount, inv.returnRate.toString(), inv.product.durationDays);

        if (returnAmount > BigInt(0)) {
          const retRow = await tx.investmentReturn.create({
            data: {
              investmentId: inv.id,
              amount: returnAmount,
              currency: inv.currency,
              period: 'MATURITY',
              status: 'POSTED',
              postedAt: new Date(),
            },
          });

          await this.ledger.postInvestmentReturn(
            {
              returnId: retRow.id,
              investmentId: inv.id,
              userId: inv.userId,
              amount: returnAmount,
              currency: inv.currency,
              productName: inv.product.name,
              period: 'MATURITY',
            },
            tx,
          );
        }

        await this.ledger.settleInvestmentPrincipal(
          {
            investmentId: inv.id,
            userId: inv.userId,
            principalAmount: inv.amount,
            currency: inv.currency,
            productName: inv.product.name,
            idempotencySuffix: 'maturity',
            description: `Matured principal return from ${inv.product.name} (${inv.reference})`,
          },
          tx,
        );

        const matured = await tx.investment.update({
          where: { id: inv.id },
          data: {
            status: 'MATURED',
            actualReturn: returnAmount,
            maturity: {
              create: {
                principalAmount: inv.amount,
                returnAmount,
                totalAmount: inv.amount + returnAmount,
                maturedAt: new Date(),
                settledAt: new Date(),
                status: 'SETTLED',
              },
            },
            events: {
              create: {
                type: 'MATURED',
                description: `Matured with return ${(Number(returnAmount) / 100).toFixed(2)} ${inv.currency}`,
              },
            },
          },
        });

        await this.notifications.sendInApp({
          userId: inv.userId,
          title: 'Investment Matured',
          body: `${inv.product.name} (${inv.reference}) matured. Principal and returns were credited to your ${inv.currency} wallet.`,
        });

        // Auto-reinvest if enabled and fund still active
        if (inv.autoReinvest && inv.product.status === 'ACTIVE') {
          const rolloverAmount = inv.amount + returnAmount;
          const nextExpected = calculateProRataReturnMinor(
            rolloverAmount,
            inv.product.returnRate.toString(),
            inv.product.durationDays,
          );
          const now = new Date();
          const nextMaturity = new Date(now.getTime() + inv.product.durationDays * 86400_000);
          const nextRef = `INV-RLV-${Date.now()}-${uuidv4().slice(0, 6).toUpperCase()}`;

          const rollover = await tx.investment.create({
            data: {
              userId: inv.userId,
              productId: inv.productId,
              amount: rolloverAmount,
              currency: inv.currency,
              status: 'ACTIVE',
              startDate: now,
              maturityDate: nextMaturity,
              returnRate: inv.product.returnRate,
              expectedReturn: nextExpected,
              actualReturn: BigInt(0),
              feeAmount: BigInt(0),
              autoReinvest: true,
              acceptedTermId: inv.acceptedTermId,
              acceptedTermVersion: inv.acceptedTermVersion,
              termsAcceptedAt: inv.termsAcceptedAt,
              reference: nextRef,
              idempotencyKey: `rollover:${inv.id}`,
              events: {
                create: {
                  type: 'ACTIVATED',
                  description: `Auto-reinvested from matured position ${inv.reference}`,
                },
              },
            },
          });

          await this.ledger.recordInvestment(
            {
              investmentId: rollover.id,
              userId: inv.userId,
              principalAmount: rolloverAmount,
              feeAmount: BigInt(0),
              currency: inv.currency,
              productName: inv.product.name,
              reference: nextRef,
            },
            tx,
          );
        }

        return matured;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async captureDailySnapshots() {
    const users = await this.prisma.user.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true },
    });
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    let snapshotCount = 0;

    for (const u of users) {
      for (const currency of SUPPORTED_CURRENCIES) {
        const accounts = await this.ledger.ensureUserLedgerAccounts(u.id, currency);
        const walletBalance = await this.ledger.getAccountBalance(accounts.wallet.id);
        const [activeAgg, returnsAgg] = await Promise.all([
          this.prisma.investment.aggregate({
            where: { userId: u.id, currency, status: 'ACTIVE' },
            _sum: { amount: true },
            _count: true,
          }),
          this.prisma.investmentReturn.aggregate({
            where: { investment: { userId: u.id }, currency, status: 'POSTED' },
            _sum: { amount: true },
          }),
        ]);

        const totalInvested = activeAgg._sum.amount ?? BigInt(0);
        const totalReturns = returnsAgg._sum.amount ?? BigInt(0);

        if (walletBalance === BigInt(0) && totalInvested === BigInt(0) && currency !== 'USD') {
          continue;
        }

        await this.prisma.portfolioSnapshot.upsert({
          where: {
            userId_currency_snapshotDate: {
              userId: u.id,
              currency,
              snapshotDate: today,
            },
          },
          update: {
            walletBalance,
            totalInvested,
            totalReturns,
            activeInvestments: activeAgg._count,
          },
          create: {
            userId: u.id,
            currency,
            walletBalance,
            totalInvested,
            totalReturns,
            activeInvestments: activeAgg._count,
            snapshotDate: today,
          },
        });
        snapshotCount++;
      }
    }

    return { snapshotCount };
  }

  @Cron(CronExpression.EVERY_HOUR)
  async processRecurringPlans() {
    const duePlans = await this.prisma.recurringPlan.findMany({
      where: { status: 'ACTIVE', nextRunAt: { lte: new Date() } },
      take: 25,
    });

    let executedCount = 0;
    let skippedCount = 0;

    for (const plan of duePlans) {
      try {
        await this.create(plan.userId, {
          productId: plan.productId,
          amount: Number(plan.amount),
          acceptTerms: true,
          idempotencyKey: `dca:${plan.id}:${plan.nextRunAt.toISOString()}`,
        });
        await this.prisma.recurringPlan.update({
          where: { id: plan.id },
          data: {
            lastRunAt: new Date(),
            nextRunAt: this.computeNextRunDate(plan.nextRunAt, plan.frequency),
          },
        });
        executedCount++;
      } catch (err) {
        skippedCount++;
        this.logger.warn(`Recurring plan ${plan.id} skipped: ${(err as Error).message}`);
      }
    }

    return { executedCount, skippedCount };
  }

  private computeNextRunDate(base: Date, frequency: string): Date {
    const next = new Date(base);
    const days = frequency === 'WEEKLY' ? 7 : frequency === 'BIWEEKLY' ? 14 : 30;
    next.setUTCDate(next.getUTCDate() + days);
    return next;
  }

  serializeInvestment<
    T extends {
      amount: bigint;
      expectedReturn: bigint | null;
      actualReturn: bigint | null;
      feeAmount: bigint | null;
      penaltyAmount?: bigint | null;
      returnRate: Prisma.Decimal;
      product?: {
        minAmount: bigint;
        maxAmount: bigint | null;
        returnRate: Prisma.Decimal;
        feeRate: Prisma.Decimal;
      };
    },
  >(inv: T) {
    return {
      ...inv,
      amount: bigIntToNumber(inv.amount),
      expectedReturn: inv.expectedReturn !== null ? bigIntToNumber(inv.expectedReturn) : null,
      actualReturn: inv.actualReturn !== null ? bigIntToNumber(inv.actualReturn) : null,
      feeAmount: inv.feeAmount !== null ? bigIntToNumber(inv.feeAmount) : null,
      penaltyAmount:
        inv.penaltyAmount !== undefined && inv.penaltyAmount !== null
          ? bigIntToNumber(inv.penaltyAmount)
          : null,
      returnRate: Number(inv.returnRate),
      ...(inv.product
        ? {
          product: {
            ...inv.product,
            minAmount: bigIntToNumber(inv.product.minAmount),
            maxAmount: inv.product.maxAmount !== null ? bigIntToNumber(inv.product.maxAmount) : null,
            returnRate: Number(inv.product.returnRate),
            feeRate: Number(inv.product.feeRate),
          },
        }
        : {}),
    };
  }
}
