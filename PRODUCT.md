# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Chinese football fans (primarily on mobile phones, opening links shared in WeChat fan group chats, Xiaohongshu, and Weibo during commutes, halftime, or late-night European matchdays) who want a 4–5 minute, cold-humor personality test to discover their supporter archetype and share the result poster.

## Product Purpose
FBTI (Football Fan Personality Test) matches football fans to 1 definitive supporter personality (out of 22 personalities + 2 player-fan branches) plus a personal 6-dimension football-watching profile (`Si 队魂黏性`, `Ti 战术脑洞`, `Ne 抽象乐子`, `Te 血压火力`, `Fe 群居热度`, `Se 松弛享乐`). Success means a mobile visitor understands the hook in seconds, immediately taps to start without clutter or overflow, completes the 41–43 question quiz, gets a dead-on single personality card + 6-axis hexagon profile, saves/shares the result poster, and unlocks the full character gallery.

## Positioning
An original, deadpan cold-humor football fan test authored with mildly teasing stand-up comedy wit—paired with original low-poly illustrated characters and a football-native 6-axis Jungian-parody dimension model—rather than generic corporate personality quizzes or earnest football trivia.

## Operating Context
Static browser-only web app (vanilla HTML, CSS, ES modules, JSON content files, Python build script outputting to `dist/`). Zero backend, zero login; quiz progress and gallery unlock state live exclusively in `localStorage`. Mobile web viewports (WeChat/social in-app browsers) are the primary reading environment, with desktop web as secondary.

## Capabilities and Constraints
- Core authored assets and scoring logic MUST remain untouched: `content/questions.json` (43 v0.3 questions), `content/personalities.json` (24 entries), `content/dimensions.json` (6 dimensions × 4 tiers), `src/logic/rules.json`, and `src/logic/dimension-rules.json`.
- Gallery (`#/gallery`) MUST stay locked until the user completes one test, preserving discovery mystery; do not alter functional entry rules.
- Cover must be minimal and uncluttered: remove AI-generated bloat, redundant secondary headings, duplicate start buttons, and filler disclaimers (e.g., "原创趣味测试，结果仅供娱乐与自我探索").
- Cover must present the primary title, a crisp one-line hook, a single clear primary action button, and a concise presentation of the new 6-dimension football model (`Si / Ti / Ne / Te / Fe / Se`), with zero first-screen text overflow on both mobile and desktop.
- Mobile typography and layout must stay restrained and well-structured: avoid oversized display/question type, eliminate redundant top chrome rows, and preserve generous left/right safe margins across all pages (home, quiz, result, gallery).
- Result page displays 1 definitive personality (no mixed/none/secondary fallback) + 6-dimension hexagon radar and breakdown cards (no dynamic intro copy; third stat card labeled "最高契合维度"); exported PNG share poster remains clean without the radar chart.
- Rollback backup preserved at `docs/backups/pre-ui-redesign-v0.3-20261229.zip`.

## Brand Commitments
- Name: **FBTI** (Football Fan Personality Test)
- Voice: Concise, restrained, deadpan cold humor, slightly teasing stand-up comedy tone—never verbose, earnest, or cliché.
- Color constraint: **Must NOT use green as the primary site color.** Use a clean, minimalist non-green palette (Minimalist White Card canon: crisp off-white ground `#FAFAFB`, pure white cards `#FFFFFF`, near-black ink `#18181B`, cobalt blue `#2563EB`) that lets the 21 colorful low-poly character illustrations stand out.
- Craft benchmark (confirmed): Sit alongside **16Personalities / SBTI** — light, approachable, crisp, generous mobile safe margins, restrained font scale, strong share-card clarity.
- Character art: Original low-poly cartoon portraits in `assets/characters/` with individual per-character accent colors defined in `content/personalities.json`.

## Evidence on Hand
- 43 authored v0.3 questions (`content/questions.json`)
- 24 personality profiles (`content/personalities.json`) and 21 original character PNGs (`assets/characters/*.png`)
- 6-dimension copy library (`content/dimensions.json`) and decoupled scoring rules (`src/logic/dimension-rules.json`)
- Verified single-persona scoring engine (`src/logic/engine.js`, `src/logic/rules.json`)
- Pre-redesign rollback archive (`docs/backups/pre-ui-redesign-v0.3-20261229.zip`)

## Product Principles
- Say less, hit harder: every line on screen must earn its place; cut filler headings, disclaimers, and repeated controls.
- Mobile-first immediacy: a phone visitor opening a link from a fan chat should see the title, hook, and start button cleanly in the first viewport with zero overflow.
- Preserve the reveal: keep the 24-character gallery locked until test completion so finishing the test feels rewarding.
- Author-safe separation: keep copy in `content/*.json` cleanly separated from logic and visual styling so the creator can tweak wording safely.
