// Crops the portrait cards from the previous site down to the photo itself:
// finds the largest upright rectangle inside the tilted photo and drops the baked-in caption.
// Run: node tools/crop-portraits.mjs   (reads assets/people/*.png, writes assets/people/crop/*.png)
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "assets", "people");
const dst = join(src, "crop");
mkdirSync(dst, { recursive: true });

function decode(buf) {
  let p = 8, w, h, bitDepth, colorType, idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString("ascii", p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; if (data[12]) throw new Error("interlaced"); }
    if (type === "IDAT") idat.push(data);
    p += 12 + len;
  }
  if (bitDepth !== 8) throw new Error("bit depth " + bitDepth);
  const ch = { 2: 3, 6: 4, 0: 1, 4: 2 }[colorType];
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch, out = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? cur[i - ch] : 0, b = prev[i], c = i >= ch ? prev[i - ch] : 0;
      let v = line[i];
      if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
      else if (ft === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, i = x * ch;
      if (ch >= 3) { out[o] = cur[i]; out[o + 1] = cur[i + 1]; out[o + 2] = cur[i + 2]; out[o + 3] = ch === 4 ? cur[i + 3] : 255; }
      else { out[o] = out[o + 1] = out[o + 2] = cur[i]; out[o + 3] = ch === 2 ? cur[i + 1] : 255; }
    }
    [prev, cur] = [cur, prev];
  }
  return { w, h, px: out };
}

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function encode(w, h, px) {
  const raw = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3, i = (y * w + x) * 4; raw[o] = px[i]; raw[o + 1] = px[i + 1]; raw[o + 2] = px[i + 2]; }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

for (const file of readdirSync(src).filter((f) => /^\d+-.*\.png$/.test(f))) {
  const { w, h, px } = decode(readFileSync(join(src, file)));
  // The cards are transparent; the photo is an opaque tilted polygon, the caption thin opaque letters.
  const at = (x, y) => (y * w + x) * 4;
  const isPhoto = (x, y) => px[at(x, y) + 3] > 200;
  // Per row: outer edges of the photo. Caption rows are sparse (thin letters on the card),
  // so rows where photo pixels cover less than 55% of the span are ignored.
  const L = new Array(h).fill(w), R = new Array(h).fill(-1);
  for (let y = 0; y < h; y++) {
    let first = -1, last = -1, n = 0;
    for (let x = 0; x < w; x++) if (isPhoto(x, y)) { if (first < 0) first = x; last = x; n++; }
    if (first >= 0 && last - first > w * 0.35 && n / (last - first + 1) > 0.55) { L[y] = first; R[y] = last; }
  }
  // Largest upright rectangle (with a small inset) inside the per-row extents.
  let bestA = 0, rect = null;
  for (let y0 = 0; y0 < h; y0++) {
    let l = L[y0], r = R[y0];
    for (let y1 = y0; y1 < h; y1++) {
      l = Math.max(l, L[y1]); r = Math.min(r, R[y1]);
      if (r - l < w * 0.35) break;
      const a = (r - l) * (y1 - y0);
      if (a > bestA) { bestA = a; rect = [l, y0, r, y1]; }
    }
  }
  const inset = 3;
  const [x0, y0, x1, y1] = [rect[0] + inset, rect[1] + inset, rect[2] - inset, rect[3] - inset];
  const cw = x1 - x0, chh = y1 - y0, out = Buffer.alloc(cw * chh * 4);
  for (let y = 0; y < chh; y++) px.copy(out, y * cw * 4, at(x0, y0 + y), at(x0, y0 + y) + cw * 4);
  writeFileSync(join(dst, file), encode(cw, chh, out));
  console.log(file, `${w}x${h} -> ${cw}x${chh} at ${x0},${y0}`);
}
