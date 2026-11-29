# Design: Fizio Perform

## World: "Grila posturală" (the postural assessment board)
The page is built like the grid board and plumb line a kinetoterapeut uses to read a body's alignment. One red plumb line is the brand's single graphic device: it runs down the timeline of the method, drops above the closing call to action, and becomes the scroll axis on wide screens. It never crosses a person's face: the client asked for it (and the grid) to be removed from Vlad's hero portrait. A fine measurement grid appears only on the evaluation photo, where something is being "assessed". The rest is calm, confident type on large color fields.

## Color (Committed strategy, palette pinned by user)
| Token | Hex | Role |
|---|---|---|
| --forest | #003E1F | Ink on light; owns hero, method band, testimonials, closing CTA, footer |
| --forest-2 | #0B5130 | Raised surface on forest (derived) |
| --sage | #73BA9B | Rules, grid, secondary accents, text accents on forest |
| --mint | #D5F2E3 | Light section fields, text on forest |
| --paper | #F2FAF6 | Lightest field (derived from mint) |
| --red | #D90429 | Primary CTA fill, plumb line (white text 5.25:1) |
| --red-hot | #EF233C | Reserved; white text on it is only 4.22:1, so never behind button text. CTA hover uses #C8031F |
| --sage-ink | #2F6B50 | Sage darkened for small text on light fields (5.3:1 on mint) |

Red is reserved for booking actions and the plumb line (method timeline, closing CTA, the short vertical tick on review cards, the scroll axis). Never decorative elsewhere.

## Layout notes (settled in build)
- Header 72px sticky on paper; full desktop nav from 1240px (social icons in the header only from 1440px).
- Scroll spine (replaces the old plumb axis and header progress line): a side-view (sagittal) line drawing generated as SVG in main.js at the container's pixel size: 7 cervical, 12 thoracic, 5 lumbar vertebrae (body in front, arch and spinous process behind, thoracic processes slanting down), then sacrum and coccyx, following the S-curve (cervical lordosis, thoracic kyphosis, lumbar lordosis). Outline in sage with a faint fill; vertebrae turn red as the page scrolls past them. From 1480px: full height on the left (front facing the content) with section dots and hover labels. Below 1480px: 30–32px wide, vertically centred on the right edge, mirrored; below 1280px content keeps a 44px right lane so nothing touches it.
- Menu items follow page order: start, testimoniale, servicii, terapii, evaluare, despre, echipa, blog, contact.
- Testimonials sit right after the method section, on mint. Videos: always 3 columns; on phones the playing one spans full width on top; only one player exists at a time.
- Hero carries a proof strip (A7 TV, Antena Stars, CSM București, FRH) on white chips; the separate logos section was removed.
- Scroll-linked details: method timeline line draws with scroll and nodes turn red when reached; closing plumb line drops in; photos wipe up on reveal; review ticks grow; benefit rules sweep in.
- Services: wide first card + row of 4 (desktop), 2 columns (tablet), 1 column (mobile). Placeholder image (`assets/img/placeholder.png`) in service cards until real photos exist.
- Therapy lists live once, in #terapii accordions; service cards link to their group (`#tg-*`) and open it.
- Map: OpenStreetMap embed with a marker at 44.4195081, 26.1301226 (Google's pin showed a neighbouring business) plus a Google Maps link.

## Type
Archivo (Google Fonts, variable wght + wdth, latin-ext for ș ț ă î â), one family at three widths:
- Display: wdth 112–125, wght 800, tight leading (1.0–1.05), tracking -0.02em.
- Body: wdth 100, wght 400, 1.0625–1.125rem, line-height 1.6, measure ≤ 68ch.
- Labels: wdth 75 (condensed), wght 600, uppercase, +0.08em tracking. Used once per section at most.

## Shape and depth
Radius 4px on controls, 2px on images (clinical, not soft). Shadows: offset + soft blur in forest at low alpha. No glass, no gradients on text.

## Motion
No hero animation since the plumb line left the portrait. Motion is short opacity/translate reveals, ease-out-expo, disabled under prefers-reduced-motion. Content is visible by default.

## Components
- Buttons: red solid (primary), forest outline (secondary). Min 48px height.
- Disclosure (details/summary) for long copy; tabs (ARIA) for the assessment phases; `<dialog>` reader for blog articles.
- Video facade: portrait 9:16 thumbnail, plays a youtube-nocookie iframe only on click.
