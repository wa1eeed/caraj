# 10 — Saudi license plate (`Plate`)

**Authoritative spec:** `reference/plate-rendering.md`, the owner's document (Arabic). **Reference implementation:** `design-source/Plate.dc.html`, with every formula in its script. Showcase: `PlateShowcase.dc.html` / `screens/07-components/PlateShowcase.png`.

Port the reference implementation as-is to a React component (web) and a React Native SVG component (mobile). Both must also work in the PDF renderer. **Do not redesign it.**

## Owner decisions (from the design conversation, binding)

- **Every plate in the platform uses the `standard` format.** This includes trucks in the carrier fleet screen. The `long` format exists in the component but is not used in v1 screens.
- **Layout:**
  - 4 rounded blocks on a thin black ground: digits (wider, `split 0.57`) and letters, each × Arabic row (top) / Latin row (bottom);
  - country strip on the right with the palm and swords emblem, «السعودية», and **K / S / A stacked vertically**.
- **Strip colour by vehicle type:**
  - private = white/light gradient;
  - **light transport = blue `#3F8EDB`**;
  - **truck = yellow `#F2C230`**.
- **Frame:** thin black (`frame = W × 4.5 / 930`). **No shadow inside the plate around the border.**
- **Glyphs:**
  - solid black `#0E1013`, Arial Bold, with an **embossed** text-shadow (the realistic effect lives on the glyphs, not the frame);
  - one font size per row;
  - **the Arabic row is scaled K = 1.2** relative to the Latin row so they look equal;
  - glyphs are spaced proportionally to their advance width.
- **Finish:** subtle face gradient and a gloss overlay.
- **Emblem:** `reference/assets/palm-swords.png` (black). The gold variant uses a CSS filter.

## Data rules

- Stored as Latin letters (1–3) + digits (1–4) + type. Arabic is derived through the official plate table, **not** transliteration:
  `A→ا B→ب J→ح D→د R→ر S→س X→ص T→ط E→ع G→ق K→ك L→ل Z→م N→ن H→ه U→و V→ى`
- Input accepts Arabic too: normalise with the aliases (أ/إ/آ→ا, ة→ه, ي/ئ→ى, ؤ→و, «هـ»→ه).
- Digits in the Arabic row are Arabic-Indic (٠–٩); in the Latin row, Western.
- Arabic letters are displayed right-to-left, so they read in the same order as the Latin letters.
- `ه` is shown as `هـ`.

## Sizes used in the design

| Width | Where |
|---|---|
| 80 | the handover certificate |
| 92–110 | lists and tables |
| 128 | fleet (truck) |
| 150–160 | cards |
| 220 | warehouse vehicle file |
| 420 | showcase |

The component scales from the `viewBox`; never distort it.
