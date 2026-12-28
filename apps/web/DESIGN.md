---
name: Soft Neo-Brutalist Dashboard System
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
    inverse-surface-container-low: 'var(--color-inverse-surface-container-low)'
    surface-container: 'var(--color-surface-container)'
    sc-hover: 'var(--color-sc-hover)'
    surface-container-high: 'var(--color-surface-container-high)'
    sch-hover: 'var(--color-sch-hover)'
    inverse-surface-container-high: 'var(--color-inverse-surface-container-high)'
    surface-field-focus: 'var(--color-surface-field-focus)'
    on-surface: 'var(--color-on-surface)'
    inverse-on-surface: 'var(--color-inverse-on-surface)'
    on-surface-variant: 'var(--color-on-surface-variant)'
    outline: 'var(--color-outline)'
    outline-variant: 'var(--color-outline-variant)'
    shadow: 'var(--color-shadow)'
    dot: 'var(--color-dot)'
typography:
    h1-super:
        fontFamily: Alan Sans Variable
        fontSize: 1.875rem (3xl) / 2.25rem (4xl) / 3rem (5xl)
        fontWeight: '800 / 900'
        lineHeight: 1.375
    text-h1--super:
        fontFamily: Alan Sans Variable
        fontSize: 3.75rem (6xl) / 4.5rem (7xl)
        fontWeight: '900'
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
    text-body:
        fontFamily: Inter Variable
        fontSize: 1rem (base)
        fontWeight: '400'
    text-body-semibold:
        fontFamily: Inter Variable
        fontSize: 1rem
        fontWeight: '600'
    text-body-bold:
        fontFamily: Inter Variable
        fontSize: 1rem
        fontWeight: '700'
    text-label:
        fontFamily: Inter Variable
        fontSize: 0.875rem (sm)
        fontWeight: '500'
    text-label-bold:
        fontFamily: Inter Variable
        fontSize: 0.875rem (sm)
        fontWeight: '700'
    text-caption:
        fontFamily: Inter Variable
        fontSize: 0.75rem (xs)
        fontWeight: '400'
rounded:
    lg: 0.5rem (8px)
    xl: 0.75rem (12px)
    2xl: 1rem (16px)
    navbar: 1.25rem (20px)
    3xl: 1.5rem (24px)
    4xl: 2rem (32px)
shadows:
    hard-sm: '1px 1px 0px 0px var(--color-shadow)'
    hard-md: '2px 2px 0px 0px var(--color-shadow)'
    hard-lg: '4px 4px 0px 0px var(--color-shadow)'
    hard-xl: '6px 6px 0px 0px var(--color-shadow)'
    soft-sm: 'Tailwind shadow-sm'
    soft-md: 'Tailwind shadow-md'
    soft-dialog: 'Tailwind shadow-2xl'
    elevation: 'var(--shadow-elevation-low | medium | high)'
components:
    soft-panel:
        backgroundColor: '{colors.surface-container}'
        rounded: '{rounded.3xl}'
        border: 'none'
        boxShadow: '{shadows.soft-sm}'
    stat-card:
        backgroundColor: '{colors.surface-container}'
        rounded: '{rounded.3xl}'
        border: 'none'
        boxShadow: '{shadows.soft-sm}'
        accentBadge: '.box (2px solid {colors.outline}, {shadows.hard-md})'
    switcher-bar:
        backgroundColor: '{colors.surface-container}'
        rounded: '{rounded.4xl}'
        border: 'none'
        boxShadow: '{shadows.soft-md}'
    modal-dialog:
        backgroundColor: '{colors.surface-dim}'
        rounded: '{rounded.3xl}'
        border: 'none'
        boxShadow: '{shadows.soft-dialog}'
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
    tag:
        backgroundColor: '{colors.surface-container}'
        textColor: '{colors.on-surface}'
        rounded: '{rounded.lg}'
        border: '2px solid {colors.outline}'
        boxShadow: '{shadows.hard-sm}'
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

