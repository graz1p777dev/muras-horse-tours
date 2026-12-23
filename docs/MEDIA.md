# Media Pipeline

The cinematic journey plays three scroll-driven AVIF frame sequences (`muras-horse`, `eye-to-arrow`, `song-kol`) instead of streaming raw video files.

**Source video files in `media/raw/` and `media/placeholder/` are git-ignored and are never served by Next.js.** Only the optimized AVIF frames, posters, and manifests generated under `public/media/` are committed and served.

---

## 1. Exporting footage from Google Flow

Export each sequence as a single continuous shot and save it into `media/raw/` using these exact base names (`.mp4`, `.mov`, or `.webm`):

| File in `media/raw/` | Story beat | Poster frame | Recommended shot |
| --- | --- | --- | --- |
| `media/raw/muras-horse.mp4` | Hero to gallop (`#hero`, `#gallop`) | First frame | Muras facing camera, then breaking into a gallop across the pasture |
| `media/raw/eye-to-arrow.mp4` | Eye to arrow transition (`#eye`, `#arrow`) | First frame | Close-up eye transition into the arrow in flight |
| `media/raw/song-kol.mp4` | Song-Kol reveal to camp (`#arrow`, `#song-kol`, `#camp`) | Last frame | Reveal of Song-Kol lake settling onto the yurt camp, with the **camera completely at rest at the end** |

### Export recommendations

- **Aspect ratio:** 16:9 landscape (`1920x1080` or higher; the pipeline downscales to 1600px wide for desktop and 1120px wide for mobile, and never upscales smaller sources).
- **Duration:** 5–10 seconds per clip. Longer clips are automatically downsampled to stay within `maxFrames`; shorter clips keep their native frame rate.
- **Framing:** One continuous camera movement per clip with no hard cuts.
- **End of `song-kol`:** Hold the final framing steady for the last half-second so the last frame shows all six camp stays cleanly. The `#camp` scene freezes on that last frame and anchors the interactive hotspots to it.
- **Format:** H.264 `.mp4` (or `.mov` / `.webm`), standard SDR colour. Rotation metadata is handled automatically by `ffmpeg`.

If a file is missing from `media/raw/`, the pipeline falls back to `media/placeholder/<id>.mp4` and sets `"placeholder": true` in its `manifest.json`.

---

Prompts for generating the three clips are in [VIDEO_PROMPTS.md](VIDEO_PROMPTS.md). The moving mane, water, clouds and smoke in `src/cinematic/ambient.ts` fit `hero.jpg` (first frame of `muras-horse`) and `song-kol.jpg` (last frame of `song-kol`). Footage that starts or ends on a different picture needs new masks (`scripts/media/placeholder/masks.mjs`) or no entry in that file.

---

## 2. Running the pipeline

Requires Node 24+ and system `ffmpeg` + `ffprobe` on `PATH` (`ffmpeg` extracts temporary PNG frames into `os.tmpdir()` and `sharp` encodes them).

Prepare all three sequences:

```bash
npm run media:prepare
```

Prepare only one or two sequences:

```bash
npm run media:prepare song-kol
npm run media:prepare muras-horse eye-to-arrow
```

Each sequence writes into a temporary sibling folder and swaps it in only after every frame, poster, and manifest succeeds, so an interrupted or failed run never overwrites existing output.

### Generated outputs

For each scene `<id>`:

- `public/media/generated/<id>/frame_000001.avif` … (desktop sequence)
- `public/media/generated/<id>/mobile/frame_000001.avif` … (mobile sequence, every 2nd desktop frame plus the final frame, contiguously numbered)
- `public/media/generated/<id>/manifest.json` (matches `SequenceManifest` in `src/types/index.ts`)
- `public/media/posters/<id>.webp` (quality 80; first frame for `muras-horse` and `eye-to-arrow`, last frame for `song-kol`)

---

## 3. Tuning quality, size, and frame count

### Permanent defaults

Edit `scripts/media/config.mjs`:

- `maxFrames`: `288` for all three scenes. Output frame rate is `min(sourceFps, maxFrames / duration)`.
- `desktop`: `{ width: 1600, quality: 40 }`
- `stillWidth`: `3072` (`muras-horse`, `song-kol`). The poster frame, where the scene stands still, is stored at this width so it stays sharp on large screens.
- `mobile`: `{ width: 1120, quality: 38, frameStep: 2 }`
- `POSTER_QUALITY`: `80`

### One-off CLI or environment overrides

Pass flags after `--` (or set `MEDIA_WIDTH`, `MEDIA_QUALITY`, `MEDIA_MAX_FRAMES`; CLI flags take precedence over env vars):

```bash
npm run media:prepare -- --width 1440 --quality 68 --max-frames 110
npm run media:prepare -- song-kol --quality 76
MEDIA_QUALITY=65 MEDIA_MAX_FRAMES=100 npm run media:prepare
```

- `--width`: overrides desktop max width (mobile width is capped at desktop width, and neither ever upscales past the source).
- `--quality`: overrides the quality (`1`–`100`) for desktop and mobile frames.
- `--max-frames`: overrides `maxFrames` for all selected scenes.

