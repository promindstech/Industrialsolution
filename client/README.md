# Industrial Solutions client

Single-page React application built with Vite. The current project has a
static product catalogue; it does not include an admin dashboard or product
database.

## Develop

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

## Update products

Edit product and category data in `src/data/products.js`. Put product images
under `public/images/products/` and reference them with web paths such as
`/images/products/example.webp`. Then rebuild and redeploy the site.

## Build and deploy

```bash
npm run build
```

Upload the **contents** of `dist/` to the website's document root. Do not
upload the source directory. The generated `dist/` contains the Apache
rewrite file for client-side routes; configure equivalent SPA fallback
routing if your host does not use Apache.

Large videos are in `public/videos/` and are included in the build. Check your
host's per-file upload limits before deployment.

## Optional Cloudflare Worker

The repository includes an optional Worker in `worker/index.js` for server-side
enquiry handling. The current form uses email and WhatsApp links, and the
product catalogue does not depend on the Worker or a database. Cloudflare
deployment requires the configuration in `wrangler.jsonc`; large MP4 assets
may exceed some platform limits.
