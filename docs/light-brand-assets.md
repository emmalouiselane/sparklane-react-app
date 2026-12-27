# Light Sparklane branding

Each light theme has its own accent and matching background/lettering:

| Theme | Accent | Image background | Lettering |
| --- | --- | --- | --- |
| Sunlit Clay | Terracotta `#a45133` | Ivory `#fff7ed` | Brown `#38251c` |
| Cherry Blossom | Rose/plum `#9b456a` | Pale pink `#fff7fa` | Plum `#392633` |
| Misty Lavender | Muted purple `#78688f` | Pale lavender `#fbf9fd` | Deep purple `#30283b` |

Evergreen, Deep Lake and Desert Dusk keep their original artwork and existing
sidebar colour treatments.

`applyThemePreference()` switches the favicon, touch icon and manifest alongside
the theme. The sidebar's `BrandMark` subscribes to theme changes and loads only
the selected image, including while previewing or rolling back an appearance change.
Installed shortcuts may
retain an icon cached by their browser or operating system.

## Assets

All delivered images are in `frontend/public/`. The table lists Sunlit Clay;
Cherry Blossom uses `-cherry-blossom` in place of `-light`, and Misty Lavender
uses `-misty-lavender`. Each palette has all six files.

| File | Use |
| --- | --- |
| `sparklane-mark-light.png` | 530 × 530 sidebar brand mark |
| `sparklane-logo-light.png` | 1070 × 370 full wordmark alternative |
| `favicon-light.ico` | 16, 24, 32, 48 and 64 pixel browser icons |
| `logo192-light.png` | 192 × 192 touch/install icon |
| `logo512-light.png` | 512 × 512 install icon |
| `manifest-light.json` | Light installation metadata and icon references |

## Artwork generation

Created with the built-in image-generation tool, using the existing PNG brand
assets as edit targets. The icon sizes are resized exports of the generated
mark. The full wordmark is a separate matching edit. Original dark assets are
preserved.

## Additional palette prompts

### Cherry Blossom mark

> Use case: precise-object-edit. Edit target: the attached approved light Sparklane square app mark. Make the Cherry Blossom rose/plum palette variant. Recolour ONLY: all terracotta areas (the large sparkle, flowing lane, accent calendar square and thin rounded-square border) become #9b456a; the ivory canvas becomes solid #fff7fa; all dark brown calendar lines, small squares and plus stars become #392633. Preserve the existing silhouette, composition, shapes, stroke thicknesses, exact five-square calendar pattern, spacing, generous margins, square aspect ratio and rounded border. Flat crisp logo artwork with opaque background to every edge. No text, no shadow, no new elements, no mockup or extra padding.

### Misty Lavender mark

> Use case: precise-object-edit. Edit target: the attached approved light Sparklane square app mark. Make the Misty Lavender muted purple palette variant. Recolour ONLY: all terracotta areas (the large sparkle, flowing lane, accent calendar square and thin rounded-square border) become #78688f; the ivory canvas becomes solid #fbf9fd; all dark brown calendar lines, small squares and plus stars become #30283b. Preserve the existing silhouette, composition, shapes, stroke thicknesses, exact five-square calendar pattern, spacing, generous margins, square aspect ratio and rounded border. Flat crisp logo artwork with opaque background to every edge. No text, no shadow, no new elements, no mockup or extra padding.

### Cherry Blossom wordmark

> Use case: precise-object-edit. Edit target: the attached approved wide light Sparklane wordmark. Make the Cherry Blossom rose/plum colour variant. Recolour ONLY: replace terracotta (the lane, large sparkle, calendar accent square and dot inside the wordmark) with #9b456a; replace ivory background with flat #fff7fa; replace dark brown calendar strokes, small squares, plus stars and wordmark lettering with #392633. Preserve original composition, logo shapes, wide aspect ratio, spacing, exact typography and exact word 'Sparklane' (S p a r k l a n e), proportions and margins. Flat crisp antialiased logo artwork, opaque background to every edge, no additional elements, no enclosing tile, no shadow, no mockup.

### Misty Lavender wordmark

> Use case: precise-object-edit. Edit target: the attached approved wide light Sparklane wordmark. Make the Misty Lavender muted purple colour variant. Recolour ONLY: replace terracotta (the lane, large sparkle, calendar accent square and dot inside the wordmark) with #78688f; replace ivory background with flat #fbf9fd; replace dark brown calendar strokes, small squares, plus stars and wordmark lettering with #30283b. Preserve original composition, logo shapes, wide aspect ratio, spacing, exact typography and exact word 'Sparklane' (S p a r k l a n e), proportions and margins. Flat crisp antialiased logo artwork, opaque background to every edge, no additional elements, no enclosing tile, no shadow, no mockup.

### Mark prompt

> Use case: precise-object-edit. Edit target: the attached Sparklane square app mark. Create its LIGHT THEME colour variant for a real app, keeping the exact original silhouette, geometry, spacing, proportions and composition: the rounded calendar outline, five small calendar squares, flowing S-shaped lane, central four-point sparkle and two small plus stars. Change colours only. Replace the nearly black green square background with a uniform warm ivory #fff7ed. Replace the pale calendar outline and small plus stars with dark warm brown #38251c. Replace the green sparkle, green calendar square and flowing green lane with rich terracotta #a45133 (subtle existing two-tone shading may remain). The very fine rounded-square border should become a muted warm terracotta border. Preserve clean crisp antialiased edges and the generous original margins. Flat brand artwork, square canvas, opaque background to every edge. No text, no new elements, no drop shadow, no mockup, no extra border or padding. Save as a project-ready PNG.

### Wordmark prompt

> Use case: precise-object-edit. Edit target: Image 1, the existing wide Sparklane wordmark logo. Image 2 is ONLY a colour reference for the approved light-theme mark. Make a light-theme version of Image 1. Preserve Image 1's wide landscape aspect ratio, exact composition and logo proportions, left calendar/lane/spark mark, and right heavy rounded geometric sans-serif text 'Sparklane' spelled exactly S p a r k l a n e. Change colours only: uniform flat warm ivory #fff7ed background to every edge; formerly pale calendar lines, small squares, plus stars and wordmark lettering become dark warm brown #38251c; formerly green lane, large sparkle, small calendar accent square and dot in the wordmark become terracotta #a45133. Preserve crisp flat edges, the original small margins, wordmark font and spacing. No enclosing tile border, no extra text, no extra padding, no shadow, no mockup. Output only the finished wide logo PNG.
