# Industrial Solutions — client (Vite + React)

Single-page React app built with Vite.

## Develop

```bash
npm install
npm run dev:worker # run the local API at http://localhost:8787
npm run dev        # run the site at http://localhost:5173 (proxies /api to the Worker)
```

For local product administration, copy `.dev.vars.example` to `.dev.vars`, set
an admin password and a random session secret, then apply the D1 migration:

```bash
npx wrangler d1 migrations apply industrial-solutions-products --local
```

See the repository [README](../README.md) for Cloudflare D1/R2 production setup.

## Build and preview

```bash
npm run build      # outputs the deployable site to ./dist
npm run preview     # serves ./dist locally to verify the production build
```

## Deploy — serve `dist/`, never the source

> **This is the one rule that matters.** In development, `index.html` loads
> `/src/main.jsx`. That JSX is only valid after Vite compiles it. If you upload
> this folder (the source) to a static host instead of the built `dist/`, the
> browser requests `/src/main.jsx` and the host returns it with a `text/jsx`
> MIME type, which browsers refuse to run as a module:
>
> `Failed to load module script: Expected a JavaScript-or-Wasm module script
> but the server responded with a MIME type of "text/jsx".`
>
> You will also get `GET /favicon.svg 404`, because the icon lives in
> `public/favicon.svg` and only reaches the web root after a build copies
> `public/*` into `dist/`.
>
> **Fix: always run `npm run build` and deploy the generated `dist/` folder.**
> After a build, `dist/index.html` points at a compiled `/assets/*.js` bundle
> (served as `application/javascript`) and `dist/favicon.svg` exists.

### Cloudflare (Workers static assets, via `wrangler.jsonc`)

```bash
npm run deploy      # = npm run build && wrangler deploy
```

`wrangler.jsonc` serves `./dist` with SPA routing. Run `deploy` (not a bare
`wrangler deploy`) so the build always runs first.

If the Worker sends enquiries to Google Sheets, provide `SHEET_WEBHOOK_URL`
as a Cloudflare Worker secret (`npx wrangler secret put SHEET_WEBHOOK_URL`
from `client/`). For local Worker development, set it in `client/.dev.vars`.
The original large MP4 files are kept in `media/videos/`; upload them to the
configured R2 video bucket as shown in the repository README. Video poster
images remain in `public/videos/` and are included in the static build.

### Cloudflare Pages (dashboard / Git integration)

Cloudflare Pages can host a static build, but this admin dashboard requires
the Cloudflare Worker configured in `wrangler.jsonc` with D1 and R2 bindings.
Deploy with `npm run deploy` so the product API and static site run together.

Static-only hosting will not provide the admin API or shared product storage.
