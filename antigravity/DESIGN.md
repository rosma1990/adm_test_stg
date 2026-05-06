---
name: AGA Administrative System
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
  on-surface-variant: "#414751"
  inverse-surface: "#2d3133"
  inverse-on-surface: "#eff1f3"
  outline: "#717782"
  outline-variant: "#c1c7d2"
  surface-tint: "#0061a5"
  primary: "#005ea1"
  on-primary: "#ffffff"
  primary-container: "#2b78bf"
  on-primary-container: "#fdfcff"
  inverse-primary: "#a0caff"
  secondary: "#7548a9"
  on-secondary: "#ffffff"
  secondary-container: "#c696fd"
  on-secondary-container: "#542687"
  tertiary: "#4d5d73"
  on-tertiary: "#ffffff"
  tertiary-container: "#66768d"
  on-tertiary-container: "#fdfcff"
  error: "#ba1a1a"
  on-error: "#ffffff"
  error-container: "#ffdad6"
  on-error-container: "#93000a"
  primary-fixed: "#d2e4ff"
  primary-fixed-dim: "#a0caff"
  on-primary-fixed: "#001c37"
  on-primary-fixed-variant: "#00497e"
  secondary-fixed: "#efdbff"
  secondary-fixed-dim: "#dbb8ff"
  on-secondary-fixed: "#2b0053"
  on-secondary-fixed-variant: "#5c2e8f"
  tertiary-fixed: "#d3e4fe"
  tertiary-fixed-dim: "#b7c8e1"
  on-tertiary-fixed: "#0b1c30"
  on-tertiary-fixed-variant: "#38485d"
  background: "#f7f9fb"
  on-background: "#191c1e"
  surface-variant: "#e0e3e5"
typography:
  h1:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: "700"
    lineHeight: "1.2"
    letterSpacing: -0.02em
  h2:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: "600"
    lineHeight: "1.3"
    letterSpacing: -0.01em
  h3:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: "600"
    lineHeight: "1.4"
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: "400"
    lineHeight: "1.6"
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: "400"
    lineHeight: "1.5"
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: "500"
    lineHeight: "1"
  label-xs:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: "600"
    lineHeight: "1"
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 0.25rem
  sm: 0.5rem
  md: 1rem
  lg: 1.5rem
  xl: 2rem
  container-max: 1440px
  gutter: 1rem
---

# Prioridades

- Trabaja pensando en reutilizar componentes y estilos.
- Crea componentes para las tarjetas o cualquier elemento que se repita
- Maneja carpetas y subcarpetas acorde a las páginas que estás trabajando
- No hagas configuraciones ni instalaciones de librerías sin consultar primero.

## Brand & Style

The design system is anchored in the mission of the Asociación Guatemalteca por el Autismo (AGA), prioritizing **clarity, empathy, and professional reliability**. The target audience—administrators, educators, and healthcare professionals—requires a tool that minimizes cognitive load while providing high-density data management.

The chosen style is **Modern Corporate**, drawing heavily from the functional elegance of shadcn/ui. It utilizes a generous amount of whitespace and a structured grid to evoke a sense of order and calm. The visual language balances the clinical precision of a dashboard with the warmth of the AGA brand, ensuring the interface feels institutional yet accessible.

## Colors

The palette is designed for high legibility and systematic meaning. **AGA Sky Blue** serves as the primary action color, used for interactive elements and primary navigation. **AGA Purple** is utilized as a brand accent for high-level highlights and institutional identity.

The background uses a soft **Neutral Gray (#F8FAFC)** to reduce eye strain during long sessions, creating a subtle contrast with the stark white of the functional cards. Status indicators follow a standard semantic model:

- **Success (Low Risk):** Emerald green, used for stable patient progress or completed tasks.
- **Warning (Medium Risk):** Amber, used for pending reviews or moderate alerts.
- **Destructive (High Risk):** Bright red, reserved for critical interventions or system errors.

For data visualization, the Recharts-compatible palette extends the brand colors into a five-step analogous sequence to ensure distinct data series while maintaining visual harmony.

## Typography

This design system utilizes **Inter** for all interface levels to ensure maximum readability across various screen densities.

- **Headlines:** Use tighter letter spacing and heavier weights to create a strong visual anchor for page titles.
- **Body Text:** Uses a standard weight (400) with a generous line height (1.6) to facilitate the reading of administrative notes and patient records.
- **Labels:** Small caps or medium-weight sans-serifs are used for form labels and badge text to distinguish metadata from content.

## Layout & Spacing

The design system employs a **12-column fluid grid** with a fixed maximum width of 1440px for large displays. This ensures that dashboard widgets remain readable on ultra-wide monitors without stretching excessively.

Spacing follows an **8px linear scale**, where all margins, paddings, and component heights are multiples of 4px or 8px.

- **Dashboards:** Use a 24px (1.5rem) gap between grid cards.
- **Sidebars:** Fixed at 280px for primary navigation, collapsing to an icon-only rail on smaller viewports.
- **Content Padding:** Main views should maintain a 32px (2rem) padding from the screen edge.

## Elevation & Depth

Visual hierarchy is established through **Tonal Layers** supplemented by **Ambient Shadows**.

- **Level 0 (Background):** The `#F8FAFC` base layer.
- **Level 1 (Cards/Surface):** Pure white `#FFFFFF` with a very soft shadow (0px 1px 3px rgba(0,0,0,0.05)). This is the primary container for all dashboard data.
- **Level 2 (Dropdowns/Modals):** Pure white with a more pronounced shadow (0px 10px 15px -3px rgba(0,0,0,0.1)) to indicate a clear separation from the workspace.

Avoid heavy borders; instead, use a subtle `1px` border in `#E2E8F0` for secondary UI elements like input fields and inactive tabs.

## Shapes

The design system uses a **Soft (0.25rem)** roundedness approach. This provides a professional, "precision-tooled" look that feels modern without being overly playful or informal.

- **Small components (Buttons, Inputs, Badges):** 0.25rem (4px) corner radius.
- **Medium components (Cards, Tables, Modals):** 0.5rem (8px) corner radius.
- **Large components (Hero sections):** 0.75rem (12px) corner radius.

## Components

### Buttons

Primary buttons use the AGA Sky Blue background with white text. Hover states should darken the blue slightly. "Ghost" or "Outline" variants should be used for secondary actions to maintain hierarchy.

### Status Badges

Badges are pill-shaped with a low-opacity background of the status color and a high-contrast foreground text (e.g., Light Green background with Dark Green text for "Low Risk").

### Inputs & Forms

Input fields feature a 1px border. On focus, the border transitions to AGA Sky Blue with a subtle 2px outer glow. Labels are placed above the field in `label-md` style.

### Data Cards

Every widget in the dashboard must be contained within a card. Cards should have a consistent padding of `1.5rem` and an optional header row for titles and context menus.

### Recharts Integration

Charts should use a stroke width of 2px and rounded corners on bar elements. Tooltips must be styled to match the Elevation Level 2 (white background, soft shadow).
