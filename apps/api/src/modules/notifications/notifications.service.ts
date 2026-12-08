import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Observable, Subject } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { PrismaService } from '../../database/prisma.service';
import { paginated } from '../../common/interceptors/transform.interceptor';
import { EMAIL_PROVIDER, IEmailProvider } from './providers/email-provider.interface';

export interface NotificationEventPayload {
  userId: string;
  id: string;
  title: string;
  body: string;
  type: string;
  data?: unknown;
  createdAt: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly events$ = new Subject<NotificationEventPayload>();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(EMAIL_PROVIDER) private readonly emailProvider: IEmailProvider,
  ) { }

  streamForUser(userId: string): Observable<MessageEvent> {
    return this.events$.asObservable().pipe(
      filter((ev) => ev.userId === userId),
      map((ev) => ({ data: ev }) as MessageEvent),
    );
  }

  async sendInApp(params: {
    userId: string;
    title: string;
    body: string;
    data?: Record<string, unknown>;
  }) {
    const record = await this.prisma.notification.create({
      data: {
        userId: params.userId,
        type: 'IN_APP',
        status: 'SENT',
        title: params.title,
        body: params.body,
        data: (params.data ?? Prisma.JsonNull) as Prisma.InputJsonValue,
        sentAt: new Date(),
      },
    });

    this.events$.next({
      userId: params.userId,
      id: record.id,
      title: record.title,
      body: record.body,
      type: record.type,
      data: record.data,
      createdAt: record.createdAt.toISOString(),
    });

    return record;
  }

  async sendEmail(params: {
    userId?: string;
    to: string;
    subject: string;
    text: string;
    html?: string;
  }) {
    let recordId: string | undefined;
    if (params.userId) {
      const record = await this.prisma.notification.create({
        data: {
          userId: params.userId,
          type: 'EMAIL',
          status: 'PENDING',
          title: params.subject,
          body: params.text,
        },
      });
      recordId = record.id;
    }

    try {
      const res = await this.emailProvider.send({
        to: params.to,
        subject: params.subject,
        text: params.text,
        html: params.html,
      });

      if (recordId) {
        await this.prisma.notification.update({
          where: { id: recordId },
          data: { status: 'SENT', sentAt: new Date(), data: { messageId: res.messageId } },
        });
      }
      return res;
    } catch (err) {
      this.logger.error(`Email dispatch failed for ${params.to}: ${(err as Error).message}`);
      if (recordId) {
        await this.prisma.notification.update({
          where: { id: recordId },
          data: { status: 'FAILED', data: { error: (err as Error).message } },
        });
      }
      return null;
    }
  }

  async listForUser(userId: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const where: Prisma.NotificationWhereInput = { userId, type: 'IN_APP' };

    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.notification.count({ where }),
    ]);

    return paginated(items, total, safePage, safeLimit);
  }

  async getUnreadCount(userId: string) {
    const unread = await this.prisma.notification.count({
      where: { userId, type: 'IN_APP', readAt: null },
    });
    return { unread };
  }

  async markRead(userId: string, id: string) {
    const existing = await this.prisma.notification.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new NotFoundException('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id },
      data: { readAt: existing.readAt ?? new Date(), status: 'READ' },
    });
  }

  async markAllRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, type: 'IN_APP', readAt: null },
      data: { readAt: new Date(), status: 'READ' },
    });
    return { updatedCount: result.count };
  }
}
