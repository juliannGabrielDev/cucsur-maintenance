---
name: Neo-Brutalist Dashboard System
colors:
    primary: 'var(--color-blue-500)'
    secondary: '#ff9f1c'
    danger: '#ff6b6b'
    brutalist-green: 'var(--color-emerald-400)'
    brutalist-yellow: '#ffde59'
    brutalist-purple: '#545aff'
    brutalist-cyan: '#00e0c6'
    brutalist-orange: '#ff9f1c'
    brutalist-pink: '#ff6b9d'
    surface-dim: 'var(--color-surface-dim)'
    surface: 'var(--color-surface)'
    surface-bright: 'var(--color-surface-bright)'
    surface-container-low: 'var(--color-surface-container-low)'
    surface-container: 'var(--color-surface-container)'
    surface-container-high: 'var(--color-surface-container-high)'
    surface-field-focus: 'var(--color-surface-field-focus)'
    on-surface: 'var(--color-on-surface)'
    on-surface-variant: 'var(--color-on-surface-variant)'
    outline: 'var(--color-outline)'
    outline-variant: 'var(--color-outline-variant)'
    shadow: 'var(--color-shadow)'
    dot: 'var(--color-dot)'
typography:
    h1-super:
        fontFamily: Alan Sans Variable
        fontSize: 1.875rem (3xl) / 3rem (5xl)
        fontWeight: '800'
        lineHeight: 1.375
    display-h2:
        fontFamily: Poppins
        fontSize: 1.25rem (xl) / 1.5rem (2xl)
        fontWeight: '700'
        lineHeight: 1.375
    display-h3:
        fontFamily: Poppins
        fontSize: 1.125rem (lg) / 1.25rem (xl)
        fontWeight: '700'
        lineHeight: 1.375
    text-h1:
        fontFamily: Poppins
        fontSize: 1.875rem / 3rem
        fontWeight: '700'
    text-body:
        fontFamily: Inter
        fontSize: 1rem (base)
        fontWeight: '400'
    text-body-semibold:
        fontFamily: Inter
        fontSize: 1rem
        fontWeight: '600'
    text-body-bold:
        fontFamily: Inter
        fontSize: 1rem
        fontWeight: '700'
    text-label:
        fontFamily: Inter
        fontSize: 0.875rem (sm)
        fontWeight: '500'
    text-label-bold:
        fontFamily: Inter
        fontSize: 0.875rem (sm)
        fontWeight: '700'
    text-caption:
        fontFamily: Inter
        fontSize: 0.75rem (xs)
        fontWeight: '400'
rounded:
    lg: 0.5rem (8px)
    xl: 0.75rem (12px)
    2xl: 1rem (16px)
    3xl: 1.5rem (24px)
shadows:
    hard-sm: '1px 1px 0px 0px var(--color-shadow)'
    hard-md: '2px 2px 0px 0px var(--color-shadow)'
    hard-lg: '4px 4px 0px 0px var(--color-shadow)'
    hard-xl: '6px 6px 0px 0px var(--color-shadow)'
    elevation: 'var(--shadow-elevation-low | medium | high)'
components:
    btn:
        backgroundColor: '{colors.primary}'
        textColor: '#ffffff'
        typography: '{typography.display-h2}'
        rounded: '{rounded.xl}'
        border: '2px solid {colors.outline}'
        boxShadow: '{shadows.hard-lg}'
    input-box:
        backgroundColor: '{colors.surface-container-high}'
        textColor: '{colors.on-surface}'
        rounded: '{rounded.xl}'
        border: '2px solid {colors.outline}'
        boxShadow: '{shadows.hard-md}'
    box:
        backgroundColor: '{colors.primary}'
        textColor: '#ffffff'
        rounded: '{rounded.xl}'
        border: '2px solid {colors.outline}'
        boxShadow: '{shadows.hard-md}'
    pill:
        backgroundColor: '{colors.surface-container-high}'
        textColor: '{colors.on-surface}'
        rounded: '{rounded.3xl}'
        border: '2px solid {colors.outline}'
        boxShadow: '{shadows.hard-md}'
    table-wrapper:
        backgroundColor: '{colors.surface}'
        rounded: '{rounded.xl}'
        border: '2px solid {colors.outline}'
        boxShadow: '{shadows.hard-md}'
    brutalist-section:
        backgroundColor: '{colors.surface-container-high}'
        rounded: '{rounded.2xl}'
        border: '2px solid {colors.outline}'
        boxShadow: '{shadows.hard-xl}'
---

## Brand & Style

