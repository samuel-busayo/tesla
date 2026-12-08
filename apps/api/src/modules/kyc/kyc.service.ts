import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { StorageService } from './storage.service';
import { SubmitKycDto } from './dto/submit-kyc.dto';

const ALLOWED_DOC_TYPES = ['NATIONAL_ID', 'PASSPORT', 'DRIVERS_LICENSE', 'UTILITY_BILL', 'SELFIE'];

@Injectable()
export class KycService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async getStatus(userId: string) {
    const profile = await this.prisma.kycProfile.upsert({
      where: { userId },
      update: {},
      create: { userId, status: 'NOT_STARTED', tier: 1 },
      include: {
        documents: { orderBy: { uploadedAt: 'desc' } },
        verifications: { orderBy: { performedAt: 'desc' }, take: 5 },
      },
    });

    return {
      ...profile,
      documents: profile.documents.map((doc) => ({
        id: doc.id,
        type: doc.type,
        mimeType: doc.mimeType,
        status: doc.status,
        uploadedAt: doc.uploadedAt,
        reviewedAt: doc.reviewedAt,
        signedUrl: this.storage.createSignedUrl(doc.id, 900),
      })),
    };
  }

  async uploadDocument(
    userId: string,
    docType: string,
    file: Express.Multer.File,
    ipAddress?: string,
  ) {
    if (!ALLOWED_DOC_TYPES.includes(docType)) {
      throw new BadRequestException(`Unsupported KYC document type: ${docType}`);
    }
    if (!file || !file.buffer) {
      throw new BadRequestException('Document file is required');
    }

    const profile = await this.prisma.kycProfile.upsert({
      where: { userId },
      update: {},
      create: { userId, status: 'IN_PROGRESS', tier: 1 },
    });

    const saved = await this.storage.savePrivateFile('kyc', file.buffer);

    const doc = await this.prisma.$transaction(async (tx) => {
      const created = await tx.kycDocument.create({
        data: {
          kycProfileId: profile.id,
          type: docType,
          fileKey: saved.fileKey,
          mimeType: saved.mimeType,
          status: 'PENDING',
          metadata: { sizeBytes: file.size },
        },
      });

      if (profile.status === 'NOT_STARTED' || profile.status === 'REJECTED') {
        await tx.kycProfile.update({
          where: { id: profile.id },
          data: { status: 'IN_PROGRESS' },
        });
        await tx.user.update({
          where: { id: userId },
          data: { kycStatus: 'IN_PROGRESS' },
        });
      }

      await this.audit.log(
        {
          actorId: userId,
          action: 'KYC.DOCUMENT_UPLOADED',
          module: 'kyc',
          targetType: 'KycDocument',
          targetId: created.id,
          ipAddress,
          metadata: { type: docType, mimeType: saved.mimeType },
        },
        tx,
      );

      return created;
    });

    return {
      id: doc.id,
      type: doc.type,
      mimeType: doc.mimeType,
      status: doc.status,
      uploadedAt: doc.uploadedAt,
      signedUrl: this.storage.createSignedUrl(doc.id, 900),
    };
  }

  async submit(userId: string, dto: SubmitKycDto, ipAddress?: string) {
    const profile = await this.prisma.kycProfile.findUnique({
      where: { userId },
      include: { documents: true, user: true },
    });

    if (!profile) {
      throw new BadRequestException('Please upload at least one identity document before submitting KYC');
    }

    if (profile.status === 'APPROVED') {
      throw new BadRequestException('KYC is already approved');
    }

    if (profile.documents.length === 0) {
      throw new BadRequestException('At least one identity document upload is required');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const kyc = await tx.kycProfile.update({
        where: { id: profile.id },
        data: {
          status: 'PENDING_REVIEW',
          tier: dto.requestedTier ?? 2,
          rejectionReason: null,
          metadata: {
            idType: dto.idType,
            idNumberLast4: dto.idNumber.slice(-4),
            country: dto.country,
            dateOfBirth: dto.dateOfBirth,
            residentialAddress: dto.residentialAddress,
            submittedAt: new Date().toISOString(),
          } as Prisma.InputJsonValue,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: { kycStatus: 'PENDING_REVIEW' },
      });

      await tx.kycVerification.create({
        data: {
          kycProfileId: profile.id,
          provider: 'MANUAL',
          status: 'PENDING_REVIEW',
          result: { requestedTier: dto.requestedTier ?? 2 },
        },
      });

      await this.audit.log(
        {
          actorId: userId,
          actorEmail: profile.user.email,
          action: 'KYC.SUBMITTED',
          module: 'kyc',
          targetType: 'KycProfile',
          targetId: profile.id,
          ipAddress,
        },
        tx,
      );

      return kyc;
    });

    await this.notifications.sendInApp({
      userId,
      title: 'KYC Submission Received',
      body: 'Your identity verification documents are under compliance review.',
    });

    return updated;
  }

  async getSignedDocumentBuffer(docId: string, expires: string, sig: string) {
    this.storage.verifySignedUrl(docId, expires, sig);
    const doc = await this.prisma.kycDocument.findUnique({ where: { id: docId } });
    if (!doc) throw new NotFoundException('Document not found');
    const buffer = await this.storage.readPrivateFile(doc.fileKey);
    return { buffer, mimeType: doc.mimeType };
  }
}

