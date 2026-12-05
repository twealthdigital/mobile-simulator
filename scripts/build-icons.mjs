import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const BUILD_DIR = path.resolve(process.cwd(), 'build');
fs.mkdirSync(BUILD_DIR, { recursive: true });

// CRC32 table for PNG encoding
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function renderIconRGBA(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x - cx) / (size * 0.45);
      const ny = (y - cy) / (size * 0.45);

      // Squircle background distance
      const squircle = Math.pow(Math.abs(nx), 4.2) + Math.pow(Math.abs(ny), 4.2);
      if (squircle > 1.0) {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
        continue;
      }

      // Base obsidian backdrop with subtle vertical sheen
      const t = y / size;
      let r = Math.round(14 + (1 - t) * 16);
      let g = Math.round(16 + (1 - t) * 18);
      let b = Math.round(22 + (1 - t) * 24);
      const a = 255;

      // Outer squircle titanium rim
      if (squircle > 0.88) {
        r = 128;
        g = 126;
        b = 122;
      }

      // Centered brushed-titanium iPhone silhouette
      const px = Math.abs(x - cx) / (size * 0.21);
      const py = Math.abs(y - cy) / (size * 0.34);
      const phoneDist = Math.pow(px, 6) + Math.pow(py, 6);

      if (phoneDist <= 1.0) {
        if (phoneDist > 0.72) {
          // Titanium bezel highlight
          const shine = Math.round(145 + (1 - x / size) * 60);
          r = shine;
          g = shine - 2;
          b = shine - 6;
        } else {
          // Deep OLED screen with sky-blue Liquid Glass glow
          const glow = Math.max(0, 1 - Math.hypot((x - cx) / (size * 0.22), (y - cy * 0.92) / (size * 0.28)));
          r = Math.round(12 + glow * 42);
          g = Math.round(18 + glow * 130);
          b = Math.round(28 + glow * 205);

          // Dynamic Island pill at top of phone screen
          const islandW = size * 0.085;
          const islandH = size * 0.022;
          const islandCy = cy - size * 0.23;
          if (Math.abs(x - cx) <= islandW && Math.abs(y - islandCy) <= islandH) {
            r = 4;
            g = 4;
            b = 6;
          }
        }
      }

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = a;
    }
  }
  return rgba;
}

function encodePNG(size, rgba) {
  const rawRows = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    rawRows[rowStart] = 0; // filter None
    rgba.copy(rawRows, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(rawRows, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function buildMultiResICO(sizes) {
  const images = sizes.map((sz) => ({
    size: sz,
    png: encodePNG(sz, renderIconRGBA(sz)),
  }));

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(images.length, 4);

  const dirEntries = [];
  let offset = 6 + images.length * 16;

  for (const img of images) {
    const entry = Buffer.alloc(16);
    entry[0] = img.size >= 256 ? 0 : img.size;
    entry[1] = img.size >= 256 ? 0 : img.size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(img.png.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += img.png.length;
  }

  return Buffer.concat([header, ...dirEntries, ...images.map((i) => i.png)]);
}

const png256 = encodePNG(256, renderIconRGBA(256));
fs.writeFileSync(path.join(BUILD_DIR, 'icon.png'), png256);

const icoBuffer = buildMultiResICO([16, 32, 48, 64, 128, 256]);
fs.writeFileSync(path.join(BUILD_DIR, 'icon.ico'), icoBuffer);

console.log('Generated build/icon.png and build/icon.ico successfully.');
