# Media Pipeline

The cinematic journey plays three AVIF frame sequences (`muras-horse`, `eye-to-map`, `song-kol`) instead of streaming raw video files.

**Source video files in `media/raw/`, `media/smooth/`, `media/scenes/` and `media/placeholder/` are git-ignored and are never served by Next.js.** Only the optimized AVIF frames, posters, and manifests generated under `public/media/` are committed and served.

---

## 1. Exporting footage from Google Flow

Export each sequence as a single continuous shot and save it into `media/raw/` using these exact base names (`.mp4`, `.mov`, or `.webm`):

| File in `media/raw/` | Story beat | Poster frame | Recommended shot |
| --- | --- | --- | --- |
| `media/raw/muras-horse.mp4` | Hero to gallop (`#hero`, `#gallop`) | First frame | Muras facing camera, then breaking into a gallop across the pasture |
| `media/raw/eye-to-arrow.mp4` | Into the eye (`#eye`) | First frame | From the face of the horse into its eye. Only the first 69 frames are used |

The map and the camp are not filmed. `npm run media:compose` draws them from the pictures in `media/stills/` (section 6).

### Export recommendations

- **Aspect ratio:** 16:9 landscape (`1920x1080` or higher; the pipeline downscales to 2560px wide for desktop and 1280px wide for mobile, and never upscales smaller sources).
- **Duration:** 5–10 seconds per clip. Longer clips are automatically downsampled to stay within `maxFrames`; shorter clips keep their native frame rate.
- **Framing:** One continuous camera movement per clip with no hard cuts.
- **Format:** H.264 `.mp4` (or `.mov` / `.webm`), standard SDR colour. Rotation metadata is handled automatically by `ffmpeg`.

If a file is missing from `media/raw/`, the pipeline falls back to `media/placeholder/<id>.mp4` and sets `"placeholder": true` in its `manifest.json`.

---

