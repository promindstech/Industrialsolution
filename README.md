# Industrial Solutions - Website (React + Cloudflare Workers + D1 + R2)

Website pages include **Home** (`/`: hero video, equipment cards, product catalogue, videos, gallery, process timeline, enquiry form), **Products** (`/products`), **About** (`/about`), and the password-protected product dashboard (`/admin`).

## Run locally
```bash
# Install dependencies
npm run install:all

# Copy client/.dev.vars.example to client/.dev.vars and set a private admin
# password plus a random session secret (at least 32 characters).
# Apply the local D1 migration:
cd client
npx wrangler d1 migrations apply industrial-solutions-products --local
npx wrangler r2 object put industrial-solutions-site-videos/videos/company-walkthrough.mp4 --file=media/videos/company-walkthrough.mp4 --content-type=video/mp4 --local
npx wrangler r2 object put industrial-solutions-site-videos/videos/iti-lab-walkthrough.mp4 --file=media/videos/iti-lab-walkthrough.mp4 --content-type=video/mp4 --local
```

Start the Worker and Vite in separate terminals:
```bash
npm run dev:worker
```
```bash
npm run dev
```
Open <http://localhost:5173>. Product administration is at `/admin`; products
added there are stored in D1 with images in R2 and appear in the public catalogue.

## Production setup

The site and its API run on one Cloudflare Worker. Create the production data
resources once:
```bash
cd client
npx wrangler d1 create industrial-solutions-products
npx wrangler r2 bucket create industrial-solutions-product-images
npx wrangler r2 bucket create industrial-solutions-site-videos
```
Copy the D1 database ID printed by Wrangler into `d1_databases[0].database_id`
in `client/wrangler.jsonc`. Set the admin credentials as Worker secrets (never
put these in frontend variables or source files):
```bash
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put ADMIN_SESSION_SECRET
npx wrangler r2 object put industrial-solutions-site-videos/videos/company-walkthrough.mp4 --file=media/videos/company-walkthrough.mp4 --content-type=video/mp4 --remote
npx wrangler r2 object put industrial-solutions-site-videos/videos/iti-lab-walkthrough.mp4 --file=media/videos/iti-lab-walkthrough.mp4 --content-type=video/mp4 --remote
npx wrangler d1 migrations apply industrial-solutions-products --remote
npm run deploy
```
Choose a long, unique admin password and a random session secret of at least
32 characters. The admin session is held in an HTTP-only, same-site cookie.
Only JPEG, PNG, and WebP uploads up to 5 MB are accepted.

The dashboard adds products to existing catalogue categories and lets the
administrator create new categories. Find it at **Footer → Quick Links →
Admin Dashboard** (or open `/admin`). Public catalogue data and categories are
stored in Cloudflare D1; uploaded photos and the large homepage videos are
stored in R2 and served through the Worker. Source videos are kept outside
Vite's static asset directory to stay under Cloudflare's per-file asset limit.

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
- The `/admin` dashboard requires the server-side admin password and stores products centrally so they are visible to all visitors.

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
