import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LedgerAccountType, LedgerEntryType, LedgerTransactionType, Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../database/prisma.service';
import {
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
  bigIntToNumber,
  calculateBpsMinor,
} from '../../common/utils/money.util';
import { paginated } from '../../common/interceptors/transform.interceptor';

export interface LedgerEntryInput {
  accountId: string;
  entryType: LedgerEntryType;
  amount: bigint;
  description?: string;
  requireSufficientBalance?: boolean;
}

export interface PostLedgerTransactionInput {
  idempotencyKey: string;
  description: string;
  currency: string;
  type: LedgerTransactionType;
  sourceType?: string;
  sourceId?: string;
  reversalOfId?: string;
  createdBy?: string;
  metadata?: Record<string, unknown>;
  entries: LedgerEntryInput[];
}

@Injectable()
export class LedgerService {
  constructor(private readonly prisma: PrismaService) {}

  private isDebitNormal(type: LedgerAccountType): boolean {
    return type === 'ASSET' || type === 'EXPENSE';
  }

  private signedDelta(accountType: LedgerAccountType, entryType: LedgerEntryType, amount: bigint): bigint {
    if (this.isDebitNormal(accountType)) {
      return entryType === 'DEBIT' ? amount : -amount;
    }
    return entryType === 'CREDIT' ? amount : -amount;
  }

  /**
   * Lock ledger accounts in deterministic sorted order to prevent concurrent double-spends and deadlocks.
   */
  private async lockAccounts(tx: Prisma.TransactionClient, accountIds: string[]) {
    const uniqueSorted = Array.from(new Set(accountIds)).sort();
    if (uniqueSorted.length === 0) return;
    await tx.$queryRaw`
      SELECT id FROM ledger_accounts
      WHERE id = ANY(${uniqueSorted}::uuid[])
      ORDER BY id ASC
      FOR UPDATE
    `;
  }

  async getAccountBalance(accountId: string, tx?: Prisma.TransactionClient): Promise<bigint> {
    const client = tx ?? this.prisma;
    const account = await client.ledgerAccount.findUnique({ where: { id: accountId } });
    if (!account) throw new NotFoundException(`Ledger account ${accountId} not found`);

    const grouped = await client.ledgerEntry.groupBy({
      by: ['entryType'],
      where: {
        accountId,
        transaction: { status: 'POSTED' },
      },
      _sum: { amount: true },
    });

    let debits = BigInt(0);
    let credits = BigInt(0);
    for (const row of grouped) {
      if (row.entryType === 'DEBIT') debits = row._sum.amount ?? BigInt(0);
      if (row.entryType === 'CREDIT') credits = row._sum.amount ?? BigInt(0);
    }

    return this.isDebitNormal(account.type) ? debits - credits : credits - debits;
  }

  async ensurePlatformAccount(
    prefix: string,
    currency: string,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx ?? this.prisma;
    const code = `${prefix}_${currency}`;
    const existing = await client.ledgerAccount.findUnique({ where: { code } });
    if (existing) return existing;

    const debitPrefixes = ['PLATFORM_CASH', 'PLATFORM_FLOAT', 'FEE_RECEIVABLE', 'FX_CLEARING'];
    const revenuePrefixes = ['PLATFORM_REVENUE'];
    const type: LedgerAccountType = debitPrefixes.includes(prefix)
      ? 'ASSET'
      : revenuePrefixes.includes(prefix)
      ? 'REVENUE'
      : 'LIABILITY';

    return client.ledgerAccount.create({
      data: {
        code,
        name: `${prefix.replace(/_/g, ' ')} (${currency})`,
        type,
        currency,
        isSystem: true,
      },
    });
  }

