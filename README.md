# The Chronicle of: A Hero's Journal, companion pages

Free companion site for the printed journal *The Chronicle of: A Hero's Journal*.
The QR code on page 3 of the book opens **https://hero.jimemm.com**.

| Section | Path | Status |
|---|---|---|
| Examples: pages filled in by a sample hero | `/examples/` | coming soon |
| Bookmarks: 7 designs (cover + one per section), pick up to 4, hero name, A4/Letter | `/bookmarks/` | live |
| Portrait generator: painted portraits (Cloudflare worker), own image upload, crop, 36 × 36 mm print, PNG | `/generator/` | live (painting needs the worker URL) |

## Generated files
Run `python3 tools/build.py` after editing `generator/options.json`, `generator/prompt-core.js` or `worker/handler.js`. It writes `generator/options.js` and `worker/worker.js`.

## How it is built
- Plain static HTML and CSS, served by GitHub Pages. No build step, no backend,
  no cookies, no tracking.
- Fonts are self-hosted in `assets/fonts/` (same fonts as the printed book).
- `CNAME` sets the custom domain. `.nojekyll` tells GitHub Pages to serve the
  files as they are.

## Rules for keeping the printed link alive
Every printed copy points at `hero.jimemm.com`, forever.
- Never delete or rename this repository without first moving the custom domain.
- Keep the `CNAME` file and the DNS record `hero` → `jimemm.github.io`.
- Keep the domain verified in GitHub (Settings → Pages → Verified domains).
- Keep `jimemm.com` on auto-renew.

## Licences
- Code: MIT (`LICENSE`)
- Text and art: CC BY-NC 4.0 (`LICENSE-CONTENT.md`)
- Fonts: SIL Open Font License 1.1 (`CREDITS.md`)
- Icons in the bookmark scenes: CC BY 3.0, game-icons.net (`CREDITS.md`)
