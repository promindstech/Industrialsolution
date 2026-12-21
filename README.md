# Industrial Solutions - Website (React + static catalogue)

Website pages include **Home** (`/`: hero video, equipment cards, product catalogue, videos, gallery, process timeline, enquiry form), **Products** (`/products`), **About** (`/about`), and the product dashboard (`/admin`).

## Run locally
```bash
npm run install:all
cd client
npm run dev
```

Open <http://localhost:5173>. The dashboard at `/admin` prepares a static
catalogue file; it does not call a product API or save directly to the live site.

## Adding products without a backend

1. Open **Footer → Quick Links → Admin Dashboard** or go to `/admin`.
2. Add products and categories. Product images are compressed and embedded in
   the catalogue file.
3. Select **Download catalogue file**. The browser downloads
   `managed-catalog.json`.
4. Upload that file to the website's `data` folder, replacing
   `data/managed-catalog.json`. The public catalogue reads this static file;
   no database, product API, or paid service is used.

To keep an unpublished draft, import its previously downloaded
`managed-catalog.json` before making more changes. This static dashboard has no
server-side login: only the person with access to the hosting account can
publish changes by uploading the file.

## Optional Cloudflare Worker services

The existing Worker can still handle enquiry submission and serve the large
homepage videos from the `SITE_VIDEOS` R2 bucket. Those services are separate
from product management. Worker deployment and R2 usage may be subject to
Cloudflare plan limits; the static product catalogue does not require either.
Keep source videos in `client/media/videos/` and poster images in
`client/public/videos/`.

## What the client edits
| Change | File |
|---|---|
| Phone, email, address, WhatsApp number, map link | `client/src/config/site.js` |
| Products, categories, photos, gallery | `client/src/data/products.js` |
| Services, process steps, industries, why-us | `client/src/data/services.js` |
| FAQ | `client/src/data/faq.js` |
| Colours | `:root` in `client/src/styles.css` |
| Product photos, including client-branded local copies | `client/public/images/products/` |
| Other photos (WebP) | `client/public/images/` |
| Source videos | `client/media/videos/`; posters are in `client/public/videos/` |
| Fonts (Sora for headings, Plus Jakarta Sans for text) | `client/index.html` and `--font`, `--font-head` in `styles.css` |

Product photos carrying the reference supplier's AGTEK branding are stored locally with the supplied Industrial Solutions logo replacing that mark.

## Honesty rules built in
- No invented specs, prices, certifications or clients. Cards show "Specifications available on request".
- Product prices are not displayed. Unconfirmed product details are marked for supplier confirmation.
- The enquiry form shows "received" only after the server confirms it saved the enquiry. If the server is unreachable it shows an error and offers WhatsApp.
- "Send via WhatsApp" opens a prefilled chat to 918951272366; every product card has its own prefilled WhatsApp link.
- The `/admin` dashboard exports product details and compressed images as a static JSON file; a hosting administrator must upload it before changes appear to visitors.
- Static dashboard edits are not protected by a server-side password. Hosting-account access controls who can publish updates.

## Photos intentionally not used as product photos
- `WhatsApp_Image..._7_20_28_PM.jpeg` ("Hydraulic Trainer System Model HTR-200") carries an AI-generator watermark, so it is not a real product photo and the model number is not verified.
- `WhatsApp_Image..._9_39_23_PM.jpeg` is a small catalogue-style image whose origin is unclear.
- `WhatsApp_Image..._9_36_24_PM.jpeg` (Industrial Solutions flyer) uses generic imagery. Its QR code was not verified, so it is not reproduced.
- The Home page video showcase uses `company-walkthrough.mp4` (~35 MB) and `iti-lab-walkthrough.mp4` (~30 MB), with poster images extracted from the supplied videos. They load only when played; the short hero preview loop remains about 1 MB.
Use any of these only if the client confirms they are genuine and approved.

## Animations
Hero entrance, drifting grid and glow, scrolling category strip, scroll progress bar, staggered card reveals, animated process line, hover effects. All switch off automatically for visitors who enable "reduce motion" in their device settings.

## Colour palette
| Use | Colour |
|---|---|
| Dark surfaces, headings, footer | Forest `#172923` |
| Buttons, category highlights | Amber `#E8AD51` |
| Links and small accents | Green `#46685A` |
| Light sections | `#F5F4EE` |
| Body text / muted text | `#26352E` / `#64736A` |
Change them in the final theme rules in `client/src/styles.css`.

## Notes
- Menu: Home, About Us, Services, Works (plus the Request a Quote button). Edit in `client/src/config/site.js` (`NAV_LINKS`).
- Pictures are shown at their own real size; they are never stretched larger than the photo.
