# MURAS Horse Tours

Two addresses: `/` plays the journey as a video up to the yurts, `/scroll` moves it with scrolling. `/guesthouse` is the page of the guest house. Phones get another page at the same two addresses (`rewrites` in `next.config.ts`, route `/m`): a 3D arrow flies down with the scrolling, sticks into the edge of the next page, and hot air carries the visitor to the guest house and the tours. The journey is one continuous page: the white horse Muras, a gallop into its eye, a map of Kyrgyzstan, Song-Kol, the yurt camp, then tours, guests, the story, the map and contact.

Next.js, React, TypeScript, WebGL image sequences (Canvas 2D fallback), GSAP ScrollTrigger, Lenis. No 3D library.

## Run

Needs Node 22+ and, for media only, `ffmpeg`.

```bash
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run build` / `npm start` | Production build and server |
| `npm test` / `npm run typecheck` / `npm run lint` | Checks |
| `npm run media:smooth` | 24 fps clips to even 60 fps clips (Apple silicon Mac) |
| `npm run media:compose` | Draws the flight into the eye, the map and the camp (needs Chrome) |
| `npm run media:prepare [scene]` | Video to AVIF frames, posters and manifests |
| `npm run media:film` | The clips joined into the video for the main address |
| `node scripts/media/prepare-sound.mjs` | Hoofbeats, nature, arrow and komuz music for the journey |
| `npm run media:camp` | Builds the camp picture from the meadow and the yurts in `media/stills` |
| `node scripts/media/ribbon.mjs` | Sews the ribbon of flags behind the choice of yurts; edit the list of countries in it |
| `node scripts/media/heritage.mjs` | Traces the rock drawings and the yurt border from the photographs in `media/heritage` |
| `npm run media:masks` | Marks where wind and water move in the first and last pictures |
| `npm run media:photos` | `media/photos/*.jpg` to light AVIF files in three sizes, a WebP copy and the blurred previews |

## Replace the temporary footage

Put the videos in `media/raw/` as `muras-horse.mp4` and `eye-to-arrow.mp4`, then follow "Smooth 60 fps clips" in [docs/MEDIA.md](docs/MEDIA.md). No component changes. Real files win over the stand-ins. The camp is the picture `media/stills/camp.jpg`: after replacing it, re-measure the yurts (`src/data/camp.ts`) and the masks. Details: [docs/MEDIA.md](docs/MEDIA.md).

## Settings

Copy `.env.example` to `.env.local`.

- `NEXT_PUBLIC_WHATSAPP_NUMBER`: owner's number, digits only (set on Vercel, not kept in the code). While empty, WhatsApp asks the visitor to pick a contact.
- `NEXT_PUBLIC_SITE_URL`: public address for search engines and link previews. Default: the address on Vercel; set it when the site gets its own domain.

## Where things are

| Path | Contents |
| --- | --- |
| `src/cinematic/timeline.ts` | The one timeline: scene order, lengths, which frames play when |
| `src/mobile/` | The phone page: the model of the arrow, its flight (`flight.ts`), the shaders |
| `src/cinematic/` | Scroll master, frame loader, canvas, hero title, teasers |
| `src/cinematic/coverFit.ts` | The transform shared by the canvas and the hotspots |
| `src/interaction/`, `src/environment/` | Yurt markers, info card, panning, phone strip |
| `src/booking/` | WhatsApp links, enquiry form, analytics events |
| `src/data/` | All copy (EN and RU), tours, stays, reviews, contacts |

Analytics events (`whatsapp_click`, `service_selected`, `enquiry_submitted`, `accommodation_interest`) are pushed to `window.dataLayer`. No analytics provider is connected and no names, dates or messages are included.

## Deploy

The page is static. On Vercel: import the repository, set the two variables above, deploy. Anywhere else: `npm run build && npm start`. The frames in `public/media/generated` must be committed, because `ffmpeg` is not needed at build time.

## Search engines

Titles and descriptions are in `src/data/copy.ts` and `src/data/guesthouse.ts`, the facts for Google in `src/data/structured.ts`, and the site serves `/sitemap.xml` and `/robots.txt`. To be listed sooner, add the site in Google Search Console and submit the sitemap there.

## Still needed from the owner

- An email, if one should be shown
- Real footage of Muras (clips above) and a real 16:9 picture of the camp
- Real photographs of the guest house (outside, a room, the yard), the clay house and the beds in each kind of yurt
- Consent of the guests who can be recognised in the photos
- Price of a private two-day tour; the group prices and the rate of the som are in `src/data/tours.ts`
- Confirmed yurts and rooms: places, rooms, amenities, meals, price
- The Booking.com link of the guest house (`bookingSites` in `src/data/site.ts`)
- The logo, to replace the word MURAS in `src/components/Header.tsx`
- Real Kyrgyz music with permission to use it, if the generated komuz piece should be replaced
- Genuine reviews and links to review platforms
- Guest house coordinates and route
- Check of the family story in `src/data/copy.ts`
