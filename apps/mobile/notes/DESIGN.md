# Design System & Styling Guide — reportes-mobile

Welcome to the **reportes-mobile** design system specification. This document outlines our UI philosophy, styling guidelines, color palette, design rules, and core components.

---

## 1. Design Philosophy & Brutalist Rules

The application uses a **Modern Neo-Brutalist** mobile aesthetic characterized by bold high-contrast borders, solid offset shadows, rich vibrant accent colors, crisp typography, and micro-haptic interactions.

### Preferred Styling Method

- **`StyleSheet` is PREFERRED**: Using React Native `StyleSheet.create` together with our custom hook `useStyles((colors) => createStyles(colors))` is the recommended approach for writing component styles. It guarantees clean theme token resolution, type safety, and optimal performance.
- **Tailwind CSS (Uniwind) as Alternative**: You may use Tailwind classes (`className`) if a style is complex, tedious, or hard to express cleanly with `StyleSheet`.

#### Best Practice for Component Styles (`useStyles` & `createStyles`)

The standard and cleanest way to write styles in components is using the `createStyles` factory pattern:

1. **Define `createStyles` outside the component**:
   Pass `colors: ThemeColors` to resolve theme tokens directly inside `StyleSheet.create`:

    ```typescript
    import { ThemeColors, useStyles } from '@/hooks/use-theme';
    import { StyleSheet } from 'react-native';

    const createStyles = (colors: ThemeColors) =>
    	StyleSheet.create({
    		container: {
    			flex: 1,
    			backgroundColor: colors.surfaceContainer,
    		},
    		circleContainer: {
    			width: 48,
    			height: 48,
    			borderRadius: 24,
    			borderWidth: 2,
    			borderColor: colors.outline,
    			backgroundColor: colors.surfaceContainer,
    			alignItems: 'center',
    			justifyContent: 'center',
    		},
    		spinnerIcon: {
    			color: colors.onSurface,
    		},
    	});
    ```

2. **Consume `useStyles` inside the component**:

    ```typescript
    export function MyComponent() {
      const styles = useStyles((c) => createStyles(c));

      return (
        <View style={styles.container}>
          <View style={styles.circleContainer}>
            <Button.Spinner size={24} color={styles.spinnerIcon.color} />
          </View>
        </View>
      );
    }
    ```

3. **Why this pattern?**:
    - `useStyles` automatically injects the active theme's `colors` object (`ThemeColors`), so you **do NOT need** to manually call `const { colors } = useThemeColors()` in components just for styling.
    - `useStyles` memoizes the `StyleSheet` compilation so styles are only recalculated when the color scheme (`isDark`) changes, optimizing render performance.

### Crucial Design Rules

1. **NO Box Inside Box**: **Never place a `<Box>` component inside another `<Box>` component.** Nesting `<Box>` containers causes a bad visual artifact due to stacked double brutalist offset shadows. Use a standard `<View>` with card styling or `sharedStyles.card` inside outer wrappers.
2. **Alan Font is Deprecated**: The Alan font is deprecated and being removed. **Ignore Alan font completely.** Use standard system fonts, font utility classes (`font-sans`, `font-sans-medium`, `font-sans-bold`, `font-display-bold`), or the `<StyledText>` component.
3. **Mandatory Haptic Response**: **ALL pressable elements MUST provide a tactile haptic response on interaction.** Use the `useHaptics()` hook from [`src/hooks/use-haptics.ts`](../src/hooks/use-haptics.ts) (e.g., `haptics.light()`, `haptics.selection()`, `haptics.medium()`) or leverage components with built-in haptics like `<Button>` and `<Box>`.

---

## 2. Canonical Benchmark Design Example

For any new feature or screen design, inspect and follow **`src/app/(manager)/(tabs)/users.tsx`** as the canonical design benchmark:

