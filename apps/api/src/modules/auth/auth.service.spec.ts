import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as speakeasy from 'speakeasy';
import { AuthService } from './auth.service';
import { PrismaService } from '../../database/prisma.service';
import { CacheService } from '../../common/services/cache.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { encryptSecret } from '../../common/utils/crypto.util';

describe('AuthService (security invariants)', () => {
  const encryptionKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  let cache: CacheService;
  let service: AuthService;
  const mockPrisma = {
    user: { findUnique: jest.fn(), update: jest.fn() },
    session: { findUnique: jest.fn(), updateMany: jest.fn(), create: jest.fn() },
    device: { create: jest.fn() },
    $transaction: jest.fn(),
  } as unknown as PrismaService;
  const mockJwt = { signAsync: jest.fn().mockResolvedValue('jwt-token'), verifyAsync: jest.fn() } as unknown as JwtService;
  const mockConfig = {
    getOrThrow: jest.fn().mockReturnValue(encryptionKey),
    get: jest.fn().mockReturnValue('http://localhost:3000'),
  } as unknown as ConfigService;
  const mockAudit = { log: jest.fn() } as unknown as AuditService;
  const mockNotif = { sendEmail: jest.fn() } as unknown as NotificationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    cache = new CacheService();
    service = new AuthService(mockPrisma, mockJwt, mockConfig, cache, mockAudit, mockNotif);
  });

  afterEach(() => {
    cache.onModuleDestroy();
  });

  it('rejects unverified accounts on login', async () => {
    const hash = await bcrypt.hash('Pass@1234', 4);
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'u1',
      email: 'u1@test.local',
      passwordHash: hash,
      status: 'PENDING_VERIFICATION',
      emailVerifiedAt: null,
      twoFactorMethods: [],
      userRoles: [],
    });

    await expect(service.login({ email: 'u1@test.local', password: 'Pass@1234' })).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('requires 2FA challenge when TOTP is enabled and rejects forged 6-digit codes', async () => {
    const hash = await bcrypt.hash('Pass@1234', 4);
    const secret = speakeasy.generateSecret({ length: 20 });
    const encrypted = encryptSecret(secret.base32, encryptionKey);

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'u2',
      email: 'u2@test.local',
      passwordHash: hash,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      twoFactorMethods: [{ id: 'm1', type: 'TOTP', isEnabled: true, secret: encrypted, backupCodes: [] }],
      userRoles: [],
    });

    const step1 = await service.login({ email: 'u2@test.local', password: 'Pass@1234' });
    expect(step1).toEqual({ requiresTwoFactor: true, twoFactorToken: 'jwt-token', methods: ['TOTP'] });

    // Any arbitrary 6-digit code MUST fail verification
    await expect(
      service.login({ email: 'u2@test.local', password: 'Pass@1234', totpCode: '000000' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('revokes all user sessions on refresh token reuse detection', async () => {
    (mockPrisma.session.findUnique as jest.Mock).mockResolvedValue({
      id: 's1',
      userId: 'u3',
      isActive: false,
      expiresAt: new Date(Date.now() + 60_000),
      user: { email: 'u3@test.local', status: 'ACTIVE', userRoles: [] },
    });

    await expect(service.refresh('replayed-token')).rejects.toThrow(UnauthorizedException);
    expect(mockPrisma.session.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u3', isActive: true },
      data: { isActive: false },
    });
  });
});

