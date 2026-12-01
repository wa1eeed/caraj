# 09 — Design system

The source of truth is the inline styles in `design-source/*.dc.html`. This document extracts them into tokens so you can build `packages/ui` with Tailwind. **When you build a screen, open its `.dc.html` and match the values exactly** (px, colours, gaps, radii, font sizes, weights). Don't round to a different scale.

## Typography

| Use | Font | Weight | Size (px) |
|---|---|---|---|
| UI body | IBM Plex Sans Arabic | 400/500 | 14 (dashboard), 13–15 (app) |
| Labels / meta | IBM Plex Sans Arabic | 500/600 | 12, 12.5, 13 |
| Dense table cells | IBM Plex Sans Arabic | 400 | 14 (`.td`), header 12/600 (`.th`) |
| Section titles (h2) | IBM Plex Sans Arabic | 700 | 17–18 |
| Page title (h1) | **Readex Pro** | 600 | 28 (dashboards), 26 (app) |
| Display numbers, prices, IDs, KPI values | **Readex Pro** (`.t`) | 600 | 15–32 |
| Hero (marketing) | Readex Pro | 600/700 | 40+ (see `Main`) |
| Plate glyphs | **Arial Bold** | 700 | computed by `Plate` |

- The size scale in use: 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 16, 17, 18, 20, 22, 24, 26, 28, 30, 32, 40.
- Line-height: 1.6–1.8 for paragraphs; normal elsewhere.
- IDs and codes: `dir="ltr"`, Readex Pro, `letter-spacing: 1–1.5px`.

## Colour tokens

| Token | Hex | Use |
|---|---|---|
| `ink` | `#0E1B24` | primary text (dashboards) |
| `ink-deep` | `#0B1620` | sidebar bg, app dark surfaces, primary dark buttons |
| `ink-2` | `#132330` / `#1E3341` | sidebar cards and borders |
| `text-2` | `#34424C` | secondary text |
| `muted` | `#5A6670` | muted text (dashboards) |
| `muted-app` | `#6A747C` | muted text (app) |
| `sidebar-text` | `#C9D3DA` / `#8FA1AD` / `#6F8492` | sidebar items, captions, group titles |
| `brand` | `#0F5C4D` | primary actions, links, success fills |
| `brand-hover` | `#0B4539` | hover / success text |
| `brand-active-bg` | `#173B33` + inset `#3FB68B` | active sidebar item |
| `accent` | `#F2B33D` | amber CTA (app, Topbar, Login), badges |
| `ground` | `#F4F3EF` | dashboard background |
| `ground-app` | `#F6F4EF` | app background |
| `surface` | `#FFFFFF` | cards |
| `surface-2` | `#FAFAF8` | table header, sub-panels |
| `line` | `#E6E4DE` | card borders |
| `line-2` | `#F0EEE8` | row dividers |
| `line-input` | `#CFCBC0` | input borders |
| `disabled` | `#DAD7CE` | disabled button bg |
| `success` | bg `#E3EFEA` / fg `#0B4539` (`#0B6B4F` inline text) | |
| `warning` | bg `#FDF1D6` / fg `#6B4700` (`#9A5B00` inline text, `#D98A1F` bars) | |
| `danger` | bg `#FBE4DD` (`#FBE4E2`) / fg `#912018`; dot `#D4502F` | |
| `info` | bg `#E7EEFA` / fg `#1D4A8C` | |
| `purple` | bg `#F3E8F7` / fg `#6B2C85` | auction / assessment status |
| `neutral` | bg `#F0EEE8` / fg `#34424C` | |
| `note` | bg `#FDF6E7` border `#F0D9A0` | inline notes / policy callouts |
| `plate-blue` | `#3F8EDB` | transport plate strip |
| `plate-yellow` | `#F2C230` | truck plate strip |

## Radii, spacing, elevation

- **Radius:**
  - 3, 6, 8 (chips, small);
  - **10** (buttons, inputs);
  - 12, 14, **16** (dashboard cards);
  - 18–22 (app cards);
  - 32 (phone frames in showcases);
  - 999 (pills).
