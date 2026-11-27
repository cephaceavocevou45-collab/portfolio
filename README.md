# MACEVO.Dev portfolio

Static bilingual portfolio for Avocevou Cephace. The project keeps the original HTML demo pages and uses plain HTML, CSS and JavaScript; no framework or build step is required.

## Preview locally

Open `index.html` in a browser, or serve the folder with any static file server. The project pages in `demos/` remain independently accessible.

## Cloudflare Workers

`wrangler.jsonc` configures the repository root as a Workers Static Assets directory. With Wrangler installed and authenticated, preview locally with `npx wrangler dev`. To publish, run `npx wrangler deploy` after checking the Worker name and Cloudflare account. Deployment is manual; no deploy is triggered by this repository.

Cloudflare setup reference: <https://developers.cloudflare.com/workers/static-assets/>.
