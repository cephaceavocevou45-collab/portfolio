# MACEVO.Dev portfolio

Static bilingual portfolio for Avocevou Cephace. It uses plain HTML, CSS and JavaScript; no framework or build step is required.

## Portfolio structure

- The project catalogue separates client work, the personal MACDIOS product and five independent restaurant mockups.
- Agencis, Molah and BéninFeast are deployed on hosting managed by their clients; no public links were provided. The portfolio identifies that limitation instead of presenting non-working links.
- The downloadable CV is `documents/CV_Avocevou_Mahoudjro_Cephace.pdf`. Its editable HTML source is kept in the repository and excluded from public static asset uploads.
- QHSSE training is listed as completed with the attestation date supplied by the author: 28 November 2026.

## Preview locally

Open `index.html` in a browser, or serve the folder with any static file server. The mockup pages in `demos/` remain independently accessible and are grouped separately from client work on the portfolio.

## Cloudflare Workers

`wrangler.jsonc` configures the repository root as a Workers Static Assets directory. With Wrangler installed and authenticated, preview locally with `npx wrangler dev`. To publish, run `npx wrangler deploy` after checking the Worker name and Cloudflare account. Deployment is manual; no deploy is triggered by this repository.

Cloudflare setup reference: <https://developers.cloudflare.com/workers/static-assets/>.