- **Gap / padding scale:** 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32.
- **Shadows:**
  - Cards: `0 1px 2px rgba(14,27,36,0.04)`.
  - App floating cards: `0 10px 24px -18px rgba(11,22,32,0.35)`.
  - Avoid others.

## Components (build these first in `packages/ui`)

| Component | Source | Notes |
|---|---|---|
| `Sidebar` | `Sidebar.dc.html` | Props `portal`, `active`, `modules` (provider portals: menu generated from active modules, see `06-entitlements.md`). Config object `C` + `MOD` = nav spec. 264px, dark, org card with module chips, badges, user footer → settings, logout. |
| `Topbar` | `Topbar.dc.html` | Breadcrumb (section › page), global search («ابحث برقم الطلب أو اللوحة أو رقم الهيكل», ⌘K), help, bell → notifications (red dot), optional primary action. |
| `AppNav` | `AppNav.dc.html` | Floating bottom nav, 5 tabs, active pill amber. |
| `Plate` | `Plate.dc.html` | See `10-saudi-plate.md`. |
| `Card`, `KpiTile` | many | White, 16 radius, 1px line border, padding 16–20. |
| `DataTable` | `.th`/`.td` classes | Horizontal scroll in its own box on narrow screens. Row hover and selection uses `#F1F7F4`. |
| `Tabs` (segmented) | e.g. `AdminLocations` | White pill container, 4px padding; active = ink bg, white text. |
| `FilterChips` | e.g. `AuctionBidders` | 34px tall pills; active = ink. |
| `StatusPill` | everywhere | 12px/700, padding 3×10, radius 999, tone tokens. |
| `Toggle` | `ProviderServices`, `AccountSettings` | 44×26 (or 52×30), knob 20/22. |
| `Button` | | primary (brand), secondary (white + line-input), dark (ink-deep), amber (accent), danger-text. Height 44 (dashboard), 52–56 (app). |
| `OtpInput` + keypad | `DriverHandover`, `AppSignup`, `AuthRecovery` | 4 boxes, states: current, error, success. |
| `PhotoGrid` | `WarehouseIntake`, `DriverApp`, `AppSell` | Angle-labelled slots, captured / missing. |
| `DamageDiagram` | `WarehouseIntake`, `WarehouseVehicle`, `AppClaim` | Top-view SVG car with clickable zones. |
| `Timeline` | `WarehouseVehicle`, `AppCarFile` | Newest first, current dot amber. |
| `RouteStops` | `ClientRequest`, `TransportOrders` | Numbered dots (pickup green, stops amber, final ink) with a connector line. |
| `Map` | `ProviderTracking`, `ClientRequest` | Dark style on tracking; driver markers coloured by state. |
| **States** | `StatesShowcase.dc.html` | `EmptyState` (first-use, filtered), `Skeleton` (table rows), `ErrorState` (with `gw_` ref), `NoPermission`, `FeatureLocked`, `LimitReached`, `NotFound404`, `Toast` (dark, error, warning), app `Offline`, `GarageEmpty`, `PaymentFailed`. |

## Layout rules

- **Dashboard page:** `display:flex; flex-wrap:wrap`. Sidebar `flex:1 1 264px`, main `flex:999 1 560px`. Content padding `28px 32px`, gap 20.
- Two-column content uses `flex:999 1 560px` (main) + `flex:1 1 300–320px` (aside). This is how pages reflow on small screens; keep this behaviour.
- **App screens:** 390×844 safe content. The bottom nav floats 16px from the bottom. The header has a back button (44×44 white, radius 14).
- **Icons:** inline stroke SVG, 1.8–2.2 stroke, `currentColor`. Copy the `d` paths from the files; the icon map is the object `I` in `Sidebar.dc.html`. No emoji.

## Motion

Minimal:
- 150–200ms ease for hovers, toggles and panel collapse (tracking side panels);
- skeleton shimmer;
- auction countdown tick.
