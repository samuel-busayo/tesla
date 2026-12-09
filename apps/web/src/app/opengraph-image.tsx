import { ImageResponse } from 'next/og';
import { renderBrandSocialCard } from '../lib/og-card';

export const alt = 'Tesla Invest — Curated Clean-Energy & Mobility Funds';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(renderBrandSocialCard(), size);
}

