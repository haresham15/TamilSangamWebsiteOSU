// Run from repo root after both captures: node scripts/hero-qa/compare.mjs
import fs from "node:fs";
import sharp from "sharp";

const root = "tests/artifacts/qa/thirai";
const out = `${root}/comparisons`;
const heroes = ["home", "board", "about", "join", "events", "guide", "suggestions", "games"];
const checkpoints = [0, 10, 25, 40, 50, 60, 75, 90, 100];
const style = `<style>body{background:#17171a;color:#fff;font:16px system-ui;margin:2rem}
a{color:#ffd690}img{width:100%}video{width:49%}td,th{padding:.3em 1em;text-align:right}
th:first-child{text-align:left}button{font:inherit;padding:.6em 1em}</style>`;

function metrics(reports) {
  const keys = ["fps", "low1", "median", "p95", "p99", "cpuMs", "gpuMs", "scriptMs", "calls",
    "triangles", "textureMB", "textures", "geometries", "programs"];
  const rows = [...keys, "lcp", "cls", "firstDraw", "transferBytes", "offscreenFrames", "overflow"].map(key => {
    const [before, after] = reports.map(report => {
      if (!keys.includes(key)) return report[key];
      const values = report.runs.map(run => run[key]).filter(Number.isFinite).sort((a, b) => a - b);
      const i = Math.floor(values.length / 2);
      return values.length % 2 ? values[i] : (values[i - 1] + values[i]) / 2;
    });
    const delta = before && Number.isFinite(after) ? 100 * (after - before) / before : NaN;
    const format = value => Number.isFinite(value) ? +value.toFixed(4) : "—";
    return `<tr><th>${key}</th><td>${format(before)}</td><td>${format(after)}</td><td>${format(delta)}</td></tr>`;
  });
  return `<p>Median across ${reports[0].runs.length} baseline and ${reports[1].runs.length} enhanced runs.
    Times in ms. LCP through overflow come directly from each report.</p>
    <table><tr><th>Measure</th><th>Before</th><th>After</th><th>Change (%)</th></tr>${rows.join("")}</table>`;
}

async function framePair(inputs, dest) {
  const [{ width, height }, other] = await Promise.all(inputs.map(file => sharp(file).metadata()));
  if (other.width !== width || other.height !== height) throw Error(`Mismatched sizes for ${inputs.join(", ")}`);
  const pair = (images, w, h, file) => sharp({ create: { width: 2 * w, height: h, channels: 3, background: "black" } })
    .composite(images.map((input, i) => ({ input, left: i * w, top: 0 }))).png({ compressionLevel: 2 }).toFile(file);
  await pair(inputs, width, height, `${dest}.png`);
  const w = Math.floor(width / 4), h = Math.floor(height / 4);
  const crop = { left: Math.floor((width - w) / 2), top: Math.floor((height - h) / 2), width: w, height: h };
  const details = await Promise.all(inputs.map(file => sharp(file).extract(crop)
    .resize(2 * w, 2 * h, { kernel: "nearest" }).png().toBuffer()));
  await pair(details, 2 * w, 2 * h, `${dest}-detail.png`);
}

