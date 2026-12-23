# Media Pipeline

The cinematic journey plays four AVIF frame sequences (`muras-horse`, `eye-to-arrow`, `arrow-to-map`, `song-kol`) instead of streaming raw video files.

**Source video files in `media/raw/`, `media/smooth/`, `media/scenes/` and `media/placeholder/` are git-ignored and are never served by Next.js.** Only the optimized AVIF frames, posters, and manifests generated under `public/media/` are committed and served.

---

## 1. Exporting footage from Google Flow

Export each sequence as a single continuous shot and save it into `media/raw/` using these exact base names (`.mp4`, `.mov`, or `.webm`):

| File in `media/raw/` | Story beat | Poster frame | Recommended shot |
| --- | --- | --- | --- |
| `media/raw/muras-horse.mp4` | Hero to gallop (`#hero`, `#gallop`) | First frame | Muras facing camera, then breaking into a gallop across the pasture |
| `media/raw/eye-to-arrow.mp4` | Eye to arrow transition (`#eye`, `#arrow`) | First frame | Close-up eye transition into the arrow in flight |
| `media/raw/song-kol.mp4` | Landing of the arrow (`#arrow`) | not used | The arrow strikes the grass and stays there. Only its first 173 smooth frames are used |

The map and the camp are not filmed. `npm run media:compose` draws them from the pictures in `media/stills/` (section 6).

### Export recommendations

- **Aspect ratio:** 16:9 landscape (`1920x1080` or higher; the pipeline downscales to 1600px wide for desktop and 1120px wide for mobile, and never upscales smaller sources).
- **Duration:** 5–10 seconds per clip. Longer clips are automatically downsampled to stay within `maxFrames`; shorter clips keep their native frame rate.
- **Framing:** One continuous camera movement per clip with no hard cuts.
- **Format:** H.264 `.mp4` (or `.mov` / `.webm`), standard SDR colour. Rotation metadata is handled automatically by `ffmpeg`.

If a file is missing from `media/raw/`, the pipeline falls back to `media/placeholder/<id>.mp4` and sets `"placeholder": true` in its `manifest.json`.

---

Prompts for generating the three clips are in [VIDEO_PROMPTS.md](VIDEO_PROMPTS.md). The moving mane, water and clouds in `src/cinematic/ambient.ts` fit `hero.jpg` (first frame of `muras-horse`) and `camp.jpg` (last frame of `song-kol`). Footage that starts or ends on a different picture needs new masks (`scripts/media/placeholder/masks.mjs`) or no entry in that file.

---

## 2. Running the pipeline

Requires Node 24+ and system `ffmpeg` + `ffprobe` on `PATH` (`ffmpeg` extracts temporary PNG frames into `os.tmpdir()` and `sharp` encodes them).

Prepare all sequences:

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
- `public/media/posters/<id>.webp` (quality 80; first frame for `muras-horse` and `eye-to-arrow`, last frame for `arrow-to-map` and `song-kol`)

---

## 3. Tuning quality, size, and frame count

### Permanent defaults

Edit `scripts/media/config.mjs`:

- `maxFrames`: `288` for the footage, `324` for `arrow-to-map`, `220` for `song-kol`. Output frame rate is `min(sourceFps, maxFrames / duration)`.
- `desktop`: `{ width: 1600, quality: 40 }`
- `stillWidth`: `3072` (`muras-horse`). The poster frame, where the scene stands still, is stored at this width so it stays sharp on large screens.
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

Whenever `media/stills/camp.jpg` is replaced, re-measure the five yurt markers in `src/data/accommodations.ts`:

1. Open `media/stills/camp.jpg`: the last frame of the `song-kol` sequence is this picture with its flags.
2. The picture must be 16:9.
3. Note the image's pixel dimensions `(W, H)` (for example `1600 x 900`).
4. For each stay (`family-yurt`, `shared-yurt`, `couple-yurt`, `group-yurt`, `triple-yurt`), read the pixel coordinates `(px, py)` of the point on that yurt from the top-left corner.
5. Convert to normalized `0..1` source coordinates:
   ```text
   x = px / W
   y = py / H
   ```
6. Update `hotspot: { x, y }` for each entry in `src/data/accommodations.ts`. A stay without `hotspot` (the clay house) appears only in the list under the camp.
7. Move the poles in `src/cinematic/flags.ts` and the masks in `scripts/media/placeholder/masks.mjs` to the new picture.

Never measure in browser viewport pixels. Both the canvas and `HotspotLayer` project through `coverFit()` in `src/cinematic/coverFit.ts`, so normalized source-frame coordinates stay locked to the exact roof/door across every viewport width from 360px to 2560px, including mobile panning and close-up zoom.

---

## 5. Clip boundaries in `src/cinematic/timeline.ts`

The scroll journey is driven by one timeline in `src/cinematic/timeline.ts`. Each scene has:

- `length`: scroll distance in viewport heights (`vh`).
- `clips`: one or more slices mapping scene progress to a sequence:
  - `sequence`: which prepared sequence plays (`"muras-horse"`, `"eye-to-arrow"`, `"arrow-to-map"`, or `"song-kol"`).
  - `at: [start, end]`: sub-range (`0..1`) of the scene's own scroll progress during which this clip is active.
  - `frames: [start, end]`: normalized slice (`0..1`) of that sequence's frames to scrub through (`0` is `frame_000001.avif`, `1` is the final frame).