The design system employs a **Neo-Brutalist** aesthetic, characterized by stark contrasts, bold typography, and playful, vibrant colors. It avoids subtle gradients and soft blurs in favor of thick, solid borders (`2px border-outline`), hard block shadows (`2px`, `4px`, `6px`), and tactile press interactions.

### Core Design Rules

1. **Don't use Box in a Box:** Avoid nesting `.box` or `.brutalist-section` elements inside another `.box` or container block. Double-nesting heavy bordered boxes creates severe visual clutter, unnecessary padding depth, and breaks the clean neo-brutalist visual hierarchy. Use simple grid layouts, dividers, or standard typography inside sections instead of nesting container boxes.
2. **Custom Cursor:** Interactive elements (`a`, `button`, `select`, `option`, `.cursor-pointer`) use the project's custom pointer cursor located at `/cursors/pointer.svg`.
3. **Tactile Presses:** Interactive components (`.btn`, `.box--clickable`, `.pill`, `input[type='date']`) feature click-down feedback (`active:translate-x-0.5 active:translate-y-0.5 active:shadow-none`).

## Colors & Palette System

The color system uses Tailwind CSS v4 `@theme` tokens paired with semantic surface variables that seamlessly support both Light and Dark mode (`.dark`).

### Accent Palette

- **Primary:** `var(--color-blue-500)`
- **Secondary:** `#ff9f1c`
- **Danger:** `#ff6b6b`
- **Brutalist Green:** `var(--color-emerald-400)`
- **Brutalist Yellow:** `#ffde59`
- **Brutalist Purple:** `#545aff`
- **Brutalist Cyan:** `#00e0c6`
- **Brutalist Orange:** `#ff9f1c`
- **Brutalist Pink:** `#ff6b9d`

### Semantic Surface Tokens

- **Surface & Backgrounds:** `--color-surface-dim`, `--color-surface`, `--color-surface-bright`, `--color-surface-container`, `--color-surface-container-high`, `--color-surface-field-focus`
- **Text & Foreground:** `--color-on-surface`, `--color-on-surface-variant`, `--color-inverse-on-surface`
- **Static Text & Foreground (unaffected by theme toggle):** `--color-on-surface-light` (`zinc-800`), `--color-on-surface-dark` (`zinc-100`), `--color-on-surface-variant-light` (`zinc-600`), `--color-on-surface-variant-dark` (`zinc-300`), `--color-inverse-on-surface-light` (`zinc-100`), `--color-inverse-on-surface-dark` (`zinc-800`)
- **Borders & Shadows:** `--color-outline` (`zinc-950` light / `zinc-50` dark), `--color-outline-variant`, `--color-shadow` (`zinc-700` light / `zinc-300` dark), `--color-dot`

## Typography

The system relies on three primary font families:

1. **Super Titles (`font-super` - Alan Sans Variable):**
    - Used for main page headers (`<h1>`). Extrabold (`font-extrabold` / weight `800`), responsive sizes (`text-3xl md:text-4xl lg:text-5xl`).
2. **Display (`font-display` - Poppins):**
    - Used for `<h2>`, `<h3>`, buttons (`.btn`), table headers (`th`), and display utility classes (`.text-h1`, `.text-h2`, `.text-h3`).
3. **Sans (`font-sans` - Inter Variable):**
    - Standard font for `body`, form inputs (`.input-field`, `.textarea`, `.select`), tags (`.tag`), pills (`.pill`), body variants (`.text-body`, `.text-label`, `.text-caption`), and data tables.

### Typography Classes

- `.text-h1`: Poppins, bold, 3xl / 4xl / 5xl
- `.text-h2`: Poppins, bold, xl / 2xl
- `.text-h3`: Poppins, bold, lg / xl
- `.text-body`: Inter, base (16px), regular
- `.text-body-semibold`: Inter, base (16px), semibold (600)
- `.text-body-bold`: Inter, base (16px), bold (700)
- `.text-label`: Inter, sm (14px), medium (500)
- `.text-label-bold`: Inter, sm (14px), bold (700)
- `.text-caption`: Inter, xs (12px), regular

## Elevation & Shadows

Neo-Brutalist elevation relies on two complementary shadow strategies:

1. **Hard Offset Shadows:**
    - `1px 1px 0px 0px var(--color-shadow)`: Used on `.tag`
    - `2px 2px 0px 0px var(--color-shadow)`: Used on `.box`, `.pill`, `.input-box`, `.textarea`, `.select`, `.table-wrapper`
    - `4px 4px 0px 0px var(--color-shadow)`: Used on `.btn`
    - `6px 6px 0px 0px var(--color-shadow)`: Used on `.brutalist-section`