  async ensureUserLedgerAccounts(userId: string, currency: string, tx?: Prisma.TransactionClient) {
    const client = tx ?? this.prisma;
    await client.wallet.upsert({
      where: { userId_currency: { userId, currency } },
      update: {},
      create: { userId, currency },
    });

    const wallet = await client.ledgerAccount.upsert({
      where: { code: `INVESTOR_WALLET_${userId}_${currency}` },
      update: {},
      create: {
        code: `INVESTOR_WALLET_${userId}_${currency}`,
        name: `Investor Wallet (${currency})`,
        type: 'LIABILITY',
        currency,
        userId,
      },
    });

    const reserved = await client.ledgerAccount.upsert({
      where: { code: `INVESTOR_RESERVED_${userId}_${currency}` },
      update: {},
      create: {
        code: `INVESTOR_RESERVED_${userId}_${currency}`,
        name: `Investor Reserved (${currency})`,
        type: 'LIABILITY',
        currency,
        userId,
      },
    });

    const returns = await client.ledgerAccount.upsert({
      where: { code: `INVESTOR_RETURNS_${userId}_${currency}` },
      update: {},
      create: {
        code: `INVESTOR_RETURNS_${userId}_${currency}`,
        name: `Investor Returns (${currency})`,
        type: 'LIABILITY',
        currency,
        userId,
      },
    });

    return { wallet, reserved, returns };
  }

  async postTransaction(input: PostLedgerTransactionInput, existingTx?: Prisma.TransactionClient) {
    const execute = async (tx: Prisma.TransactionClient) => {
      const existing = await tx.ledgerTransaction.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: { entries: true },
      });
      if (existing) {
        return existing;
      }

