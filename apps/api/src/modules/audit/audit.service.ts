import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';

export interface AuditLogInput {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  module: string;
  targetType?: string;
  targetId?: string;
  beforeState?: unknown;
  afterState?: unknown;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  metadata?: unknown;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(input: AuditLogInput, tx?: Prisma.TransactionClient) {
    const client = tx ?? this.prisma;
    try {
      return await client.auditLog.create({
        data: {
          actorId: input.actorId ?? null,
          actorEmail: input.actorEmail ?? null,
          action: input.action,
          module: input.module,
          targetType: input.targetType ?? null,
          targetId: input.targetId ?? null,
          beforeState: input.beforeState
            ? (JSON.parse(JSON.stringify(input.beforeState, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))) as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          afterState: input.afterState
            ? (JSON.parse(JSON.stringify(input.afterState, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))) as Prisma.InputJsonValue)
            : Prisma.JsonNull,
          ipAddress: input.ipAddress ?? null,
          userAgent: input.userAgent ?? null,
          requestId: input.requestId ?? null,
          metadata: input.metadata
            ? (JSON.parse(JSON.stringify(input.metadata, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))) as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        },
      });
    } catch (err) {
      // Never swallow silently inside critical paths, log clearly
      this.logger.error(`Failed to write audit log [${input.action}]: ${(err as Error).message}`);
      if (tx) throw err;
      return null;
    }
  }
}

