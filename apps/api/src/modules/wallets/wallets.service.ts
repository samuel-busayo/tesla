import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../database/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { AuditService } from '../audit/audit.service';
import {
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
  bigIntToNumber,
  convertToUsdMinor,
} from '../../common/utils/money.util';
import { paginated } from '../../common/interceptors/transform.interceptor';
import { ConvertCurrencyDto } from './dto/convert-currency.dto';

@Injectable()
export class WalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly audit: AuditService,
  ) {}

  async getWalletOverview(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { primaryCurrency: true },
    });
    const primaryCurrency = (user?.primaryCurrency || 'USD') as SupportedCurrency;

    const wallets: Array<{
      currency: SupportedCurrency;
      walletBalance: { amount: number; currency: SupportedCurrency };
      totalInvested: { amount: number; currency: SupportedCurrency };
      totalReturns: { amount: number; currency: SupportedCurrency };
      reservedBalance: { amount: number; currency: SupportedCurrency };
      availableBalance: { amount: number; currency: SupportedCurrency };
    }> = [];

    let consolidatedUsdMinor = 0;

    for (const currency of SUPPORTED_CURRENCIES) {
      const accounts = await this.ledger.ensureUserLedgerAccounts(userId, currency);
      const availableMinor = await this.ledger.getAccountBalance(accounts.wallet.id);
      const reservedAccountMinor = await this.ledger.getAccountBalance(accounts.reserved.id);

      const [activeInvestedAgg, returnsAgg, pendingWithdrawalsAgg] = await Promise.all([
        this.prisma.investment.aggregate({
          where: { userId, currency, status: 'ACTIVE' },
          _sum: { amount: true },
        }),
        this.prisma.investmentReturn.aggregate({
          where: { investment: { userId }, currency, status: 'POSTED' },
          _sum: { amount: true },
        }),
        this.prisma.withdrawal.aggregate({
          where: { userId, currency, status: { in: ['PENDING', 'PROCESSING'] } },
          _sum: { amount: true },
        }),
      ]);

      const totalInvestedMinor = activeInvestedAgg._sum.amount ?? BigInt(0);
      const totalReturnsMinor = returnsAgg._sum.amount ?? BigInt(0);
      const pendingWithdrawalMinor = pendingWithdrawalsAgg._sum.amount ?? BigInt(0);
      const reservedTotalMinor = reservedAccountMinor + pendingWithdrawalMinor;

      const availableNum = bigIntToNumber(availableMinor);
      const totalInvestedNum = bigIntToNumber(totalInvestedMinor);

      consolidatedUsdMinor += convertToUsdMinor(availableMinor + totalInvestedMinor, currency);

      wallets.push({
        currency,
        walletBalance: { amount: availableNum, currency },
        availableBalance: { amount: availableNum, currency },
        reservedBalance: { amount: bigIntToNumber(reservedTotalMinor), currency },
        totalInvested: { amount: totalInvestedNum, currency },
        totalReturns: { amount: bigIntToNumber(totalReturnsMinor), currency },
      });
    }

    const primaryWallet = wallets.find((w) => w.currency === primaryCurrency) || wallets[0];

    return {
      primaryCurrency,
      consolidatedUsd: { amount: consolidatedUsdMinor, currency: 'USD' as const },
      primaryWallet,
      wallets,
    };
  }

  async getUserLedgerEntries(userId: string, currency?: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));

    const where: Prisma.LedgerEntryWhereInput = {
      account: { userId, ...(currency ? { currency } : {}) },
    };

    const [items, total] = await Promise.all([
      this.prisma.ledgerEntry.findMany({
        where,
        include: {
          account: { select: { code: true, name: true, currency: true } },
          transaction: {
            select: { id: true, reference: true, type: true, description: true, status: true, postedAt: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.ledgerEntry.count({ where }),
    ]);

    return paginated(
      items.map((e) => ({
        id: e.id,
        transactionId: e.transactionId,
        reference: e.transaction.reference,
        transactionType: e.transaction.type,
        transactionStatus: e.transaction.status,
        accountCode: e.account.code,
        accountName: e.account.name,
        entryType: e.entryType,
        amount: bigIntToNumber(e.amount),
        currency: e.currency,
        balanceAfter: e.balanceAfter !== null ? bigIntToNumber(e.balanceAfter) : null,
        description: e.description || e.transaction.description,
        createdAt: e.createdAt,
      })),
      total,
      safePage,
      safeLimit,
    );
  }

  async listFxRates() {
    const rates = await this.prisma.exchangeRate.findMany({
      where: { isActive: true },
      orderBy: [{ baseCurrency: 'asc' }, { quoteCurrency: 'asc' }],
    });
    return rates.map((r) => ({
      id: r.id,
      baseCurrency: r.baseCurrency,
      quoteCurrency: r.quoteCurrency,
      rate: Number(r.rate),
      spreadBps: r.spreadBps,
      updatedAt: r.updatedAt,
    }));
  }

  async convertCurrency(userId: string, dto: ConvertCurrencyDto, ipAddress?: string) {
    if (dto.fromCurrency === dto.toCurrency) {
      throw new BadRequestException('Source and destination currencies must differ');
    }

    const idempotencyKey = dto.idempotencyKey || `fx:${userId}:${uuidv4()}`;
    const existing = await this.prisma.fxConversion.findUnique({ where: { idempotencyKey } });
    if (existing) {
      return {
        ...existing,
        fromAmount: bigIntToNumber(existing.fromAmount),
        toAmount: bigIntToNumber(existing.toAmount),
        feeAmount: bigIntToNumber(existing.feeAmount),
        appliedRate: Number(existing.appliedRate),
      };
    }

    const rateRecord = await this.prisma.exchangeRate.findUnique({
      where: {
        baseCurrency_quoteCurrency: {
          baseCurrency: dto.fromCurrency,
          quoteCurrency: dto.toCurrency,
        },
      },
    });

    if (!rateRecord || !rateRecord.isActive) {
      throw new NotFoundException(`No active FX rate configured for ${dto.fromCurrency}/${dto.toCurrency}`);
    }

    const fromAmount = BigInt(dto.amount);
    const rateScaled = BigInt(Math.round(Number(rateRecord.rate) * 100_000_000));
    const grossToAmount = (fromAmount * rateScaled) / BigInt(100_000_000);
    if (grossToAmount <= BigInt(0)) {
      throw new BadRequestException('Converted amount is too small to settle');
    }

    const feeAmount = this.ledger.computeFxFee(grossToAmount, rateRecord.spreadBps);
    const toAmount = grossToAmount - feeAmount;
    if (toAmount <= BigInt(0)) {
      throw new BadRequestException('Net converted amount must be positive');
    }

    const reference = `FX-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;

    const conversion = await this.prisma.$transaction(
      async (tx) => {
        const created = await tx.fxConversion.create({
          data: {
            userId,
            fromCurrency: dto.fromCurrency,
            toCurrency: dto.toCurrency,
            fromAmount,
            toAmount,
            feeAmount,
            appliedRate: rateRecord.rate,
            reference,
            idempotencyKey,
          },
        });

        await this.ledger.recordFxConversion(
          {
            conversionId: created.id,
            userId,
            fromCurrency: dto.fromCurrency,
            toCurrency: dto.toCurrency,
            fromAmount,
            toAmount,
            feeAmount,
            reference,
          },
          tx,
        );

        await this.audit.log(
          {
            actorId: userId,
            action: 'FINANCIAL.FX_CONVERSION',
            module: 'wallets',
            targetType: 'FxConversion',
            targetId: created.id,
            afterState: {
              fromCurrency: dto.fromCurrency,
              toCurrency: dto.toCurrency,
              fromAmount: fromAmount.toString(),
              toAmount: toAmount.toString(),
              feeAmount: feeAmount.toString(),
            },
            ipAddress,
          },
          tx,
        );

        return created;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    return {
      ...conversion,
      fromAmount: bigIntToNumber(conversion.fromAmount),
      toAmount: bigIntToNumber(conversion.toAmount),
      feeAmount: bigIntToNumber(conversion.feeAmount),
      appliedRate: Number(conversion.appliedRate),
    };
  }
}

