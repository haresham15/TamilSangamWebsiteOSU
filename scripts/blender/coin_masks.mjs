// Rasterises the layers of public/coin-face.svg for events_coin.py.
//   node scripts/blender/coin_masks.mjs <out.png> <size>     R letters, G inscriptions, B script pattern
import sharp from "sharp";
import { readFileSync } from "node:fs";
const [out, size] = [process.argv[2], Number(process.argv[3])];
const svg = readFileSync("public/coin-face.svg", "utf8");
const after = (comment) => svg.slice(svg.indexOf(comment)).match(/<path d="([^"]+)"/g).map((p) => p.slice(9, -1));
const paths = {
  // The fifth path of each word is its front face; the first four are the painted extrusion.
  r: [after("Central Typography: TAMIL")[4], after("Central Typography: SANGAM")[4]],
  g: [after("Top Inscription")[0], after("Subtitle: THE OHIO")[0]],
};
const pattern = svg.match(/<pattern id="tamilScriptGold"[\s\S]*?<\/pattern>/)[0].replace(/(fill|stroke)="#[^"]*"/g, "").replace(/ (fill-)?opacity="[^"]*"/g, "").replace("<pattern ", '<pattern fill="#fff" ');
const layer = async (body) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="${size}" height="${size}"><defs>${pattern}</defs><rect width="500" height="500" fill="#000"/><g fill="#fff">${body}</g></svg>`))
    .extractChannel(0).raw().toBuffer();
const d = (list) => list.map((p) => `<path d="${p}"/>`).join("");
const [r, g, b] = await Promise.all([
  layer(d(paths.r)), layer(d(paths.g)),
  layer(`<g fill="#fff"><rect width="500" height="500" fill="url(#tamilScriptGold)"/></g>`),
]);
const rgb = Buffer.alloc(size * size * 3);
for (let i = 0; i < size * size; i++) { rgb[i * 3] = r[i]; rgb[i * 3 + 1] = g[i]; rgb[i * 3 + 2] = b[i]; }
await sharp(rgb, { raw: { width: size, height: size, channels: 3 } }).png().toFile(out);
