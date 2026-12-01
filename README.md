# Jamal Ghanem Company

Trilingual corporate website at **https://jamalghanem.co/**. The existing GitHub Pages deployment serves the root of `main`; the root `CNAME` remains unchanged. The site uses plain HTML, CSS and JavaScript with no production package dependencies.

## Pages

- `index.html`: company, services, filterable portfolio, branches, FAQ, inquiry preparation and assistant.
- `hatlo.html`: Hatlo product information and original packaging artwork.
- `rami-market.html`: actual storefront imagery and verified branch addresses.
- `trade.html`: import and supply information.
- `privacy.html`: browser preferences, assistant processing and inquiry drafts.
- `404.html`: standalone error page with working home/contact links.

Arabic (RTL), English and Chinese are available through the language controls. Light/dark preference and language are saved locally. Motion respects `prefers-reduced-motion`; content stays visible if animations or JavaScript are unavailable.

## Validation and build

Python 3 and Node.js are used only for development checks:

```bash
python3 scripts/check_site.py --strict-seo
node --test tests/*.test.cjs
python3 scripts/build_site.py
```

The optional build creates `dist/` from deployable files only and validates it again. `dist/`, test reports and preview configuration are ignored. GitHub Pages continues to publish the root of `main`, so the existing hosting arrangement is preserved.

`.github/workflows/quality.yml` runs static validation, chat/inquiry tests and a pinned Lighthouse CLI. It measures the initial `aa10f53e9b03034e3d3bdd3db1ab7ae778f4c58c` and current homepage with the same mobile/desktop settings on the same GitHub runner. Actual reports are attached to the workflow; performance scores are measurements, not promises about every visitor's device or connection.

## Inquiry flow

The form validates locally and prepares a draft. It does not submit data to a database or send a message automatically. The visitor reviews the text, then chooses WhatsApp, email or copy. Contact destinations are fixed to the company contact details already present in the original site. Without JavaScript the preparation button remains disabled and telephone/email alternatives remain available. A submitted draft is invalidated when its fields or language change.

## Website assistant

`agent-chat.js` opens the existing ElevenLabs text session only when a visitor asks a question. The public agent ID is an identifier, not an API secret. Provider configuration restricts allowed origins to `jamalghanem.co`, `www.jamalghanem.co` and `infoalsafaads-gif.github.io`; do not weaken that allowlist for local previews.

The client bounds input, waits a finite time for replies, handles malformed/provider errors, closes idle sessions and supports clearing the conversation. Up to four prior turns are held in page memory for continuity. Displayed replies use plain text. When the service cannot be reached, the interface explicitly labels its basic answers as information from the website. Unit tests use mocked transport; a real response must be checked separately on an allowed live origin.

Clearing the page conversation does not delete provider records. See `privacy.html` for the public explanation. Keep verified branch, product and contact facts up to date in both the pages and the agent configuration.

## Security and metadata

All primary pages use a restrictive meta CSP for local scripts, styles, fonts and images, plus the required ElevenLabs WebSocket. JSON-LD blocks have explicit hashes. `scripts/check_site.py` verifies those hashes; update a hash whenever its data block changes. No private keys are stored in the frontend. Header-only controls such as HSTS and frame-ancestors depend on the hosting service.

Canonical URLs, Open Graph/Twitter cards, verified structured data, `robots.txt` and `sitemap.xml` are included. The language switch translates the same URLs; it does not claim separate indexed language routes.

## Photography and fonts

Original Rami Market and Hatlo artwork is retained. Existing illustrative photographs are identified in the interface and used under the [Pexels License](https://www.pexels.com/license/):

- [Container terminal by Wolfgang Weiser](https://www.pexels.com/photo/containers-on-barge-in-harbor-20712621/)
- [Warehouse operations by cottonbro studio](https://www.pexels.com/photo/person-pulling-box-from-a-shelf-7019313/)
- [Dispatch and loading](https://www.pexels.com/photo/delivery-man-carrying-boxes-6169670/)
- [Grocery shelves](https://www.pexels.com/photo/shelves-in-grocery-store-16211537/)
- [Potato chips](https://www.pexels.com/photo/potato-chips-on-brown-wooden-bowl-6485538/)
- [Sunflower seeds](https://www.pexels.com/photo/a-sunflower-seeds-on-a-bowl-9186961/)
- [Snack selection](https://www.pexels.com/photo/bowl-with-tasty-chips-and-snacks-6696934/)

Cairo variable fonts are self-hosted from official Google Fonts subsets under the SIL Open Font License. Sources, hashes and license are in `assets/fonts/`. Chinese uses the visitor's system fallback font.