## Brand & Style — Soft Neo-Brutalism

The web design system follows a **Soft Neo-Brutalist** aesthetic: a clean, minimalist layout foundation with deliberate Neo-Brutalist accents. Instead of outlining every container with thick borders and hard shadows—which creates visual clutter on operational dashboards—macro surfaces stay soft, airy, and generously rounded (`bg-surface-container`, `rounded-3xl`, soft shadows), while thick `2px` outlines, hard offset shadows, vibrant colors, and tactile press interactions are concentrated on **interactive controls, icon badges, status chips, tables, and select focal detail blocks**.

### 3-Tier Surface & Accent Hierarchy

Use this hierarchy whenever building or updating a page so every view feels cohesive across light and dark mode:

| Tier | Visual role | Styling pattern | Where to use it |
| --- | --- | --- | --- |
| **Tier 0 · Canvas** | Subtle page backdrop | `DotBackground.vue` (`bg-surface` + `20px` dot grid via `--color-dot`) | All authenticated and public layouts |
| **Tier 1 · Soft Minimalist Containers** | Default macro containers, cards, shells, and navigation groups | `bg-surface-container` (or `bg-surface-dim` for dialogs), wide radii (`rounded-2xl` / `rounded-3xl` / `rounded-4xl` / `rounded-[20px]`), soft elevation (`shadow-sm`, `shadow-md`, `shadow-low`, `shadow-medium`, `shadow-2xl`), **no** `border-2 border-outline` and **no** hard offset shadow | Dashboard KPI cards (`StatCard.vue`), data/table/chart panels (`.reports`, `.chart`), notification items (`NotificationCard.vue`), choice cards (`TypeSelector.vue`), floating navbar groups (`AppNavbar.vue`), tab/scope switchers (`rounded-4xl`), auth cards, profile/entity headers, centered creation forms, and dialogs (`Modal.vue`) |
| **Tier 2 · Brutalist Focal Sections** | High-emphasis hero or editable detail blocks (used sparingly) | `.brutalist-section` (`rounded-2xl border-2 border-outline bg-surface-container-high p-6 shadow-[6px_6px_0px_0px_var(--color-shadow)]` + optional `6px` bottom color accent) | Primary detail/settings blocks only (`ReportDetail.vue`, `UserProfile.vue`, `PushNotificationToggle.vue`, `UserDetail.vue`, `DepartmentDetail.vue`). **Do not** use for dashboard KPI grids or standard list panels |
| **Tier 3 · Tactile Neo-Brutalist Controls & Accents** | Interactive controls, micro-accents, and crisp data boundaries | `border-2 border-outline` + hard offset shadows (`1px`–`4px`) + vibrant fills + tactile press (`active:translate-x-0.5 active:translate-y-0.5 active:shadow-none`) | `.btn`, `.pill`, `.tag` (`Chip.vue`), `.input-box`, `.textarea`, `.select`, custom checkboxes, icon badges (`.box` inside soft cards like `StatCard` and `TypeSelector`), `.table-wrapper`, mobile list cards replacing tables (`ReportCard`, `UserCard`, `DepartmentCard`), `Toast.vue`, and evidence lightbox previews |

For lightweight read-only metadata grouping inside detail views (such as key/value rows in `ReportDetail.vue`), use a **soft dashed sub-panel** (`rounded-2xl border-2 border-dashed border-outline/20 bg-surface-container-high p-6`) without a hard shadow. Inside soft panels, separate rows or items with subtle hairlines (`border-on-surface/10` or `border-zinc-200 dark:border-zinc-800`).

### Core Design Rules

