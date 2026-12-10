import { apiRequest } from './api-client';
import { STARTER_REWARD_TIERS, type StarterRewardTier } from '@investcore/config';
import {
  enrichFund,
  type EnrichedFund,
  type FxRateItem,
  type PublicFund,
  SHOWCASE_FUNDS,
  SHOWCASE_FX_RATES,
  SHOWCASE_NEWS,
  type ShowcaseNewsArticle,
} from './marketing-data';

export interface WithSource<T> {
  data: T;
  isFallback: boolean;
}

export interface StarterPlansPayload {
  enabled: boolean;
  tiers: StarterRewardTier[];
  ruleSummary: string;
}

interface RawNewsArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content?: string;
  category: string | null;
  imageKey: string | null;
  publishedAt: string | null;
}

function mergeNewsMetadata(raw: RawNewsArticle): ShowcaseNewsArticle {
  const ref = SHOWCASE_NEWS.find((n) => n.slug === raw.slug);
  return {
    id: raw.id,
    slug: raw.slug,
    title: raw.title,
    excerpt: raw.excerpt || ref?.excerpt || 'Platform research and portfolio dispatch.',
    content: raw.content || ref?.content || raw.excerpt || '',
    category: raw.category || ref?.category || 'Briefing',
    imageKey: raw.imageKey || ref?.imageKey || '/images/model_s.png',
    publishedAt: raw.publishedAt || ref?.publishedAt || new Date().toISOString(),
    author: ref?.author || 'Tesla Invest Research Desk',
    readTime: ref?.readTime || '4 min read',
    keyTakeaways: ref?.keyTakeaways || [
      'Published directly from the Tesla Invest CMS.',
      'Structured for multi-currency curated portfolio allocation.',
    ],
    relatedFundSlug: ref?.relatedFundSlug || 'tesla-mobility-fixed-income',
    isFallback: false,
  };
}

export async function fetchPublicFundsWithFallback(): Promise<WithSource<EnrichedFund[]>> {
  try {
    const rows = await apiRequest<PublicFund[]>('/investments/products', { skipAuth: true });
    if (Array.isArray(rows) && rows.length > 0) {
      return {
        data: rows.map((f) => enrichFund(f, false)),
        isFallback: false,
      };
    }
  } catch {
    // Showcase fallback handles offline/unseeded databases gracefully
  }

  return {
    data: SHOWCASE_FUNDS.map((f) => enrichFund(f, true)),
    isFallback: true,
  };
}

export async function fetchPublicFundBySlugWithFallback(
  slug: string,
): Promise<WithSource<EnrichedFund | null>> {
  try {
    const row = await apiRequest<PublicFund>(`/investments/products/${slug}`, { skipAuth: true });
    if (row && row.slug) {
      return {
        data: enrichFund(row, false),
        isFallback: false,
      };
    }
  } catch {
    // Fall back to curated showcase catalog
  }

  const ref = SHOWCASE_FUNDS.find((f) => f.slug === slug);
  return {
    data: ref ? enrichFund(ref, true) : null,
    isFallback: true,
  };
}

export async function fetchPublicFxRatesWithFallback(): Promise<WithSource<FxRateItem[]>> {
  try {
    const rows = await apiRequest<FxRateItem[]>('/wallet/fx-rates', { skipAuth: true });
    if (Array.isArray(rows) && rows.length > 0) {
      return {
        data: rows.map((r) => {
          const ref = SHOWCASE_FX_RATES.find(
            (x) => x.baseCurrency === r.baseCurrency && x.quoteCurrency === r.quoteCurrency,
          );
          return { ...r, deskNote: ref?.deskNote };
        }),
        isFallback: false,
      };
    }
  } catch {
    // Showcase fallback handles unseeded/offline API
  }

  return {
    data: SHOWCASE_FX_RATES,
    isFallback: true,
  };
}

export async function fetchPublicNewsWithFallback(
  limit = 50,
): Promise<WithSource<ShowcaseNewsArticle[]>> {
  try {
    const rows = await apiRequest<RawNewsArticle[]>(`/news?limit=${limit}`, { skipAuth: true });
    if (Array.isArray(rows) && rows.length > 0) {
      return {
        data: rows.map(mergeNewsMetadata),
        isFallback: false,
      };
    }
  } catch {
    // Showcase fallback handles unseeded/offline API
  }

  return {
    data: SHOWCASE_NEWS.slice(0, limit).map((a) => ({ ...a, isFallback: true })),
    isFallback: true,
  };
}

export async function fetchPublicNewsDetailWithFallback(
  slug: string,
): Promise<WithSource<ShowcaseNewsArticle | null>> {
  try {
    const row = await apiRequest<RawNewsArticle>(`/news/${slug}`, { skipAuth: true });
    if (row && row.slug) {
      return {
        data: mergeNewsMetadata(row),
        isFallback: false,
      };
    }
  } catch {
    // Showcase fallback handles unseeded/offline API
  }

  const ref = SHOWCASE_NEWS.find((a) => a.slug === slug);
  return {
    data: ref ? { ...ref, isFallback: true } : null,
    isFallback: true,
  };
}

export async function fetchStarterPlansWithFallback(): Promise<WithSource<StarterPlansPayload>> {
  try {
    const res = await apiRequest<StarterPlansPayload>('/investments/products/starter-plans', {
      skipAuth: true,
    });
    if (res && Array.isArray(res.tiers) && res.tiers.length > 0) {
      return { data: res, isFallback: false };
    }
  } catch {
    // Showcase fallback ensures starter & reward schedule always renders offline
  }

  return {
    data: {
      enabled: true,
      tiers: STARTER_REWARD_TIERS,
      ruleSummary:
        'One-time promotional USD wallet credit funded from PLATFORM_FLOAT on an investor’s first qualifying USD fund subscription ($100+). Annualized mandate rates are target projections; terms apply.',
    },
    isFallback: true,
  };
}

