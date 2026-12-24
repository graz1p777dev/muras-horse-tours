/**
 * Photos in media/photos/<name>.jpg -> public/media/images/:
 *   <name>-<width>.avif  what the page shows, in the sizes of WIDTHS up to the full one
 *   <name>.webp          full size, for link previews and browsers without AVIF
 * and src/data/photo-previews.json, the tiny pictures that stand in while a photo loads.
 */
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

/** The same list is in src/components/Picture.tsx. */
const WIDTHS = [480, 800];

const root = fileURLToPath(new URL("../../", import.meta.url));
const input = path.join(root, "media/photos");
const output = path.join(root, "public/media/images");
await mkdir(output, { recursive: true });

const previews = {};
for (const file of (await readdir(input)).filter((name) => /\.(jpe?g|png)$/i.test(name)).sort()) {
  const name = path.parse(file).name;
  const source = sharp(path.join(input, file)).rotate();
  const { width = 1, height = 1 } = await source.metadata();
  const ratio = width / height;
  const size = file.startsWith("guesthouse-house") ? { width: 1920, height: 1080 } : ratio < 1 ? { width: 900, height: 1200 } : ratio > 1.6 ? { width: 1344, height: 756 } : { width: 1200, height: 900 };
  const full = await source.resize({ ...size, fit: "cover" }).png().toBuffer();
  await sharp(full).webp({ quality: 78 }).toFile(path.join(output, `${name}.webp`));
  const sizes = await Promise.all(
    [...WIDTHS, size.width].map(async (w) => {
      const info = await sharp(full).resize(w).avif({ quality: 48, effort: 6 }).toFile(path.join(output, `${name}-${w}.avif`));
      return `${w}: ${Math.round(info.size / 1024)} KB`;
    }),
  );
  const tiny = await sharp(full).resize(20).webp({ quality: 40 }).toBuffer();
  previews[name] = `data:image/webp;base64,${tiny.toString("base64")}`;
  console.log(name, sizes.join(", "));
}
await writeFile(path.join(root, "src/data/photo-previews.json"), `${JSON.stringify(previews, null, 2)}\n`);
