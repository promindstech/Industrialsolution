# Industrial Solutions website

React single-page website built with Vite. Main routes are **Home** (`/`),
**Products** (`/products`), and **About** (`/about`).

## Current product-management setup

There is **no admin product dashboard, product API, or product database** in
the current project. Product names, descriptions, categories, and image paths
are maintained in `client/src/data/products.js`. To change the catalogue,
edit that file, build the site, and deploy the updated build.

## Develop locally

```bash
npm --prefix client install
npm --prefix client run dev
```

Open <http://localhost:5173>.

## Build and publish

```bash
npm --prefix client run build
```

Upload the **contents** of `client/dist/` to the website's document root. Do
not upload the source folder. The build includes the static assets and Apache
SPA rewrite file; for other hosts, configure equivalent fallback routing so
direct links such as `/products` work.

The large company and workshop videos are in `client/public/videos/` and are
included in the build. Confirm that the hosting service accepts these MP4 file
sizes before publishing.

## Where to edit content

| Content | Location |
|---|---|
| Products, categories, descriptions, and image references | `client/src/data/products.js` |
| Product photos | `client/public/images/products/` |
| Other photos and logos | `client/public/images/` |
| Videos and poster images | `client/public/videos/` |
| Contact details and navigation | `client/src/config/site.js` |
| Services and process steps | `client/src/data/services.js` |
| FAQ | `client/src/data/faq.js` |
| Styles and colours | `client/src/styles.css` |

Product image paths in the catalogue should be web paths such as
`/images/products/example.webp`, not paths from a developer's computer.

## Enquiries and optional Worker

The current enquiry form prepares an email in the visitor's email application
and also offers WhatsApp. It does not save enquiries to a database. The
repository includes an optional Cloudflare Worker handler in
`client/worker/index.js`; it is not required for editing the static product
catalogue. Worker deployment may require separate configuration, and the large
MP4 files may need external hosting if the chosen platform has asset-size
limits.

## Content notes

- Product prices are not displayed.
- Do not add unconfirmed specifications, certifications, or client claims.
- Product photos carrying the reference supplier's branding use local copies
  with the Industrial Solutions logo.
- Some source photos are intentionally excluded because their origin or
  product details are unconfirmed.

## Design

The site uses Sora for headings and Plus Jakarta Sans for body text. The colour
palette and motion styles are defined in `client/src/styles.css`; animations
respect the visitor's reduced-motion preference.
