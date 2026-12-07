# Andnet Solutions website

## December 7 additions

The new `/gallery` menu has 22 unique supplied product photos and an admin editor.
The introduction, offering navigation icons and circular first-slide logo follow
the new client feedback. Bundled WebP images have JPEG fallbacks for older
browsers; full-size links use JPEG. See [the request audit](docs/dec7-additions.md).

## December 6 content update

See [the Services / Solutions request audit](docs/dec6-services-solutions.md).
The first hero slide uses the supplied company introduction. The three offering
headings are CCTV, Internet and Solar. Services have 6 CCTV cards with supplied
icons, 3 Internet cards and 3 Solar cards. Practical viewing/connectivity guides
replace the repeated Solutions diagrams, including the new Starlink option.
Wi-Fi/IP benefits and compatibility notes remain editable in the backoffice.

## December 5 client revision

Newest follow-up: [11:33–11:58 PM requests](docs/midnight-feedback-2026-12-05.md).
The homepage now leads with category cards and live catalogue counts. The marked
solar-field/About/marketing stock photos are retired; online marketing uses the
client's social-platform graphic, and About us uses his countrywide company copy.

Latest layout: [10:36–10:51 PM feedback](docs/late-feedback-2026-12-05.md).
Primary offering links are visible below search; Products/Services/Solutions
sit below the hero. Featured product photos come first. The earlier text-list
overview and generic Internet cable photo are no longer rendered.

Image follow-up: see [the WhatsApp image-request audit](docs/client-feedback-audit.md).
The catalogue now has 25 ranges using 22 supplied photos: Andie explicitly
reused three photos for DVR systems, NVR systems and solar CCTV cameras.
The old wall-of-cameras homepage image and old CCTV category picture have
also been replaced with the supplied HD-system photo.

The requested autoplay interval is restored to **6 seconds**.
`_sixSecondSlideshowRestore` applies this once to saved content, superseding the
earlier 3-second request; later administrator timing changes remain editable.

### MTN-style product offers

Homepage and catalogue products now share a rounded image-overlay offer tile:
category and large title at the top, a green contrast gradient, price/quotation
at the bottom and a circular enquiry arrow. Supplied photos, product descriptions,
availability, manufacturer links and WhatsApp actions are retained. Cards grow
with their content and reflow from three columns to two to one on mobile.
Unknown prices stay "Price on request"; the design does not invent MTN-style
"starting from" prices or stock claims.

### MTN Business slideshow follow-up

Verified against the live MTN Uganda Business hero: full-width image banners,
overlaid copy, bottom CTA tray, navigation dots, infinite autoplay at 6-second
intervals and 3-second whole-slide crossfades. Andnet uses its own photos,
green identity and the original logo / CCTV / Internet / Solar sequence.
Supplied diagrams remain uncropped in a foreground panel.

`public/js/carousel.js` also supports touch/pen swipes and ArrowLeft/ArrowRight,
Home and End keys. Hover, keyboard focus and background tabs suspend rotation;
it resumes when those conditions clear. The explicit Pause button stays paused
until Play. Reduced-motion users start paused and get instant transitions.
Without JavaScript the first banner and its action remain usable.

The one-time `_mtnSlideshowUpdate` migration changes the old shipped 7-second
default to 6 seconds, without changing custom timings, content or autoplay.

- Compact search-and-menu header; hero text and supplied diagrams rotate together.
- Catalogue uses 22 product-range photos supplied by Andie in WhatsApp on December 5, 2026. Photos are examples, not verified stock or exact-model guarantees.
- The one-time `_clientRevisionUpdate` migration archives known previous catalogue records in `archivedProducts`, retains custom products and unrelated admin content, and installs the supplied symbol-only logo.
- Duplicate installation checklists, the promises strip and the marked intro panel are no longer rendered. Service descriptions and the three-column offerings overview remain editable.
- Content reset applies the current migrations as well as the original defaults.

Website and admin portal for **Andnet Solutions**, Fort Portal: internet installation, CCTV and security systems, wireless equipment and online marketing.

- **Public site:** homepage, products catalogue (`/products`) with filters and search, contact form, WhatsApp buttons, Google map.
- **Admin portal:** `/admin`. Edit products, services, text, contact details, logo and colours; read contact messages; manage newsletter subscribers and images.

Built with Node.js and Express. Pages are rendered on the server (fast and good for Google). No build step.

## Run it on your computer

```bash
npm install
ADMIN_PASSWORD=choose-a-password npm start
```

Open http://localhost:3000 and http://localhost:3000/admin (username `admin`).
Without a database, data is saved in the `storage/` folder.

## Put it on GitHub

```bash
git init
git add .
git commit -m "Andnet Solutions website with admin portal"
git branch -M main
git remote add origin https://github.com/mubazieric/andnet.git
git push -u origin main
```

## Deploy on Railway

1. In Railway, create a **New Project → Deploy from GitHub repo** and pick `mubazieric/andnet`.
2. In the same project, click **New → Database → PostgreSQL**.
   Without a database, every redeploy wipes edits, messages and uploaded images.
3. Open the website service → **Variables** and add:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference to the database) |
   | `ADMIN_PASSWORD` | A strong password for the admin portal |
   | `SESSION_SECRET` | Any long random string (40+ characters) |
   | `ADMIN_USERNAME` | Optional. Defaults to `admin` |

