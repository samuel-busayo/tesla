import { Injectable, NotFoundException } from '@nestjs/common';
import { InvestmentProduct, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { bigIntToNumber } from '../../common/utils/money.util';
import { STARTER_REWARD_TIERS } from '../investments/starter-plans.config';
import { UpsertProductDto } from './dto/upsert-product.dto';

@Injectable()
export class InvestmentProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublic(filters: {
    currency?: string;
    category?: string;
    riskLevel?: string;
    search?: string;
  }) {
    const where: Prisma.InvestmentProductWhereInput = {
      isPublic: true,
      status: 'ACTIVE',
    };

    if (filters.currency) where.currency = filters.currency;
    if (filters.category && filters.category !== 'ALL') where.category = filters.category;
    if (filters.riskLevel && filters.riskLevel !== 'ALL') where.riskLevel = filters.riskLevel;
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const products = await this.prisma.investmentProduct.findMany({
      where,
      include: {
        terms: { where: { isActive: true }, orderBy: { version: 'desc' }, take: 1 },
        _count: { select: { investments: { where: { status: { in: ['ACTIVE', 'MATURED'] } } } } },
      },
      orderBy: [{ riskLevel: 'asc' }, { returnRate: 'asc' }],
    });

    return products.map((p) => this.serializeProduct(p));
  }

  async listStarterPlans() {
    const setting = await this.prisma.platformSetting.findUnique({
      where: { key: 'WELCOME_REWARD_ENABLED' },
    });
    const enabled = setting ? setting.value !== false : true;
    return {
      enabled,
      tiers: STARTER_REWARD_TIERS,
      ruleSummary:
        'One-time promotional USD wallet credit funded from PLATFORM_FLOAT on an investor’s first qualifying USD fund subscription ($100+). Annualized mandate rates are target projections; terms apply.',
    };
  }

  async getPublicBySlug(slug: string) {
    const product = await this.prisma.investmentProduct.findFirst({
      where: { slug, isPublic: true },
      include: {
        terms: { where: { isActive: true }, orderBy: { version: 'desc' }, take: 1 },
        documents: true,
        _count: { select: { investments: { where: { status: { in: ['ACTIVE', 'MATURED'] } } } } },
      },
    });
    if (!product) throw new NotFoundException('Investment fund not found');
    return this.serializeProduct(product);
  }

  async listAllAdmin() {
    const products = await this.prisma.investmentProduct.findMany({
      include: {
        terms: { where: { isActive: true }, orderBy: { version: 'desc' }, take: 1 },
        _count: { select: { investments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return products.map((p) => this.serializeProduct(p));
  }

  async createAdmin(dto: UpsertProductDto, adminId: string) {
    const created = await this.prisma.investmentProduct.create({
      data: {
        slug: dto.slug.trim().toLowerCase(),
        name: dto.name.trim(),
        description: dto.description.trim(),
        category: dto.category.trim(),
        currency: dto.currency || 'USD',
        minAmount: BigInt(dto.minAmount),
        maxAmount: dto.maxAmount ? BigInt(dto.maxAmount) : null,
        durationDays: dto.durationDays,
        returnRate: dto.returnRate,
        returnType: dto.returnType,
        returnFrequency: dto.returnFrequency,
        riskLevel: dto.riskLevel,
        status: dto.status || 'ACTIVE',
        isPublic: dto.isPublic ?? true,
        totalSlots: dto.totalSlots ?? null,
        feeRate: dto.feeRate ?? 0,
        allowEarlyExit: dto.allowEarlyExit ?? false,
        earlyExitPenaltyBps: dto.earlyExitPenaltyBps ?? 200,
        subscriptionOpenAt: dto.subscriptionOpenAt ? new Date(dto.subscriptionOpenAt) : null,
        subscriptionCloseAt: dto.subscriptionCloseAt ? new Date(dto.subscriptionCloseAt) : null,
        createdBy: adminId,
        terms: {
          create: {
            title: dto.termsTitle || `${dto.name} — Offering Terms v1`,
            content:
              dto.termsContent ||
              `Standard curated fund mandate for ${dto.name}. Past performance is not indicative of future results.`,
            version: 1,
            isActive: true,
          },
        },
      },
      include: {
        terms: { where: { isActive: true }, take: 1 },
        _count: { select: { investments: true } },
      },
    });

    return this.serializeProduct(created);
  }

  async updateAdmin(id: string, dto: Partial<UpsertProductDto>) {
    const existing = await this.prisma.investmentProduct.findUnique({
      where: { id },
      include: { terms: { orderBy: { version: 'desc' }, take: 1 } },
    });
    if (!existing) throw new NotFoundException('Fund not found');

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.termsContent) {
        const nextVersion = (existing.terms[0]?.version ?? 0) + 1;
        await tx.investmentTerm.updateMany({
          where: { productId: id, isActive: true },
          data: { isActive: false },
        });
        await tx.investmentTerm.create({
          data: {
            productId: id,
            title: dto.termsTitle || `${dto.name || existing.name} — Offering Terms v${nextVersion}`,
            content: dto.termsContent,
            version: nextVersion,
            isActive: true,
          },
        });
      }

      return tx.investmentProduct.update({
        where: { id },
        data: {
          ...(dto.name ? { name: dto.name.trim() } : {}),
          ...(dto.description ? { description: dto.description.trim() } : {}),
          ...(dto.category ? { category: dto.category.trim() } : {}),
          ...(dto.currency ? { currency: dto.currency } : {}),
          ...(dto.minAmount !== undefined ? { minAmount: BigInt(dto.minAmount) } : {}),
          ...(dto.maxAmount !== undefined
            ? { maxAmount: dto.maxAmount ? BigInt(dto.maxAmount) : null }
            : {}),
          ...(dto.durationDays !== undefined ? { durationDays: dto.durationDays } : {}),
          ...(dto.returnRate !== undefined ? { returnRate: dto.returnRate } : {}),
          ...(dto.returnType ? { returnType: dto.returnType } : {}),
          ...(dto.returnFrequency ? { returnFrequency: dto.returnFrequency } : {}),
          ...(dto.riskLevel ? { riskLevel: dto.riskLevel } : {}),
          ...(dto.status ? { status: dto.status } : {}),
          ...(dto.isPublic !== undefined ? { isPublic: dto.isPublic } : {}),
          ...(dto.totalSlots !== undefined ? { totalSlots: dto.totalSlots } : {}),
          ...(dto.feeRate !== undefined ? { feeRate: dto.feeRate } : {}),
          ...(dto.allowEarlyExit !== undefined ? { allowEarlyExit: dto.allowEarlyExit } : {}),
          ...(dto.earlyExitPenaltyBps !== undefined
            ? { earlyExitPenaltyBps: dto.earlyExitPenaltyBps }
            : {}),
        },
        include: {
          terms: { where: { isActive: true }, orderBy: { version: 'desc' }, take: 1 },
          _count: { select: { investments: true } },
        },
      });
    });

    return this.serializeProduct(updated);
  }

  serializeProduct(
    p: InvestmentProduct & {
      terms?: Array<{ id: string; title: string; content: string; version: number }>;
      documents?: Array<{ id: string; name: string; type: string; fileKey: string }>;
      _count?: { investments?: number };
    },
  ) {
    const usedSlots = p._count?.investments ?? 0;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      category: p.category,
      currency: p.currency,
      minAmount: bigIntToNumber(p.minAmount),
      maxAmount: p.maxAmount !== null ? bigIntToNumber(p.maxAmount) : null,
      durationDays: p.durationDays,
      returnRate: Number(p.returnRate),
      returnType: p.returnType,
      returnFrequency: p.returnFrequency,
      riskLevel: p.riskLevel,
      status: p.status,
      isPublic: p.isPublic,
      totalSlots: p.totalSlots,
      usedSlots,
      feeRate: Number(p.feeRate),
      allowEarlyExit: p.allowEarlyExit,
      earlyExitPenaltyBps: p.earlyExitPenaltyBps,
      subscriptionOpenAt: p.subscriptionOpenAt,
      subscriptionCloseAt: p.subscriptionCloseAt,
      activeTerm: p.terms?.[0] ?? null,
      documents: p.documents ?? [],
      createdAt: p.createdAt,
    };
  }
}