- **Screen Header**: Centered screen title using `StyledText variant="superBlack"` and subtitle using `variant="labelBold"`.
- **Metrics Carousel**: Horizontal scroll view containing `<StatCard>` items with fixed minimum widths (`minWidth: 140`).
- **Search Bar**: `<Input>` field with `<Input.Icon name="search-outline" />`.
- **Filter Chips Section**: Horizontal chip containers with `shadow-brutalist-1` and haptic feedback (`haptics.light()`).
- **Data List & Skeleton**: Renders `<UserCardListSkeleton />` while loading, `<EmptyState />` when empty, and paginated `<UserCard>` items when loaded.

---

## 3. Theme Colors & Token Guide

Source files: [`src/global.css`](../src/global.css), [`src/constants/theme.ts`](../src/constants/theme.ts), [`src/hooks/use-theme.ts`](../src/hooks/use-theme.ts).

### Brand & Accent Colors

Use these vibrant brutalist colors for tags, stat card backgrounds, action highlights, and status badges:

| Color Name                   | CSS Variable                                     | Hex / Value            | Usage                                |
| :--------------------------- | :----------------------------------------------- | :--------------------- | :----------------------------------- |
| **Primary / Brutalist Blue** | `--color-primary` / `--color-brutalist-blue`     | `#3b82f6` (`blue-500`) | Main primary actions, active tabs    |
| **Secondary / Orange**       | `--color-secondary` / `--color-brutalist-orange` | `#ff9f1c`              | Secondary highlights, warnings       |
| **Danger / Red**             | `--color-danger` / `--color-brutalist-red`       | `#ff6b6b`              | Inactive status, destructive actions |
| **Brutalist Green**          | `--color-brutalist-green`                        | `#55db9c`              | Active status, success state         |
| **Brutalist Yellow**         | `--color-brutalist-yellow`                       | `#ffde59`              | Alert buttons, highlights            |
| **Brutalist Teal**           | `--color-brutalist-teal`                         | `#2dd4bf`              | Success badges, metric cards         |
| **Brutalist Purple**         | `--color-brutalist-purple`                       | `#545aff`              | Manager/Specialty badges             |
| **Brutalist Cyan**           | `--color-brutalist-cyan`                         | `#00e0c6`              | Decorative bottom borders, cards     |
| **Brutalist Pink**           | `--color-brutalist-pink`                         | `#ff6b9d`              | Special tags & accents               |

---

### New Semantic UI Palette (USE THESE)

Access via `useThemeColors().colors` or CSS variables:

| Token Name                     | Theme Property                   | Hex / Value            | Description                           |
| :----------------------------- | :------------------------------- | :--------------------- | :------------------------------------ |
| `surface`                      | `colors.surface`                 | `#f4f4f5` (`zinc-100`) | Main application screen background    |
| `surfaceDim` / `surfaceBright` | `colors.surfaceDim`              | `#ffffff`              | Elevated bright surfaces              |
| `surfaceContainer`             | `colors.surfaceContainer`        | `#ffffff`              | Main white card & modal containers    |
| `surfaceContainerLow`          | `colors.surfaceContainerLow`     | `#ffffff`              | Secondary low elevation surfaces      |
| `surfaceContainerHigh`         | `colors.surfaceContainerHigh`    | `#fafafa` (`zinc-50`)  | Filter chip unselected background     |
| `surfaceContainerHighest`      | `colors.surfaceContainerHighest` | `#e4e4e7` (`zinc-200`) | Filter section container background   |
| `surfaceFieldFocus`            | `colors.surfaceFieldFocus`       | `#eff6ff`              | Input focus background tint           |
| `onSurface`                    | `colors.onSurface`               | `#27272a` (`zinc-800`) | Primary body text color               |
| `onSurfaceVariant`             | `colors.onSurfaceVariant`        | `#52525b` (`zinc-600`) | Secondary/muted caption text          |
| `outline`                      | `colors.outline`                 | `#09090b` (`zinc-950`) | High-contrast brutalist borders (2px) |
| `outlineVariant`               | `colors.outlineVariant`          | `#a1a1aa` (`zinc-400`) | Subtle secondary borders              |
| `shadow`                       | `colors.shadow`                  | `#3f3f46` / `#000000`  | Brutalist offset shadow color         |
| `divider`                      | `colors.divider`                 | `#e4e4e7` (`zinc-200`) | Separator line color                  |
| `dot`                          | `colors.dot`                     | `rgba(0, 0, 0, 0.35)`  | Background pattern dot color          |