const index = [];
for (const hero of heroes) {
  const dir = `${out}/${hero}`;
  fs.mkdirSync(dir, { recursive: true });
  const sources = ["before", "after"].map(stage => `${stage}/${hero}/desktop-A-grade`);
  const paths = name => sources.map(source => `${root}/${source}/${name}`);
  const links = name => sources.map((source, i) => `<a href="../../${source}/${name}">${i ? "After" : "Before"}</a>`).join(" · ");
  const missing = [...checkpoints.map(p => `${p}.png`), "report.json", "scroll.webm"]
    .filter(name => !paths(name).every(file => fs.existsSync(file)));
  if (missing.length) {
    index.push(`${hero} missing pairs for ${missing.join(", ")}`);
    console.warn(index.at(-1));
    process.exitCode = 1;
  }
  const html = [`<!doctype html><meta charset="utf-8"><title>${hero} comparison</title>${style}
    <a href="../index.html">All heroes</a><h1>${hero} · desktop A · graded</h1>
    <p>Before on left, after on right. Open a pair for full resolution.</p>`];
  if (!missing.includes("report.json")) {
    html.push(metrics(paths("report.json").map(file => JSON.parse(fs.readFileSync(file, "utf8")))), links("report.json"));
  }
  html.push(`<p>All captured sizes, tiers, transitions and reverse frames · ${links("../")}</p>`);
  if (fs.existsSync(`${dir}/thirai.patch`)) html.push('<a href="thirai.patch" download>Route patch</a>');
  if (fs.existsSync(`${root}/after/${hero}/mobile-B-grade/report.json`)) {
    html.push(`<p><a href="../../after/${hero}/mobile-B-grade/report.json">Touch profile · 375×812</a></p>`);
  }
  const sizes = [375, 768, 1024, 1920].filter(w => fs.existsSync(`${root}/smoke/live-${hero}-${w}.png`));
  if (sizes.length) {
    html.push(`<p>Resize checks · ${sizes.map(w => `<a href="../../smoke/live-${hero}-${w}.png">${w}px</a>`).join(" · ")}</p>`);
  }
  const ungraded = ["before", "after"].map(stage => `ungraded/${stage}/${hero}/desktop-A-nograde`);
  if (ungraded.every(source => fs.existsSync(`${root}/${source}/report.json`))) {
    html.push(`<p>Ungraded · ${ungraded.map((source, i) =>
      `<a href="../../${source}/">${i ? "After" : "Before"}</a>`).join(" · ")}</p>`);
  }
  if (paths("0.png").every(file => fs.existsSync(file))) {
    const forward = fs.readdirSync(`${root}/${sources[0]}`).filter(name => /^\d+\.png$/.test(name))
      .sort((a, b) => parseInt(a) - parseInt(b));
    const frames = [...forward, ...forward.toReversed().map(name => "reverse-" + name)]
      .filter(name => paths(name).every(file => fs.existsSync(file)));
    html.push(`<h2>Matched scroll positions</h2><label>Scrub forward and back
      <input type="range" min="0" max="${frames.length - 1}" value="0" style="width:50%">
      <output>0%</output></label><div>${sources.map((source,i) =>
        `<img class="scrub" style="width:50%" src="../../${source}/0.png" alt="${i ? "After" : "Before"}">`).join("")}</div>
      <script>const stops=${JSON.stringify(frames)};
      document.querySelector('input').oninput=e=>{
        const file=stops[e.target.value];
        document.querySelector('output').value=file.replace('reverse-', 'Reverse ').replace('.png','%');
        document.querySelectorAll('.scrub').forEach(img=>img.src=new URL(file,img.src).href);
      };</script>`);
  }
  if (!missing.includes("scroll.webm")) {
    html.push(`<h2>Live recordings</h2><p>Startup and shader preparation times vary. Use the slider above to match progress.</p>`, ...sources.map(source => `<video muted controls preload="metadata" src="../../${source}/scroll.webm"></video>`),
      `<p><button id="replay">Replay together</button> <button id="pause">Pause both</button></p>
      <script>const videos=document.querySelectorAll('video');
      document.querySelector('#replay').onclick=()=>videos.forEach(v=>{v.currentTime=0;v.play()});
      document.querySelector('#pause').onclick=()=>videos.forEach(v=>v.pause());</script>`);
  }
  for (const p of checkpoints) {
    if (missing.includes(`${p}.png`)) continue;
    await framePair(paths(`${p}.png`), `${dir}/${p}`);
    html.push(`<h2>${p}%</h2>${links(`${p}.png`)}`);
    for (const name of [`${p}.png`, `${p}-detail.png`]) {
      const label = name.includes("detail") ? "2× center detail" : "Full frame";
      html.push(`<a href="${name}"><img loading="lazy" src="${name}" alt="${p}% ${label} before and after"></a>`);
    }
  }
  fs.writeFileSync(`${dir}/index.html`, html.join("\n"));
  index.push(`<a href="${hero}/index.html">${hero}</a>`);
}
fs.writeFileSync(`${out}/index.html`, `<!doctype html><meta charset="utf-8"><title>Thirai</title>${style}
  <h1>Thirai comparisons</h1>${index.map(line => `<p>${line}</p>`).join("")}`);
