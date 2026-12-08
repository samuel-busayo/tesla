// User & Auth types

export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'BANNED' | 'PENDING_VERIFICATION' | 'CLOSED';
export type KycStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'COMPLIANCE' | 'SUPPORT' | 'INVESTOR';

export interface User {
  id: string;
  email: string;
  phone?: string;
  emailVerifiedAt?: string;
  status: UserStatus;
  kycStatus: KycStatus;
  referralCode: string;
  twoFactorEnabled?: boolean;
  createdAt: string;
  profile?: UserProfile;
  roles: UserRole[];
}

export interface UserProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  gender?: string;
  nationality?: string;
  address?: Address;
  avatarUrl?: string;
}

export interface Address {
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
}

export interface AuthTokens {
  accessToken: string;
  expiresIn: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
  totpCode?: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  referralCode?: string;
}

export interface Session {
  id: string;
  deviceId?: string;
  ipAddress?: string;
  userAgent?: string;
  isActive: boolean;
  expiresAt: string;
  createdAt: string;
  lastUsedAt: string;
  isCurrent?: boolean;
}
