import { Injectable, NotFoundException } from '@nestjs/common';
import { LedgerTransactionType, Prisma } from '@prisma/client';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { PrismaService } from '../../database/prisma.service';
import { bigIntToNumber } from '../../common/utils/money.util';
import { paginated } from '../../common/interceptors/transform.interceptor';

export interface TransactionFilterQuery {
  type?: string;
  currency?: string;
  status?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere(userId: string, q: TransactionFilterQuery): Prisma.LedgerTransactionWhereInput {
    const where: Prisma.LedgerTransactionWhereInput = {
      entries: { some: { account: { userId } } },
    };
    if (q.type) where.type = q.type as LedgerTransactionType;
    if (q.currency) where.currency = q.currency;
    if (q.status) where.status = q.status as Prisma.EnumLedgerTransactionStatusFilter;
    if (q.from || q.to) {
      where.createdAt = {
        ...(q.from ? { gte: new Date(q.from) } : {}),
        ...(q.to ? { lte: new Date(q.to) } : {}),
      };
    }
    if (q.search) {
      where.OR = [
        { reference: { contains: q.search, mode: 'insensitive' } },
        { description: { contains: q.search, mode: 'insensitive' } },
      ];
    }
    return where;
  }

  async listUserTransactions(userId: string, q: TransactionFilterQuery) {
    const safePage = Math.max(1, q.page ?? 1);
    const safeLimit = Math.min(100, Math.max(1, q.limit ?? 20));
    const where = this.buildWhere(userId, q);

    const [txs, total] = await Promise.all([
      this.prisma.ledgerTransaction.findMany({
        where,
        include: {
          entries: {
            where: { account: { userId } },
            include: { account: { select: { code: true, name: true } } },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.ledgerTransaction.count({ where }),
    ]);

    const items = txs.map((tx) => {
      const walletEntry =
        tx.entries.find((e) => e.account.code.startsWith('INVESTOR_WALLET_')) ?? tx.entries[0];
      return {
        id: tx.id,
        reference: tx.reference,
        type: tx.type,
        description: tx.description,
        currency: tx.currency,
        status: tx.status,
        amount: bigIntToNumber(walletEntry?.amount ?? BigInt(0)),
        direction: walletEntry?.entryType === 'CREDIT' ? 'IN' : 'OUT',
        sourceType: tx.sourceType,
        sourceId: tx.sourceId,
        postedAt: tx.postedAt,
        createdAt: tx.createdAt,
      };
    });

    return paginated(items, total, safePage, safeLimit);
  }

  async getTransactionDetail(userId: string, id: string) {
    const tx = await this.prisma.ledgerTransaction.findFirst({
      where: { id, entries: { some: { account: { userId } } } },
      include: {
        entries: {
          where: { account: { userId } },
          include: { account: { select: { code: true, name: true, currency: true } } },
        },
      },
    });
    if (!tx) throw new NotFoundException('Transaction not found');

    return {
      ...tx,
      entries: tx.entries.map((e) => ({
        ...e,
        amount: bigIntToNumber(e.amount),
        balanceAfter: e.balanceAfter !== null ? bigIntToNumber(e.balanceAfter) : null,
      })),
    };
  }

  async exportCsv(userId: string, q: TransactionFilterQuery): Promise<string> {
    const result = await this.listUserTransactions(userId, { ...q, page: 1, limit: 1000 });
    const header = 'Reference,Type,Direction,Currency,AmountMajor,Status,Description,Date\n';
    const rows = result.items.map((item) => {
      const major = (item.amount / 100).toFixed(2);
      const desc = `"${(item.description || '').replace(/"/g, '""')}"`;
      return `${item.reference},${item.type},${item.direction},${item.currency},${major},${item.status},${desc},${item.createdAt.toISOString()}`;
    });
    return header + rows.join('\n');
  }

  private sanitizePdfText(value: string): string {
    return value
      .replace(/₦/g, 'NGN ')
      .replace(/[^\x20-\x7E\u00A0-\u00FF\u2013\u2014]/g, ' ');
  }

  async exportPdf(userId: string, q: TransactionFilterQuery): Promise<Buffer> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    const result = await this.listUserTransactions(userId, { ...q, page: 1, limit: 250 });

    const pdfDoc = await PDFDocument.create();
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const pageWidth = 595.28;
    const pageHeight = 841.89;
    const margin = 40;
    let page = pdfDoc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - margin;

    const ensureSpace = (needed: number) => {
      if (y - needed < margin) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
      }
    };

    page.drawText('TESLA INVEST — ACCOUNT STATEMENT', {
      x: margin,
      y,
      size: 16,
      font: fontBold,
      color: rgb(0.91, 0.13, 0.15),
    });
    y -= 24;

    const investorLine = this.sanitizePdfText(
      `Investor: ${user?.profile?.firstName ?? ''} ${user?.profile?.lastName ?? ''} (${user?.email ?? ''})`,
    );
    page.drawText(investorLine, { x: margin, y, size: 10, font: fontRegular, color: rgb(0.2, 0.2, 0.2) });
    y -= 14;
    page.drawText(`Generated: ${new Date().toISOString()}`, {
      x: margin,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.2, 0.2, 0.2),
    });
    y -= 14;
    page.drawText(`Currency Filter: ${q.currency || 'ALL'} | Records: ${result.items.length}`, {
      x: margin,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.2, 0.2, 0.2),
    });
    y -= 24;

    for (const tx of result.items) {
      ensureSpace(34);
      const major = (tx.amount / 100).toFixed(2);
      const sign = tx.direction === 'IN' ? '+' : '-';
      const headerLine = this.sanitizePdfText(
        `${tx.createdAt.toISOString().slice(0, 10)}  |  ${tx.reference}  |  ${sign}${tx.currency} ${major}  [${tx.status}]`,
      );
      page.drawText(headerLine, { x: margin, y, size: 9, font: fontBold, color: rgb(0, 0, 0) });
      y -= 12;

      const detailLine = this.sanitizePdfText(`   ${tx.type} — ${tx.description || ''}`).slice(0, 105);
      page.drawText(detailLine, { x: margin, y, size: 8.5, font: fontRegular, color: rgb(0.33, 0.33, 0.33) });
      y -= 16;
    }

    if (result.items.length === 0) {
      page.drawText('No transactions found for the selected period.', {
        x: margin,
        y,
        size: 10,
        font: fontRegular,
        color: rgb(0.2, 0.2, 0.2),
      });
      y -= 20;
    }

    ensureSpace(24);
    y -= 10;
    page.drawText(
      'Generated from immutable double-entry ledger entries — Tesla Invest.',
      { x: margin, y, size: 8, font: fontRegular, color: rgb(0.45, 0.45, 0.45) },
    );

    const bytes = await pdfDoc.save();
    return Buffer.from(bytes);
  }
}

