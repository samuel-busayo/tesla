import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../database/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  SupportedCurrency,
  bigIntToNumber,
  convertCurrencyMinor,
  convertToUsdMinor,
} from '../../common/utils/money.util';
import { paginated } from '../../common/interceptors/transform.interceptor';
import { InitializeDepositDto } from './dto/initialize-deposit.dto';
import { PaystackPaymentProvider, SandboxPaymentProvider } from './providers/payment.providers';

@Injectable()
export class DepositsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
    private readonly sandboxProvider: SandboxPaymentProvider,
    private readonly paystackProvider: PaystackPaymentProvider,
  ) {}

  private async assertDepositAllowed() {
    const flags = await this.prisma.platformSetting.findMany({
      where: { key: { in: ['MAINTENANCE_MODE', 'PAUSE_DEPOSITS'] } },
    });
    for (const f of flags) {
      if (f.value === true) {
        throw new ServiceUnavailableException({
          code: 'SERVICE_UNAVAILABLE',
          message: 'Deposits are temporarily paused for platform maintenance',
        });
      }
    }
  }

  async initialize(userId: string, dto: InitializeDepositDto, ipAddress?: string) {
    await this.assertDepositAllowed();

    const currency = (dto.currency || 'USD') as SupportedCurrency;
    const providerName = dto.provider || 'SANDBOX';
    const amountMinor = BigInt(dto.amount);

    const idempotencyKey = dto.idempotencyKey || `dep:init:${userId}:${uuidv4()}`;
    const existing = await this.prisma.deposit.findUnique({ where: { idempotencyKey } });
    if (existing) {
      return {
        ...existing,
        amount: bigIntToNumber(existing.amount),
      };
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { kycProfile: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const settings = await this.prisma.platformSetting.findMany({
      where: { key: { in: ['MIN_DEPOSIT_MINOR', 'MAX_DEPOSIT_MINOR'] } },
    });
    const minUsdMinor = BigInt(Number(settings.find((s) => s.key === 'MIN_DEPOSIT_MINOR')?.value ?? 2500));
    const maxUsdMinor = BigInt(Number(settings.find((s) => s.key === 'MAX_DEPOSIT_MINOR')?.value ?? 50000000));

    const minInCurrency = convertCurrencyMinor(minUsdMinor, 'USD', currency);
    const maxInCurrency = convertCurrencyMinor(maxUsdMinor, 'USD', currency);

    if (amountMinor < minInCurrency || amountMinor > maxInCurrency) {
      throw new BadRequestException({
        code: 'INVALID_AMOUNT',
        message: `Deposit amount must be between ${Number(minInCurrency) / 100} and ${Number(maxInCurrency) / 100} ${currency}`,
      });
    }

    // Tiered daily deposit limit check (Tier 1: $5,000 USD eq/day, Tier 2: $250,000 USD eq/day)
    const tier = user.kycProfile?.tier ?? 1;
    const dailyCapUsd = tier >= 2 && user.kycStatus === 'APPROVED' ? 250000_00 : 5000_00;
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);

    const todayDeposits = await this.prisma.deposit.findMany({
      where: { userId, createdAt: { gte: todayStart }, status: { in: ['PENDING', 'PROCESSING', 'COMPLETED'] } },
      select: { amount: true, currency: true },
    });
    const todayTotalUsd = todayDeposits.reduce(
      (sum, d) => sum + convertToUsdMinor(d.amount, d.currency),
      0,
    );
    const proposedUsd = convertToUsdMinor(amountMinor, currency);
    if (todayTotalUsd + proposedUsd > dailyCapUsd) {
      throw new ForbiddenException({
        code: 'WITHDRAWAL_LIMIT',
        message: `Daily KYC Tier ${tier} deposit limit exceeded`,
      });
    }

    const reference = `DEP-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;
    const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const provider = providerName === 'PAYSTACK' ? this.paystackProvider : this.sandboxProvider;

    const initResult = await provider.initializePayment({
      email: user.email,
      amountMinor,
      currency,
      reference,
      callbackUrl: `${frontendUrl}/deposit`,
    });

    const deposit = await this.prisma.$transaction(async (tx) => {
      const created = await tx.deposit.create({
        data: {
          userId,
          amount: amountMinor,
          currency,
          status: 'PENDING',
          provider: providerName,
          providerRef: initResult.providerRef,
          reference,
          idempotencyKey,
          metadata: {
            authorizationUrl: initResult.authorizationUrl,
          } as Prisma.InputJsonValue,
        },
      });

      await tx.paymentAttempt.create({
        data: {
          depositId: created.id,
          provider: providerName,
          providerRef: initResult.providerRef,
          amount: amountMinor,
          currency,
          status: 'INITIALIZED',
          providerData: (initResult.raw ?? Prisma.JsonNull) as Prisma.InputJsonValue,
        },
      });

      await this.audit.log(
        {
          actorId: userId,
          actorEmail: user.email,
          action: 'FINANCIAL.DEPOSIT_INITIALIZED',
          module: 'deposits',
          targetType: 'Deposit',
          targetId: created.id,
          ipAddress,
          afterState: { reference, amount: amountMinor.toString(), currency, provider: providerName },
        },
        tx,
      );

      return created;
    });

    return {
      ...deposit,
      amount: bigIntToNumber(deposit.amount),
      authorizationUrl: initResult.authorizationUrl,
    };
  }

  async confirmSandboxDeposit(userId: string, depositId: string, ipAddress?: string) {
    if (this.config.get<string>('NODE_ENV') === 'production') {
      throw new ForbiddenException('Sandbox confirmation is disabled in production');
    }

    const deposit = await this.prisma.deposit.findFirst({
      where: { id: depositId, userId },
    });
    if (!deposit) throw new NotFoundException('Deposit not found');
    if (deposit.provider !== 'SANDBOX' && deposit.provider !== 'BANK_TRANSFER') {
      throw new BadRequestException('Only Sandbox or Bank Transfer deposits can use sandbox confirmation');
    }

    return this.settleDeposit(deposit.id, 'SANDBOX', deposit.providerRef || deposit.reference, userId, ipAddress);
  }

  async handlePaystackWebhook(rawBody: Buffer, signature: string | undefined, payload: Record<string, unknown>) {
    if (!this.paystackProvider.verifyWebhookSignature(rawBody, signature)) {
      throw new UnauthorizedException('Invalid Paystack webhook signature');
    }

    const eventType = String(payload['event'] || 'unknown');
    const data = (payload['data'] || {}) as Record<string, unknown>;
    const reference = String(data['reference'] || '');
    const eventId = `paystack:${String(data['id'] || reference)}:${eventType}`;

    const existingWebhook = await this.prisma.paymentWebhook.findUnique({ where: { eventId } });
    if (existingWebhook?.isProcessed) {
      return { status: 'already_processed' };
    }

    const webhook = existingWebhook
      ? existingWebhook
      : await this.prisma.paymentWebhook.create({
          data: {
            provider: 'PAYSTACK',
            eventId,
            eventType,
            payload: payload as Prisma.InputJsonValue,
            signature: signature ?? null,
          },
        });

    if (eventType === 'charge.success' && reference) {
      const deposit = await this.prisma.deposit.findUnique({ where: { reference } });
      if (deposit) {
        const verified = await this.paystackProvider.verifyPayment(reference);
        if (verified.verified && verified.amountMinor === deposit.amount) {
          await this.settleDeposit(deposit.id, 'PAYSTACK', verified.providerRef, deposit.userId);
        }
      }
    }

    await this.prisma.paymentWebhook.update({
      where: { id: webhook.id },
      data: { isProcessed: true, processedAt: new Date() },
    });

    return { status: 'processed' };
  }

  async settleDeposit(
    depositId: string,
    provider: string,
    providerRef: string,
    actorId?: string,
    ipAddress?: string,
    manualAdminId?: string,
  ) {
    const settled = await this.prisma.$transaction(
      async (tx) => {
        const deposit = await tx.deposit.findUnique({
          where: { id: depositId },
          include: { user: true },
        });
        if (!deposit) throw new NotFoundException('Deposit not found');

        if (deposit.status === 'COMPLETED') {
          return deposit;
        }

        const updated = await tx.deposit.update({
          where: { id: deposit.id },
          data: {
            status: 'COMPLETED',
            providerRef,
            confirmedAt: new Date(),
            ...(manualAdminId ? { manuallyConfirmedBy: manualAdminId } : {}),
          },
          include: { user: true },
        });

        await this.ledger.recordDeposit(
          {
            depositId: updated.id,
            userId: updated.userId,
            amount: updated.amount,
            currency: updated.currency,
            reference: updated.reference,
            provider,
          },
          tx,
        );

        await tx.paymentAttempt.create({
          data: {
            depositId: updated.id,
            provider,
            providerRef,
            amount: updated.amount,
            currency: updated.currency,
            status: 'SUCCESS',
          },
        });

        await this.audit.log(
          {
            actorId: manualAdminId || actorId || updated.userId,
            actorEmail: updated.user.email,
            action: 'FINANCIAL.DEPOSIT_CONFIRMED',
            module: 'deposits',
            targetType: 'Deposit',
            targetId: updated.id,
            ipAddress,
            afterState: {
              status: 'COMPLETED',
              amount: updated.amount.toString(),
              currency: updated.currency,
            },
          },
          tx,
        );

        return updated;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    await this.notifications.sendInApp({
      userId: settled.userId,
      title: 'Deposit Confirmed',
      body: `Your deposit of ${(Number(settled.amount) / 100).toFixed(2)} ${settled.currency} has been credited to your wallet.`,
      data: { depositId: settled.id, reference: settled.reference },
    });

    return {
      ...settled,
      amount: bigIntToNumber(settled.amount),
    };
  }

  async listForUser(userId: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.DepositWhereInput = { userId };

    const [items, total] = await Promise.all([
      this.prisma.deposit.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.deposit.count({ where }),
    ]);

    return paginated(
      items.map((d) => ({ ...d, amount: bigIntToNumber(d.amount) })),
      total,
      safePage,
      safeLimit,
    );
  }

  async getForUser(userId: string, id: string) {
    const deposit = await this.prisma.deposit.findFirst({
      where: { id, userId },
      include: { paymentAttempts: true },
    });
    if (!deposit) throw new NotFoundException('Deposit not found');
    return {
      ...deposit,
      amount: bigIntToNumber(deposit.amount),
      paymentAttempts: deposit.paymentAttempts.map((a) => ({
        ...a,
        amount: bigIntToNumber(a.amount),
      })),
    };
  }
}

