import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { paginated } from '../../common/interceptors/transform.interceptor';

@Injectable()
export class NewsService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublished(category?: string, search?: string, page = 1, limit = 20) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(50, Math.max(1, limit));

    const where = {
      isPublished: true,
      ...(category && category !== 'ALL' ? { category } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' as const } },
              { excerpt: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.news.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      this.prisma.news.count({ where }),
    ]);

    return paginated(items, total, safePage, safeLimit);
  }

  async getBySlug(slug: string) {
    const article = await this.prisma.news.findFirst({
      where: { slug, isPublished: true },
    });
    if (!article) throw new NotFoundException('Article not found');
    return article;
  }
}

