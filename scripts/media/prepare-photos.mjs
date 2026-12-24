/** Photos in media/photos/<name>.jpg -> public/media/images/<name>.webp */
import { mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const root = fileURLToPath(new URL("../../", import.meta.url));
const input = path.join(root, "media/photos");
const output = path.join(root, "public/media/images");
await mkdir(output, { recursive: true });

for (const file of (await readdir(input)).filter((name) => /\.(jpe?g|png)$/i.test(name))) {
  const name = path.parse(file).name;
  const image = sharp(path.join(input, file)).rotate();
  const { width = 1, height = 1 } = await image.metadata();
  const ratio = width / height;
  const size = file.startsWith("guesthouse-house") ? { width: 1920, height: 1080 } : ratio < 1 ? { width: 900, height: 1200 } : ratio > 1.6 ? { width: 1344, height: 756 } : { width: 1200, height: 900 };
  const info = await image.resize({ ...size, fit: "cover" }).webp({ quality: 78 }).toFile(path.join(output, `${name}.webp`));
  console.log(`${name}.webp  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
}
