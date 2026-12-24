// Contact sheet of upgrade.mjs stills: one row per hero, desktop 0/50/100% then mobile 0/50/100%.
//   node scripts/hero-qa/sheet.mjs <out.jpg> <label>/<hero> [<label>/<hero> ...]
import sharp from "sharp";
import { existsSync } from "node:fs";
const [out, ...rows] = process.argv.slice(2);
const H = 420;
const tiles = [];
let width = 0;
for (const [y, row] of rows.entries()) {
  let x = 0;
  for (const view of ["desktop", "mobile"]) for (const p of (process.env.STOPS || "0,50,100").split(",")) {
    const file = `tests/artifacts/qa/hero-upgrade/${row}-${view}-${p}.jpg`;
    if (!existsSync(file)) continue;
    const { data, info } = await sharp(file).resize({ height: H }).toBuffer({ resolveWithObject: true });
    tiles.push({ input: data, left: x, top: y * H });
    x += info.width;
  }
  width = Math.max(width, x);
}
await sharp({ create: { width, height: H * rows.length, channels: 3, background: "#000" } }).composite(tiles).jpeg({ quality: 86 }).toFile(out);
