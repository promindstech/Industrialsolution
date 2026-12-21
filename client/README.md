# Industrial Solutions — client (Vite + React)

Single-page React app built with Vite.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173 (proxies /api to http://localhost:5000)
```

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

### Cloudflare Pages (dashboard / Git integration)

Set these in the Pages project settings:

- **Framework preset:** Vite
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Root directory:** `client` (if the repo root is the monorepo, not this folder)

### Express (single server for API + site)

From the repo root:

```bash
npm run build       # builds client/dist
npm start           # Express serves the API and client/dist on one port
```
