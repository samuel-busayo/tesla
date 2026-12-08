import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { REQUIRE_KYC_KEY } from '../decorators/roles.decorator';
import { PrismaService } from '../../database/prisma.service';
import { AuthUser } from '../decorators/current-user.decorator';

@Injectable()
export class KycGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiresKyc = this.reflector.getAllAndOverride<boolean>(REQUIRE_KYC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiresKyc) return true;

    const setting = await this.prisma.platformSetting.findUnique({
      where: { key: 'KYC_REQUIRED_FOR_INVESTMENT' },
    });

    if (setting && setting.value === false) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const authUser = request['user'] as AuthUser | undefined;
    if (!authUser) {
      throw new ForbiddenException({ code: 'UNAUTHORIZED', message: 'Authentication required' });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: authUser.sub },
      select: { kycStatus: true, status: true },
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Account is not active' });
    }

    if (user.kycStatus !== 'APPROVED') {
      const code =
        user.kycStatus === 'PENDING_REVIEW'
          ? 'KYC_PENDING'
          : user.kycStatus === 'REJECTED'
          ? 'KYC_REJECTED'
          : 'KYC_REQUIRED';
      throw new ForbiddenException({
        code,
        message: 'Approved KYC verification is required before performing this financial operation.',
      });
    }

    return true;
  }
}

