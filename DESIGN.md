# Design System — FBTI (v0.3 Minimalist Slate-Blue Redesign)

## Visual Direction
- **Canon & Craft Bar:** Minimalist White Card framed diagnostic (approved comp: `.impeccable/mocks/comp-3.png`, `seed:94ef86379c1d184d`), calibrated alongside 16Personalities / SBTI—approachable, restrained, zero clutter, mobile-first.
- **Color Strategy:** Restrained neutral light-slate ground with elevated pure-white cards and a single low-saturation muted slate-blue primary accent (explicitly replacing all legacy green palettes so the 21 colorful low-poly character portraits stand out).

## Core Tokens (`styles/tokens.css`)
| Token | Hex | Role |
| --- | --- | --- |
| `--paper` | `#f4f5f8` | Page canvas (cool light slate) |
| `--white` | `#ffffff` | Elevated cards, header, poster surfaces |
| `--surface-soft` | `#f8f9fb` | Locked mystery slots, dimension chips, secondary fills |
| `--ink` | `#181a1f` | Primary text (carbon ink, >15:1 on white) |
| `--muted` | `#646b75` | Secondary text & captions (>5.1:1 on white) |
| `--brand` | `#365b7a` | Primary muted slate-blue CTA, active states, radar fill/stroke (7.18:1 vs white) |
| `--brand-hover` | `#294760` | Primary button hover state |
| `--tint` | `#edf3f8` | Soft mist-blue badge, selected quiz option, and 3 result metric cards |
| `--tint-line` | `#d4e0ea` | Subtle mist-blue border |
| `--line` | `#e4e7ee` | Hairline card & divider borders |

## Typography & Mobile Safe-Margin Rhythm
- **Unified Safe Margins:** `28px` desktop (`max-width: 980px`), strictly unified `24px` left/right safe padding across all mobile screens (`<= 760px`) so header, cover cards, quiz shell, result cards, and gallery align on one edge.
- **Restrained Mobile Scale:**
  - Header brand: `18px` (`height: 56px`, single row, no duplicate start CTA)
  - Cover headline: `24px` mobile / `31px` desktop
  - Quiz question title: `17.5px` mobile / `19px` desktop inside elevated `.quiz-card`
  - Quiz option text: `14px` mobile / `14.5px` desktop (`min-height: 48px`)
- **Card Framing:** `18px` outer card radius, `12px` interactive control radius, `10px` compact chip radius, whisper shadow (`0 2px 10px #181a1f06`) plus `1px solid var(--line)`.

## Functional Invariants Preserved
- Gallery (`#/gallery`) remains strictly locked behind `localStorage` test completion (`fbti.discovery.v1`); home cover shows 3 locked mystery slots until unlocked.
- Core authored data (`content/questions.json`, `content/personalities.json`, `content/dimensions.json`) and scoring engines (`src/logic/rules.json`, `src/logic/dimension-rules.json`, `src/logic/engine.js`) remain intact; `LABU-BU` soft-pool competition enforces the Plan A dual guardrail (`S02 === "B"` and `strongHits >= 3`, while `S02 === "C"` remains an unconditional hard trigger).
- PNG share poster (`src/share.js`) stays clean without the radar chart, harmonized to `#f4f5f8` / `#181a1f` / `#365b7a`.
- Pre-redesign rollback backup preserved at `docs/backups/pre-ui-redesign-v0.3-20261229.zip`.
