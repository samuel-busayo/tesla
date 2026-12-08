// KYC types

export type KycDocumentType = 'NATIONAL_ID' | 'PASSPORT' | 'DRIVERS_LICENSE' | 'UTILITY_BILL' | 'SELFIE';

export interface KycProfile {
  id: string;
  userId: string;
  status: string;
  reviewedAt?: string;
  rejectionReason?: string;
  tier: number;
  documents: KycDocument[];
  createdAt: string;
  updatedAt: string;
}

export interface KycDocument {
  id: string;
  type: KycDocumentType;
  status: string;
  uploadedAt: string;
  reviewedAt?: string;
}
