import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export interface AuthUser {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
  sessionId: string;
  jti?: string;
}

export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const user = request['user'] as AuthUser;
    return data ? user?.[data] : user;
  },
);
