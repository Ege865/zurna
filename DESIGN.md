# Design

Direction: **category standard, played straight** — the photo-social layout users know from Instagram, at full craft. Chosen by the user over two own-world directions. Brand lives only in the wordmark, app icon and ember accent.

## Tokens (src/app/globals.css)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #ffffff | #000000 | page |
| `--fg` | #0a0a0a | #f5f5f5 | text, icons |
| `--muted` | #6b6b6b | #a8a8a8 | secondary text (≥4.5:1) |
| `--line` | #dbdbdb | #262626 | separators |
| `--elev` / `--elev-2` | #efefef / #fafafa | #262626 / #121212 | secondary buttons, fields |
| `--accent` | #c2410c | #c2410c | primary buttons, sent chat bubbles (white text 5.2:1) |
| `--accent-text` | #c2410c | #fb923c | links and text actions |
| `--like` | #e11d48 | #fb4d6d | liked heart, errors, badges |
| `--ring-a/b/c` | #fbbf24 → #f97316 → #dc2626 | same | unseen story ring, focus ring (b) |

Light/dark follows the system: the app is used both in bright cafeterias and in bed at night.

## Type

System UI stack at 14px base (13/14/15/17 steps). Wordmark only: Kaushan Script.

## Components

- Bottom tab bar (phone) / left rail (≥768px): Ana sayfa, Keşfet, Oluştur, Reels, Profil.
- Story ring: conic ember gradient when unseen, grey when seen; şipşak adds a camera badge.
- Icons: lucide, 1.8 stroke, 2.6 when active.
- Touch targets ≥44px. Focus ring 2px `--ring-b`, offset 2px; pill fields ring the container.

## Motion

Double-tap heart pop, like-button pulse, story progress, shutter flash. All collapse under `prefers-reduced-motion`.
