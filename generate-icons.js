// generate-icons.js
// Generates valid PNG icon files without external dependencies using Node.js zlib
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function createPng(size, drawPixelFn) {
  const width = size;
  const height = size;

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth: 8
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // Raw pixel data: each row starts with filter byte 0
  const rowSize = 1 + width * 4;
  const rawData = Buffer.alloc(height * rowSize);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const [r, g, b, a] = drawPixelFn(x, y, size);
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressedData = zlib.deflateSync(rawData);

  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressedData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([pngSignature, ihdrChunk, idatChunk, iendChunk]);
}

// Draw a modern, vibrant SEO search icon (Emerald & Blue gradient shield/lens with checkmark or magnifying glass)
function drawSeoIcon(x, y, size) {
  const normX = x / size;
  const normY = y / size;

  // Rounded rectangle background (shield-like badge)
  const radius = 0.22;
  const border = 0.04;
  
  // Center coordinates
  const cx = 0.5;
  const cy = 0.5;
  
  // Distance from center
  const dx = Math.abs(normX - cx);
  const dy = Math.abs(normY - cy);
  
  // Distance inside rounded box [0.06 to 0.94]
  const boxW = 0.44;
  const boxH = 0.44;
  const cornerX = Math.max(0, dx - (boxW - radius));
  const cornerY = Math.max(0, dy - (boxH - radius));
  const distFromCorner = Math.hypot(cornerX, cornerY);

  if (distFromCorner > radius) {
    return [0, 0, 0, 0]; // Transparent outside
  }

  // Smooth anti-aliasing edge
  const edgeDist = radius - distFromCorner;
  const alphaEdge = Math.min(1, Math.max(0, edgeDist * size * 1.5));

  // Vibrant gradient from Emerald Green (#10B981) to Electric Indigo/Cyan (#06B6D4 / #3B82F6)
  const t = (normX + normY) / 2;
  let bgR = Math.round(16 * (1 - t) + 14 * t);
  let bgG = Math.round(185 * (1 - t) + 165 * t);
  let bgB = Math.round(129 * (1 - t) + 233 * t);

  // Inner Lens (Magnifying glass)
  const lensCenterX = 0.44;
  const lensCenterY = 0.44;
  const lensRadius = 0.24;
  const lensDist = Math.hypot(normX - lensCenterX, normY - lensCenterY);

  // Lens Rim
  const rimThickness = 0.055;
  if (Math.abs(lensDist - lensRadius) < rimThickness) {
    // White rim
    return [255, 255, 255, Math.round(255 * alphaEdge)];
  }

  // Lens Handle
  // Line from (0.61, 0.61) to (0.80, 0.80)
  const hx = normX - 0.60;
  const hy = normY - 0.60;
  // Project onto 45 deg line (u = (hx + hy)/sqrt(2), v = (-hx + hy)/sqrt(2))
  const u = (hx + hy) / 1.414;
  const v = (-hx + hy) / 1.414;
  if (u >= 0 && u <= 0.24 && Math.abs(v) <= 0.045) {
    // Rounded handle cap
    return [255, 255, 255, Math.round(255 * alphaEdge)];
  }

  // Small checkmark inside lens to signify "SEO Audit Pass"
  // First segment: from (0.35, 0.45) to (0.42, 0.52)
  // Second segment: from (0.42, 0.52) to (0.55, 0.36)
  function distToSegment(px, py, x1, y1, x2, y2) {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let tt = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    tt = Math.max(0, Math.min(1, tt));
    return Math.hypot(px - (x1 + tt * (x2 - x1)), py - (y1 + tt * (y2 - y1)));
  }

  const dCheck1 = distToSegment(normX, normY, 0.34, 0.44, 0.42, 0.52);
  const dCheck2 = distToSegment(normX, normY, 0.42, 0.52, 0.54, 0.36);
  const minCheck = Math.min(dCheck1, dCheck2);

  if (minCheck < 0.035) {
    return [255, 255, 255, Math.round(255 * alphaEdge)];
  }

  // Soft inner lens gloss / gradient
  if (lensDist < lensRadius) {
    bgR = Math.min(255, bgR + 30);
    bgG = Math.min(255, bgG + 30);
    bgB = Math.min(255, bgB + 40);
  }

  return [bgR, bgG, bgB, Math.round(255 * alphaEdge)];
}

const sizes = [16, 32, 48, 128];
const iconsDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

sizes.forEach(size => {
  const pngBuf = createPng(size, drawSeoIcon);
  const outPath = path.join(iconsDir, `icon-${size}.png`);
  fs.writeFileSync(outPath, pngBuf);
  console.log(`Generated ${outPath} (${pngBuf.length} bytes)`);
});