- `portrait`: focal points at given parts of the scene (`0..1` source coordinates) used by `coverFit()` on narrow viewports so the subject stays centred.

Current mapping across the seven scenes:

| Scene | Length (`vh`) | Sequence | `at` | `frames` | Meaning |
| --- | --- | --- | --- | --- | --- |
| `hero` | `0.7` | `muras-horse` | `[0, 1]` | `[0, 0.14]` | Opening hold and gentle start as the title settles |
| `gallop` | `2.8` | `muras-horse` | `[0, 1]` | `[0.14, 1]` | Main gallop through the rest of the clip |
| `eye` | `2.0` | `eye-to-arrow` | `[0, 1]` | `[0, 0.42]` | Push into the horse's eye until the pupil is dark |
| `arrow` | `2.6` | `eye-to-arrow` | `[0, 0.62]` | `[0.42, 1]` | The arrow turns in flight and cuts a vine |
| `arrow` | *(cont.)* | `arrow-to-map` | `[0.62, 1]` | `[0, 0.32]` | The arrow strikes the grass, a brown stain appears |
| `map` | `3.2` | `arrow-to-map` | `[0, 1]` | `[0.32, 1]` | The stain becomes a map of Kyrgyzstan and leads to Song-Kol |
| `song-kol` | `2.6` | `song-kol` | `[0, 1]` | `[0, 1]` | The drawn lake opens into the real one, the camera stops at the camp |
| `camp` | `1.6` | `song-kol` | `[0, 1]` | `[1, 1]` | Holds on the final frame (`1 -> 1`) so hotspots remain stationary |

If your real footage transitions earlier or later than the stand-in (for example, Muras starts galloping at 20% instead of 14%, or the eye-to-arrow handoff happens at 50% instead of 62%), adjust only the matching `frames` boundary numbers in `src/cinematic/timeline.ts` so consecutive scenes share the exact same handoff value (e.g. `0.2` at the end of `hero` and `0.2` at the start of `gallop`). Keep `camp` at `frames: [1, 1]` so the camera stays completely still over the hotspots.

## Two addresses

- `/` plays one video up to the yurts: `public/media/film/desktop-hevc.mp4` (2560 px) where the hardware decodes HEVC, `desktop.mp4` (1920 px) elsewhere, `phone.mp4` (1440 px) on phones. The page follows the video's clock (`src/cinematic/film.ts`, `FilmVideo.tsx`).
- `/scroll` moves the same journey with the visitor's scrolling, using the frame sequences.

## Smooth 60 fps clips

`npm run media:smooth` turns the 24 fps clips of `media/raw/` into 60 fps clips in `media/smooth/` (git-ignored). It draws the pictures in between with the frame interpolation model built into macOS, so it needs an Apple silicon Mac and the Swift compiler. Two parts of the script are measured from the current footage and must be checked when a clip is replaced:

- `USED` in `prepare-smooth.mjs`: frames where the footage stands still by mistake are left out.
- `ARROW` in `prepare-smooth.mjs`: the stretch where the model doubles the arrowhead and `arrow.mjs` lays the real arrow over it.

After replacing a clip, run in this order: `npm run media:smooth`, `npm run media:compose`, `npm run media:prepare`, `npm run media:film`. Copy the printed clip lengths into `CLIP_SECONDS` in `src/cinematic/film.ts`. `media:prepare` takes a clip from `media/scenes/`, else `media/smooth/`, else `media/raw/`.

## 6. Drawn scenes: arrow, map, camp

`npm run media:compose` reads `media/smooth/` and writes `media/scenes/`. It draws with WebGL in the installed Chrome (`playwright-core`) and takes about four minutes on an M5. `node scripts/media/compose.mjs arrow-to-map 150,200 DIR` saves single frames for a quick look.

| Clip | Frames | What is drawn |
| --- | --- | --- |
| `eye-to-arrow` | 478 | `arrow.png` turns around its axis over the filmed arrow; `vine.png` hangs in its way and is cut |
| `arrow-to-map` | 540 | Landing with soil and a short tremble, the stain, `map-country.jpg`, `map-lake.jpg` |
| `song-kol` | 330 | `camp.jpg` as an ink drawing, then in colour, with flags and swing |

- The path of the arrow is measured from the footage by `flight.mjs` and `track.mjs`. Replaced footage needs new hand marks (`FOREST`, `MEADOW`) there.
- The outline of the country is the Natural Earth border (`studio/border.json`, public domain). Mountains, rivers and the shape of Song-Kol on the closer sheet are drawn by hand and are not for navigation.
- The flags are listed in `src/cinematic/flags.ts` (`FLAG_ORDER`), their pictures come from the `flag-icons` package through `node scripts/media/flags.mjs`. The same shader draws them in the film and on the page, so they keep waving when the film ends. After changing them, run `media:compose song-kol`, `media:prepare`, `media:film`.
- On a narrow screen the camera steps back at the map (`whole` in `timeline.ts`) so that the whole country is visible.
