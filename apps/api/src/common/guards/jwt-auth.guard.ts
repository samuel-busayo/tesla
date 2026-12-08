import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { CacheService } from '../services/cache.service';

export interface VerifiedJwtPayload {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
  sessionId: string;
  jti?: string;
  tokenType?: 'access' | 'two_factor_challenge';
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly reflector: Reflector,
    private readonly cache: CacheService,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
    }

    let payload: VerifiedJwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<VerifiedJwtPayload>(token);
    } catch {
      throw new UnauthorizedException({
        code: 'TOKEN_EXPIRED',
        message: 'Invalid or expired access token',
      });
    }

    if (payload.tokenType && payload.tokenType !== 'access') {
      throw new UnauthorizedException({
        code: 'TWO_FACTOR_REQUIRED',
        message: 'Two-factor verification is required to complete authentication',
      });
    }

    if (payload.sessionId) {
      const sessionRevoked = await this.cache.get(`revoked:session:${payload.sessionId}`);
      if (sessionRevoked) {
        throw new UnauthorizedException({
          code: 'UNAUTHORIZED',
          message: 'Session has been revoked. Please sign in again.',
        });
      }
    }

    if (payload.jti) {
      const jtiRevoked = await this.cache.get(`revoked:jti:${payload.jti}`);
      if (jtiRevoked) {
        throw new UnauthorizedException({
          code: 'UNAUTHORIZED',
          message: 'Access token has been revoked.',
        });
      }
    }

    request['user'] = payload;

    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (requiredRoles && requiredRoles.length > 0) {
      const userRoles = payload.roles || [];
      const hasRole = requiredRoles.some((r) => userRoles.includes(r));
      if (!hasRole) {
        throw new ForbiddenException({
          code: 'FORBIDDEN',
          message: 'Insufficient role privileges',
        });
      }
    }

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (requiredPermissions && requiredPermissions.length > 0) {
      const userPermissions = payload.permissions || [];
      const hasAll = requiredPermissions.every((p) => userPermissions.includes(p));
      if (!hasAll) {
        throw new ForbiddenException({
          code: 'FORBIDDEN',
          message: 'Insufficient permissions',
        });
      }
    }

    return true;
  }

  private extractToken(request: Request): string | null {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' && token ? token : null;
  }
}
