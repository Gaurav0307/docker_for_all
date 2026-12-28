/**
 * Zero-dependency PNG icon generator for Docker for All PWA.
 * Renders crisp anti-aliased icons (192x192, 512x512, maskable-512.png, apple-touch-icon.png)
 * using only Node.js built-in `fs`, `path`, and `zlib`.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// CRC32 table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function clamp(v, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function sdRoundedRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function blend(dst, r, g, b, a) {
  const srcA = clamp(a);
  const invA = 1 - srcA;
  dst[0] = r * srcA + dst[0] * invA;
  dst[1] = g * srcA + dst[1] * invA;
  dst[2] = b * srcA + dst[2] * invA;
  dst[3] = 255 * clamp(srcA + (dst[3] / 255) * invA);
}

function renderIcon(size, { maskable = false } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const aa = 1.5 / size;
  const scale = maskable ? 0.78 : 1.0;

  // Container blocks in normalized 512x512 space
  const blocks = [
    // Row 1
    { x: 258, y: 150, w: 52, h: 44, c: [125, 211, 252] },
    // Row 2
    { x: 142, y: 202, w: 52, h: 44, c: [56, 189, 248] },
    { x: 200, y: 202, w: 52, h: 44, c: [125, 211, 252] },
    { x: 258, y: 202, w: 52, h: 44, c: [56, 189, 248] },
    // Row 3
    { x: 142, y: 254, w: 52, h: 44, c: [186, 230, 253] },
    { x: 200, y: 254, w: 52, h: 44, c: [56, 189, 248] },
    { x: 258, y: 254, w: 52, h: 44, c: [125, 211, 252] },
    { x: 316, y: 254, w: 52, h: 44, c: [56, 189, 248] },
  ];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized [0..1]
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;

      // Background diagonal gradient: #0284c7 -> #0369a1 -> #0f172a
      const t = clamp(u * 0.55 + v * 0.45);
      let br, bg, bb;
      if (t < 0.55) {
        const k = t / 0.55;
        br = lerp(2, 3, k);
        bg = lerp(132, 105, k);
        bb = lerp(199, 161, k);
      } else {
        const k = (t - 0.55) / 0.45;
        br = lerp(3, 15, k);
        bg = lerp(105, 23, k);
        bb = lerp(161, 42, k);
      }

      const px = [br, bg, bb, 255];

      // Rounded square clip for standard icon
      if (!maskable) {
        const dBg = sdRoundedRect(u, v, 0.5, 0.5, 0.5, 0.5, 112 / 512);
        const mask = clamp(0.5 - dBg / aa);
        px[3] = Math.round(mask * 255);
      }

      // Soft radial highlight glows
      const g1 = Math.max(0, 1 - Math.hypot(u - 0.74, v - 0.24) / 0.36);
      blend(px, 56, 189, 248, g1 * g1 * 0.22);
      const g2 = Math.max(0, 1 - Math.hypot(u - 0.22, v - 0.78) / 0.34);
      blend(px, 14, 165, 233, g2 * g2 * 0.16);

      // Transform into centered 512x512 icon space
      const sx = ((u - 0.5) / scale + 0.5) * 512;
      const sy = ((v - 0.5) / scale + 0.5) * 512;
      const saa = aa * 512 / scale;

      // Draw stacked containers
      for (const b of blocks) {
        const d = sdRoundedRect(sx, sy, b.x, b.y, b.w / 2, b.h / 2, 8);
        const a = clamp(0.5 - d / saa);
        if (a > 0) {
          const grad = clamp((sy - (b.y - b.h / 2)) / b.h);
          blend(px, b.c[0] - grad * 14, b.c[1] - grad * 18, b.c[2] - grad * 8, a);
          // Subtle container vertical ribs
          const rib1 = Math.abs(sx - (b.x - 10)) < 1.8 && Math.abs(sy - b.y) < 10;
          const rib2 = Math.abs(sx - (b.x + 10)) < 1.8 && Math.abs(sy - b.y) < 10;
          if (rib1 || rib2) {
            blend(px, 3, 105, 161, 0.28 * a);
          }
        }
      }

      // Stylized whale hull (smooth capsule-ellipse + flat deck + curved belly)
      const hullCx = 236;
      const hullCy = 286;
      const ex = (sx - hullCx) / 146;
      const ey = (sy - hullCy) / 118;
      let dWhale = (Math.hypot(ex, ey) - 1) * 118;
      // Flat top deck at y = 284
      dWhale = Math.max(dWhale, 284 - sy);
      // Slight rounded left nose
      const dHull = dWhale;

      // Whale tail fin on right
      const tx = sx - 384;
      const ty = sy - 270;
      const dTailStem = sdRoundedRect(sx, sy, 376, 288, 22, 16, 12);
      const dTailLobe1 = Math.hypot((tx - 18) / 22, (ty + 22) / 28) * 24 - 24;
      const dTailLobe2 = Math.hypot((tx - 34) / 26, (ty - 20) / 16) * 20 - 20;
      const dAllWhale = Math.min(dHull, dTailStem, dTailLobe1, dTailLobe2);
      const aWhale = clamp(0.5 - dAllWhale / saa);
      if (aWhale > 0) {
        const wg = clamp((sy - 280) / 125);
        blend(px, lerp(255, 224, wg), lerp(255, 242, wg), lerp(255, 254, wg), aWhale);
      }

      // Whale eye
      const dEye = Math.hypot(sx - 152, sy - 322) - 10;
      const aEye = clamp(0.5 - dEye / saa);
      if (aEye > 0) blend(px, 15, 23, 42, aEye);
      const dGlint = Math.hypot(sx - 155, sy - 319) - 3.2;
      const aGlint = clamp(0.5 - dGlint / saa);
      if (aGlint > 0) blend(px, 255, 255, 255, aGlint);

      // Gentle smile line
      const smileY = 352 + Math.sin(clamp((sx - 126) / 92) * Math.PI) * 14;
      if (sx >= 126 && sx <= 218) {
        const dSmile = Math.abs(sy - smileY) - 3.5;
        const aSmile = clamp(0.5 - dSmile / saa);
        if (aSmile > 0) blend(px, 3, 105, 161, 0.5 * aSmile);
      }

      // Wave ribbon beneath whale
      const waveY = 424 + Math.sin((sx - 68) * 0.032) * 8;
      if (sx >= 68 && sx <= 444) {
        const fade = clamp(Math.min((sx - 68) / 28, (444 - sx) / 28));
        const dWave = Math.abs(sy - waveY) - 5.5;
        const aWave = clamp(0.5 - dWave / saa) * fade * 0.72;
        if (aWave > 0) blend(px, 56, 189, 248, aWave);
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round(clamp(px[0], 0, 255));
      rgba[idx + 1] = Math.round(clamp(px[1], 0, 255));
      rgba[idx + 2] = Math.round(clamp(px[2], 0, 255));
      rgba[idx + 3] = Math.round(clamp(px[3], 0, 255));
    }
  }
  return encodePNG(size, size, rgba);
}

const outDir = path.join(__dirname, '..', 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const targets = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'maskable-512.png', size: 512, maskable: true },
  { file: 'apple-touch-icon.png', size: 180, maskable: true },
];

for (const t of targets) {
  const buf = renderIcon(t.size, { maskable: t.maskable });
  fs.writeFileSync(path.join(outDir, t.file), buf);
  console.log(`Generated ${t.file} (${buf.length} bytes)`);
}