4. Open **Settings → Networking → Generate Domain** to get a public link, or add a custom domain such as `andnetsolutions.com` and follow Railway's DNS instructions.
5. Visit `/admin`, sign in and check **Overview**. The storage note disappears once the database is connected.

Tables are created automatically on first start. Health check: `/healthz`.

## Using the admin portal

| To do this | Go to |
|---|---|
| Add a product, photo or price | Products → Add product |
| Show a product on the homepage | Products → tick "Show on homepage" |
| Change phone, WhatsApp, email, hours, map | Contact details |
| Add a real customer review | Customer reviews (section appears once one exists) |
| Upload a logo or change theme colours | Brand & colours |
| Change the homepage headline | Homepage top |
| Read and reply to enquiries | Messages (Call, WhatsApp or Email buttons) |
| Change the admin password | Password |

Press **Save changes** (or Ctrl/Cmd + S) to publish. **Discard** undoes everything since the last save.

## Security

- Admin sessions are signed, HTTP-only cookies that expire after 12 hours.
- Login and form submissions are rate-limited. The contact form has a spam trap.
- All content is escaped before it appears on the page.
- Uploads accept images only, up to 5 MB each.
- A password changed in the portal is stored as a scrypt hash and replaces `ADMIN_PASSWORD`.

## Project layout

```
server.js            Routes, public API and admin API
lib/render.js        Public page templates
lib/store.js         PostgreSQL storage (falls back to local files)
lib/auth.js          Admin login
lib/icons.js         Inline Lucide icons
data/seed.js         Original content: services, 27 products, contact details
public/css, js       Public site styles and script
public/admin/        Admin portal
```

Icons: [Lucide](https://lucide.dev) (ISC licence). Fonts: Karla and Old Standard TT from Google Fonts, matching the original site.

## Visual assets

The public design includes locally hosted, optimised illustrative photography
from [Unsplash](https://unsplash.com/license) (free to use under the Unsplash
License). Images are illustrative, not photographs of Andnet staff or specific
products. The original 27 illustrative catalogue records and their images are
retained for recovery, but those records are archived rather than publicly shown.
The current catalogue uses Andie's 22 supplied photos for 25 ranges, including
his three explicit photo-reuse instructions. The admin portal can replace images.

Six legacy real-model reference listings used distinct product photographs
from the manufacturers' current public product pages (checked 5 December 2026).
Their exact page and image URLs are recorded in `data/offerings.js`. Images and
trademarks belong to TP-Link/Tapo and Victron Energy. Those archived listings
required stock and price confirmation; they were not a claim of local inventory,
authorised-dealer status or that each model is the newest release.

The homepage follows the client's green CCTV / Internet / Solar structure.
The slideshow order is logo, CCTV, Internet, Solar; it has manual controls,
pause, focus/hover pausing and reduced-motion support. `/search?q=...` searches
products, services and solutions on the server and works without JavaScript.
Product/service/solution lists in the three-column overview are editable under
the admin's Products / Services / Solutions section. Existing admin content is preserved by a one-time
`_cisUpdate` migration.

The green backoffice now has separate **Products / Services / Solutions** and
**Homepage & slideshow** editors. The overview lists are edited in the former;
the latter controls the three images/captions, autoplay and slide duration while
keeping the logo first. Product editing supports category filters, manufacturer
reference status/source links, and explicit availability. **Website search**
provides a public-search test form.

Run `npm test` for regression checks. For isolated backoffice UI testing, run
`node test/admin-fixture.js` and open `http://localhost:3185/admin`. This fixture
binds only to loopback and stores all test edits in memory, with no production
credentials or data; it is never loaded by `server.js`.

The active Andnet logo is supplied by the client. Optimised versions of the
supplied artwork are in `public/images/andnet-client-logo.webp` and
`public/images/andnet-icon.png`. Earlier vector concepts remain as unused assets.

| Asset | Source |
|---|---|
| `solar-system-diagram.webp`, `internet-connections-diagram.webp`, `cctv-remote-access-diagram.webp` | Client-supplied installation diagrams; illustrative only |
| `andnet-client-logo.webp`, `andnet-icon.png` | Client-supplied Andnet logo |
| `solar.webp` | [Unsplash solar image](https://images.unsplash.com/photo-1509391366360-2e959784a276) |
| `andnet-logo.svg`, `andnet-logo-light.svg`, `favicon.svg` | Original vector artwork |
| `hero-network.webp` | [Unsplash image](https://images.unsplash.com/photo-1522071820081-009f0129c71c) |
| `internet.webp` | [Unsplash image](https://images.unsplash.com/photo-1544197150-b99a580bb7a8) |
| `security.webp`, `access.webp` | [Unsplash image](https://images.unsplash.com/photo-1557597774-9d273605dfa9) |
| `camera.webp` | [Ennio Dybeli](https://unsplash.com/photos/three-white-cctv-camera-on-building-wall-KDdNjUQwzSw) |
| `wireless.webp` | [Unsplash image](https://images.unsplash.com/photo-1518770660439-4636190af475) |
| `marketing.webp` | [Unsplash image](https://images.unsplash.com/photo-1498050108023-c5249f4df085) |
| `about.webp`, `laptop.webp` | [Unsplash image](https://images.unsplash.com/photo-1519389950473-47ba0277781c) |
