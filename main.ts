// Melody in Frame: Show Your SYMPHONY Prelude Notes
// main.ts — Node 22, stdlib only, no network.
// Draws the entrant's personal eight-note melody as a framed staff image
// and writes it to /output/entry.png (PNG, 1024x1024, <= 1 MiB).
// Melody No 419 (Prelude Pass), notes: A5, C4, A4, D4, D4, G5, A4, E4.

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------------------
// PNG encoding (CRC32 + chunk assembly + zlib deflate)
// ---------------------------------------------------------------------------

const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePng(rgba: Buffer, width: number, height: number): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0; // filter: none
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---------------------------------------------------------------------------
// Framebuffer + drawing primitives
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

const NAVY_TOP: RGB = [9, 15, 38];
const NAVY_BOTTOM: RGB = [17, 27, 60];
const GOLD: RGB = [227, 179, 65];
const GOLD_DIM: RGB = [168, 132, 52];
const IVORY: RGB = [237, 230, 214];
const STAFF: RGB = [201, 179, 126];
const PILL_BG: RGB = [21, 32, 68];

const px = Buffer.alloc(W * H * 4, 255);

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
  px[i + 3] = 255;
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c);
  }
}

function hline(x0: number, x1: number, y: number, thick: number, c: RGB): void {
  fillRect(x0, y - Math.floor(thick / 2), x1 - x0, thick, c);
}

function vline(x: number, y0: number, y1: number, thick: number, c: RGB): void {
  fillRect(x - Math.floor(thick / 2), y0, thick, y1 - y0, c);
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let dy = -ry; dy <= ry; dy++) {
    const dx = Math.floor(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
    for (let xx = cx - dx; xx <= cx + dx; xx++) setPx(xx, cy + dy, c);
  }
}

function fillTriangle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, c: RGB): void {
  const minY = Math.min(ay, by, cy);
  const maxY = Math.max(ay, by, cy);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: Array<[number, number, number, number]> = [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]];
    for (const [x0, y0, x1, y1] of edges) {
      if ((y0 <= y && y < y1) || (y1 <= y && y < y0)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    if (xs.length >= 2) {
      const lo = Math.floor(Math.min(xs[0], xs[1]));
      const hi = Math.ceil(Math.max(xs[0], xs[1]));
      for (let x = lo; x <= hi; x++) setPx(x, y, c);
    }
  }
}

// ---------------------------------------------------------------------------
// 5x7 bitmap font (A-Z, 0-9, space, '-', '.')
// ---------------------------------------------------------------------------

const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT[' '];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === '1') fillRect(cx + col * scale, y + r * scale, scale, scale, c);
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

// ---------------------------------------------------------------------------
// Composition
// ---------------------------------------------------------------------------

function paintBackground(): void {
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1);
    const r = Math.round(NAVY_TOP[0] + (NAVY_BOTTOM[0] - NAVY_TOP[0]) * t);
    const g = Math.round(NAVY_TOP[1] + (NAVY_BOTTOM[1] - NAVY_TOP[1]) * t);
    const b = Math.round(NAVY_TOP[2] + (NAVY_BOTTOM[2] - NAVY_TOP[2]) * t);
    for (let x = 0; x < W; x++) setPx(x, y, [r, g, b]);
  }
  // Gold frame: outer 2px at inset 24, inner hairline at inset 34.
  hline(24, W - 24, 24, 2, GOLD);
  hline(24, W - 24, H - 26, 2, GOLD);
  vline(24, 24, H - 24, 2, GOLD);
  vline(W - 26, 24, H - 24, 2, GOLD);
  hline(34, W - 34, 34, 1, GOLD_DIM);
  hline(34, W - 34, H - 35, 1, GOLD_DIM);
  vline(34, 34, H - 34, 1, GOLD_DIM);
  vline(W - 35, 34, H - 34, 1, GOLD_DIM);
}

