# Native look: design spec for mobile views

Goal: on phones and touch devices every view looks like a native iOS or Android app. The look lives in the framework
(`core/.../native-look.css`, installed by `MobileNative.install()`), so views inherit it. Scope is the LOOK only
(type, spacing, shape, colour, bars), not component redesign.

## Where the target look is defined
`references/reference/*.html` are the approved mockups: Customers list, customer detail, New customer form, Sign in, Settings,
Notifications, each on iOS and Android, light and dark. Their CSS (the `.phone` rules) is the source of truth for sizes
and colours. Render them with `node references/render.js out/` and compare to the real app.

## Tokens (iOS / Android)
| Token | iOS | Android |
|---|---|---|
| Font | system (-apple-system) | Roboto |
| Large title | 34 bold | 28 regular |
| Headings h1/h2/h3 | 28/22/20, 700/600/600 | 24/20/18, 500 |
| Body / secondary / caption | 17 / 15 / 13 | 16 / 14 / 12 |
| Gutter | 16 | 16 |
| Row height | 44 min, 60 with avatar | 56 one line, 72 two lines |
| Separator | 0.5px inset 68px (from text) | none |
| Group radius | 10 (white card on #F2F2F7) | 0 (flat on tinted page) |
| Field | grey fill rgba(118,118,128,.12), 10 radius, 44 high | outlined 1px, 4 radius, 56 high |
| Primary button | 50 high, 14 radius | 40 high, 20 radius (pill) |
| Bottom bar | 49 + safe area, translucent blur | 80, tonal, 64x32 active pill |
| Easing | cubic-bezier(.32,.72,0,1), 350ms | cubic-bezier(.2,0,0,1), 300ms |
Dark (follows the app's Lumo `theme="dark"`, NOT prefers-color-scheme): iOS page #000, surface #1C1C1E, separators #38383A;
Android tinted dark. One brand accent drives both (read from `--lumo-primary-color`). Figures use tabular numbers.
Status colours: ok green, warn orange, bad red, as tinted pills (14% background).

## Screen patterns (reuse these for any new view)
- **List screen**: large title, search, filter (iOS segmented / Android chips), grouped rows: 40px avatar, name,
  secondary line, value right-aligned (red if overdue), chevron (iOS). Add = "+" in nav (iOS) / extended button (Android).
- **Detail screen**: back, centred avatar + name + status pill, three quick actions, short grouped sections of
  label/value rows, related list below. Actions first, facts second.
- **Form screen**: large title, status pill, section label, fields grouped in one card (iOS) / outlined (Android),
  switches in grouped rows, next steps as rows, save bar pinned at the bottom with Discard + Save.
- **Settings**: profile row, grouped sections with switches, values + chevrons, red destructive row last.
- **Feed**: rows grouped by day, unread = dot + bold title, tonal icon circle.
- **Sign in**: one column, brand mark, grouped fields, full-width primary, secondary SSO, text link.
Phones never use wide tables, hover-only actions, inline cell editing, or two-pane master/detail.

## How to generate more screens (do this yourself, do not wait for screenshots)
1. Pick the closest pattern above. Copy its markup and the shared `.phone` CSS from `references/reference/customers.html`.
2. Add the new screen as another `.phone` with an id, in both platforms. Keep tokens, do not hard-code new sizes.
3. `node references/render.js out/` and look at the PNGs. Fix until it matches the patterns.
4. Then open the REAL app at 390px (Playwright, iPhone and Pixel UA, light and dark) and make the real view match,
   by changing `native-look.css` tokens/selectors, not individual views. Ask before changing Java components.

## Verify the framework is applying the look
In the page console: `({platform: document.documentElement.dataset.platform, font: getComputedStyle(document.documentElement).getPropertyValue('--native-font'), sheets: [...document.styleSheets].map(s => s.href).filter(h => h && /native/.test(h)), inScope: matchMedia('(max-width: 767px), (pointer: coarse)').matches})`