---

### 🛑 Deprecated Colors (DO NOT USE)

These tokens are legacy and are being removed:

- ❌ `colors.background` / `--color-background`
- ❌ `colors.screen` / `--color-screen`
- ❌ `colors.backgroundFocused` / `--color-background-focused`
- ❌ `colors.headers` / `--color-headers`
- ❌ `colors.foreground` / `--color-foreground`
- ❌ `colors.mutedForeground` / `--color-muted-foreground`
- ❌ `colors.mutedBorder` / `--color-muted-border`

---

## 4. Component Inventory & Catalog

### Common Components (`src/components/common/`)

| Component         | File Path                                   | Purpose                                                                                                             |
| :---------------- | :------------------------------------------ | :------------------------------------------------------------------------------------------------------------------ |
| **Avatar**        | `src/components/common/avatar.tsx`          | Renders user avatar visuals, SVG config, or fallback initials.                                                      |
| **Box**           | `src/components/common/box.tsx`             | Brutalist card wrapper with animated offset shadow and press animation. _(Do NOT nest inside another Box!)_         |
| **Button**        | `src/components/common/button.tsx`          | Compound button with press animation. Subcomponents: `Button.Text`, `Button.Icon`, `Button.Spinner`.                |
| **EmptyState**    | `src/components/common/empty-state.tsx`     | Visual placeholder card for empty lists or zero search results.                                                     |
| **Pagination**    | `src/components/common/pagination.tsx`      | Brutalist page controls (anterior / siguiente) for paginated lists.                                                 |
| **PullToRefresh** | `src/components/common/pull-to-refresh.tsx` | Gesture top-to-down pull indicator container featuring brutalist circle and `Button.Spinner`.                       |
| **Skeleton**      | `src/components/common/skeleton.tsx`        | Animated pulse view primitive for building loading placeholders.                                                    |
| **StatCard**      | `src/components/common/stat-card.tsx`       | Metric counter card with icon, label, background color, and built-in skeleton loader.                               |
| **StyledText**    | `src/components/common/styled-text.tsx`     | Typography wrapper supporting variants (`h1`, `h2`, `h3`, `super`, `superBlack`, `body`, `label`, `caption`, etc.). |

---

### Form Components (`src/components/forms/`)

| Component         | File Path                                 | Purpose                                                                                                   |
| :---------------- | :---------------------------------------- | :-------------------------------------------------------------------------------------------------------- |
| **Input**         | `src/components/forms/input.tsx`          | Compound text input field (`Input.Label`, `Input.Container`, `Input.Icon`, `Input.Field`, `Input.Error`). |
| **PasswordInput** | `src/components/forms/password-input.tsx` | Form password field with visibility toggle button.                                                        |
| **Select**        | `src/components/forms/select.tsx`         | Form option selector connected to a bottom-sheet modal drawer.                                            |

---

### User Components (`src/components/users/`)

| Component                                       | File Path                               | Purpose                                                                           |
| :---------------------------------------------- | :-------------------------------------- | :-------------------------------------------------------------------------------- |
| **UserCard**                                    | `src/components/users/user-card.tsx`    | List item card for displaying user role, status tag, specialty, and department.   |
| **UserCardSkeleton** / **UserCardListSkeleton** | `src/components/users/user-card.tsx`    | Skeleton placeholders for user list items while fetching React Query data.        |
| **UserDetails**                                 | `src/components/users/user-details.tsx` | Comprehensive user profile view & edit component with account info section.       |
| **UserDetailsSkeleton**                         | `src/components/users/user-details.tsx` | Skeleton placeholder for `UserDetails` header profile card and account info card. |

