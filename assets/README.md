# Assets

## Shipped to production
- `brand-mark.png` — knight/K mark, transparent, keyed from the brand sheet. Used
  in-page (header, footer, boot) where it sits on the near-black background.
- `icon-512/192.png`, `apple-touch-icon.png`, `favicon-*.png|ico` — the same mark on
  the brand's `#1A1A1A` tile. These are app/launcher icons that land on unknown
  surfaces, so unlike `brand-mark.png` they keep an opaque backing.
- `hero-knight.png|webp` — hero art, hue-rotated from the original violet render to
  the brand blue.
- `og-image.png` — 1200x630 social card, rendered from `og-template.html`.
- `manifest.json`

## Source only — deliberately NOT shipped
Excluded from the Hostinger bundle; they are references, not runtime assets.
- `brand-guidelines.png` (5.0M) — the brand sheet. Source of truth for palette,
  typography and logo.
- `brand-lockup-source.png` (5.5M) — horizontal lockup. NOTE: its transparency is a
  checkerboard baked into the pixels, not a real alpha channel, and the shield's
  "navy" is `#333132` — near-identical to the checkerboard grey, so it cannot be
  keyed out. Crop logo variants from `brand-guidelines.png` instead: that one is on
  solid black, which keys to alpha cleanly.
- `logo.png`, `banner.jpg` — earlier brand drops, unreferenced by the site.
- `og-template.html` — editable source for `og-image.png`.

## Regenerating the OG card
Serve the site root, then screenshot `assets/og-template.html` at 1200x630.
