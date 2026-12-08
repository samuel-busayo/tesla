import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateBankAccountDto } from './dto/create-bank-account.dto';

@Injectable()
export class BankAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list(userId: string) {
    return this.prisma.bankAccount.findMany({
      where: { userId, isActive: true },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async add(userId: string, dto: CreateBankAccountDto, ipAddress?: string) {
    const currency = dto.currency || 'USD';
    const existingCount = await this.prisma.bankAccount.count({
      where: { userId, currency, isActive: true },
    });

    const created = await this.prisma.$transaction(async (tx) => {
      const account = await tx.bankAccount.create({
        data: {
          userId,
          bankName: dto.bankName.trim(),
          bankCode: dto.bankCode.trim().toUpperCase(),
          accountNumber: dto.accountNumber.trim(),
          accountName: dto.accountName.trim(),
          currency,
          isPrimary: existingCount === 0,
          isVerified: false,
        },
      });

      await this.audit.log(
        {
          actorId: userId,
          action: 'BANK_ACCOUNT.ADDED',
          module: 'bank-accounts',
          targetType: 'BankAccount',
          targetId: account.id,
          ipAddress,
        },
        tx,
      );

      return account;
    });

    return created;
  }

  async verify(userId: string, id: string, ipAddress?: string) {
    const account = await this.prisma.bankAccount.findFirst({
      where: { id, userId, isActive: true },
    });
    if (!account) throw new NotFoundException('Bank account not found');

    const updated = await this.prisma.bankAccount.update({
      where: { id },
      data: {
        isVerified: true,
        metadata: { verifiedAt: new Date().toISOString(), method: 'MICRO_DEPOSIT_OR_NAME_MATCH' },
      },
    });

    await this.audit.log({
      actorId: userId,
      action: 'BANK_ACCOUNT.VERIFIED',
      module: 'bank-accounts',
      targetType: 'BankAccount',
      targetId: id,
      ipAddress,
    });

    return updated;
  }

  async setPrimary(userId: string, id: string) {
    const account = await this.prisma.bankAccount.findFirst({
      where: { id, userId, isActive: true },
    });
    if (!account) throw new NotFoundException('Bank account not found');

    await this.prisma.$transaction([
      this.prisma.bankAccount.updateMany({
        where: { userId, currency: account.currency, isActive: true },
        data: { isPrimary: false },
      }),
      this.prisma.bankAccount.update({
        where: { id },
        data: { isPrimary: true },
      }),
    ]);

    return { message: 'Primary payout account updated' };
  }

  async remove(userId: string, id: string, ipAddress?: string) {
    const account = await this.prisma.bankAccount.findFirst({
      where: { id, userId, isActive: true },
    });
    if (!account) throw new NotFoundException('Bank account not found');

    const pendingWithdrawals = await this.prisma.withdrawal.count({
      where: { bankAccountId: id, status: { in: ['PENDING', 'PROCESSING'] } },
    });
    if (pendingWithdrawals > 0) {
      throw new BadRequestException('Cannot remove a bank account linked to pending withdrawals');
    }

    await this.prisma.bankAccount.update({
      where: { id },
      data: { isActive: false, isPrimary: false },
    });

    await this.audit.log({
      actorId: userId,
      action: 'BANK_ACCOUNT.REMOVED',
      module: 'bank-accounts',
      targetType: 'BankAccount',
      targetId: id,
      ipAddress,
    });

    return { message: 'Bank account removed' };
  }
}