---

### UI Framework Wrappers (`src/components/ui/`)

| Component                | File Path                                      | Purpose                                                     |
| :----------------------- | :--------------------------------------------- | :---------------------------------------------------------- |
| **BottomSheet**          | `src/components/ui/bottom-sheets.tsx`          | Animated bottom sheet drawer for selects and modal actions. |
| **DotBackground**        | `src/components/ui/dot-background.tsx`         | Background pattern overlay with subtle brutalist dots.      |
| **KeyboardAvoidingView** | `src/components/ui/keyboard-avoiding-view.tsx` | Form keyboard offset wrapper for iOS and Android.           |
| **TopAppBar**            | `src/components/ui/top-app-bar.tsx`            | Header bar with back button and screen title.               |

---

## 5. Form Validation & Feedback Pattern (`CUCSUR-DS-019`)

Apply this pattern across authentication (`MOB-001`, `MOB-002`), report creation (`MOB-009`, `MOB-010`), and bottom-sheet action forms (`ReportTransitionSheet`, `AssignTechnicianSheet`, `AddWorkLogSheet`).

### 1. Timing ("Neutral First Entry, Reward Early")

- **React Hook Form mode:** Use `mode: 'onTouched'` (or submit-first `mode: 'onSubmit'` with `reValidateMode: 'onChange'`). Do **not** use `mode: 'onChange'` to display errors on initial mount or first keystroke.
- **No premature missing-field cards:** Never render a red `"Campos faltantes"` summary before the user attempts submission.

### 2. Submit Button State

- **Keep `<Button>` enabled when invalid:** Do **not** disable primary submit solely because form validation fails (`!isValid`). Let users tap submit to surface actionable field errors and haptics (`haptics.light()`).
- **Only disable while in flight:** Show `Button.Spinner` (honoring OS Reduce Motion) and `disabled={isSubmitting}` only while the mutation is running.

### 3. Focus, Scroll & Announcements

- On failed submit validation, **scroll to and focus the first invalid field** (when a `TextInput` ref is available) so the error is visible above the keyboard.
- Field errors render via `<Input.Error>` with `accessibilityRole="alert"` directly below the field.
- Form-level errors (401/403/409/500/network) render in a dedicated inline banner (`accessibilityRole="alert"`) above the submit button. Avoid blocking `Alert` popups for recoverable field/submission errors.

### 4. Stale Error Clearing, Preservation & Dependent Lookups

- **Clear stale errors on typing:** Editing a field clears any stale form-level rejection message (e.g., login failure or transition-sheet error).
- **Preserve input and staged evidence:** Failed submits never clear text fields, selected department, or already-uploaded `evidenceIds`; retries reuse uploaded IDs without duplicate uploads.
- **Permission & lookup failures:** Denied camera/gallery permissions must show an inline explanation (with actionable copy on how to enable permission). Failed `/departments/my` fetches render `ErrorState` with `Reintentar` instead of hiding the selector.

### 5. Confirmation & Unsaved Changes

- **Successful creation:** Navigate to the created report detail screen so the creator sees folio, status, and current owner immediately.
- **Unsaved changes:** Warn before dismissing or navigating back from dirty creation forms (including Manager stack routes).

### Concrete Examples

- **Sign-in (`MOB-001`, `src/app/auth.tsx`):**
  - Keep email/password neutral while typing initially.
  - Validate on blur/submit; focus email if invalid; announce API `401` in an inline `accessibilityRole="alert"` banner above `Iniciar sesión`, clearing it when the user edits either field.
- **Report creation (`MOB-009`, `MOB-010`, `new-report-form.tsx`):**
  - Submit stays enabled on load; remove premature `"Campos faltantes"` banner on initial mount; explain denied photo permissions inline; reuse uploaded `evidenceIds` across retries; use plain Spanish copy (`"Considero que..."`).
