---
name: Notice Decoder
colors:
  surface: "#f7f9fb"
  surface-dim: "#d8dadc"
  surface-bright: "#f7f9fb"
  surface-container-lowest: "#ffffff"
  surface-container-low: "#f2f4f6"
  surface-container: "#eceef0"
  surface-container-high: "#e6e8ea"
  surface-container-highest: "#e0e3e5"
  on-surface: "#191c1e"
  on-surface-variant: "#45464d"
  inverse-surface: "#2d3133"
  inverse-on-surface: "#eff1f3"
  outline: "#76777d"
  outline-variant: "#c6c6cd"
  surface-tint: "#565e74"
  primary: "#000000"
  on-primary: "#ffffff"
  primary-container: "#131b2e"
  on-primary-container: "#7c839b"
  inverse-primary: "#bec6e0"
  secondary: "#4059aa"
  on-secondary: "#ffffff"
  secondary-container: "#8fa7fe"
  on-secondary-container: "#1d3989"
  tertiary: "#000000"
  on-tertiary: "#ffffff"
  tertiary-container: "#002114"
  on-tertiary-container: "#069669"
  error: "#ba1a1a"
  on-error: "#ffffff"
  error-container: "#ffdad6"
  on-error-container: "#93000a"
  primary-fixed: "#dae2fd"
  primary-fixed-dim: "#bec6e0"
  on-primary-fixed: "#131b2e"
  on-primary-fixed-variant: "#3f465c"
  secondary-fixed: "#dce1ff"
  secondary-fixed-dim: "#b6c4ff"
  on-secondary-fixed: "#00164e"
  on-secondary-fixed-variant: "#264191"
  tertiary-fixed: "#85f8c4"
  tertiary-fixed-dim: "#68dba9"
  on-tertiary-fixed: "#002114"
  on-tertiary-fixed-variant: "#005137"
  background: "#f7f9fb"
  on-background: "#191c1e"
  surface-variant: "#e0e3e5"
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 3rem
    fontWeight: "700"
    lineHeight: 3.5rem
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 2rem
    fontWeight: "700"
    lineHeight: 2.5rem
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 2.25rem
    fontWeight: "700"
    lineHeight: 2.75rem
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.75rem
    fontWeight: "700"
    lineHeight: 2.25rem
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.5rem
    fontWeight: "600"
    lineHeight: 2rem
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.25rem
    fontWeight: "600"
    lineHeight: 1.75rem
    letterSpacing: -0.005em
  body-xl:
    fontFamily: Inter
    fontSize: 1.25rem
    fontWeight: "400"
    lineHeight: 1.875rem
  body-lg:
    fontFamily: Inter
    fontSize: 1.125rem
    fontWeight: "400"
    lineHeight: 1.75rem
  body-md:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: "400"
    lineHeight: 1.625rem
  label-lg:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: "600"
    lineHeight: 1.5rem
  label-md:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: "600"
    lineHeight: 1.25rem
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 0.75rem
    fontWeight: "600"
    lineHeight: 1rem
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 3rem
  margin-tablet: 2rem
  margin-mobile: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system establishes an ultra-accessible, high-trust digital public infrastructure framework crafted with consumer-grade clarity and restraint. It translates intimidating, bureaucratic notices—tax filings, legal summons, compliance demands, municipal alerts—into legible, actionable directives for everyday citizens.

The aesthetic philosophy fuses institutional authority with calm, modern simplicity. It avoids sterile government tropes while discarding playful or decorative tech bloat. Every surface, interaction, and glyph must communicate stability, legal precision, and absolute transparency. Interfaces must achieve uncompromising legibility, predictable ergonomics, and a soothing, non-adversarial presence for users under bureaucratic stress.

## Colors

The color architecture enforces strict WCAG AAA contrast ratios across all interactive and textual layers.

- **Primary (`#0F172A`)**: Deep Civic Navy anchor. Used for primary typography, authoritative containers, and definitive actions.
- **Secondary (`#1E3A8A`)**: Royal Indigo. Delivers interactive context, focal highlights, and selected state indicators.
- **Tertiary (`#059669`)**: Vibrant Emerald. Exclusively represents verified findings, resolved obligations, authenticated seals, and forward momentum.
- **Neutral Canvas (`#F8FAFC`)**: Soft Warm Alabaster/Ivory. Eliminates stark monitor glare while sustaining pure contrast boundaries.

Supporting semantic functional tokens:

- **Deadline/Caution (`#D97706`)**: Warm Amber. Denotes approaching response windows, pending payments, or intermediate warnings. Paired with dark slate text for AAA compliance.
- **Critical Alert (`#DC2626`)**: Soft Coral/Crimson. Applied to legal forfeiture deadlines, statutory summons, and immediate compliance imperatives.

