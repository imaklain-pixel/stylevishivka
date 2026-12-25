// Aggressive photo compression pass: aim for at least 50% size reduction where practical.
// Keep original dimensions, file names, formats, and transparency. Never touch the main branch.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = "assets/images";
const supported = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const files = [];

async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (supported.has(path.extname(entry.name).toLowerCase())) files.push(full);
  }
}

await walk(root);
let beforeTotal = 0;
let afterTotal = 0;
let optimized = 0;
let unchanged = 0;
let targetReached = 0;

for (const file of files) {
  const original = await fs.readFile(file);
  beforeTotal += original.length;
  const ext = path.extname(file).toLowerCase();
  let best = original;

  if (ext === ".jpg" || ext === ".jpeg") {
    for (const quality of [75, 65, 55, 45]) {
      const candidate = await sharp(original, { failOn: "error" })
        .jpeg({ quality, mozjpeg: true, progressive: true, chromaSubsampling: "4:2:0" })
        .toBuffer();
      if (candidate.length < best.length) best = candidate;
      if (candidate.length <= original.length * 0.5) break;
    }
  } else if (ext === ".webp") {
    for (const quality of [70, 60, 50, 40]) {
      const candidate = await sharp(original, { failOn: "error" })
        .webp({ quality, effort: 6, smartSubsample: true })
        .toBuffer();
      if (candidate.length < best.length) best = candidate;
      if (candidate.length <= original.length * 0.5) break;
    }
  } else {
    // PNG is kept lossless to protect transparency, logos, and fine embroidery detail.
    best = await sharp(original, { failOn: "error" })
      .png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
      .toBuffer();
  }

  if (best.length < original.length) {
    await fs.writeFile(file, best);
    afterTotal += best.length;
    optimized++;
    if (best.length <= original.length * 0.5) targetReached++;
    console.log(`OPTIMIZED ${file}: ${original.length} -> ${best.length} bytes (${(100 * (1 - best.length / original.length)).toFixed(1)}% smaller)`);
  } else {
    afterTotal += original.length;
    unchanged++;
    console.log(`UNCHANGED ${file}: no smaller safe output`);
  }
}

const saved = beforeTotal - afterTotal;
const percent = beforeTotal ? (saved / beforeTotal) * 100 : 0;
console.log(JSON.stringify({
  files: files.length,
  optimized,
  unchanged,
  filesAtLeast50PercentSmaller: targetReached,
  beforeBytes: beforeTotal,
  afterBytes: afterTotal,
  savedBytes: saved,
  savedPercent: Number(percent.toFixed(2))
}, null, 2));