1. **Default to Soft Macro Containers:** Start every dashboard card, list panel, chart block, switcher container, and modal as a clean Tier 1 soft surface (`bg-surface-container`, `rounded-3xl`, soft shadow). Let the Tier 3 brutalist controls and accents provide visual punch.
2. **Don't Use Box in a Box:** Never nest a hard-bordered `.box` or `.brutalist-section` inside another hard-bordered `.box` or `.brutalist-section`. Placing brutalist controls (`.btn`, `.pill`, `.tag`, `.input-box`, a `.box` icon badge) or a `.table-wrapper` inside a **Tier 1 soft container** (`bg-surface-container rounded-3xl shadow-sm`) is the intended Soft Neo-Brutalist composition.
3. **Always Use Semantic Surface Tokens:** Use `bg-surface-container`, `bg-surface-container-high`, `bg-sc-hover`, `bg-sch-hover`, `text-on-surface`, and `text-on-surface-variant` instead of hardcoded `bg-white dark:bg-zinc-800`.
4. **Custom Cursor:** Interactive elements (`a`, `button`, `select`, `option`, `[role='button']`, `[type='submit']`, `[type='button']`, `.cursor-pointer`) use the project's custom pointer cursor located at `/cursors/pointer.svg`.
5. **Tactile Presses & Soft Hovers:** Brutalist controls (`.btn`, `.box--clickable`, `.pill`, `input[type='date']`) use click-down feedback (`active:translate-x-0.5 active:translate-y-0.5 active:shadow-none`). Soft interactive cards (`NotificationCard`, clickable `StatCard`, `TypeSelector`) use subtle surface hover (`hover:bg-sch-hover`, `hover:bg-sc-hover`) or gentle lift (`hover:-translate-y-2`) plus visible keyboard focus (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`).
6. **Selective Playful Accents:** Hand-drawn SVGs in `/decoration/*.svg` (paired with `dark:invert`) and 3D emojis in `/emojis/*` may accent key headings, choice cards, or empty states sparingly.

## Colors & Palette System

The color system uses Tailwind CSS v4 `@theme` tokens in `apps/web/app/assets/css/main.css` paired with semantic surface variables that support Light and Dark mode (`.dark`).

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

- **Surface & Backgrounds:** `--color-surface-dim`, `--color-surface`, `--color-surface-bright`, `--color-surface-container-low`, `--color-inverse-surface-container-low`, `--color-surface-container`, `--color-sc-hover`, `--color-surface-container-high`, `--color-sch-hover`, `--color-inverse-surface-container-high`, `--color-surface-field-focus`
- **Text & Foreground:** `--color-on-surface`, `--color-on-surface-variant`, `--color-inverse-on-surface`
- **Static Text & Foreground (unaffected by theme toggle):** `--color-on-surface-light` (`zinc-800`), `--color-on-surface-dark` (`zinc-100`), `--color-on-surface-variant-light` (`zinc-600`), `--color-on-surface-variant-dark` (`zinc-300`), `--color-inverse-on-surface-light` (`zinc-100`), `--color-inverse-on-surface-dark` (`zinc-800`)
- **Borders & Shadows:** `--color-outline` (`zinc-950` light / `zinc-50` dark), `--color-outline-variant`, `--color-shadow` (`zinc-700` light / `zinc-300` dark), `--color-dot`

## Typography

`apps/web/app/assets/css/main.css` currently defines three font families:

1. **Super Titles (`font-super` — Alan Sans Variable):**
    - Used for main page headers (`<h1>`, `.text-h1`, `.text-h1--super`), KPI card values (`StatCard`), modal headings (`Modal.vue`), and decorative display accents. Extrabold/black (`font-extrabold` / `font-black`).
2. **Display (`font-display` — Poppins):**
    - Loaded via `@fontsource/poppins/400..900.css` and used for `<h2>`, `<h3>`, `.text-h2`, `.text-h3`, buttons (`.btn`), table headers (`th`), filter summaries, and empty/error state headings.
3. **Sans (`font-sans` — Inter Variable):**
    - Standard font for `body`, form inputs (`.input-field`, `.textarea`, `.select`), tags (`.tag`), pills (`.pill`), uppercase micro-labels (`StatCard`, chart headings), body variants (`.text-body*`, `.text-label*`, `.text-caption`), and table cells.

### Typography Classes

- `.text-h1`: Alan Sans Variable (`font-super`), extrabold / black, 3xl / 4xl / 5xl
- `.text-h1--super`: Center-aligned oversized display heading (`text-6xl font-black sm:text-7xl`)
- `.text-h2`: Poppins (`font-display`), bold, xl / 2xl
- `.text-h3`: Poppins (`font-display`), bold, lg / xl
- `.text-body`: Inter, base (16px), regular
- `.text-body-semibold`: Inter, base (16px), semibold (600)
- `.text-body-bold`: Inter, base (16px), bold (700)
- `.text-label`: Inter, sm (14px), medium (500)
- `.text-label-bold`: Inter, sm (14px), bold (700)
- `.text-caption`: Inter, xs (12px), regular

## Elevation & Shadows

Soft Neo-Brutalism pairs two distinct elevation families—never mix a hard offset shadow and a soft drop shadow on the same element:

1. **Soft Elevation Shadows (Tier 1 Soft Containers):**
    - `shadow-sm`: Default elevation for `StatCard`, `.reports` / `.chart` panels, `NotificationCard`, and soft page sections
    - `shadow-md`: Elevated floating controls such as `rounded-4xl` scope/tab switchers
    - `shadow-2xl`: Centered `Modal.vue` dialogs over `backdrop-blur-sm`
    - `.shadow-low` / `.shadow-elevation-low`: Subtle layered HSL shadow (`AppNavbar` groups, auth cards, `TypeSelector` cards, dropdown menus)
    - `.shadow-medium` / `.shadow-elevation-medium`: Medium layered HSL shadow (profile/user entity headers, `Toast.vue`)
    - `.shadow-high` / `.shadow-elevation-high`: High layered HSL shadow for prominently elevated surfaces
2. **Hard Offset Shadows (Tier 2 Focal Sections & Tier 3 Controls/Accents):**
    - `1px 1px 0px 0px var(--color-shadow)`: Used on `.tag` / `Chip.vue`
    - `2px 2px 0px 0px var(--color-shadow)`: Used on `.box`, `.pill`, `.input-box`, `.textarea`, `.select`, `.table-wrapper`, custom checkboxes, and mobile replacement cards
    - `4px 4px 0px 0px var(--color-shadow)`: Used on `.btn` and evidence lightbox previews
    - `6px 6px 0px 0px var(--color-shadow)`: Used on `.brutalist-section`

## Component Library & Pattern Reference

### Soft Containers & Navigation Patterns (Tier 1)

- **Page & Data Panels (`.reports`, `.chart`, table/list wrappers):** `rounded-3xl bg-surface-container p-4 sm:p-6 shadow-sm`. Holds search inputs, active filter summaries, `.table-wrapper` (desktop), mobile cards, or compact lists separated by subtle dividers.
- **KPI Cards (`StatCard.vue`):** Soft `rounded-3xl bg-surface-container p-4 pr-5 shadow-sm` shell paired with an uppercase label (`text-sm font-medium tracking-wider text-on-surface-variant uppercase`), a `font-super text-4xl font-bold` value (or `Skeleton` while pending), and **one** brutalist `.box` icon badge (`p-1.5 text-xl text-white`) tinted with an accent color (`bg-primary`, `bg-brutalist-purple`, `bg-brutalist-orange`, `bg-brutalist-green`, `bg-danger`). When a KPI card is clickable (e.g., linking to a filtered queue), keep the soft shell and add subtle hover/focus styling rather than turning the whole card into a heavy bordered `.box`.
- **Scope / Tab Switchers & Floating Filter Docks:** Centered soft capsule container (`rounded-4xl bg-surface-container p-3 sm:p-4 shadow-md`) holding brutalist `.pill` buttons (active pill uses `bg-primary text-white`; inactive uses `text-on-surface-variant hover:text-on-surface`). When a dashboard uses a floating bottom filter dock (`fixed bottom-4 left-1/2 -translate-x-1/2`), style it as a Tier 1 soft container (`rounded-3xl bg-surface-container p-3 shadow-medium`) with accessible labels and pair clear-filter actions consistently with `btn` + `ion:close-circle`; avoid extra page bottom padding when `<Footer />` already sits below the content.
- **Feed & Choice Cards (`NotificationCard.vue`, `TypeSelector.vue`):** Soft `rounded-3xl bg-surface-container p-6 shadow-sm` (or `rounded-xl bg-surface-container p-6 shadow-low` on `TypeSelector`) with hover surface transition (`hover:bg-sch-hover` or `hover:-translate-y-2`) and internal brutalist touches (`.box` icon badge, `Chip`, subtle action buttons).
- **Entity / Profile Headers (`UserProfile.vue`, `UserDetail.vue`, `DepartmentDetail.vue`):** Soft `rounded-3xl bg-surface-container shadow-medium` / `shadow-low` with optional hairline `border border-outline/20` and top gradient/banner accent.
- **Floating Navbar (`AppNavbar.vue`):** Separate floating pills (`rounded-[20px] bg-surface-container shadow-low`) for logo, desktop nav links, and brutalist `.btn--square` action triggers (notifications + settings).
- **Modals (`Modal.vue`):** Soft dialog (`rounded-3xl bg-surface-dim shadow-2xl`) over `bg-surface-bright/30 backdrop-blur-sm`, with `font-super` title and brutalist `.btn` footer/close controls.

### Buttons (`.btn`)

Base class `.btn` sets `rounded-xl`, `border-2 border-outline`, `font-display font-bold`, and `shadow-[4px_4px_0px_0px_var(--color-shadow)]`.

- `.btn--primary`: Blue background (`bg-primary`)
- `.btn--secondary`: Orange background (`bg-secondary`)
- `.btn--nothing`: Surface container high background (`bg-surface-container-high text-on-surface`)
- `.btn--danger`: Danger red background (`bg-danger`)
- `.btn--disabled`: Opacity 50%, non-clickable, no shadow
- `.btn--square`: Aspect square with equal padding (`p-2`); always include `<span class="sr-only">` or `aria-label`
- `.btn--compact`: Smaller padding and text (`px-4 py-1.5 text-sm`)

### Forms & Inputs

- `.input-group`: Vertical stack containing `.input-label` and input container.
- `.input-box`: Container for icon + text field, `rounded-xl`, `border-2 border-outline`, `2px` hard shadow, focus-within highlight (`bg-surface-field-focus`), error state (`.input-box--error`).
- `.textarea`: Full-width text area with `rounded-xl`, `border-2 border-outline`, `2px` hard shadow, and focus highlights.
- `.select`: Native-styled select utilizing `appearance: base-select` with `2px` border/shadow and custom popover/picker options styling (`.select--compact` variant removes shadow for inline table cells). Always pair selects with a visible `<label>` or `aria-label`.

### Icon Badges, Mobile List Cards & Focal Sections

- `.box`: Rounded container with `border-2 border-outline` and `2px` hard shadow (`.box--clickable` adds press effect). Primarily used as **small icon badges** inside soft cards (`StatCard`, `TypeSelector`) and as **mobile list cards** (`ReportCard`, `UserCard`, `DepartmentCard`, styled with `bg-surface-container-high`) where they replace `.table-wrapper` on small viewports.
- `.brutalist-section`: Large focal detail/settings wrapper with `rounded-2xl`, `border-2 border-outline`, `bg-surface-container-high`, `p-6`, `shadow-[6px_6px_0px_0px_var(--color-shadow)]`, and `6px` bottom color accent modifiers (`border-b-brutalist-cyan`, `border-b-brutalist-purple`, `border-b-brutalist-yellow`, `border-b-brutalist-green`, `border-b-blue-600`, `border-b-zinc-500`, `border-b-danger`). Reserve for detail/profile/settings pages—not dashboard overview cards.
- **Remember rule:** Never place `.box` or `.brutalist-section` inside another `.box` or `.brutalist-section`.

### Tags, Chips & Pills

- `.tag` (`Chip.vue`): Small inline badge with `rounded-lg`, `px-2.5 py-0.5`, `border-2 border-outline`, and `1px` hard shadow. Supports `icon-only` tooltip via `.chip-tooltip`.
- `.pill`: Capsule filter/switcher control with `rounded-3xl`, `px-4 py-1`, `border-2 border-outline`, `2px` hard shadow, and press interaction (`.pill--disabled` for disabled state, `.pill--gradient` for accent gradient border).

### Data Tables

- `.table-wrapper`: Placed inside a Tier 1 soft panel (`rounded-3xl bg-surface-container p-4 shadow-sm`), providing horizontal scrolling, `rounded-xl`, `border-2 border-outline`, and `2px` hard shadow.
- `.table`: Clean table styling with uppercase `font-display` `th` headers, hoverable rows (`tbody tr:hover`), and bold footers (`tfoot`).
- Table modifiers: `.table--striped`, `.table--compact`.

### Status Badges

- `.report-status-badge`, `.user-status-badge`: Inline status indicator with dot pseudo-element (`::before`).
- Status modifiers: `--pending-approval` (Yellow dot), `--approved` / `--resolved` / `--active` (Green dot), `--rejected` / `--inactive` (Danger red dot), `--assigned` (Purple dot), `--in-progress` (Primary blue dot), `--cancelled` / `--closed` (Zinc dot).

### Feedback & State Views (Empty, Error & Toast States)

Consistent user feedback when data is missing, operations fail, or actions complete:

- **Empty State (`EmptyState.vue` / `.empty-state`):**
  - **Visuals:** 3D Emojis (`/emojis/hole_3d.png`, `ticket_3d.webp`, etc.) or Iconify badge (`rounded-2xl border-2 border-outline bg-surface-container shadow-2px`).
  - **Structure:** Title (`font-display font-bold`), descriptive explanation (`text-on-surface-variant text-sm`), and Call to Action (`.btn--primary` / `.btn--compact`).
  - **Accessibility:** `role="status"` and `aria-live="polite"`.
  - **Contexts:** Used in tables (`<td colspan="...">`), search filter zero-results, and empty dashboard/list panels.
- **Error State (`ErrorState.vue` / `.error-state`):**
  - **Visuals:** Danger-tinted badge (`bg-danger/15 text-danger border-2 border-outline shadow-2px`) or 3D image.
  - **Structure:** Error title (`text-danger font-display font-bold`), friendly explanation, and Retry button (`.btn--danger btn--compact`).
  - **Accessibility:** `role="alert"` and `aria-live="assertive"`.
- **Toast (`Toast.vue`):** Fixed bottom-right alert (`rounded-xl border-2 border-outline bg-surface-container-high shadow-medium`) with `role="status"`, `aria-live="polite"`, `aria-atomic="true"`, optional countdown/action button, and labeled dismiss button.
- **Anti "Box in a Box" Rule:** Do not wrap `EmptyState` or `ErrorState` in an extra `.box` when placed inside an existing table or soft section container. Use clean centered padding (`py-10`).

## Form Validation & Feedback Pattern (`CUCSUR-DS-019`)

Use this pattern across authentication (`WEB-001`), report/service creation (`WEB-011`, `WEB-012`), admin forms, and modal decision forms so keyboard and screen-reader users get predictable, accessible feedback.

### 1. Timing ("Neutral First Entry, Reward Early")

- **Initial mount & first input:** Leave fields visually neutral while the user is typing for the first time (avoid `validateOnModelUpdate` errors on the first character, such as showing an invalid-email error at `j`).
- **When to validate:** Validate each field on **blur** (once touched) or on **submit** (`novalidate` on `<form>`).
- **After an error appears:** Re-validate or clear that field's error **immediately on input** once it becomes valid so users get immediate confirmation.
- **No premature summary cards:** Never render a missing-fields error box before the user interacts or submits.

### 2. Submit Button State

- **Keep submit enabled when invalid:** Do **not** bind `:disabled="!meta.valid"` to primary submit buttons. Disabled buttons hide why submission is blocked and stop keyboard users from triggering helpful inline errors.
- **Only disable while submitting:** Disable and show loading feedback only while the network request is in flight (`isSubmitting` / `loading`).

### 3. Focus Management & Keyboard Flow

- On a failed submit validation, move focus to the **first invalid control** (`el.focus()`). Do not leave focus stranded on the submit button.
- Dynamically mounted conditional inputs (such as `"Otro"` / `"Otros materiales"` custom subject fields) must have an explicit `<label for="...">` (or `aria-label`) and predictable focus order.

### 4. Field-Level vs. Form-Level Errors

| Error scope | Examples | Placement | Accessibility contract |
| --- | --- | --- | --- |
| **Field-level** | Missing required value, invalid email format, min/max length, server `400` mapped to a field | Directly below the input (`.input-error`) | `aria-invalid="true"`, `aria-describedby="<field>-error"`, error element with `id="<field>-error"` and `role="alert"`; add `.input-box--error` / `.textarea--error` |
| **Form-level** | `401` invalid credentials, `403` permission denied, `409` conflict, `500` server failure, network/timeout error | Dedicated banner above submit buttons (`rounded-xl border-2 border-danger bg-danger/10 p-3 text-sm font-bold text-danger`) | `role="alert"`; plain campus Spanish copy (never mention `"backend"`, `"endpoint"`, or raw English API codes) |

- **Never use `window.alert()`:** All validation, upload, and API errors render inline or in `Toast.vue` (`role="status"`, `aria-live="polite"`).

### 5. Stale Error Clearing, Input Preservation & Dependent Lookups

- **Clear stale form rejections on edit:** Editing any field clears stale form-level rejection banners (e.g., wrong-password error on `/auth/login`).
- **Preserve input and uploaded evidence:** Never reset form fields or discard already-uploaded `evidenceIds` after a failed submit. Retrying `POST /reports/create` must reuse staged `evidenceIds` instead of re-uploading images.
- **Dependent lookups (e.g., `/departments/my`):** If a required dropdown fails to load, keep the section visible and show an inline `role="alert"` error with a `Reintentar` button instead of silently hiding the control.

### 6. Confirmation & Unsaved Changes

- **Successful creation:** Navigate to the created record (`/{prefix}/reports/:id`) so the creator immediately sees folio, status, and next owner, paired with a polite `Toast.vue` confirmation when helpful.
- **Dirty forms:** Warn before silently discarding partial input on navigation away (when feasible without blocking intentional cancel/reset actions).

### Concrete Examples

- **Sign-in (`WEB-001`, `/auth/login`):**
  - Typing `j` shows **no** error.
  - Blurring `j` or clicking `Acceder` shows `"Ingresa un correo electrónico válido."` linked via `aria-describedby="email-error"` and focuses `#email`.
  - A `401` shows `"El correo electrónico o la contraseña son incorrectos."` in a `role="alert"` banner above `Acceder`; typing in email or password clears that banner immediately.
- **Fault / service creation (`WEB-011`, `WEB-012`):**
  - Primary submit stays enabled on load; clicking it with empty required fields marks each invalid field and focuses the first one.
  - An upload or `500` error renders inline (`role="alert"`) and preserves all fields and previously uploaded `evidenceIds`.
