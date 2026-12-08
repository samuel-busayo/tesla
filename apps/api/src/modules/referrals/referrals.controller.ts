import { Controller, Get, Query } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../database/prisma.service';
import { bigIntToNumber } from '../../common/utils/money.util';
import { paginated } from '../../common/interceptors/transform.interceptor';

@ApiTags('referrals')
@ApiBearerAuth()
@Controller('referrals')
export class ReferralsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get referral code, invite link, and reward summary' })
  async getSummary(@CurrentUser() user: AuthUser) {
    const dbUser = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.sub },
      select: { referralCode: true },
    });

    const [totalReferrals, rewardedReferrals, rewardSum, rewardSetting] = await Promise.all([
      this.prisma.referral.count({ where: { referrerId: user.sub } }),
      this.prisma.referral.count({ where: { referrerId: user.sub, status: 'REWARDED' } }),
      this.prisma.referral.aggregate({
        where: { referrerId: user.sub, status: 'REWARDED' },
        _sum: { rewardAmount: true },
      }),
      this.prisma.platformSetting.findUnique({ where: { key: 'REFERRAL_REWARD_MINOR' } }),
    ]);

    const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');

    return {
      referralCode: dbUser.referralCode,
      referralLink: `${frontendUrl}/register?ref=${dbUser.referralCode}`,
      totalReferrals,
      rewardedReferrals,
      pendingReferrals: totalReferrals - rewardedReferrals,
      totalRewardsEarnedUsd: bigIntToNumber(rewardSum._sum.rewardAmount),
      rewardPerReferralUsd: Number(rewardSetting?.value ?? 2500),
    };
  }

  @Get('history')
  @ApiOperation({ summary: 'List referral invitation history' })
  async getHistory(
    @CurrentUser() user: AuthUser,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const where = { referrerId: user.sub };

    const [items, total] = await Promise.all([
      this.prisma.referral.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.referral.count({ where }),
    ]);

    return paginated(
      items.map((r) => ({
        ...r,
        rewardAmount: r.rewardAmount !== null ? bigIntToNumber(r.rewardAmount) : null,
      })),
      total,
      safePage,
      safeLimit,
    );
  }
}

