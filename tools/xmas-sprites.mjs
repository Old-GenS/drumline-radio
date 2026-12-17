// Turns Krea images of single objects on a black background into the holiday scene's sprites:
// the black is keyed out to transparency, the object is cropped, scaled down and saved as a PNG.
//   node tools/xmas-sprites.mjs <source.png> <out.png> [max side px, default 128] [lo] [hi]
// lo and hi (default 8 and 48) are how far above the background's level alpha starts and is full:
// raise them to drop a soft dark halo.
// Sources are 8-bit RGB or RGBA PNGs, as Krea returns them. Node only, no image libraries.
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';

const [source, out, sideArg, loArg, hiArg] = process.argv.slice(2);
if (!source || !out) {
  console.error('usage: node tools/xmas-sprites.mjs <source.png> <out.png> [max side]');
  process.exit(1);
}
const maxSide = Number(sideArg ?? 128);

const { width, height, rgba } = decode(readFileSync(source));

// The background level: the brightest channel along the border, taken at the 90th percentile.
const border = [];
for (let x = 0; x < width; x += 4) border.push(level(x, 0), level(x, height - 1));
for (let y = 0; y < height; y += 4) border.push(level(0, y), level(width - 1, y));
border.sort((a, b) => a - b);
const bg = border[Math.floor(border.length * 0.9)];
const lo = bg + Number(loArg ?? 8);
const hi = bg + Number(hiArg ?? 48);

// Key: alpha rises from lo to hi on the brightest channel; colour is un-mixed from the black.
const keyed = new Float32Array(width * height * 4);
// Alpha summed per row and per column, for a crop that ignores stray specks.
const rows = new Float32Array(height);
const cols = new Float32Array(width);
for (let y = 0; y < height; y += 1) {
  for (let x = 0; x < width; x += 1) {
    const i = (y * width + x) * 4;
    const alpha = Math.min(1, Math.max(0, (level(x, y) - lo) / (hi - lo)));
    for (let c = 0; c < 3; c += 1) keyed[i + c] = alpha > 0 ? Math.min(255, rgba[i + c] / Math.max(alpha, 0.35)) * alpha : 0;
    keyed[i + 3] = alpha;
    rows[y] += alpha;
    cols[x] += alpha;
  }
}
// The crop keeps the rows and columns that hold at least 2% of the busiest one's alpha.
const span = (sums) => {
  const peak = Math.max(...sums);
  let first = sums.findIndex((v) => v >= peak * 0.02);
  let last = sums.length - 1;
  while (last > 0 && sums[last] < peak * 0.02) last -= 1;
  return [first, last];
};
let [minX, maxX] = span(cols);
let [minY, maxY] = span(rows);
if (minX < 0 || Math.max(...cols) === 0) {
  console.error('nothing found above the background');
  process.exit(1);
}
const pad = 6;
minX = Math.max(0, minX - pad);
minY = Math.max(0, minY - pad);
maxX = Math.min(width - 1, maxX + pad);
maxY = Math.min(height - 1, maxY + pad);
const cropW = maxX - minX + 1;
const cropH = maxY - minY + 1;
const scale = Math.min(1, maxSide / Math.max(cropW, cropH));
const outW = Math.max(1, Math.round(cropW * scale));
const outH = Math.max(1, Math.round(cropH * scale));

// Box-filter down from the premultiplied crop, then un-premultiply.
const result = Buffer.alloc(outW * outH * 4);
for (let oy = 0; oy < outH; oy += 1) {
  for (let ox = 0; ox < outW; ox += 1) {
    const x0 = minX + Math.floor((ox * cropW) / outW);
    const x1 = minX + Math.max(Math.floor(((ox + 1) * cropW) / outW), x0 - minX + 1);
    const y0 = minY + Math.floor((oy * cropH) / outH);
    const y1 = minY + Math.max(Math.floor(((oy + 1) * cropH) / outH), y0 - minY + 1);
    const sum = [0, 0, 0, 0];
    let n = 0;
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const i = (y * width + x) * 4;
        for (let c = 0; c < 4; c += 1) sum[c] += keyed[i + c];
        n += 1;
      }
    }
    const a = sum[3] / n;
    const o = (oy * outW + ox) * 4;
    for (let c = 0; c < 3; c += 1) result[o + c] = a > 0 ? Math.round(Math.min(255, sum[c] / n / a)) : 0;
    result[o + 3] = Math.round(a * 255);
  }
}
writeFileSync(out, encode(outW, outH, result));
console.log(`${out}: ${outW}x${outH}, background level ${bg}`);

function level(x, y) {
  const i = (y * width + x) * 4;
  return Math.max(rgba[i], rgba[i + 1], rgba[i + 2]);
}

function decode(buffer) {
  let at = 8;
  let w = 0;
  let h = 0;
  let type = 0;
  const data = [];
  while (at < buffer.length) {
    const length = buffer.readUInt32BE(at);
    const kind = buffer.toString('ascii', at + 4, at + 8);
    const body = buffer.subarray(at + 8, at + 8 + length);
    if (kind === 'IHDR') {
      w = body.readUInt32BE(0);
      h = body.readUInt32BE(4);
      if (body[8] !== 8 || body[12] !== 0) throw new Error('only 8-bit, non-interlaced PNGs');
      type = body[9];
    } else if (kind === 'IDAT') data.push(body);
    at += 12 + length;
  }
  const channels = type === 2 ? 3 : type === 6 ? 4 : 0;
  if (!channels) throw new Error('only RGB or RGBA PNGs');
  const raw = inflateSync(Buffer.concat(data));
  const stride = w * channels;
  const pixels = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y += 1) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x += 1) {
      const left = x >= channels ? pixels[y * stride + x - channels] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const corner = y > 0 && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0;
      let value = line[x];
      if (filter === 1) value += left;
      else if (filter === 2) value += up;
      else if (filter === 3) value += (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - corner;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - corner);
        value += pa <= pb && pa <= pc ? left : pb <= pc ? up : corner;
      }
      pixels[y * stride + x] = value & 255;
    }
  }
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i += 1) {
    out[i * 4] = pixels[i * channels];
    out[i * 4 + 1] = pixels[i * channels + 1];
    out[i * 4 + 2] = pixels[i * channels + 2];
    out[i * 4 + 3] = channels === 4 ? pixels[i * channels + 3] : 255;
  }
  return { width: w, height: h, rgba: out };
}

function encode(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y += 1) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(w, 0);
  header.writeUInt32BE(h, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function chunk(kind, body) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(body.length);
  const tagged = Buffer.concat([Buffer.from(kind, 'ascii'), body]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(tagged));
  return Buffer.concat([length, tagged, crc]);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let k = 0; k < 8; k += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
