import { BadRequestException } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { PrismaService } from '../../database/prisma.service';

describe('LedgerService (unit invariants)', () => {
  const mockPrisma = {
    $transaction: jest.fn(),
    ledgerTransaction: { findUnique: jest.fn(), create: jest.fn() },
    ledgerAccount: { findMany: jest.fn(), findUnique: jest.fn() },
    ledgerEntry: { groupBy: jest.fn() },
    $queryRaw: jest.fn(),
  } as unknown as PrismaService;

  const service = new LedgerService(mockPrisma);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects unbalanced double-entry transactions before hitting DB writes', async () => {
    (mockPrisma.$transaction as jest.Mock).mockImplementation(async (fn) => fn(mockPrisma));
    (mockPrisma.ledgerTransaction.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      service.postTransaction({
        idempotencyKey: 'test-unbalanced',
        description: 'Unbalanced test',
        currency: 'USD',
        type: 'DEPOSIT',
        entries: [
          { accountId: '11111111-1111-1111-1111-111111111111', entryType: 'DEBIT', amount: BigInt(1000) },
          { accountId: '22222222-2222-2222-2222-222222222222', entryType: 'CREDIT', amount: BigInt(900) },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects non-positive ledger entry amounts', async () => {
    (mockPrisma.$transaction as jest.Mock).mockImplementation(async (fn) => fn(mockPrisma));
    (mockPrisma.ledgerTransaction.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      service.postTransaction({
        idempotencyKey: 'test-zero',
        description: 'Zero test',
        currency: 'USD',
        type: 'DEPOSIT',
        entries: [
          { accountId: '11111111-1111-1111-1111-111111111111', entryType: 'DEBIT', amount: BigInt(0) },
          { accountId: '22222222-2222-2222-2222-222222222222', entryType: 'CREDIT', amount: BigInt(0) },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns existing transaction when idempotencyKey already posted', async () => {
    const existingTx = { id: 'tx-1', reference: 'LTX-1', status: 'POSTED', entries: [] };
    (mockPrisma.$transaction as jest.Mock).mockImplementation(async (fn) => fn(mockPrisma));
    (mockPrisma.ledgerTransaction.findUnique as jest.Mock).mockResolvedValue(existingTx);

    const result = await service.postTransaction({
      idempotencyKey: 'dup-key',
      description: 'Dup',
      currency: 'USD',
      type: 'DEPOSIT',
      entries: [
        { accountId: 'a', entryType: 'DEBIT', amount: BigInt(100) },
        { accountId: 'b', entryType: 'CREDIT', amount: BigInt(100) },
      ],
    });
    expect(result).toBe(existingTx);
    expect(mockPrisma.ledgerTransaction.create).not.toHaveBeenCalled();
  });
});

