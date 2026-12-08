import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { SUPPORTED_CURRENCIES, bigIntToNumber, convertToUsdMinor } from '../../common/utils/money.util';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getTransactionsReport() {
    const grouped = await this.prisma.ledgerTransaction.groupBy({
      by: ['type', 'currency', 'status'],
      _count: true,
    });
    return { breakdown: grouped };
  }

  async getDepositsReport() {
    const rows = await this.prisma.deposit.groupBy({
      by: ['currency', 'status', 'provider'],
      _sum: { amount: true },
      _count: true,
    });
    return {
      breakdown: rows.map((r) => ({
        currency: r.currency,
        status: r.status,
        provider: r.provider,
        count: r._count,
        totalAmount: bigIntToNumber(r._sum.amount),
      })),
    };
  }

  async getWithdrawalsReport() {
    const rows = await this.prisma.withdrawal.groupBy({
      by: ['currency', 'status'],
      _sum: { amount: true, fee: true, netAmount: true },
      _count: true,
    });
    return {
      breakdown: rows.map((r) => ({
        currency: r.currency,
        status: r.status,
        count: r._count,
        grossAmount: bigIntToNumber(r._sum.amount),
        feeAmount: bigIntToNumber(r._sum.fee),
        netAmount: bigIntToNumber(r._sum.netAmount),
      })),
    };
  }

  async getInvestmentsReport() {
    const [byStatus, products] = await Promise.all([
      this.prisma.investment.groupBy({
        by: ['currency', 'status'],
        _sum: { amount: true, actualReturn: true, feeAmount: true },
        _count: true,
      }),
      this.prisma.investmentProduct.findMany({
        include: {
          investments: {
            where: { status: { in: ['ACTIVE', 'MATURED'] } },
            select: { amount: true, currency: true },
          },
        },
      }),
    ]);

    return {
      byStatus: byStatus.map((r) => ({
        currency: r.currency,
        status: r.status,
        count: r._count,
        totalAmount: bigIntToNumber(r._sum.amount),
        totalActualReturn: bigIntToNumber(r._sum.actualReturn),
        totalFees: bigIntToNumber(r._sum.feeAmount),
      })),
      byProduct: products.map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        currency: p.currency,
        subscriptions: p.investments.length,
        totalCapital: bigIntToNumber(
          p.investments.reduce((acc, item) => acc + item.amount, BigInt(0)),
        ),
      })),
    };
  }

  async getUsersReport() {
    const [byStatus, byKyc, total] = await Promise.all([
      this.prisma.user.groupBy({ by: ['status'], _count: true }),
      this.prisma.user.groupBy({ by: ['kycStatus'], _count: true }),
      this.prisma.user.count(),
    ]);
    return { total, byStatus, byKyc };
  }

  async getRevenueReport() {
    const results: Array<{ currency: string; totalRevenue: number; usdEquivalent: number }> = [];
    for (const currency of SUPPORTED_CURRENCIES) {
      const account = await this.prisma.ledgerAccount.findUnique({
        where: { code: `PLATFORM_REVENUE_${currency}` },
      });
      if (!account) continue;

      const grouped = await this.prisma.ledgerEntry.groupBy({
        by: ['entryType'],
        where: { accountId: account.id, transaction: { status: 'POSTED' } },
        _sum: { amount: true },
      });

      let credits = BigInt(0);
      let debits = BigInt(0);
      for (const g of grouped) {
        if (g.entryType === 'CREDIT') credits = g._sum.amount ?? BigInt(0);
        if (g.entryType === 'DEBIT') debits = g._sum.amount ?? BigInt(0);
      }
      const net = credits - debits;
      results.push({
        currency,
        totalRevenue: bigIntToNumber(net),
        usdEquivalent: convertToUsdMinor(net, currency),
      });
    }

    return {
      totalUsdEquivalent: results.reduce((s, r) => s + r.usdEquivalent, 0),
      byCurrency: results,
    };
  }
}

