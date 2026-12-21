# Industrial Solutions client

Single-page React app built with Vite.

## Develop

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. Product editing is at `/admin`; the catalogue
itself is public at `/products`.

## Add and publish products without a product API

The dashboard prepares a static catalogue update in the browser:

1. Choose an existing category or create one, then enter the product name,
   description, and image.
2. Select **Download catalogue file** to download `managed-catalog.json`.
3. Upload it to the live website at `/data/managed-catalog.json`, replacing
   the previous file. No rebuild or server-side product service is needed.

Images are resized and compressed before being embedded in the JSON file.
If continuing a draft that has not been uploaded yet, import its last
downloaded catalogue file first. The dashboard does not have server-side
authentication or write access to the hosting account; the person who controls
the hosting account publishes the updates.

For code or design changes, build the static site and upload the contents of
`dist/` to the website's document root:

```bash
npm run build
```

## Optional Cloudflare Worker services

The existing Worker can handle enquiry submissions and large video delivery.
Those are independent of the static product catalogue. To deploy the Worker,
configure its existing `SITE_VIDEOS` R2 bucket and any enquiry-service secrets
in Cloudflare, then run `npm run deploy`.