---

## 4. Re-measuring yurt hotspots

Whenever `media/raw/song-kol.*` replaces the stand-in (or changes framing), re-measure the six accommodation markers in `src/data/accommodations.ts`:

1. Run `npm run media:prepare song-kol`.
2. Open `public/media/posters/song-kol.webp` — this is the exact last frame of the `song-kol` sequence, at the desktop aspect ratio.
3. Note the image's pixel dimensions `(W, H)` (for example `1600 x 900`).
4. For each stay (`family-yurt`, `shared-yurt`, `couple-yurt`, `group-yurt`, `triple-yurt`, `clay-house`), read the pixel coordinates `(px, py)` of the point on that yurt or house from the top-left corner.
5. Convert to normalized `0..1` source coordinates:
   ```text
   x = px / W
   y = py / H
   ```
6. Update `hotspot: { x, y }` for each entry in `src/data/accommodations.ts`.

Never measure in browser viewport pixels. Both the canvas and `HotspotLayer` project through `coverFit()` in `src/cinematic/coverFit.ts`, so normalized source-frame coordinates stay locked to the exact roof/door across every viewport width from 360px to 2560px, including mobile panning and close-up zoom.

---

## 5. Clip boundaries in `src/cinematic/timeline.ts`

The scroll journey is driven by one timeline in `src/cinematic/timeline.ts`. Each scene has:

- `length`: scroll distance in viewport heights (`vh`).
- `clips`: one or more slices mapping scene progress to a sequence:
  - `sequence`: which prepared sequence plays (`"muras-horse"`, `"eye-to-arrow"`, or `"song-kol"`).
  - `at: [start, end]`: sub-range (`0..1`) of the scene's own scroll progress during which this clip is active.
  - `frames: [start, end]`: normalized slice (`0..1`) of that sequence's frames to scrub through (`0` is `frame_000001.avif`, `1` is the final frame).
- `portrait`: start and end focal points (`0..1` source coordinates) used by `coverFit()` on narrow viewports so the subject stays centred.

Current mapping across the six scenes:

| Scene | Length (`vh`) | Sequence | `at` | `frames` | Meaning |
| --- | --- | --- | --- | --- | --- |
| `hero` | `0.7` | `muras-horse` | `[0, 1]` | `[0, 0.14]` | Opening hold and gentle start as the title settles |
| `gallop` | `2.8` | `muras-horse` | `[0, 1]` | `[0.14, 1]` | Main gallop through the rest of the clip |
| `eye` | `2.0` | `eye-to-arrow` | `[0, 1]` | `[0, 0.42]` | Push into the horse's eye until the pupil is dark |
| `arrow` | `2.2` | `eye-to-arrow` | `[0, 0.6]` | `[0.42, 1]` | Arrow flight finishes (`eye-to-arrow` ends) |
| `arrow` | *(cont.)* | `song-kol` | `[0.6, 1]` | `[0, 0.42]` | The arrow dips and strikes the grass |
| `song-kol` | `2.4` | `song-kol` | `[0, 1]` | `[0.42, 1]` | The camera rises and settles on the camp |
| `camp` | `1.6` | `song-kol` | `[0, 1]` | `[1, 1]` | Holds on the final frame (`1 -> 1`) so hotspots remain stationary |

If your real footage transitions earlier or later than the stand-in (for example, Muras starts galloping at 20% instead of 14%, or the eye-to-arrow handoff happens at 50% instead of 62%), adjust only the matching `frames` boundary numbers in `src/cinematic/timeline.ts` so consecutive scenes share the exact same handoff value (e.g. `0.2` at the end of `hero` and `0.2` at the start of `gallop`). Keep `camp` at `frames: [1, 1]` so the camera stays completely still over the hotspots.

## Two addresses

- `/` plays one video (`public/media/film/desktop.mp4`, `phone.mp4`) up to the yurts. The page follows the video's clock (`src/cinematic/film.ts`, `FilmVideo.tsx`).
- `/scroll` moves the same journey with the visitor's scrolling, using the frame sequences.

## Smooth 60 fps clips

`npm run media:smooth` turns the 24 fps clips of `media/raw/` into 60 fps clips in `media/smooth/` (git-ignored). It draws the pictures in between with the frame interpolation model built into macOS, so it needs an Apple silicon Mac and the Swift compiler. Two parts of the script are measured from the current footage and must be checked when a clip is replaced:

- `USED` in `prepare-smooth.mjs`: frames where the footage stands still by mistake are left out.
- `ARROW` in `prepare-smooth.mjs`: the stretch where the model doubles the arrowhead and `arrow.mjs` lays the real arrow over it.

After replacing a clip, run in this order: `npm run media:smooth`, `npm run media:prepare`, `npm run media:film`. Copy the printed clip lengths into `CLIP_SECONDS` in `src/cinematic/film.ts`. Without `media/smooth/`, `media:prepare` uses the raw clips.
