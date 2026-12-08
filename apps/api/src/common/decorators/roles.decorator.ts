import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const RequireRoles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

export const REQUIRE_KYC_KEY = 'requireKyc';
export const RequireKyc = () => SetMetadata(REQUIRE_KYC_KEY, true);

