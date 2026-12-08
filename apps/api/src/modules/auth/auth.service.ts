import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../database/prisma.service';
import { CacheService } from '../../common/services/cache.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  decryptSecret,
  encryptSecret,
  generateSecureToken,
  sha256Hex,
} from '../../common/utils/crypto.util';
import { SUPPORTED_CURRENCIES } from '../../common/utils/money.util';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

export interface JwtPayload {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
  sessionId: string;
  jti: string;
  tokenType: 'access';
}

interface TwoFactorChallengePayload {
  sub: string;
  tokenType: 'two_factor_challenge';
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly cache: CacheService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  private get encryptionKey(): string {
    return this.config.getOrThrow<string>('ENCRYPTION_KEY');
  }

  private get frontendUrl(): string {
    return this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
  }

  async register(dto: RegisterDto, ipAddress?: string, userAgent?: string) {
    const email = dto.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'An account with this email already exists',
      });
    }

    if (dto.phone) {
      const existingPhone = await this.prisma.user.findUnique({ where: { phone: dto.phone.trim() } });
      if (existingPhone) {
        throw new ConflictException({
          code: 'CONFLICT',
          message: 'An account with this phone number already exists',
        });
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const referralCode = uuidv4().replace(/-/g, '').substring(0, 8).toUpperCase();
    const rawVerifyToken = generateSecureToken(32);
    const tokenHash = sha256Hex(rawVerifyToken);
    const verifyExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const primaryCurrency = dto.primaryCurrency || 'USD';

    const user = await this.prisma.$transaction(async (tx) => {
      let referredById: string | undefined;
      if (dto.referralCode?.trim()) {
        const referrer = await tx.user.findUnique({
          where: { referralCode: dto.referralCode.trim().toUpperCase() },
          select: { id: true },
        });
        referredById = referrer?.id;
      }

      const newUser = await tx.user.create({
        data: {
          email,
          passwordHash,
          phone: dto.phone?.trim() || null,
          referralCode,
          referredById,
          primaryCurrency,
          profile: {
            create: {
              firstName: dto.firstName.trim(),
              lastName: dto.lastName.trim(),
            },
          },
        },
        include: { profile: true },
      });

      if (referredById && referredById !== newUser.id) {
        await tx.referral.create({
          data: {
            referrerId: referredById,
            referredId: newUser.id,
            status: 'PENDING',
            currency: 'USD',
          },
        });
      }

      const investorRole = await tx.role.findUnique({ where: { name: 'INVESTOR' } });
      if (investorRole) {
        await tx.userRole.create({
          data: { userId: newUser.id, roleId: investorRole.id },
        });
      }

      // Provision multi-currency wallets & double-entry ledger accounts
      for (const currency of SUPPORTED_CURRENCIES) {
        await tx.wallet.create({
          data: { userId: newUser.id, currency },
        });

        await tx.ledgerAccount.createMany({
          data: [
            {
              code: `INVESTOR_WALLET_${newUser.id}_${currency}`,
              name: `Investor Wallet (${currency}) — ${email}`,
              type: 'LIABILITY',
              currency,
              userId: newUser.id,
            },
            {
              code: `INVESTOR_RESERVED_${newUser.id}_${currency}`,
              name: `Investor Reserved (${currency}) — ${email}`,
              type: 'LIABILITY',
              currency,
              userId: newUser.id,
            },
            {
              code: `INVESTOR_RETURNS_${newUser.id}_${currency}`,
              name: `Investor Returns (${currency}) — ${email}`,
              type: 'LIABILITY',
              currency,
              userId: newUser.id,
            },
          ],
        });
      }

      await tx.kycProfile.create({
        data: { userId: newUser.id, status: 'NOT_STARTED', tier: 1 },
      });

      await tx.authToken.create({
        data: {
          userId: newUser.id,
          type: 'EMAIL_VERIFY',
          tokenHash,
          expiresAt: verifyExpiresAt,
        },
      });

      await this.audit.log(
        {
          actorId: newUser.id,
          actorEmail: email,
          action: 'AUTH.REGISTER',
          module: 'auth',
          targetType: 'User',
          targetId: newUser.id,
          ipAddress,
          userAgent,
        },
        tx,
      );

      return newUser;
    });

    const verifyUrl = `${this.frontendUrl}/verify-email?token=${rawVerifyToken}`;
    await this.notifications.sendEmail({
      userId: user.id,
      to: user.email,
      subject: 'Verify your Tesla Invest account',
      text: `Welcome to Tesla Invest, ${dto.firstName}. Verify your email using this link: ${verifyUrl}`,
      html: `<p>Welcome to <strong>Tesla Invest</strong>, ${dto.firstName}.</p><p>Click <a href="${verifyUrl}">here</a> to verify your email address. This link expires in 24 hours.</p>`,
    });

    return {
      userId: user.id,
      email: user.email,
      firstName: user.profile?.firstName,
      message: 'Account created. Please verify your email address before signing in.',
    };
  }

  async verifyEmail(rawToken: string, ipAddress?: string, userAgent?: string) {
    const tokenHash = sha256Hex(rawToken);
    const tokenRecord = await this.prisma.authToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !tokenRecord ||
      tokenRecord.type !== 'EMAIL_VERIFY' ||
      tokenRecord.usedAt ||
      tokenRecord.expiresAt < new Date()
    ) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Verification token is invalid or has expired',
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.authToken.update({
        where: { id: tokenRecord.id },
        data: { usedAt: new Date() },
      });

      await tx.user.update({
        where: { id: tokenRecord.userId },
        data: {
          emailVerifiedAt: tokenRecord.user.emailVerifiedAt ?? new Date(),
          status: tokenRecord.user.status === 'PENDING_VERIFICATION' ? 'ACTIVE' : tokenRecord.user.status,
        },
      });

      await this.audit.log(
        {
          actorId: tokenRecord.userId,
          actorEmail: tokenRecord.user.email,
          action: 'AUTH.EMAIL_VERIFIED',
          module: 'auth',
          targetType: 'User',
          targetId: tokenRecord.userId,
          ipAddress,
          userAgent,
        },
        tx,
      );
    });

    return { message: 'Email verified successfully. You may now sign in.' };
  }

  async resendVerification(emailRaw: string) {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { profile: true },
    });

    if (user && !user.emailVerifiedAt && user.status === 'PENDING_VERIFICATION') {
      const rawToken = generateSecureToken(32);
      const tokenHash = sha256Hex(rawToken);
      await this.prisma.$transaction([
        this.prisma.authToken.updateMany({
          where: { userId: user.id, type: 'EMAIL_VERIFY', usedAt: null },
          data: { usedAt: new Date() },
        }),
        this.prisma.authToken.create({
          data: {
            userId: user.id,
            type: 'EMAIL_VERIFY',
            tokenHash,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        }),
      ]);

      const verifyUrl = `${this.frontendUrl}/verify-email?token=${rawToken}`;
      await this.notifications.sendEmail({
        userId: user.id,
        to: user.email,
        subject: 'Verify your Tesla Invest account',
        text: `Verify your Tesla Invest email here: ${verifyUrl}`,
      });
    }

    return { message: 'If an unverified account exists for this email, a new verification link has been sent.' };
  }

  async login(dto: LoginDto, ipAddress?: string, userAgent?: string) {
    const email = dto.email.trim().toLowerCase();
    const lockKey = `login:lock:${email}`;
    const failKey = `login:fail:${email}`;

    if (await this.cache.get(lockKey)) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_LOCKED',
        message: 'Too many failed login attempts. Account temporarily locked for 15 minutes.',
      });
    }

    const user = await this.loadUserForAuth(email);

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      const fails = await this.cache.incr(failKey, 15 * 60);
      if (fails >= 5) {
        await this.cache.set(lockKey, '1', 15 * 60);
      }
      await this.audit.log({
        actorId: user?.id ?? null,
        actorEmail: email,
        action: 'AUTH.FAILED_LOGIN',
        module: 'auth',
        ipAddress,
        userAgent,
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    this.assertUserEligibleForLogin(user);
    await this.cache.del(failKey);

    const totpMethod = user.twoFactorMethods.find((m) => m.type === 'TOTP' && m.isEnabled);
    if (totpMethod) {
      if (!dto.totpCode) {
        const challengeToken = await this.jwtService.signAsync(
          { sub: user.id, tokenType: 'two_factor_challenge' } satisfies TwoFactorChallengePayload,
          { expiresIn: '5m' },
        );
        return {
          requiresTwoFactor: true as const,
          twoFactorToken: challengeToken,
          methods: ['TOTP'],
        };
      }

      const ok = await this.verifyTwoFactorChallenge(user.id, totpMethod, dto.totpCode);
      if (!ok) {
        throw new UnauthorizedException({
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid two-factor authentication code',
        });
      }
    }

    return this.createAuthenticatedSession(user, ipAddress, userAgent);
  }

  async completeTwoFactorLogin(
    twoFactorToken: string,
    code: string,
    ipAddress?: string,
    userAgent?: string,
  ) {
    let payload: TwoFactorChallengePayload;
    try {
      payload = await this.jwtService.verifyAsync<TwoFactorChallengePayload>(twoFactorToken);
    } catch {
      throw new UnauthorizedException({
        code: 'TOKEN_EXPIRED',
        message: 'Two-factor challenge expired. Please sign in again.',
      });
    }

    if (payload.tokenType !== 'two_factor_challenge') {
      throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: 'Invalid 2FA token' });
    }

    const user = await this.loadUserByIdForAuth(payload.sub);
    if (!user) {
      throw new UnauthorizedException({ code: 'UNAUTHORIZED', message: 'User not found' });
    }
    this.assertUserEligibleForLogin(user);

    const totpMethod = user.twoFactorMethods.find((m) => m.type === 'TOTP' && m.isEnabled);
    if (!totpMethod) {
      throw new BadRequestException('Two-factor authentication is not enabled on this account');
    }

    const ok = await this.verifyTwoFactorChallenge(user.id, totpMethod, code);
    if (!ok) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid two-factor authentication code',
      });
    }

    return this.createAuthenticatedSession(user, ipAddress, userAgent);
  }

  async logout(sessionId: string, jti?: string, userId?: string, email?: string, ipAddress?: string) {
    if (sessionId) {
      await this.prisma.session.updateMany({
        where: { id: sessionId },
        data: { isActive: false },
      });
      await this.cache.set(`revoked:session:${sessionId}`, '1', 20 * 60);
    }
    if (jti) {
      await this.cache.set(`revoked:jti:${jti}`, '1', 20 * 60);
    }

    await this.audit.log({
      actorId: userId ?? null,
      actorEmail: email ?? null,
      action: 'AUTH.LOGOUT',
      module: 'auth',
      targetType: 'Session',
      targetId: sessionId,
      ipAddress,
    });
  }

  async refresh(rawRefreshToken: string) {
    const hashed = sha256Hex(rawRefreshToken);
    const session = await this.prisma.session.findUnique({
      where: { refreshToken: hashed },
      include: {
        user: {
          include: {
            profile: true,
            userRoles: {
              include: {
                role: {
                  include: { permissions: { include: { permission: true } } },
                },
              },
            },
          },
        },
      },
    });

    if (!session) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Invalid refresh token',
      });
    }

    // Reuse detection: if an inactive token is re-presented, revoke all sessions for that user
    if (!session.isActive) {
      await this.prisma.session.updateMany({
        where: { userId: session.userId, isActive: true },
        data: { isActive: false },
      });
      await this.audit.log({
        actorId: session.userId,
        actorEmail: session.user.email,
        action: 'AUTH.REFRESH_REUSE_DETECTED',
        module: 'auth',
        targetType: 'Session',
        targetId: session.id,
      });
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Refresh token reuse detected; all active sessions revoked',
      });
    }

    if (session.expiresAt < new Date()) {
      await this.prisma.session.update({
        where: { id: session.id },
        data: { isActive: false },
      });
      throw new UnauthorizedException({ code: 'TOKEN_EXPIRED', message: 'Refresh token expired' });
    }

    if (session.user.status !== 'ACTIVE') {
      throw new UnauthorizedException({ code: 'ACCOUNT_LOCKED', message: 'Account is not active' });
    }

    const roles = session.user.userRoles.map((ur) => ur.role.name);
    const permissions = Array.from(
      new Set(session.user.userRoles.flatMap((ur) => ur.role.permissions).map((rp) => rp.permission.code)),
    );

    const newRawRefreshToken = generateSecureToken(48);
    const newHashed = sha256Hex(newRawRefreshToken);

    await this.prisma.session.update({
      where: { id: session.id },
      data: {
        refreshToken: newHashed,
        lastUsedAt: new Date(),
      },
    });

    const jti = uuidv4();
    const payload: JwtPayload = {
      sub: session.user.id,
      email: session.user.email,
      roles,
      permissions,
      sessionId: session.id,
      jti,
      tokenType: 'access',
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      expiresIn: 15 * 60,
      refreshToken: newRawRefreshToken,
    };
  }

  async forgotPassword(emailRaw: string) {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (user && user.status !== 'BANNED' && user.status !== 'CLOSED') {
      const rawToken = generateSecureToken(32);
      const tokenHash = sha256Hex(rawToken);

      await this.prisma.$transaction([
        this.prisma.authToken.updateMany({
          where: { userId: user.id, type: 'PASSWORD_RESET', usedAt: null },
          data: { usedAt: new Date() },
        }),
        this.prisma.authToken.create({
          data: {
            userId: user.id,
            type: 'PASSWORD_RESET',
            tokenHash,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          },
        }),
      ]);

      const resetUrl = `${this.frontendUrl}/reset-password?token=${rawToken}`;
      await this.notifications.sendEmail({
        userId: user.id,
        to: user.email,
        subject: 'Reset your Tesla Invest password',
        text: `Reset your password using this link (valid for 1 hour): ${resetUrl}`,
      });
    }

    return {
      message: 'If an account matches that email, a password reset link has been sent.',
    };
  }

  async resetPassword(rawToken: string, newPassword: string, ipAddress?: string) {
    const tokenHash = sha256Hex(rawToken);
    const tokenRecord = await this.prisma.authToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !tokenRecord ||
      tokenRecord.type !== 'PASSWORD_RESET' ||
      tokenRecord.usedAt ||
      tokenRecord.expiresAt < new Date()
    ) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Password reset token is invalid or has expired',
      });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const holdUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const activeSessions = await this.prisma.session.findMany({
      where: { userId: tokenRecord.userId, isActive: true },
      select: { id: true },
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.authToken.update({
        where: { id: tokenRecord.id },
        data: { usedAt: new Date() },
      });

      await tx.user.update({
        where: { id: tokenRecord.userId },
        data: {
          passwordHash,
          withdrawalHoldUntil: holdUntil,
        },
      });

      await tx.session.updateMany({
        where: { userId: tokenRecord.userId, isActive: true },
        data: { isActive: false },
      });

      await this.audit.log(
        {
          actorId: tokenRecord.userId,
          actorEmail: tokenRecord.user.email,
          action: 'AUTH.PASSWORD_RESET',
          module: 'auth',
          targetType: 'User',
          targetId: tokenRecord.userId,
          ipAddress,
          metadata: { withdrawalHoldUntil: holdUntil.toISOString() },
        },
        tx,
      );
    });

    for (const s of activeSessions) {
      await this.cache.set(`revoked:session:${s.id}`, '1', 20 * 60);
    }

    return {
      message: 'Password has been reset and existing sessions were revoked. Withdrawals are paused for 24 hours as a security precaution.',
    };
  }

  async setupTwoFactor(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const secret = speakeasy.generateSecret({
      name: `Tesla Invest (${user.email})`,
      issuer: 'Tesla Invest',
    });

    const encrypted = encryptSecret(secret.base32, this.encryptionKey);

    await this.prisma.twoFactorMethod.upsert({
      where: { userId_type: { userId, type: 'TOTP' } },
      update: {
        secret: encrypted,
        isEnabled: false,
        verifiedAt: null,
      },
      create: {
        userId,
        type: 'TOTP',
        secret: encrypted,
        isEnabled: false,
      },
    });

    const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url || '');

    return {
      qrCodeDataUrl,
      manualEntryKey: secret.base32,
      otpauthUrl: secret.otpauth_url,
    };
  }

  async verifyAndEnableTwoFactor(userId: string, code: string, ipAddress?: string) {
    const method = await this.prisma.twoFactorMethod.findUnique({
      where: { userId_type: { userId, type: 'TOTP' } },
      include: { user: true },
    });

    if (!method || !method.secret) {
      throw new BadRequestException('Two-factor setup has not been initiated');
    }

    const base32Secret = decryptSecret(method.secret, this.encryptionKey);
    const verified = speakeasy.totp.verify({
      secret: base32Secret,
      encoding: 'base32',
      token: code.trim(),
      window: 1,
    });

    if (!verified) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid verification code. Please check your authenticator app.',
      });
    }

    const plainBackupCodes: string[] = [];
    const hashedBackupCodes: string[] = [];
    for (let i = 0; i < 8; i++) {
      const partA = generateSecureToken(3).replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase().padEnd(4, 'X');
      const partB = generateSecureToken(3).replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase().padEnd(4, '9');
      const backup = `${partA}-${partB}`;
      plainBackupCodes.push(backup);
      hashedBackupCodes.push(await bcrypt.hash(backup, 10));
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.twoFactorMethod.update({
        where: { id: method.id },
        data: {
          isEnabled: true,
          verifiedAt: new Date(),
          backupCodes: hashedBackupCodes as Prisma.InputJsonValue,
        },
      });

      await this.audit.log(
        {
          actorId: userId,
          actorEmail: method.user.email,
          action: 'AUTH.2FA_ENABLED',
          module: 'auth',
          targetType: 'User',
          targetId: userId,
          ipAddress,
        },
        tx,
      );
    });

    return {
      enabled: true,
      backupCodes: plainBackupCodes,
      message: 'Two-factor authentication is now active. Save these backup codes securely.',
    };
  }

  async disableTwoFactor(userId: string, password: string, code: string, ipAddress?: string) {
    const method = await this.prisma.twoFactorMethod.findUnique({
      where: { userId_type: { userId, type: 'TOTP' } },
      include: { user: true },
    });

    if (!method || !method.isEnabled) {
      throw new BadRequestException('Two-factor authentication is not enabled');
    }

    const passwordOk = await bcrypt.compare(password, method.user.passwordHash);
    if (!passwordOk) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Incorrect password',
      });
    }

    const codeOk = await this.verifyTwoFactorChallenge(userId, method, code);
    if (!codeOk) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid two-factor authentication code',
      });
    }

    const holdUntil = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.prisma.$transaction(async (tx) => {
      await tx.twoFactorMethod.update({
        where: { id: method.id },
        data: { isEnabled: false, secret: null, backupCodes: Prisma.JsonNull },
      });

      await tx.user.update({
        where: { id: userId },
        data: { withdrawalHoldUntil: holdUntil },
      });

      await this.audit.log(
        {
          actorId: userId,
          actorEmail: method.user.email,
          action: 'AUTH.2FA_DISABLED',
          module: 'auth',
          targetType: 'User',
          targetId: userId,
          ipAddress,
          metadata: { withdrawalHoldUntil: holdUntil.toISOString() },
        },
        tx,
      );
    });

    return {
      enabled: false,
      message: 'Two-factor authentication disabled. Withdrawals are held for 24 hours.',
    };
  }

  private async verifyTwoFactorChallenge(
    userId: string,
    totpMethod: { id: string; secret: string | null; backupCodes: Prisma.JsonValue },
    codeInput: string,
  ): Promise<boolean> {
    const normalized = codeInput.trim().toUpperCase();
    if (totpMethod.secret && /^\d{6}$/.test(normalized)) {
      const secret = decryptSecret(totpMethod.secret, this.encryptionKey);
      const valid = speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token: normalized,
        window: 1,
      });
      if (valid) return true;
    }

    // Check single-use backup codes
    const stored = Array.isArray(totpMethod.backupCodes)
      ? (totpMethod.backupCodes as string[])
      : [];

    for (let idx = 0; idx < stored.length; idx++) {
      if (await bcrypt.compare(normalized, stored[idx])) {
        const remaining = stored.filter((_, i) => i !== idx);
        await this.prisma.twoFactorMethod.update({
          where: { id: totpMethod.id },
          data: { backupCodes: remaining as Prisma.InputJsonValue },
        });
        this.logger.log(`Backup code consumed for user ${userId}`);
        return true;
      }
    }

    return false;
  }

  private async createAuthenticatedSession(
    user: NonNullable<Awaited<ReturnType<AuthService['loadUserForAuth']>>>,
    ipAddress?: string,
    userAgent?: string,
  ) {
    const roles = user.userRoles.map((ur) => ur.role.name);
    const permissions = Array.from(
      new Set(user.userRoles.flatMap((ur) => ur.role.permissions).map((rp) => rp.permission.code)),
    );

    const rawRefreshToken = generateSecureToken(48);
    const hashedRefreshToken = sha256Hex(rawRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const session = await this.prisma.$transaction(async (tx) => {
      const device = await tx.device.create({
        data: {
          userId: user.id,
          name: this.summarizeDeviceName(userAgent),
          browser: this.extractBrowser(userAgent),
          os: this.extractOs(userAgent),
          type: /mobile/i.test(userAgent || '') ? 'mobile' : 'desktop',
          isVerified: true,
        },
      });

      const createdSession = await tx.session.create({
        data: {
          userId: user.id,
          refreshToken: hashedRefreshToken,
          deviceId: device.id,
          ipAddress,
          userAgent,
          expiresAt,
        },
      });

      await tx.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      await this.audit.log(
        {
          actorId: user.id,
          actorEmail: user.email,
          action: 'AUTH.LOGIN',
          module: 'auth',
          targetType: 'Session',
          targetId: createdSession.id,
          ipAddress,
          userAgent,
        },
        tx,
      );

      return createdSession;
    });

    const jti = uuidv4();
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roles,
      permissions,
      sessionId: session.id,
      jti,
      tokenType: 'access',
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      requiresTwoFactor: false as const,
      accessToken,
      expiresIn: 15 * 60,
      refreshToken: rawRefreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.profile?.firstName ?? '',
        lastName: user.profile?.lastName ?? '',
        roles,
        permissions,
        kycStatus: user.kycStatus,
        status: user.status,
        primaryCurrency: user.primaryCurrency,
        twoFactorEnabled: user.twoFactorMethods.some((m) => m.isEnabled),
      },
    };
  }

  private assertUserEligibleForLogin(user: { status: string; emailVerifiedAt: Date | null }) {
    if (user.status === 'PENDING_VERIFICATION' || !user.emailVerifiedAt) {
      throw new UnauthorizedException({
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email address before signing in.',
      });
    }
    if (user.status === 'SUSPENDED' || user.status === 'BANNED' || user.status === 'CLOSED') {
      throw new UnauthorizedException({
        code: 'ACCOUNT_LOCKED',
        message: `Account is ${user.status.toLowerCase()}. Please contact support.`,
      });
    }
  }

  private loadUserForAuth(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
      include: {
        profile: true,
        userRoles: {
          include: {
            role: {
              include: { permissions: { include: { permission: true } } },
            },
          },
        },
        twoFactorMethods: { where: { isEnabled: true } },
      },
    });
  }

  private loadUserByIdForAuth(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        userRoles: {
          include: {
            role: {
              include: { permissions: { include: { permission: true } } },
            },
          },
        },
        twoFactorMethods: { where: { isEnabled: true } },
      },
    });
  }

  private summarizeDeviceName(ua?: string): string {
    if (!ua) return 'Unknown Device';
    return `${this.extractBrowser(ua)} on ${this.extractOs(ua)}`;
  }

  private extractBrowser(ua?: string): string {
    if (!ua) return 'Unknown';
    if (ua.includes('Edg/')) return 'Edge';
    if (ua.includes('Chrome/')) return 'Chrome';
    if (ua.includes('Firefox/')) return 'Firefox';
    if (ua.includes('Safari/') && !ua.includes('Chrome/')) return 'Safari';
    return 'API Client';
  }

  private extractOs(ua?: string): string {
    if (!ua) return 'Unknown';
    if (ua.includes('Windows')) return 'Windows';
    if (ua.includes('Mac OS')) return 'macOS';
    if (ua.includes('Linux')) return 'Linux';
    if (ua.includes('Android')) return 'Android';
    if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
    return 'Unknown OS';
  }
}