Prompts for generating the clips are in [VIDEO_PROMPTS.md](VIDEO_PROMPTS.md). The moving mane, water and clouds in `src/cinematic/ambient.ts` fit `hero.jpg` (first frame of `muras-horse`) and `camp.jpg` (last frame of `song-kol`). Footage that starts or ends on a different picture needs new masks (`scripts/media/placeholder/masks.mjs`) or no entry in that file.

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
npm run media:prepare muras-horse eye-to-map
```

Each sequence writes into a temporary sibling folder and swaps it in only after every frame, poster, and manifest succeeds, so an interrupted or failed run never overwrites existing output.

### Generated outputs

For each scene `<id>`:

- `public/media/generated/<id>/frame_000001.avif` … (desktop sequence)
- `public/media/generated/<id>/mobile/frame_000001.avif` … (mobile sequence, every 2nd desktop frame plus the final frame, contiguously numbered)
- `public/media/generated/<id>/manifest.json` (matches `SequenceManifest` in `src/types/index.ts`)
- `public/media/posters/<id>.webp` (quality 80; first frame for `muras-horse` and `eye-to-map`, last frame for `song-kol`)

---

## 3. Tuning quality, size, and frame count

### Permanent defaults

Edit `scripts/media/config.mjs`:

- `maxFrames`: `276` for `muras-horse`, `324` for `eye-to-map`, `220` for `song-kol`. Output frame rate is `min(sourceFps, maxFrames / duration)`.
- `desktop`: `{ width: 2560, quality: 46 }`
- `stillWidth`: `3072` (`muras-horse`). The poster frame, where the scene stands still, is stored at this width so it stays sharp on large screens.
- `mobile`: `{ width: 1280, quality: 42, frameStep: 2 }`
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

## 4. Yurts of the camp

`src/data/camp.ts` lists the twenty yurts: middle, ground line and width, as shares of the picture. `npm run media:camp` draws `media/stills/camp.jpg` from that list and the site finds them with it, so the two always agree. `yurt` in `src/data/accommodations.ts` is the one yurt that can be pressed for that kind of stay and carries its name; the others are part of the picture.

If a photograph replaces the drawn camp, measure its yurts into `src/data/camp.ts` (in shares of the picture, never in browser pixels) and adjust the masks in `scripts/media/placeholder/masks.mjs`.

---

## 5. Clip boundaries in `src/cinematic/timeline.ts`

The scroll journey is driven by one timeline in `src/cinematic/timeline.ts`. Each scene has:

- `length`: scroll distance in viewport heights (`vh`).
- `clips`: one or more slices mapping scene progress to a sequence:
  - `sequence`: which prepared sequence plays (`"muras-horse"`, `"eye-to-map"`, or `"song-kol"`).
  - `at: [start, end]`: sub-range (`0..1`) of the scene's own scroll progress during which this clip is active.
  - `frames: [start, end]`: normalized slice (`0..1`) of that sequence's frames to scrub through (`0` is `frame_000001.avif`, `1` is the final frame).
- `portrait`: focal points at given parts of the scene (`0..1` source coordinates) used by `coverFit()` on narrow viewports so the subject stays centred.

Current mapping across the six scenes:

| Scene | Length (`vh`) | Sequence | `at` | `frames` | Meaning |
| --- | --- | --- | --- | --- | --- |
| `hero` | `0.35` | `muras-horse` | `[0, 1]` | `[0, 0.15]` | Opening hold and gentle start as the title settles |
| `gallop` | `1.7` | `muras-horse` | `[0, 1]` | `[0.15, 1]` | The horse runs up while the camera already moves to its eye |
| `eye` | `1.1` | `eye-to-map` | `[0, 1]` | `[0, 0.43]` | Into the eye until the pupil runs out as paint and covers the screen |
| `map` | `1.6` | `eye-to-map` | `[0, 1]` | `[0.43, 1]` | The paint becomes a map of Kyrgyzstan and leads to Song-Kol |
| `song-kol` | `1.3` | `song-kol` | `[0, 1]` | `[0, 1]` | The drawn lake opens into the real one, the camera stops at the camp |
| `camp` | `1.2` | `song-kol` | `[0, 1]` | `[1, 1]` | Holds on the final frame (`1 -> 1`) so hotspots remain stationary |

If your real footage transitions earlier or later than the stand-in (for example, Muras starts galloping at 20% instead of 14%, or the paint covers the screen at 30% instead of 43%), adjust only the matching `frames` boundary numbers in `src/cinematic/timeline.ts` so consecutive scenes share the exact same handoff value (e.g. `0.2` at the end of `hero` and `0.2` at the start of `gallop`). Keep `camp` at `frames: [1, 1]` so the camera stays completely still over the hotspots.

## Two addresses

- `/` plays one video up to the yurts: `public/media/film/desktop-hevc.mp4` (3200 px) where the hardware decodes HEVC, `desktop.mp4` (2560 px) elsewhere, `phone.mp4` (1440 px) on phones. The page follows the video's clock (`src/cinematic/film.ts`, `FilmVideo.tsx`). Scrolling on while it runs hurries it (`HURRY`).
- `/scroll` moves the same journey with the visitor's scrolling, using the frame sequences.

## Smooth 60 fps clips

`npm run media:smooth` turns the 24 fps clips of `media/raw/` into 60 fps clips in `media/smooth/` (git-ignored). It draws the pictures in between with the frame interpolation model built into macOS, so it needs an Apple silicon Mac and the Swift compiler. These parts are measured from the current footage and must be checked when a clip is replaced:

- `USED` in `prepare-smooth.mjs`: frames where the footage stands still by mistake are left out.
- `gallop.mjs`: which source frame each film frame shows, and the camera that flies to the eye.  `CALM` slows the flight into the eye.
- `studio/eye.json`: position and width of the eye in every source frame from 84 on.

After replacing a clip, run in this order: `npm run media:smooth`, `npm run media:compose`, `npm run media:prepare`, `npm run media:film`. Copy the printed clip lengths into `CLIP_SECONDS` in `src/cinematic/film.ts`. `media:prepare` takes a clip from `media/scenes/`, else `media/smooth/`, else `media/raw/`.

## 6. Drawn scenes: eye, map, camp

`npm run media:compose` reads `media/smooth/` and writes `media/scenes/`. It draws with WebGL in the installed Chrome (`playwright-core`) and draws in 3840 x 2160, one clip after another; allow half an hour on an M5 with 16 GB. `node scripts/media/compose.mjs eye-to-map 150,200 DIR` saves single frames for a quick look.

| Clip | Frames | What is drawn |
| --- | --- | --- |
| `muras-horse` | 413 | The camera moves into the footage towards the eye |
| `eye-to-map` | 486 | The rest of the way into the eye, the paint, `map-country.jpg`, `map-lake.jpg` |
| `song-kol` | 330 | `camp.jpg` as an ink drawing, then in colour |

- The camp picture is built by `npm run media:camp` from `meadow.jpg`, three yurts and the places in `src/data/camp.ts`.
- The outline of the country is the Natural Earth border (`studio/border.json`, public domain). Mountains, rivers and the shape of Song-Kol on the closer sheet are drawn by hand and are not for navigation.
- On a narrow screen the camera steps back at the map (`whole` in `timeline.ts`) so that the whole country is visible.

## 7. Sound

**Switched off for now** at the owner's request: `sound: false` in `src/data/site.ts`. Set it to `true` to bring back all sounds and the button.

`node scripts/media/prepare-sound.mjs` writes `public/media/sound/*.mp3`. What plays when, and how loud, is in `src/cinematic/sound.ts`, in seconds of the film; both addresses use it.

- **Hoofbeats** are the sound recorded with `media/raw/muras-horse.mp4`. Each hit is tied to its picture, so they also fit when the visitor scrolls. New footage needs new times in `HOOVES`.
- **Everything else** was generated with ElevenLabs on a paid plan and is kept in `media/raw/sound/` (git-ignored): `music` (solo komuz in the Kyrgyz folk style, not an existing song), `wind`, `birds`, `lake` as loops; `bow`, `arrow`, `hit`, `paint`, `paper`, `neigh`, `breath`, `heart` as single sounds. A file of the same name replaces a sound. New music needs its own loop `length`.
- Browsers allow sound only after a click. "Play the film" switches it on, starting with a swipe or the wheel does not; the button in the corner works everywhere. Nothing is downloaded before that (1.9 MB).

## 8. Rock drawings and the border

`node scripts/media/heritage.mjs` traces the photographs in `media/heritage/` and writes the masks in `public/media/heritage/`. The shapes are what is cut into the stone or sewn on the yurt; nothing is drawn by us.

| Mask | What it is | Photograph | Licence |
| --- | --- | --- | --- |
| `rider` | Rider, Saimaluu-Tash | [petroglyph 11](https://commons.wikimedia.org/wiki/File:Saimaluu-Tash_petroglyph_11.jpg), Lymantria | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `scene` | Animals and people, Saimaluu-Tash | [petroglyph 17](https://commons.wikimedia.org/wiki/File:Saimaluu-Tash_petroglyph_17.jpg), Lymantria | CC BY-SA 4.0 |
| `plough` | Man driving two bulls, Saimaluu-Tash | [stamp of Kyrgyzstan, 2021, 3](https://commons.wikimedia.org/wiki/File:Saimaluu_Tash_Petroglyphs_2021_stamp_of_Kyrgyzstan_3.jpg) | Public domain (as marked on Commons) |
| `wolf` | Ibex and a wolf or dog, Saimaluu-Tash | [stamp of Kyrgyzstan, 2021, 1](https://commons.wikimedia.org/wiki/File:Saimaluu_Tash_Petroglyphs_2021_stamp_of_Kyrgyzstan_1.jpg) | Public domain (as marked on Commons) |
| `sun` | Figure with rays around the head, Saimaluu-Tash | [stamp of Kyrgyzstan, 2021, 2](https://commons.wikimedia.org/wiki/File:Saimaluu_Tash_Petroglyphs_2021_stamp_of_Kyrgyzstan_2.jpg) | Public domain (as marked on Commons) |
| `ibex` | Ibex, Cholpon-Ata, 7th to 3rd century BC by the sign at the stone | [Petroglyph Museum 11](https://commons.wikimedia.org/wiki/File:Petroglyph_Museum_of_Cholpon-Ata_11.jpg), Bgag | CC0 |
| `border` | Felt border on the yurts | The family's own photo | |

The photographs were cut out and turned into one colour. The masks `rider` and `scene` stay under CC BY-SA 4.0, and the footer of the page names the authors.

## 9. Photos

`media/photos/*.jpg` are cut from the family's own pictures (originals: `media/raw/family/`, git-ignored). Still stand-ins: `guesthouse-house`, `guesthouse-room`, `guesthouse-yard`, `clay-house`. After changing a photo run `npm run media:photos`: `src/components/Picture.tsx` shows the ready AVIF files and the blurred preview, nothing is converted on the server.