      if (input.entries.length < 2) {
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          message: 'Double-entry transaction requires at least two entries',
        });
      }

      let totalDebits = BigInt(0);
      let totalCredits = BigInt(0);
      for (const e of input.entries) {
        if (e.amount <= BigInt(0)) {
          throw new BadRequestException({
            code: 'INVALID_AMOUNT',
            message: 'Ledger entry amount must be strictly positive',
          });
        }
        if (e.entryType === 'DEBIT') totalDebits += e.amount;
        else totalCredits += e.amount;
      }

      if (totalDebits !== totalCredits) {
        throw new BadRequestException({
          code: 'INTERNAL_ERROR',
          message: `Unbalanced ledger transaction: debits (${totalDebits}) != credits (${totalCredits})`,
        });
      }

      const accountIds = input.entries.map((e) => e.accountId);
      await this.lockAccounts(tx, accountIds);

      const accounts = await tx.ledgerAccount.findMany({
        where: { id: { in: Array.from(new Set(accountIds)) } },
      });
      const accountMap = new Map(accounts.map((a) => [a.id, a]));

      const runningBalance = new Map<string, bigint>();
      for (const account of accounts) {
        if (account.currency !== input.currency) {
          throw new BadRequestException({
            code: 'VALIDATION_ERROR',
            message: `Currency mismatch on account ${account.code}: expected ${input.currency}, got ${account.currency}`,
          });
        }
        runningBalance.set(account.id, await this.getAccountBalance(account.id, tx));
      }

      const computedEntries: Array<{
        accountId: string;
        entryType: LedgerEntryType;
        amount: bigint;
        currency: string;
        balanceAfter: bigint;
        description?: string;
      }> = [];

      for (const entry of input.entries) {
        const account = accountMap.get(entry.accountId);
        if (!account) {
          throw new NotFoundException(`Ledger account ${entry.accountId} not found`);
        }
        const current = runningBalance.get(entry.accountId) ?? BigInt(0);
        const next = current + this.signedDelta(account.type, entry.entryType, entry.amount);

        if (entry.requireSufficientBalance && next < BigInt(0)) {
          throw new BadRequestException({
            code: 'INSUFFICIENT_BALANCE',
            message: `Insufficient balance in ${account.name}`,
          });
        }

        runningBalance.set(entry.accountId, next);
        computedEntries.push({
          accountId: entry.accountId,
          entryType: entry.entryType,
          amount: entry.amount,
          currency: input.currency,
          balanceAfter: next,
          description: entry.description,
        });
      }

      const reference = `LTX-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;

      return tx.ledgerTransaction.create({
        data: {
          reference,
          idempotencyKey: input.idempotencyKey,
          description: input.description,
          currency: input.currency,
          status: 'POSTED',
          type: input.type,
          sourceType: input.sourceType,
          sourceId: input.sourceId,
          reversalOfId: input.reversalOfId,
          createdBy: input.createdBy,
          metadata: (input.metadata ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          postedAt: new Date(),
          entries: {
            create: computedEntries,
          },
        },
        include: { entries: true },
      });
    };

    if (existingTx) return execute(existingTx);
    return this.prisma.$transaction(execute, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  }

  async reverseTransaction(
    transactionId: string,
    reason: string,
    actorId?: string,
    existingTx?: Prisma.TransactionClient,
  ) {
    const execute = async (tx: Prisma.TransactionClient) => {
      const original = await tx.ledgerTransaction.findUnique({
        where: { id: transactionId },
        include: { entries: true, reversals: true },
      });

      if (!original) throw new NotFoundException('Ledger transaction not found');
      if (original.status !== 'POSTED') {
        throw new BadRequestException('Only POSTED transactions can be reversed');
      }
      if (original.reversals.length > 0) {
        throw new ConflictException('Transaction has already been reversed');
      }

      const inverseEntries: LedgerEntryInput[] = original.entries.map((e) => ({
        accountId: e.accountId,
        entryType: e.entryType === 'DEBIT' ? 'CREDIT' : 'DEBIT',
        amount: e.amount,
        description: `Reversal: ${reason}`,
      }));

      const reversal = await this.postTransaction(
        {
          idempotencyKey: `reversal:${original.id}`,
          description: `Reversal of ${original.reference}: ${reason}`,
          currency: original.currency,
          type: 'ADJUSTMENT',
          sourceType: original.sourceType ?? undefined,
          sourceId: original.sourceId ?? undefined,
          reversalOfId: original.id,
          createdBy: actorId,
          metadata: { reason, originalReference: original.reference },
          entries: inverseEntries,
        },
        tx,
      );

      await tx.ledgerTransaction.update({
        where: { id: original.id },
        data: { status: 'REVERSED' },
      });

      return reversal;
    };

    if (existingTx) return execute(existingTx);
    return this.prisma.$transaction(execute, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  }

  async recordDeposit(
    params: {
      depositId: string;
      userId: string;
      amount: bigint;
      currency: string;
      reference: string;
      provider: string;
    },
    tx: Prisma.TransactionClient,
  ) {
    const platformCash = await this.ensurePlatformAccount('PLATFORM_CASH', params.currency, tx);
    const { wallet } = await this.ensureUserLedgerAccounts(params.userId, params.currency, tx);

    return this.postTransaction(
      {
        idempotencyKey: `deposit:${params.depositId}:credit`,
        description: `Wallet deposit via ${params.provider} (${params.reference})`,
        currency: params.currency,
        type: 'DEPOSIT',
        sourceType: 'DEPOSIT',
        sourceId: params.depositId,
        createdBy: params.userId,
        metadata: { reference: params.reference, provider: params.provider },
        entries: [
          {
            accountId: platformCash.id,
            entryType: 'DEBIT',
            amount: params.amount,
            description: `Cash received (${params.provider})`,
          },
          {
            accountId: wallet.id,
            entryType: 'CREDIT',
            amount: params.amount,
            description: `Credited investor ${params.currency} wallet`,
          },
        ],
      },
      tx,
    );
  }

  async recordInvestment(
    params: {
      investmentId: string;
      userId: string;
      principalAmount: bigint;
      feeAmount: bigint;
      currency: string;
      productName: string;
      reference: string;
    },
    tx: Prisma.TransactionClient,
  ) {
    const { wallet, reserved } = await this.ensureUserLedgerAccounts(params.userId, params.currency, tx);
    const pool = await this.ensurePlatformAccount('INVESTMENT_POOL', params.currency, tx);
    const revenue = await this.ensurePlatformAccount('PLATFORM_REVENUE', params.currency, tx);

    const totalDebit = params.principalAmount + params.feeAmount;
    const entries: LedgerEntryInput[] = [
      {
        accountId: wallet.id,
        entryType: 'DEBIT',
        amount: totalDebit,
        description: `Fund subscription (${params.productName})`,
        requireSufficientBalance: true,
      },
      {
        accountId: reserved.id,
        entryType: 'CREDIT',
        amount: params.principalAmount,
        description: `Reserved principal for ${params.productName}`,
      },
      {
        accountId: reserved.id,
        entryType: 'DEBIT',
        amount: params.principalAmount,
        description: `Deployed principal into ${params.productName} pool`,
      },
      {
        accountId: pool.id,
        entryType: 'CREDIT',
        amount: params.principalAmount,
        description: `Pool capital allocation (${params.reference})`,
      },
    ];

    if (params.feeAmount > BigInt(0)) {
      entries.push({
        accountId: revenue.id,
        entryType: 'CREDIT',
        amount: params.feeAmount,
        description: `Subscription fee (${params.productName})`,
      });
    }

    return this.postTransaction(
      {
        idempotencyKey: `investment:${params.investmentId}:creation`,
        description: `Invested in ${params.productName} (${params.reference})`,
        currency: params.currency,
        type: 'INVESTMENT',
        sourceType: 'INVESTMENT',
        sourceId: params.investmentId,
        createdBy: params.userId,
        entries,
      },
      tx,
    );
  }

  async postInvestmentReturn(
    params: {
      returnId: string;
      investmentId: string;
      userId: string;
      amount: bigint;
      currency: string;
      productName: string;
      period: string;
    },
    tx: Prisma.TransactionClient,
  ) {
    const pool = await this.ensurePlatformAccount('INVESTMENT_POOL', params.currency, tx);
    const { wallet } = await this.ensureUserLedgerAccounts(params.userId, params.currency, tx);

    return this.postTransaction(
      {
        idempotencyKey: `return:${params.returnId}:posting`,
        description: `Fund yield payout — ${params.productName} (${params.period})`,
        currency: params.currency,
        type: 'RETURN',
        sourceType: 'INVESTMENT',
        sourceId: params.investmentId,
        createdBy: params.userId,
        entries: [
          {
            accountId: pool.id,
            entryType: 'DEBIT',
            amount: params.amount,
            description: `Yield distributed from ${params.productName}`,
          },
          {
            accountId: wallet.id,
            entryType: 'CREDIT',
            amount: params.amount,
            description: `Credited yield payout to ${params.currency} wallet`,
          },
        ],
      },
      tx,
    );
  }

  async settleInvestmentPrincipal(
    params: {
      investmentId: string;
      userId: string;
      principalAmount: bigint;
      penaltyAmount?: bigint;
      currency: string;
      productName: string;
      idempotencySuffix: string;
      description: string;
    },
    tx: Prisma.TransactionClient,
  ) {
    const pool = await this.ensurePlatformAccount('INVESTMENT_POOL', params.currency, tx);
    const revenue = await this.ensurePlatformAccount('PLATFORM_REVENUE', params.currency, tx);
    const { wallet } = await this.ensureUserLedgerAccounts(params.userId, params.currency, tx);

    const penalty = params.penaltyAmount ?? BigInt(0);
    const netToWallet = params.principalAmount - penalty;
    if (netToWallet < BigInt(0)) {
      throw new BadRequestException('Penalty cannot exceed principal amount');
    }

    const entries: LedgerEntryInput[] = [
      {
        accountId: pool.id,
        entryType: 'DEBIT',
        amount: params.principalAmount,
        description: `Principal released from ${params.productName}`,
      },
    ];

    if (netToWallet > BigInt(0)) {
      entries.push({
        accountId: wallet.id,
        entryType: 'CREDIT',
        amount: netToWallet,
        description: `Principal returned to ${params.currency} wallet`,
      });
    }

    if (penalty > BigInt(0)) {
      entries.push({
        accountId: revenue.id,
        entryType: 'CREDIT',
        amount: penalty,
        description: `Early exit fee (${params.productName})`,
      });
    }

    return this.postTransaction(
      {
        idempotencyKey: `investment:${params.investmentId}:${params.idempotencySuffix}`,
        description: params.description,
        currency: params.currency,
        type: 'RETURN',
        sourceType: 'INVESTMENT',
        sourceId: params.investmentId,
        createdBy: params.userId,
        entries,
      },
      tx,
    );
  }

  async reserveForWithdrawal(
    params: {
      withdrawalId: string;
      userId: string;
      amount: bigint;
      fee: bigint;
      currency: string;
      reference: string;
    },
    tx: Prisma.TransactionClient,
  ) {
    const { wallet } = await this.ensureUserLedgerAccounts(params.userId, params.currency, tx);
    const clearing = await this.ensurePlatformAccount('WITHDRAWAL_CLEARING', params.currency, tx);
    const revenue = await this.ensurePlatformAccount('PLATFORM_REVENUE', params.currency, tx);

    const netAmount = params.amount - params.fee;
    const entries: LedgerEntryInput[] = [
      {
        accountId: wallet.id,
        entryType: 'DEBIT',
        amount: params.amount,
        description: `Withdrawal reservation (${params.reference})`,
        requireSufficientBalance: true,
      },
      {
        accountId: clearing.id,
        entryType: 'CREDIT',
        amount: netAmount,
        description: `Funds held in withdrawal clearing`,
      },
    ];

    if (params.fee > BigInt(0)) {
      entries.push({
        accountId: revenue.id,
        entryType: 'CREDIT',
        amount: params.fee,
        description: `Withdrawal processing fee`,
      });
    }

    return this.postTransaction(
      {
        idempotencyKey: `withdrawal:${params.withdrawalId}:reservation`,
        description: `Withdrawal request reserved (${params.reference})`,
        currency: params.currency,
        type: 'WITHDRAWAL_RESERVATION',
        sourceType: 'WITHDRAWAL',
        sourceId: params.withdrawalId,
        createdBy: params.userId,
        entries,
      },
      tx,
    );
  }

  async settleWithdrawal(
    params: {
      withdrawalId: string;
      userId: string;
      netAmount: bigint;
      currency: string;
      reference: string;
      adminId: string;
    },
    tx: Prisma.TransactionClient,
  ) {
    const clearing = await this.ensurePlatformAccount('WITHDRAWAL_CLEARING', params.currency, tx);
    const cash = await this.ensurePlatformAccount('PLATFORM_CASH', params.currency, tx);

    return this.postTransaction(
      {
        idempotencyKey: `withdrawal:${params.withdrawalId}:settlement`,
        description: `Withdrawal settled (${params.reference})`,
        currency: params.currency,
        type: 'WITHDRAWAL_SETTLEMENT',
        sourceType: 'WITHDRAWAL',
        sourceId: params.withdrawalId,
        createdBy: params.adminId,
        entries: [
          {
            accountId: clearing.id,
            entryType: 'DEBIT',
            amount: params.netAmount,
            description: `Cleared withdrawal payout`,
            requireSufficientBalance: true,
          },
          {
            accountId: cash.id,
            entryType: 'CREDIT',
            amount: params.netAmount,
            description: `Disbursed cash to investor bank account`,
          },
        ],
      },
      tx,
    );
  }

  async reverseWithdrawalReservation(
    params: {
      withdrawalId: string;
      userId: string;
      netAmount: bigint;
      fee: bigint;
      currency: string;
      reference: string;
      reason: string;
      actorId: string;
    },
    tx: Prisma.TransactionClient,
  ) {
    const { wallet } = await this.ensureUserLedgerAccounts(params.userId, params.currency, tx);
    const clearing = await this.ensurePlatformAccount('WITHDRAWAL_CLEARING', params.currency, tx);
    const revenue = await this.ensurePlatformAccount('PLATFORM_REVENUE', params.currency, tx);

    const entries: LedgerEntryInput[] = [
      {
        accountId: clearing.id,
        entryType: 'DEBIT',
        amount: params.netAmount,
        description: `Released withdrawal clearing (${params.reason})`,
        requireSufficientBalance: true,
      },
      {
        accountId: wallet.id,
        entryType: 'CREDIT',
        amount: params.netAmount + params.fee,
        description: `Refunded cancelled/rejected withdrawal (${params.reference})`,
      },
    ];

    if (params.fee > BigInt(0)) {
      entries.push({
        accountId: revenue.id,
        entryType: 'DEBIT',
        amount: params.fee,
        description: `Refunded withdrawal fee`,
      });
    }

    return this.postTransaction(
      {
        idempotencyKey: `withdrawal:${params.withdrawalId}:reversal`,
        description: `Withdrawal reversed: ${params.reason}`,
        currency: params.currency,
        type: 'WITHDRAWAL_REVERSAL',
        sourceType: 'WITHDRAWAL',
        sourceId: params.withdrawalId,
        createdBy: params.actorId,
        entries,
      },
      tx,
    );
  }

  async recordFxConversion(
    params: {
      conversionId: string;
      userId: string;
      fromCurrency: SupportedCurrency;
      toCurrency: SupportedCurrency;
      fromAmount: bigint;
      toAmount: bigint;
      feeAmount: bigint;
      reference: string;
    },
    tx: Prisma.TransactionClient,
  ) {
    const fromAccounts = await this.ensureUserLedgerAccounts(params.userId, params.fromCurrency, tx);
    const toAccounts = await this.ensureUserLedgerAccounts(params.userId, params.toCurrency, tx);
    const fxClearFrom = await this.ensurePlatformAccount('FX_CLEARING', params.fromCurrency, tx);
    const fxClearTo = await this.ensurePlatformAccount('FX_CLEARING', params.toCurrency, tx);
    const revenueTo = await this.ensurePlatformAccount('PLATFORM_REVENUE', params.toCurrency, tx);

    // Leg 1 (fromCurrency): Debit investor wallet -> Credit FX clearing
    await this.postTransaction(
      {
        idempotencyKey: `fx:${params.conversionId}:debit`,
        description: `FX Swap out ${params.fromCurrency} -> ${params.toCurrency} (${params.reference})`,
        currency: params.fromCurrency,
        type: 'TRANSFER',
        sourceType: 'FX_CONVERSION',
        sourceId: params.conversionId,
        createdBy: params.userId,
        entries: [
          {
            accountId: fromAccounts.wallet.id,
            entryType: 'DEBIT',
            amount: params.fromAmount,
            description: `Converted out of ${params.fromCurrency}`,
            requireSufficientBalance: true,
          },
          {
            accountId: fxClearFrom.id,
            entryType: 'CREDIT',
            amount: params.fromAmount,
            description: `FX clearing receipt (${params.fromCurrency})`,
          },
        ],
      },
      tx,
    );

    // Leg 2 (toCurrency): Debit FX clearing -> Credit investor wallet (+ fee to revenue)
    const grossTo = params.toAmount + params.feeAmount;
    const toEntries: LedgerEntryInput[] = [
      {
        accountId: fxClearTo.id,
        entryType: 'DEBIT',
        amount: grossTo,
        description: `FX clearing disbursement (${params.toCurrency})`,
      },
      {
        accountId: toAccounts.wallet.id,
        entryType: 'CREDIT',
        amount: params.toAmount,
        description: `Converted into ${params.toCurrency}`,
      },
    ];
    if (params.feeAmount > BigInt(0)) {
      toEntries.push({
        accountId: revenueTo.id,
        entryType: 'CREDIT',
        amount: params.feeAmount,
        description: `FX spread fee (${params.toCurrency})`,
      });
    }

    return this.postTransaction(
      {
        idempotencyKey: `fx:${params.conversionId}:credit`,
        description: `FX Swap in ${params.fromCurrency} -> ${params.toCurrency} (${params.reference})`,
        currency: params.toCurrency,
        type: 'TRANSFER',
        sourceType: 'FX_CONVERSION',
        sourceId: params.conversionId,
        createdBy: params.userId,
        entries: toEntries,
      },
      tx,
    );
  }

  async getAccountStatement(accountId: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));

    const [items, total] = await Promise.all([
      this.prisma.ledgerEntry.findMany({
        where: { accountId },
        include: {
          transaction: {
            select: { reference: true, type: true, status: true, description: true, postedAt: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.ledgerEntry.count({ where: { accountId } }),
    ]);

    return paginated(
      items.map((item) => ({
        ...item,
        amount: bigIntToNumber(item.amount),
        balanceAfter: item.balanceAfter !== null ? bigIntToNumber(item.balanceAfter) : null,
      })),
      total,
      safePage,
      safeLimit,
    );
  }

  /**
   * Platform-wide double-entry reconciliation check.
   */
  async verifyLedgerBalance() {
    const unbalanced = await this.prisma.$queryRaw<
      Array<{ id: string; reference: string; debits: bigint; credits: bigint }>
    >`
      SELECT lt.id, lt.reference,
        COALESCE(SUM(CASE WHEN le.entry_type = 'DEBIT' THEN le.amount ELSE 0 END), 0) AS debits,
        COALESCE(SUM(CASE WHEN le.entry_type = 'CREDIT' THEN le.amount ELSE 0 END), 0) AS credits
      FROM ledger_transactions lt
      LEFT JOIN ledger_entries le ON le.transaction_id = lt.id
      WHERE lt.status = 'POSTED'
      GROUP BY lt.id, lt.reference
      HAVING COALESCE(SUM(CASE WHEN le.entry_type = 'DEBIT' THEN le.amount ELSE 0 END), 0)
          <> COALESCE(SUM(CASE WHEN le.entry_type = 'CREDIT' THEN le.amount ELSE 0 END), 0)
    `;

    const currencySummaries: Array<{
      currency: string;
      platformCash: number;
      platformRevenue: number;
      withdrawalClearing: number;
      pendingWithdrawalsTotal: number;
      investmentPool: number;
      activeInvestmentsTotal: number;
      investorWalletsTotal: number;
      clearingMatchesPendingWithdrawals: boolean;
      poolCoversActiveInvestments: boolean;
    }> = [];

    for (const currency of SUPPORTED_CURRENCIES) {
      const systemCodes = [
        `PLATFORM_CASH_${currency}`,
        `PLATFORM_REVENUE_${currency}`,
        `WITHDRAWAL_CLEARING_${currency}`,
        `INVESTMENT_POOL_${currency}`,
      ];
      const sysAccounts = await this.prisma.ledgerAccount.findMany({
        where: { code: { in: systemCodes } },
      });
      const sysMap = new Map<string, number>();
      for (const acc of sysAccounts) {
        sysMap.set(acc.code, bigIntToNumber(await this.getAccountBalance(acc.id)));
      }

      const pendingWithdrawalsAgg = await this.prisma.withdrawal.aggregate({
        where: { currency, status: { in: ['PENDING', 'PROCESSING'] } },
        _sum: { netAmount: true },
      });
      const activeInvAgg = await this.prisma.investment.aggregate({
        where: { currency, status: 'ACTIVE' },
        _sum: { amount: true },
      });

      const investorWalletEntries = await this.prisma.$queryRaw<Array<{ bal: bigint }>>`
        SELECT COALESCE(
          SUM(CASE WHEN le.entry_type = 'CREDIT' THEN le.amount ELSE -le.amount END), 0
        )::bigint AS bal
        FROM ledger_entries le
        JOIN ledger_accounts la ON la.id = le.account_id
        JOIN ledger_transactions lt ON lt.id = le.transaction_id
        WHERE la.code LIKE ${'INVESTOR_WALLET_%_' + currency}
          AND lt.status = 'POSTED'
      `;

      const withdrawalClearing = sysMap.get(`WITHDRAWAL_CLEARING_${currency}`) ?? 0;
      const pendingWithdrawalsTotal = bigIntToNumber(pendingWithdrawalsAgg._sum.netAmount);
      const investmentPool = sysMap.get(`INVESTMENT_POOL_${currency}`) ?? 0;
      const activeInvestmentsTotal = bigIntToNumber(activeInvAgg._sum.amount);

      currencySummaries.push({
        currency,
        platformCash: sysMap.get(`PLATFORM_CASH_${currency}`) ?? 0,
        platformRevenue: sysMap.get(`PLATFORM_REVENUE_${currency}`) ?? 0,
        withdrawalClearing,
        pendingWithdrawalsTotal,
        investmentPool,
        activeInvestmentsTotal,
        investorWalletsTotal: bigIntToNumber(investorWalletEntries[0]?.bal ?? BigInt(0)),
        clearingMatchesPendingWithdrawals: withdrawalClearing === pendingWithdrawalsTotal,
        poolCoversActiveInvestments: investmentPool >= activeInvestmentsTotal,
      });
    }

    const isHealthy =
      unbalanced.length === 0 &&
      currencySummaries.every(
        (c) => c.clearingMatchesPendingWithdrawals && c.poolCoversActiveInvestments,
      );

    return {
      isHealthy,
      checkedAt: new Date().toISOString(),
      unbalancedTransactionCount: unbalanced.length,
      unbalancedTransactions: unbalanced.map((u) => ({
        id: u.id,
        reference: u.reference,
        debits: bigIntToNumber(u.debits),
        credits: bigIntToNumber(u.credits),
      })),
      currencies: currencySummaries,
    };
  }

  /**
   * Helper for FX fee calc reuse
   */
  computeFxFee(grossTargetMinor: bigint, spreadBps: number): bigint {
    return calculateBpsMinor(grossTargetMinor, spreadBps);
  }
}

