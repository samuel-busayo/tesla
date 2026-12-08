# INVESTCORE — UI Design System

> **Version:** 0.1.0 | **Last Updated:** 2026-08-10

---

## 1. Brand Identity

```
Brand Name: INVESTCORE
Tagline: "Your capital. Managed intelligently."
```

This is a configurable placeholder. Update in `packages/config/src/brand.ts`.

---

## 2. Design Language

**Aesthetic:** Premium dark fintech
- Near-black backgrounds
- Charcoal card surfaces
- White primary typography
- Muted secondary text
- Crimson/red accent (#E11D3F)
- Subtle gradients on key elements
- Fine 1px borders
- Soft box shadows

---

## 3. Color Tokens

```css
:root {
  /* Backgrounds */
  --color-bg-primary:     #0A0A0B;
  --color-bg-secondary:   #141416;
  --color-bg-tertiary:    #1C1C1F;
  --color-bg-surface:     #242428;
  --color-bg-elevated:    #2C2C31;

  /* Text */
  --color-text-primary:   #FFFFFF;
  --color-text-secondary: #9CA3AF;
  --color-text-muted:     #6B7280;
  --color-text-disabled:  #4B5563;
  --color-text-inverse:   #0A0A0B;

  /* Accent — Brand */
  --color-accent:         #E11D3F;
  --color-accent-hover:   #BE1235;
  --color-accent-muted:   rgba(225, 29, 63, 0.15);
  --color-accent-border:  rgba(225, 29, 63, 0.3);

  /* Borders */
  --color-border:         rgba(255, 255, 255, 0.08);
  --color-border-strong:  rgba(255, 255, 255, 0.16);
  --color-border-accent:  rgba(225, 29, 63, 0.4);

  /* Status */
  --color-success:        #10B981;
  --color-success-muted:  rgba(16, 185, 129, 0.15);
  --color-warning:        #F59E0B;
  --color-warning-muted:  rgba(245, 158, 11, 0.15);
  --color-danger:         #EF4444;
  --color-danger-muted:   rgba(239, 68, 68, 0.15);
  --color-info:           #3B82F6;
  --color-info-muted:     rgba(59, 130, 246, 0.15);

  /* Gradients */
  --gradient-accent:      linear-gradient(135deg, #E11D3F 0%, #9B1222 100%);
  --gradient-card:        linear-gradient(135deg, rgba(255,255,255,0.03) 0%, transparent 100%);
  --gradient-hero:        radial-gradient(ellipse at 50% 0%, rgba(225, 29, 63, 0.15) 0%, transparent 60%);
}
```

---

## 4. Typography

**Font Stack:** Inter (Google Fonts)
```css
--font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
--font-mono: 'JetBrains Mono', 'Fira Code', monospace;

/* Scale */
--text-xs:   0.75rem;   /* 12px */
--text-sm:   0.875rem;  /* 14px */
--text-base: 1rem;      /* 16px */
--text-lg:   1.125rem;  /* 18px */
--text-xl:   1.25rem;   /* 20px */
--text-2xl:  1.5rem;    /* 24px */
--text-3xl:  1.875rem;  /* 30px */
--text-4xl:  2.25rem;   /* 36px */
--text-5xl:  3rem;      /* 48px */
--text-6xl:  3.75rem;   /* 60px */
--text-7xl:  4.5rem;    /* 72px */

/* Weight */
--font-regular:   400;
--font-medium:    500;
--font-semibold:  600;
--font-bold:      700;
--font-extrabold: 800;
```

---

## 5. Spacing

```css
/* Base unit: 4px */
--space-1:  0.25rem;  /* 4px */
--space-2:  0.5rem;   /* 8px */
--space-3:  0.75rem;  /* 12px */
--space-4:  1rem;     /* 16px */
--space-5:  1.25rem;  /* 20px */
--space-6:  1.5rem;   /* 24px */
--space-8:  2rem;     /* 32px */
--space-10: 2.5rem;   /* 40px */
--space-12: 3rem;     /* 48px */
--space-16: 4rem;     /* 64px */
--space-20: 5rem;     /* 80px */
--space-24: 6rem;     /* 96px */
```

---

## 6. Border Radius

```css
--radius-sm:   0.25rem;   /* 4px  — tags, badges */
--radius-md:   0.5rem;    /* 8px  — inputs, small cards */
--radius-lg:   0.75rem;   /* 12px — cards */
--radius-xl:   1rem;      /* 16px — large cards */
--radius-2xl:  1.5rem;    /* 24px — panels */
--radius-full: 9999px;    /* pills, avatars */
```

---

## 7. Shadows

```css
--shadow-sm:  0 1px 3px rgba(0, 0, 0, 0.4);
--shadow-md:  0 4px 12px rgba(0, 0, 0, 0.5);
--shadow-lg:  0 8px 24px rgba(0, 0, 0, 0.6);
--shadow-xl:  0 20px 60px rgba(0, 0, 0, 0.7);
--shadow-glow-accent: 0 0 20px rgba(225, 29, 63, 0.3);
```

---

## 8. Component Patterns

### Cards
```css
.card {
  background: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
  box-shadow: var(--shadow-sm);
}

.card-elevated {
  background: var(--color-bg-surface);
  box-shadow: var(--shadow-md);
}
```

### Stat Card
```
┌─────────────────────────────┐
│  [Icon]  Label              │
│                             │
│  $00,000.00     [+0.00%]   │
│  ░░░░░░░░░░░░ trend line   │
└─────────────────────────────┘
```

### Buttons
```
Primary:   bg-accent, white text, hover: bg-accent-hover
Secondary: bg-transparent, border, white text
Ghost:     bg-transparent, no border, muted text
Danger:    bg-danger, white text
```

### Status Badges
```
ACTIVE / COMPLETED: green
PENDING:            yellow/amber
FAILED / REJECTED:  red
CANCELLED:          gray
PROCESSING:         blue
```

---

## 9. Layout

### Dashboard Layout
```
┌──────────────────────────────────────────────────────┐
│  SIDEBAR (240px)  │  MAIN CONTENT AREA               │
│                   │  ┌──────── HEADER ──────────┐    │
│  Logo             │  │ Breadcrumb  Search  User  │    │
│  ─────────────    │  └──────────────────────────┘    │
│  Nav Items        │                                   │
│                   │  PAGE CONTENT                     │
│  ─────────────    │  (scrollable, padded)             │
│  User card        │                                   │
└──────────────────────────────────────────────────────┘

Mobile: Sidebar collapses to bottom nav + hamburger
```

### Public Website Layout
```
Fixed Navigation
Hero Section (full-width)
Content Sections (max-w-7xl, centered)
Footer (full-width dark)
```

---

## 10. Animation & Motion

```css
/* Transitions */
--transition-fast:   150ms ease;
--transition-base:   200ms ease;
--transition-slow:   300ms ease;
--transition-spring: 300ms cubic-bezier(0.34, 1.56, 0.64, 1);

/* Hover lift */
.hover-lift { transform: translateY(-2px); }

/* Fade in */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}
```

---

## 11. Chart Styling

Charts use Recharts with custom theme:
```typescript
const chartTheme = {
  background: 'transparent',
  gridColor: 'rgba(255, 255, 255, 0.06)',
  axisColor: 'rgba(255, 255, 255, 0.3)',
  primaryLine: '#E11D3F',
  primaryFill: 'rgba(225, 29, 63, 0.1)',
  successLine: '#10B981',
  textColor: '#9CA3AF',
  fontSize: 12,
};
```

---

## 12. Tailwind Configuration

Key additions to `tailwind.config.ts`:
```typescript
theme: {
  extend: {
    colors: {
      brand: '#E11D3F',
      // Full palette mapped from CSS tokens
    },
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
    },
    animation: {
      'fade-in': 'fadeIn 0.3s ease',
      'slide-up': 'slideUp 0.3s ease',
    },
  },
}
```
