import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../database/prisma.service';
import { CacheService } from '../../common/services/cache.service';
import { AuditService } from '../audit/audit.service';
import { ChangePasswordDto, UpdateProfileDto, UpdateSuitabilityDto } from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
  ) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: true,
        kycProfile: { select: { status: true, tier: true, rejectionReason: true, reviewedAt: true } },
        userRoles: { include: { role: true } },
        twoFactorMethods: { where: { isEnabled: true }, select: { type: true, verifiedAt: true } },
      },
    });

    if (!user) throw new NotFoundException('User not found');

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      emailVerifiedAt: user.emailVerifiedAt,
      status: user.status,
      kycStatus: user.kycStatus,
      kycTier: user.kycProfile?.tier ?? 1,
      kycRejectionReason: user.kycProfile?.rejectionReason ?? null,
      referralCode: user.referralCode,
      primaryCurrency: user.primaryCurrency,
      withdrawalHoldUntil: user.withdrawalHoldUntil,
      riskTolerance: user.riskTolerance,
      suitabilityCompletedAt: user.suitabilityCompletedAt,
      suitabilityProfile: user.suitabilityProfile,
      beneficiary: user.beneficiary,
      taxResidency: user.taxResidency,
      hasTaxId: Boolean(user.taxId),
      twoFactorEnabled: user.twoFactorMethods.length > 0,
      roles: user.userRoles.map((ur) => ur.role.name),
      profile: user.profile,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
    };
  }

  async updateMe(userId: string, dto: UpdateProfileDto, ipAddress?: string) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!existing) throw new NotFoundException('User not found');

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(dto.phone !== undefined ? { phone: dto.phone || null } : {}),
          ...(dto.primaryCurrency ? { primaryCurrency: dto.primaryCurrency } : {}),
          ...(dto.taxResidency !== undefined ? { taxResidency: dto.taxResidency } : {}),
          ...(dto.taxId !== undefined ? { taxId: dto.taxId } : {}),
          ...(dto.beneficiary ? { beneficiary: dto.beneficiary as unknown as Prisma.InputJsonValue } : {}),
        },
      });

      await tx.userProfile.upsert({
        where: { userId },
        update: {
          ...(dto.firstName ? { firstName: dto.firstName.trim() } : {}),
          ...(dto.lastName ? { lastName: dto.lastName.trim() } : {}),
          ...(dto.dateOfBirth ? { dateOfBirth: new Date(dto.dateOfBirth) } : {}),
          ...(dto.gender !== undefined ? { gender: dto.gender } : {}),
          ...(dto.nationality !== undefined ? { nationality: dto.nationality } : {}),
          ...(dto.address ? { address: dto.address as unknown as Prisma.InputJsonValue } : {}),
        },
        create: {
          userId,
          firstName: dto.firstName?.trim() || existing.profile?.firstName || '',
          lastName: dto.lastName?.trim() || existing.profile?.lastName || '',
          dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
          gender: dto.gender ?? null,
          nationality: dto.nationality ?? null,
          address: dto.address ? (dto.address as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        },
      });

      await this.audit.log(
        {
          actorId: userId,
          actorEmail: existing.email,
          action: 'USER.PROFILE_UPDATED',
          module: 'users',
          targetType: 'User',
          targetId: userId,
          ipAddress,
        },
        tx,
      );
    });

    return this.getMe(userId);
  }

  async updateSuitability(userId: string, dto: UpdateSuitabilityDto, ipAddress?: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        riskTolerance: dto.riskTolerance,
        suitabilityProfile: dto.suitabilityProfile as Prisma.InputJsonValue,
        suitabilityCompletedAt: new Date(),
      },
    });

    await this.audit.log({
      actorId: userId,
      actorEmail: user.email,
      action: 'USER.SUITABILITY_UPDATED',
      module: 'users',
      targetType: 'User',
      targetId: userId,
      afterState: { riskTolerance: dto.riskTolerance },
      ipAddress,
    });

    return {
      riskTolerance: user.riskTolerance,
      suitabilityCompletedAt: user.suitabilityCompletedAt,
      suitabilityProfile: user.suitabilityProfile,
    };
  }

  async changePassword(userId: string, currentSessionId: string, dto: ChangePasswordDto, ipAddress?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const matches = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Current password is incorrect',
      });
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must differ from current password');
    }

    const newHash = await bcrypt.hash(dto.newPassword, 12);
    const holdUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const otherSessions = await this.prisma.session.findMany({
      where: { userId, isActive: true, id: { not: currentSessionId } },
      select: { id: true },
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash: newHash, withdrawalHoldUntil: holdUntil },
      });

      await tx.session.updateMany({
        where: { userId, isActive: true, id: { not: currentSessionId } },
        data: { isActive: false },
      });

      await this.audit.log(
        {
          actorId: userId,
          actorEmail: user.email,
          action: 'AUTH.PASSWORD_CHANGE',
          module: 'users',
          targetType: 'User',
          targetId: userId,
          ipAddress,
          metadata: { withdrawalHoldUntil: holdUntil.toISOString() },
        },
        tx,
      );
    });

    for (const s of otherSessions) {
      await this.cache.set(`revoked:session:${s.id}`, '1', 20 * 60);
    }

    return {
      message: 'Password updated. Other sessions revoked and withdrawals held for 24 hours.',
      withdrawalHoldUntil: holdUntil,
    };
  }

  async listSessions(userId: string, currentSessionId: string) {
    const sessions = await this.prisma.session.findMany({
      where: { userId, isActive: true, expiresAt: { gt: new Date() } },
      include: { device: true },
      orderBy: { lastUsedAt: 'desc' },
    });

    return sessions.map((s) => ({
      id: s.id,
      deviceId: s.deviceId,
      deviceName: s.device?.name ?? 'Web Session',
      os: s.device?.os ?? null,
      browser: s.device?.browser ?? null,
      ipAddress: s.ipAddress,
      userAgent: s.userAgent,
      isActive: s.isActive,
      isCurrent: s.id === currentSessionId,
      createdAt: s.createdAt,
      lastUsedAt: s.lastUsedAt,
      expiresAt: s.expiresAt,
    }));
  }

  async revokeSession(userId: string, sessionId: string, ipAddress?: string) {
    const session = await this.prisma.session.findFirst({
      where: { id: sessionId, userId },
    });
    if (!session) throw new NotFoundException('Session not found');

    await this.prisma.session.update({
      where: { id: sessionId },
      data: { isActive: false },
    });
    await this.cache.set(`revoked:session:${sessionId}`, '1', 20 * 60);

    await this.audit.log({
      actorId: userId,
      action: 'USER.SESSION_REVOKED',
      module: 'users',
      targetType: 'Session',
      targetId: sessionId,
      ipAddress,
    });

    return { message: 'Session revoked' };
  }
}