function paintHeader(): void {
  drawTextCentered('SYMPHONY PRELUDE', W / 2, 78, 5, GOLD);
  hline(362, 662, 140, 2, GOLD_DIM);
  drawTextCentered('YOUR MELODY', W / 2, 158, 3, IVORY);
  // Melody No pill: 332..692 x 212..312
  fillRect(332, 212, 360, 100, PILL_BG);
  hline(332, 692, 212, 2, GOLD);
  hline(332, 692, 310, 2, GOLD);
  vline(332, 212, 312, 2, GOLD);
  vline(690, 212, 312, 2, GOLD);
  drawTextCentered('MELODY NO', W / 2, 226, 2, IVORY);
  drawTextCentered('419', W / 2, 250, 7, GOLD);
  // Divider with a small diamond between header and staff.
  hline(392, 632, 385, 1, GOLD_DIM);
  fillTriangle(512, 376, 521, 385, 512, 394, GOLD);
  fillTriangle(512, 376, 503, 385, 512, 394, GOLD);
}

// Treble staff: line spacing 28px; bottom line E4 at y=612, top line F5 at y=500.
// Each diatonic step = 14px. Note y = 612 - step*14, step counted above E4.
const STAFF_X0 = 110;
const STAFF_X1 = 914;
const LINE_Y = [500, 528, 556, 584, 612]; // F5, D5, B4, G4, E4 (top to bottom)
const STEP_Y = (step: number): number => 612 - step * 14;

interface Note {
  name: string;
  step: number; // diatonic steps above E4
  eighth: boolean;
}

const NOTES: Note[] = [
  { name: 'A5', step: 10, eighth: false },
  { name: 'C4', step: -2, eighth: false },
  { name: 'A4', step: 3, eighth: true },
  { name: 'D4', step: -1, eighth: true },
  { name: 'D4', step: -1, eighth: false },
  { name: 'G5', step: 9, eighth: true },
  { name: 'A4', step: 3, eighth: true },
  { name: 'E4', step: 0, eighth: false },
];

function paintStaff(): void {
  for (const y of LINE_Y) hline(STAFF_X0, STAFF_X1, y, 2, STAFF);
  // Final double bar at the right end.
  vline(908, 500, 612, 2, STAFF);
  fillRect(912, 500, 5, 112, STAFF);
  // Decorative eighth note at the staff start.
  fillEllipse(142, 572, 10, 7, GOLD);
  vline(150, 518, 572, 3, GOLD);
  fillTriangle(150, 518, 150, 542, 168, 530, GOLD);

  const xs = NOTES.map((_, i) => 190 + i * 90);
  for (let i = 0; i < NOTES.length; i++) {
    const n = NOTES[i];
    const x = xs[i];
    const y = STEP_Y(n.step);
    // Ledger lines for notes outside the staff.
    if (n.step === 10) hline(x - 20, x + 20, 472, 2, STAFF); // A5 ledger above
    if (n.step === -2) hline(x - 20, x + 20, 640, 2, STAFF); // C4 ledger below
    // Notehead (slightly larger for at-a-glance legibility).
    fillEllipse(x, y, 14, 10, GOLD);
    // Stem: up when the note is on/below the middle line (B4, y=556), else down.
    const stemUp = y >= 556;
    if (stemUp) {
      vline(x + 12, y - 60, y - 2, 3, GOLD);
      if (n.eighth) fillTriangle(x + 12, y - 60, x + 12, y - 30, x + 36, y - 44, GOLD);
    } else {
      vline(x - 12, y + 2, y + 60, 3, GOLD);
      if (n.eighth) fillTriangle(x - 12, y + 60, x - 12, y + 30, x - 36, y + 44, GOLD);
    }
    // Note name beneath the note.
    drawTextCentered(n.name, x, 680, 3, IVORY);
  }
}

function paintCaption(): void {
  hline(412, 612, 880, 1, GOLD_DIM);
  drawTextCentered('SYMPHONY PRELUDE - YOUR MELODY', W / 2, 905, 2, GOLD_DIM);
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

function main(): void {
  paintBackground();
  paintHeader();
  paintStaff();
  paintCaption();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? 'out';
  mkdirSync(outDir, { recursive: true });
  const png = encodePng(px, W, H);
  const outPath = join(outDir, 'entry.png');
  writeFileSync(outPath, png);
  console.log(`wrote ${outPath} ${png.length} bytes 1024x1024`);
}

main();