2. **Elevated HSL Soft Shadows:**
    - `.shadow-low` / `.shadow-elevation-low`: Subtle layered HSL shadow
    - `.shadow-medium` / `.shadow-elevation-medium`: Medium depth HSL shadow
    - `.shadow-high` / `.shadow-elevation-high`: High depth layered HSL shadow

## Component Library Reference

### Buttons (`.btn`)

Base class `.btn` sets `rounded-xl`, `border-2 border-outline`, `font-display font-bold`, and `shadow-[4px_4px_0px_0px_var(--color-shadow)]`.

- `.btn--primary`: Blue background (`bg-primary`)
- `.btn--secondary`: Orange background (`bg-secondary`)
- `.btn--nothing`: Surface container high background (`bg-surface-container-high text-on-surface`)
- `.btn--danger`: Danger red background (`bg-danger`)
- `.btn--disabled`: Opacity 50%, non-clickable, no shadow
- `.btn--square`: Aspect square with equal padding

### Forms & Inputs

- `.input-group`: Vertical stack containing `.input-label` and input container.
- `.input-box`: Container for icon + text field, `rounded-xl`, `border-2 border-outline`, focus-within highlight (`bg-surface-field-focus`), error state (`.input-box--error`).
- `.textarea`: Full-width text area with rounded border and focus highlights.
- `.select`: Native-styled select utilizing `appearance: base-select` with custom popover/picker options styling (`.select--compact` variant available).

### Cards & Sections

- `.box`: Rounded container with primary color background (`bg-primary`), `border-2 border-outline`, and hard shadow (`.box--clickable` for press effect).
- `.brutalist-section`: Large section wrapper with `rounded-2xl`, `p-6`, `shadow-[6px_6px_0px_0px_var(--color-shadow)]`, and color accent bottom border modifiers (`border-b-brutalist-cyan`, `border-b-brutalist-purple`, `border-b-brutalist-yellow`, `border-b-brutalist-green`, `border-b-blue-600`, `border-b-zinc-500`, `border-b-danger`).
- **Remember rule:** Never place `.box` or `.brutalist-section` inside another `.box` or `.brutalist-section`.

### Tags & Pills

- `.tag`: Small badge inline element with `rounded-lg`, `px-2.5 py-0.5`, `border-2`, and `1px` shadow.
- `.pill`: Capsule filter/action element with `rounded-3xl`, `px-4 py-1`, `border-2`, `2px` shadow, and press interaction (`.pill--disabled` for disabled state).

### Data Tables

- `.table-wrapper`: Outer wrapper providing horizontal scrolling, rounded corners, border, and shadow.
- `.table`: Clean table styling with uppercase `th` headers, hoverable rows (`tbody tr:hover`), and bold footers (`tfoot`).
- Table modifiers: `.table--striped`, `.table--compact`.

### Status Badges

- `.report-status-badge`, `.user-status-badge`: Inline status indicator with dot pseudo-element (`::before`).
- Status modifiers: `--pending-approval` (Yellow dot), `--approved` / `--resolved` / `--active` (Green dot), `--rejected` / `--inactive` (Danger red dot), `--assigned` (Purple dot), `--in-progress` (Primary blue dot), `--cancelled` / `--closed` (Zinc dot).

### Feedback & State Views (Empty & Error States)

Consistent user feedback when data is missing or operations fail:

- **Empty State (`EmptyState.vue` / `.empty-state`):**
  - **Visuals:** 3D Emojis (`/emojis/hole_3d.png`, `ticket_3d.webp`, etc.) or Iconify badge.
  - **Structure:** Title (`font-display font-bold`), descriptive explanation (`text-on-surface-variant text-sm`), and Call to Action (`.btn--primary` / `.btn--secondary`).
  - **Accessibility:** `role="status"` and `aria-live="polite"`.
  - **Contexts:** Used in tables (`<td colspan="...">`), search filter zero-results, and initial empty dashboards.
- **Error State (`ErrorState.vue` / `.error-state`):**
  - **Visuals:** Danger-tinted badge (`bg-danger/15 text-danger border-2 border-outline`) with warning icon.
  - **Structure:** Error title (`text-danger font-display font-bold`), friendly explanation, and Retry button (`.btn--danger`).
  - **Accessibility:** `role="alert"` and `aria-live="assertive"`.
- **Anti "Box in a Box" Rule:** Do not wrap `EmptyState` or `ErrorState` in an extra `.box` when placed inside an existing table or section container. Use clean centered padding (`py-10`).

