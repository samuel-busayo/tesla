import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { WalletService } from '../wallets/wallets.service';
import { bigIntToNumber, convertToUsdMinor } from '../../common/utils/money.util';

@Injectable()
export class PortfolioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
  ) {}

  async getSummary(userId: string) {
    const [walletOverview, activeCount, totalCount, performanceData, allocationData] =
      await Promise.all([
        this.walletService.getWalletOverview(userId),
        this.prisma.investment.count({ where: { userId, status: 'ACTIVE' } }),
        this.prisma.investment.count({ where: { userId } }),
        this.getPerformance(userId, '30D'),
        this.getAllocations(userId),
      ]);

    return {
      wallet: walletOverview.primaryWallet,
      wallets: walletOverview.wallets,
      consolidatedUsd: walletOverview.consolidatedUsd,
      activeInvestments: activeCount,
      totalInvestments: totalCount,
      performanceData,
      allocationData,
    };
  }

  async getPerformance(userId: string, range = '30D') {
    const days = range === '7D' ? 7 : range === '90D' ? 90 : range === '1Y' ? 365 : 30;
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - days);

    const snapshots = await this.prisma.portfolioSnapshot.findMany({
      where: { userId, snapshotDate: { gte: since } },
      orderBy: { snapshotDate: 'asc' },
    });

    if (snapshots.length > 0) {
      // Group across currencies into consolidated USD major units
      const byDate = new Map<string, number>();
      for (const s of snapshots) {
        const key = s.snapshotDate.toISOString().slice(0, 10);
        const totalUsdCents = convertToUsdMinor(
          s.walletBalance + s.totalInvested + s.totalReturns,
          s.currency,
        );
        byDate.set(key, (byDate.get(key) ?? 0) + totalUsdCents / 100);
      }

      return Array.from(byDate.entries()).map(([date, value]) => ({
        date,
        value: Number(value.toFixed(2)),
      }));
    }

    const overview = await this.walletService.getWalletOverview(userId);
    const todayValue = Number((overview.consolidatedUsd.amount / 100).toFixed(2));
    return [{ date: new Date().toISOString().slice(0, 10), value: todayValue }];
  }

  async getAllocations(userId: string) {
    const active = await this.prisma.investment.findMany({
      where: { userId, status: 'ACTIVE' },
      include: { product: { select: { category: true, name: true } } },
    });

    if (active.length === 0) return [];

    const byCategory = new Map<string, number>();
    let grandTotalUsd = 0;

    for (const inv of active) {
      const usdCents = convertToUsdMinor(inv.amount, inv.currency);
      const cat = inv.product.category;
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + usdCents);
      grandTotalUsd += usdCents;
    }

    return Array.from(byCategory.entries()).map(([name, cents]) => ({
      name,
      value: Number((cents / 100).toFixed(2)),
      percentage: grandTotalUsd > 0 ? Number(((cents / grandTotalUsd) * 100).toFixed(1)) : 0,
      rawCents: bigIntToNumber(BigInt(cents)),
    }));
  }
}

