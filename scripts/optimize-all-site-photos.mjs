// Batch optimization: retain original dimensions and file formats.
// This script runs from the dedicated assets/optimization branch, never from main.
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

for (const file of files) {
  const original = await fs.readFile(file);
  beforeTotal += original.length;
  const ext = path.extname(file).toLowerCase();
  let pipeline = sharp(original, { failOn: "error" }).keepMetadata();

  if (ext === ".jpg" || ext === ".jpeg") {
    pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true, progressive: true, chromaSubsampling: "4:4:4" });
  } else if (ext === ".webp") {
    pipeline = pipeline.webp({ quality: 80, effort: 6, smartSubsample: true });
  } else {
    pipeline = pipeline.png({ compressionLevel: 9, adaptiveFiltering: true, palette: false });
  }

  const result = await pipeline.toBuffer();
  if (result.length < original.length) {
    await fs.writeFile(file, result);
    afterTotal += result.length;
    optimized++;
    console.log(`OPTIMIZED ${file}: ${original.length} -> ${result.length} bytes`);
  } else {
    afterTotal += original.length;
    unchanged++;
    console.log(`UNCHANGED ${file}: no safe size reduction`);
  }
}

const saved = beforeTotal - afterTotal;
const percent = beforeTotal ? (saved / beforeTotal) * 100 : 0;
console.log(JSON.stringify({
  files: files.length,
  optimized,
  unchanged,
  beforeBytes: beforeTotal,
  afterBytes: afterTotal,
  savedBytes: saved,
  savedPercent: Number(percent.toFixed(2))
}, null, 2));
