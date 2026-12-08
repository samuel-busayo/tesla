import { Injectable, NotFoundException } from '@nestjs/common';
import { LedgerTransactionType, Prisma } from '@prisma/client';
import PDFDocument from 'pdfkit';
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

  async exportPdf(userId: string, q: TransactionFilterQuery): Promise<Buffer> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    const result = await this.listUserTransactions(userId, { ...q, page: 1, limit: 250 });

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (c: Buffer) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(18).fillColor('#E82127').text('TESLA INVEST — ACCOUNT STATEMENT', { align: 'left' });
      doc.moveDown(0.5);
      doc
        .fontSize(10)
        .fillColor('#333333')
        .text(
          `Investor: ${user?.profile?.firstName ?? ''} ${user?.profile?.lastName ?? ''} (${user?.email ?? ''})`,
        );
      doc.text(`Generated: ${new Date().toISOString()}`);
      doc.text(`Currency Filter: ${q.currency || 'ALL'} | Records: ${result.items.length}`);
      doc.moveDown(1);

      doc.fontSize(9).fillColor('#000000');
      for (const tx of result.items) {
        const major = (tx.amount / 100).toFixed(2);
        const sign = tx.direction === 'IN' ? '+' : '-';
        doc
          .font('Helvetica-Bold')
          .text(`${tx.createdAt.toISOString().slice(0, 10)}  |  ${tx.reference}  |  ${sign}${tx.currency} ${major}  [${tx.status}]`);
        doc.font('Helvetica').fillColor('#555555').text(`   ${tx.type} — ${tx.description}`);
        doc.fillColor('#000000').moveDown(0.3);
      }

      if (result.items.length === 0) {
        doc.text('No transactions found for the selected period.');
      }

      doc.moveDown(1.5);
      doc
        .fontSize(8)
        .fillColor('#777777')
        .text(
          'Portfolio Demonstration Platform — Generated from immutable double-entry ledger entries.',
        );
      doc.end();
    });
  }
}