## Typography

Type choices prioritize extreme legibility for complex reading tasks. Headings use **Plus Jakarta Sans** for clear geometric authority without cold mechanical harshness. Body and functional metadata rely on **Inter**, configured with open apertures and distinct letterforms to ensure readability across low-grade mobile displays and for users with visual impairments.

Body copy defaults to a firm minimum of `16px` (`1rem`) paired with generous line heights (`1.625rem`) to reduce cognitive strain when processing statutory language. Sub-14px text is strictly reserved for non-essential reference codes and auxiliary dates.

## Layout & Spacing

The system runs on an 8pt structural rhythm within a 12-column adaptive fluid grid for desktop and tablet screens, folding down to a 4-column framework on mobile devices.

- **Desktop (≥ 1024px)**: 12 columns with `1.5rem` gutters and `3rem` canvas margins, capped at a maximum readability container width of `1280px` (`80rem`). Legal and translation review panes leverage a 7:5 split layout.
- **Tablet (768px – 1023px)**: 8 columns with `1.5rem` gutters and `2rem` outer canvas padding.
- **Mobile (< 768px)**: 4 columns with `1rem` gutters and `1.25rem` margins. Interactive controls expand across the full column span for thumb-friendly reachability.

## Elevation & Depth

To protect users from optical disorientation and ensure AAA clarity, visual depth relies on crisp tonal stratification and razor-sharp surface contrast rather than ambient shadows.

- **Base Canvas**: Solid Ivory/Alabaster (`#F8FAFC`).
- **Surface Elevation 1 (Cards, Readouts)**: `#FFFFFF` bounded by an exact 1px low-contrast border in `#E2E8F0` or `#CBD5E1`.
- **Surface Elevation 2 (Modals, Overlays, Urgent Alerts)**: `#FFFFFF` accompanied by an intentional 1px border (`#0F172A` at 12% alpha) and a subtle, high-spread grounding shadow: `0 8px 30px rgba(15, 23, 42, 0.08)`.
- **Focus Layer**: Every active and keyboard-navigated element receives a distinct, zero-offset 3px focus ring in Royal Indigo (`#1E3A8A`) flanked by an interior 2px white separation rim.

## Shapes

The geometric framework balances human warmth with civic structure. Surface cards, verification trays, and scan outputs use crisp 20px (`1.25rem`) rounded perimeters.

Buttons, search inputs, and chips retain structured 8px (`0.5rem`) contours to signify firm interactive reliability. Circular shapes are strictly reserved for step-progress nodes, status markers, and user profile badges.

## Components

### Action Buttons

- **Primary Action**: Solid Deep Civic Navy (`#0F172A`) with high-contrast white text, 8px radius, minimum height of 48px to satisfy accessibility hit-target requirements.
- **Secondary Action**: Translucent Indigo (`#1E3A8A` at 10% tint) with `#1E3A8A` bold text and an 8px radius.
- **Verification CTA**: Vibrant Emerald Green (`#059669`) fill with white text; used strictly for confirmed citizen submissions and document validation workflows.

### Status Chips & Badges

- High-contrast, semantic indicator tags. Minimum text size 14px with medium weight.
- **Deadlines**: Amber fill (`#FEF3C7`) with dark amber text (`#92400E`) and an included clock icon for colorblind accessibility.
- **Statutory Risks**: Red fill (`#FEE2E2`) with dark crimson text (`#991B1B`) and an alert indicator icon.
- **Validated**: Green fill (`#D1FAE5`) with forest emerald text (`#065F46`) and a checkmark shield icon.

### Form Inputs & Upload Targets

- Input surfaces employ pure white (`#FFFFFF`) with a 1.5px border in `#CBD5E1`, an 8px radius, and standard 48px touch heights.
- Supporting label text is rendered at minimum 16px body sizing and positioned permanently above the field to prevent disappearing-placeholder failures.
- Document upload zones use structured dashed perimeters in `#94A3B8` backed by soft slate hover reactions.

### Surface Cards & Panels

- Constructed on pure `#FFFFFF` backgrounds with structural 20px rounded borders.
- Header bars within cards integrate distinct semantic accents: 4px color-coded top highlight rails distinguishing legal deadlines, critical warnings, and informational briefs.

### Split-View "Original vs. Plain English" Decoder View

- A dual-pane parallel card layout matching original bureaucratic notice passages on the left against clarified plain-language rights and actions on the right.
- High-contrast focus sync highlights identical clause references between both panes simultaneously.
