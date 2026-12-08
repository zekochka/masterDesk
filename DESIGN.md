# MasterDesk Design System — Apple × Linear

A precision-crafted design system for **MasterDesk**, combining Apple's typographic clarity and calm whitespace with Linear's structured dark navigation rail, hairline borders, and high-efficiency operational workflows.

---

## 1. Design Principles

1. **Clarity over decoration**: No gratuitous gradients, glassmorphism blur, oversized rounded cards, or placeholder illustrations. Every border, badge, and spacing unit encodes hierarchy.
2. **Dark rail, crisp canvas**: A dark obsidian navigation rail (`#111215`) anchors orientation and role context, while the light alabaster workspace (`#FAFAFA` / `#FFFFFF`) maximizes legibility for forms, repair tickets, and catalog items.
3. **Intentional restraint**: MasterDesk's crimson accent (`#C81E2B`) is reserved strictly for primary actions, active focus rings, and brand identity.
4. **First-class mobile**: Mobile (`<= 850px`) uses dedicated drawer ergonomics, full-width primary actions, stacked metadata rows, and comfortable `44px` minimum touch targets.

---

## 2. Color Palette & Semantic Tokens

### Light Workspace Canvas
| Token | Value | Usage |
|---|---|---|
| `--bg-canvas` | `#FAFAFA` | Page background |
| `--bg-surface` | `#FFFFFF` | Cards, panels, topbar, inputs |
| `--bg-subtle` | `#F4F4F5` | Secondary hover, readonly fields, table/row headers |
| `--bg-muted` | `#E4E4E7` | Skeletons, dividers |
| `--border-subtle` | `#E4E4E7` | Hairline card and panel borders |
| `--border-strong` | `#D4D4D8` | Input borders, secondary button borders |
| `--text-primary` | `#09090B` | Headings, primary labels, values |
| `--text-secondary` | `#52525B` | Descriptions, secondary copy |
| `--text-muted` | `#71717A` | Timestamps, helper text, metadata |

### Dark Navigation Rail (Linear-inspired)
| Token | Value | Usage |
|---|---|---|
| `--rail-bg` | `#111215` | Sidebar background |
| `--rail-surface` | `rgba(255, 255, 255, 0.06)` | Hover background |
| `--rail-surface-active` | `rgba(255, 255, 255, 0.11)` | Active nav item |
| `--rail-border` | `rgba(255, 255, 255, 0.08)` | Hairline dividers & right edge |
| `--rail-text` | `#A1A1AA` | Default nav link text |
| `--rail-text-hover` | `#F4F4F5` | Hover nav link text |
| `--rail-text-active` | `#FFFFFF` | Active nav link text |

### Brand & Semantic Statuses
| Token | Value | Usage |
|---|---|---|
| `--accent` | `#C81E2B` | Primary CTA, brand mark, focus ring |
| `--accent-hover` | `#A81622` | Primary CTA hover |
| `--accent-active` | `#8F121D` | Primary CTA pressed |
| `--accent-soft` | `rgba(200, 30, 43, 0.12)` | Focus halo |
| `--status-new-bg` / `--status-new-fg` | `#FEF2F2` / `#B91C1C` | `new` repair request |
| `--status-accepted-bg` / `--status-accepted-fg` | `#EFF6FF` / `#1D4ED8` | `accepted` repair request |
| `--status-completed-bg` / `--status-completed-fg` | `#ECFDF5` / `#047857` | `completed` repair request |
| `--danger` | `#DC2626` | Form validation & error states |

---

## 3. Typography

- **Primary UI Font**: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Monospace Font**: `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (strictly for request numbers `MD-YYYY-...`)
- **Numeric Precision**: `font-variant-numeric: tabular-nums` on prices, dates, and counters.

| Role | Size | Weight | Line Height | Letter Spacing |
|---|---|---|---|---|
| Display / Hero H1 | `clamp(28px, 3.2vw, 40px)` | `700` | `1.12` | `-0.03em` |
| Page Title H1 | `26px` (`22px` mobile) | `650` | `1.2` | `-0.025em` |
| Section Heading H2 | `18px` | `600` | `1.3` | `-0.015em` |
| Card Title H3 / H2 | `15px` | `600` | `1.35` | `-0.01em` |
| Body | `14px` | `400` | `1.55` | `0` |
| Secondary / Meta | `13px` | `400–500` | `1.45` | `0` |
| Caption / Badge | `12px` | `500–600` | `1.3` | `0` |

---

## 4. Spacing, Layout & Radius

- **Base Unit**: `4px` (`--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-5: 20px`, `--space-6: 24px`, `--space-8: 32px`, `--space-10: 40px`, `--space-12: 48px`).
- **App Shell**:
  - Desktop sidebar: `240px` fixed width.
  - Topbar: `56px` height, sticky, `1px solid var(--border-subtle)`.
  - Main content container: `max-width: 1120px`, centered, padding `32px 36px 64px` (mobile: `20px 16px 48px`).
- **Border Radius**:
  - `--radius-sm: 6px` (buttons, inputs, badges/tags)
  - `--radius-md: 8px` (sidebar items, alerts, toasts)
  - `--radius-lg: 12px` (cards, form panels, hero container)
  - `--radius-pill: 9999px` (status pills)
- **Elevation**:
  - `--shadow-xs: 0 1px 2px rgba(9, 9, 11, 0.04)`
  - `--shadow-sm: 0 2px 6px rgba(9, 9, 11, 0.06), 0 1px 2px rgba(9, 9, 11, 0.04)`
  - `--shadow-toast: 0 10px 25px -5px rgba(9, 9, 11, 0.22), 0 4px 10px -4px rgba(9, 9, 11, 0.12)`

---

## 5. Interactive States & Motion

- **Easing**: `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`
- **Durations**: `150ms` for hover/focus/active; `200ms` for dropdowns, drawers, and toasts.
- **Button Feedback**: Subtle `translateY(0.5px)` / `scale(0.985)` on `:active`, crisp background shift on `:hover`, disabled state with `opacity: 0.55; cursor: not-allowed`.
- **Focus Ring**: `:focus-visible` always renders `outline: 2px solid var(--accent); outline-offset: 2px`.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` disables all transitions and keyframe animations.

---

## 6. Responsive Breakpoints

- `> 1024px`: Desktop 4-column product grid, 3-column service grid, 4-column step grid.
- `<= 1024px`: 3-column product grid, tighter workspace padding (`24px`).
- `<= 850px`: Off-canvas mobile navigation drawer with backdrop, 2-column grids, stacked filter bar.
- `<= 560px`: Single-column grids, full-width primary CTAs, `44px` minimum touch targets, bottom-docked full-width toast.
