import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, UserStatus } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CacheService } from '../../common/services/cache.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { LedgerService } from '../ledger/ledger.service';
import { DepositsService } from '../deposits/deposits.service';
import { WithdrawalsService } from '../withdrawals/withdrawals.service';
import { InvestmentProductsService } from '../investment-products/investment-products.service';
import { InvestmentsService } from '../investments/investments.service';
import { StorageService } from '../kyc/storage.service';
import { bigIntToNumber, convertToUsdMinor } from '../../common/utils/money.util';
import { paginated } from '../../common/interceptors/transform.interceptor';
import { UpdateFxRateDto, UpsertNewsDto } from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly ledger: LedgerService,
    private readonly deposits: DepositsService,
    private readonly withdrawals: WithdrawalsService,
    private readonly products: InvestmentProductsService,
    private readonly investments: InvestmentsService,
    private readonly storage: StorageService,
  ) { }

  async getOverview() {
    const [
      totalUsers,
      activeInvestments,
      pendingKyc,
      pendingWithdrawals,
      activeFundsCount,
      recentWithdrawals,
      recentAuditLogs,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.investment.findMany({
        where: { status: 'ACTIVE' },
        select: { amount: true, currency: true },
      }),
      this.prisma.kycProfile.count({ where: { status: 'PENDING_REVIEW' } }),
      this.prisma.withdrawal.findMany({
        where: { status: { in: ['PENDING', 'PROCESSING'] } },
        select: { amount: true, currency: true },
      }),
      this.prisma.investmentProduct.count({ where: { status: 'ACTIVE' } }),
      this.prisma.withdrawal.findMany({
        include: {
          user: { select: { id: true, email: true, profile: { select: { firstName: true, lastName: true } } } },
          bankAccount: { select: { bankName: true, accountNumber: true } },
        },
        orderBy: { requestedAt: 'desc' },
        take: 10,
      }),
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    const aumUsdCents = activeInvestments.reduce(
      (sum, inv) => sum + convertToUsdMinor(inv.amount, inv.currency),
      0,
    );
    const pendingWithdrawalUsdCents = pendingWithdrawals.reduce(
      (sum, w) => sum + convertToUsdMinor(w.amount, w.currency),
      0,
    );

    return {
      totalUsers,
      activeInvestmentsCount: activeInvestments.length,
      aumUsdCents,
      pendingKycCount: pendingKyc,
      pendingWithdrawalsCount: pendingWithdrawals.length,
      pendingWithdrawalsUsdCents: pendingWithdrawalUsdCents,
      activeFundsCount,
      recentWithdrawals: recentWithdrawals.map((w) => ({
        ...this.withdrawals.serializeWithdrawal(w),
        userEmail: w.user.email,
        userName: w.user.profile ? `${w.user.profile.firstName} ${w.user.profile.lastName}` : w.user.email,
      })),
      recentAuditLogs,
    };
  }

  // ─── Users ────────────────────────────────────────────────
  async listUsers(search?: string, status?: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.UserWhereInput = {
      ...(status && status !== 'ALL' ? { status: status as UserStatus } : {}),
      ...(search
        ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' } },
            { profile: { firstName: { contains: search, mode: 'insensitive' } } },
            { profile: { lastName: { contains: search, mode: 'insensitive' } } },
          ],
        }
        : {}),
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        include: {
          profile: true,
          userRoles: { include: { role: true } },
          kycProfile: { select: { status: true, tier: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return paginated(
      users.map((u) => ({
        id: u.id,
        email: u.email,
        status: u.status,
        kycStatus: u.kycStatus,
        kycTier: u.kycProfile?.tier ?? 1,
        primaryCurrency: u.primaryCurrency,
        roles: u.userRoles.map((ur) => ur.role.name),
        firstName: u.profile?.firstName ?? '',
        lastName: u.profile?.lastName ?? '',
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
      })),
      total,
      safePage,
      safeLimit,
    );
  }

  async getUserDetail(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        kycProfile: { include: { documents: true } },
        userRoles: { include: { role: true } },
        bankAccounts: { where: { isActive: true } },
        investments: { include: { product: { select: { name: true, slug: true } } }, take: 20 },
        sessions: { where: { isActive: true }, take: 10 },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const { passwordHash: _pw, ...safeUser } = user;
    return {
      ...safeUser,
      investments: user.investments.map((i) => ({
        ...i,
        amount: bigIntToNumber(i.amount),
        expectedReturn: i.expectedReturn !== null ? bigIntToNumber(i.expectedReturn) : null,
        actualReturn: i.actualReturn !== null ? bigIntToNumber(i.actualReturn) : null,
        feeAmount: i.feeAmount !== null ? bigIntToNumber(i.feeAmount) : null,
        penaltyAmount: i.penaltyAmount !== null ? bigIntToNumber(i.penaltyAmount) : null,
        returnRate: Number(i.returnRate),
      })),
    };
  }

  async updateUserStatus(
    userId: string,
    status: UserStatus,
    reason: string | undefined,
    adminId: string,
    adminEmail: string,
    ipAddress?: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.user.update({ where: { id: userId }, data: { status } });
      if (status !== 'ACTIVE') {
        await tx.session.updateMany({ where: { userId, isActive: true }, data: { isActive: false } });
      }
      await this.audit.log(
        {
          actorId: adminId,
          actorEmail: adminEmail,
          action: status === 'SUSPENDED' ? 'ADMIN.USER_SUSPENDED' : 'ADMIN.USER_STATUS_CHANGED',
          module: 'admin',
          targetType: 'User',
          targetId: userId,
          beforeState: { status: user.status },
          afterState: { status, reason },
          ipAddress,
        },
        tx,
      );
      return saved;
    });

    if (status !== 'ACTIVE') {
      const sessions = await this.prisma.session.findMany({ where: { userId }, select: { id: true } });
      for (const s of sessions) {
        await this.cache.set(`revoked:session:${s.id}`, '1', 20 * 60);
      }
    }

    return { id: updated.id, email: updated.email, status: updated.status };
  }

  async assignRole(userId: string, roleName: string, adminId: string, adminEmail: string) {
    const [user, role] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.role.findUnique({ where: { name: roleName } }),
    ]);
    if (!user) throw new NotFoundException('User not found');
    if (!role) throw new NotFoundException('Role not found');

    await this.prisma.userRole.upsert({
      where: { userId_roleId: { userId, roleId: role.id } },
      update: { grantedBy: adminId, grantedAt: new Date() },
      create: { userId, roleId: role.id, grantedBy: adminId },
    });

    await this.audit.log({
      actorId: adminId,
      actorEmail: adminEmail,
      action: 'ADMIN.ROLE_CHANGED',
      module: 'admin',
      targetType: 'User',
      targetId: userId,
      afterState: { roleName },
    });

    return { message: `Assigned role ${roleName}` };
  }

  async forceLogoutUser(userId: string, adminId: string, adminEmail: string) {
    const sessions = await this.prisma.session.findMany({
      where: { userId, isActive: true },
      select: { id: true },
    });
    await this.prisma.session.updateMany({ where: { userId, isActive: true }, data: { isActive: false } });
    for (const s of sessions) {
      await this.cache.set(`revoked:session:${s.id}`, '1', 20 * 60);
    }

    await this.audit.log({
      actorId: adminId,
      actorEmail: adminEmail,
      action: 'ADMIN.USER_FORCE_LOGOUT',
      module: 'admin',
      targetType: 'User',
      targetId: userId,
      metadata: { revokedSessions: sessions.length },
    });

    return { revokedSessions: sessions.length };
  }

  // ─── KYC ──────────────────────────────────────────────────
  async listKyc(status?: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.KycProfileWhereInput =
      status && status !== 'ALL' ? { status: status as Prisma.EnumKycStatusFilter } : {};

    const [items, total] = await Promise.all([
      this.prisma.kycProfile.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, profile: { select: { firstName: true, lastName: true } } } },
          documents: true,
        },
        orderBy: { updatedAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.kycProfile.count({ where }),
    ]);

    return paginated(
      items.map((k) => ({
        ...k,
        documents: k.documents.map((d) => ({
          ...d,
          signedUrl: this.storage.createSignedUrl(d.id, 900),
        })),
      })),
      total,
      safePage,
      safeLimit,
    );
  }

  async getKycDetail(kycId: string) {
    const kyc = await this.prisma.kycProfile.findUnique({
      where: { id: kycId },
      include: {
        user: { select: { id: true, email: true, profile: true } },
        documents: true,
        verifications: { orderBy: { performedAt: 'desc' } },
      },
    });
    if (!kyc) throw new NotFoundException('KYC profile not found');

    return {
      ...kyc,
      documents: kyc.documents.map((d) => ({
        ...d,
        signedUrl: this.storage.createSignedUrl(d.id, 900),
      })),
    };
  }

  async approveKyc(kycId: string, tier: number | undefined, adminId: string, adminEmail: string, ipAddress?: string) {
    const kyc = await this.prisma.kycProfile.findUnique({
      where: { id: kycId },
      include: { user: true },
    });
    if (!kyc) throw new NotFoundException('KYC profile not found');

    const finalTier = tier ?? kyc.tier ?? 2;

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.kycProfile.update({
        where: { id: kycId },
        data: {
          status: 'APPROVED',
          tier: finalTier,
          reviewedAt: new Date(),
          reviewedBy: adminId,
          rejectionReason: null,
        },
      });
      await tx.kycDocument.updateMany({
        where: { kycProfileId: kycId },
        data: { status: 'APPROVED', reviewedAt: new Date() },
      });
      await tx.user.update({
        where: { id: kyc.userId },
        data: { kycStatus: 'APPROVED' },
      });
      await this.audit.log(
        {
          actorId: adminId,
          actorEmail: adminEmail,
          action: 'KYC.APPROVED',
          module: 'admin',
          targetType: 'KycProfile',
          targetId: kycId,
          afterState: { status: 'APPROVED', tier: finalTier },
          ipAddress,
        },
        tx,
      );
      return saved;
    });

    await this.notifications.sendInApp({
      userId: kyc.userId,
      title: 'KYC Approved',
      body: `Your identity verification has been approved (Tier ${finalTier}). You now have full investment and withdrawal access.`,
    });

    return updated;
  }

  async rejectKyc(kycId: string, reason: string, adminId: string, adminEmail: string, ipAddress?: string) {
    const kyc = await this.prisma.kycProfile.findUnique({ where: { id: kycId } });
    if (!kyc) throw new NotFoundException('KYC profile not found');

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.kycProfile.update({
        where: { id: kycId },
        data: {
          status: 'REJECTED',
          reviewedAt: new Date(),
          reviewedBy: adminId,
          rejectionReason: reason,
        },
      });
      await tx.kycDocument.updateMany({
        where: { kycProfileId: kycId },
        data: { status: 'REJECTED', reviewedAt: new Date() },
      });
      await tx.user.update({
        where: { id: kyc.userId },
        data: { kycStatus: 'REJECTED' },
      });
      await this.audit.log(
        {
          actorId: adminId,
          actorEmail: adminEmail,
          action: 'KYC.REJECTED',
          module: 'admin',
          targetType: 'KycProfile',
          targetId: kycId,
          afterState: { status: 'REJECTED', reason },
          ipAddress,
        },
        tx,
      );
      return saved;
    });

    await this.notifications.sendInApp({
      userId: kyc.userId,
      title: 'KYC Needs Attention',
      body: `Your KYC submission was declined: ${reason}. Please upload updated documents.`,
    });

    return updated;
  }

  // ─── Deposits & Withdrawals ───────────────────────────────
  async listDeposits(status?: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.DepositWhereInput =
      status && status !== 'ALL' ? { status: status as Prisma.EnumDepositStatusFilter } : {};

    const [items, total] = await Promise.all([
      this.prisma.deposit.findMany({
        where,
        include: { user: { select: { email: true, profile: { select: { firstName: true, lastName: true } } } } },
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

  async manualConfirmDeposit(depositId: string, adminId: string, ipAddress?: string) {
    return this.deposits.settleDeposit(
      depositId,
      'MANUAL_ADMIN',
      `MANUAL-${Date.now()}`,
      adminId,
      ipAddress,
      adminId,
    );
  }

  async listWithdrawals(status?: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.WithdrawalWhereInput =
      status && status !== 'ALL' ? { status: status as Prisma.EnumWithdrawalStatusFilter } : {};

    const [items, total] = await Promise.all([
      this.prisma.withdrawal.findMany({
        where,
        include: {
          user: { select: { email: true, profile: { select: { firstName: true, lastName: true } } } },
          bankAccount: { select: { bankName: true, accountNumber: true, accountName: true } },
        },
        orderBy: { requestedAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.withdrawal.count({ where }),
    ]);

    return paginated(
      items.map((w) => this.withdrawals.serializeWithdrawal(w)),
      total,
      safePage,
      safeLimit,
    );
  }

  // ─── Ledger Viewer ────────────────────────────────────────
  async listLedgerAccounts(currency?: string) {
    const accounts = await this.prisma.ledgerAccount.findMany({
      where: currency ? { currency } : {},
      orderBy: [{ isSystem: 'desc' }, { code: 'asc' }],
      take: 200,
    });

    const balances = await Promise.all(
      accounts.map(async (acc) => ({
        ...acc,
        balance: bigIntToNumber(await this.ledger.getAccountBalance(acc.id)),
      })),
    );
    return balances;
  }

  async listLedgerTransactions(currency?: string, page = 1, limit = 25) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.LedgerTransactionWhereInput = currency ? { currency } : {};

    const [items, total] = await Promise.all([
      this.prisma.ledgerTransaction.findMany({
        where,
        include: {
          entries: { include: { account: { select: { code: true, name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.ledgerTransaction.count({ where }),
    ]);

    return paginated(
      items.map((t) => ({
        ...t,
        entries: t.entries.map((e) => ({
          ...e,
          amount: bigIntToNumber(e.amount),
          balanceAfter: e.balanceAfter !== null ? bigIntToNumber(e.balanceAfter) : null,
        })),
      })),
      total,
      safePage,
      safeLimit,
    );
  }

  // ─── Audit Logs, Settings, FX, News & Inquiries ───────────
  async listAuditLogs(module?: string, action?: string, page = 1, limit = 30) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.AuditLogWhereInput = {
      ...(module && module !== 'ALL' ? { module } : {}),
      ...(action ? { action: { contains: action, mode: 'insensitive' } } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return paginated(items, total, safePage, safeLimit);
  }

  listSettings() {
    return this.prisma.platformSetting.findMany({ orderBy: { key: 'asc' } });
  }

  async updateSetting(key: string, value: unknown, adminId: string, adminEmail: string) {
    const existing = await this.prisma.platformSetting.findUnique({ where: { key } });
    if (!existing) throw new NotFoundException(`Setting ${key} not found`);

    const updated = await this.prisma.platformSetting.update({
      where: { key },
      data: { value: value as Prisma.InputJsonValue, updatedBy: adminId },
    });

    await this.audit.log({
      actorId: adminId,
      actorEmail: adminEmail,
      action: 'ADMIN.SETTINGS_CHANGED',
      module: 'admin',
      targetType: 'PlatformSetting',
      targetId: key,
      beforeState: { value: existing.value },
      afterState: { value },
    });

    return updated;
  }

  listFxRatesAdmin() {
    return this.prisma.exchangeRate.findMany({
      orderBy: [{ baseCurrency: 'asc' }, { quoteCurrency: 'asc' }],
    });
  }

  async upsertFxRate(dto: UpdateFxRateDto, adminId: string, adminEmail: string) {
    if (dto.baseCurrency === dto.quoteCurrency) {
      throw new BadRequestException('Base and quote currency must differ');
    }

    const updated = await this.prisma.exchangeRate.upsert({
      where: {
        baseCurrency_quoteCurrency: {
          baseCurrency: dto.baseCurrency,
          quoteCurrency: dto.quoteCurrency,
        },
      },
      update: {
        rate: dto.rate,
        ...(dto.spreadBps !== undefined ? { spreadBps: dto.spreadBps } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        updatedBy: adminId,
      },
      create: {
        baseCurrency: dto.baseCurrency,
        quoteCurrency: dto.quoteCurrency,
        rate: dto.rate,
        spreadBps: dto.spreadBps ?? 25,
        isActive: dto.isActive ?? true,
        updatedBy: adminId,
      },
    });

    await this.audit.log({
      actorId: adminId,
      actorEmail: adminEmail,
      action: 'ADMIN.FX_RATE_UPDATED',
      module: 'admin',
      targetType: 'ExchangeRate',
      targetId: updated.id,
      afterState: dto,
    });

    return { ...updated, rate: Number(updated.rate) };
  }

  listAllNews() {
    return this.prisma.news.findMany({ orderBy: { createdAt: 'desc' } });
  }

  upsertNews(dto: UpsertNewsDto, adminId: string) {
    return this.prisma.news.upsert({
      where: { slug: dto.slug.trim().toLowerCase() },
      update: {
        title: dto.title.trim(),
        excerpt: dto.excerpt ?? null,
        content: dto.content,
        category: dto.category ?? null,
        imageKey: dto.imageKey ?? null,
        isPublished: dto.isPublished ?? true,
        publishedAt: dto.isPublished === false ? null : new Date(),
      },
      create: {
        slug: dto.slug.trim().toLowerCase(),
        title: dto.title.trim(),
        excerpt: dto.excerpt ?? null,
        content: dto.content,
        category: dto.category ?? null,
        imageKey: dto.imageKey ?? null,
        isPublished: dto.isPublished ?? true,
        publishedAt: dto.isPublished === false ? null : new Date(),
        authorId: adminId,
      },
    });
  }

  listInquiries(page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    return this.prisma.contactInquiry.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    });
  }

  async runScheduledMaturities(adminId: string, adminEmail: string) {
    const settled = await this.investments.settleDueInvestments();
    const recurring = await this.investments.processRecurringPlans();
    const snapshots = await this.investments.captureDailySnapshots();
    const summary = { ...settled, ...recurring, ...snapshots };
    await this.audit.log({
      actorId: adminId,
      actorEmail: adminEmail,
      action: 'ADMIN.JOBS_EXECUTED',
      module: 'admin',
      metadata: summary,
    });
    return summary;
  }

  getProductsAdmin() {
    return this.products.listAllAdmin();
  }
}

