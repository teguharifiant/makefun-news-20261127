// THE WORLD TODAY — Friday, 27 November 2026.
// A from-scratch newspaper front page drawn as a 1024x1024 PNG.
// Node 22 standard library only. No network at runtime. The program is
// deterministic: the same input always produces the same bytes.
// It writes the finished page to /output/entry.png (or $MAKEFUN_OUTPUT_DIR).

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// PNG encoding: CRC32, chunk framing, raw scanlines, zlib deflate.
// ---------------------------------------------------------------------------

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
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

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePng(width: number, height: number, rgb: Buffer): Buffer {
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 3)] = 0; // filter: none
    rgb.copy(raw, y * (1 + width * 3) + 1, y * width * 3, (y + 1) * width * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Hand-built 5x7 bitmap font. Each glyph is 7 rows; each row is a 5-bit
// number, bit 4 is the leftmost pixel. Lowercase letters sit on the same
// 7-row grid (no descenders) so body copy stays legible at small sizes.
// ---------------------------------------------------------------------------

const GLYPHS: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x15, 0x0a],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
};

const LOWER: Record<string, number[]> = {
  a: [0x00, 0x00, 0x0e, 0x01, 0x0f, 0x11, 0x0f],
  b: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x1e],
  c: [0x00, 0x00, 0x0e, 0x10, 0x10, 0x11, 0x0e],
  d: [0x01, 0x01, 0x0f, 0x11, 0x11, 0x11, 0x0f],
  e: [0x00, 0x00, 0x0e, 0x11, 0x1f, 0x10, 0x0e],
  f: [0x06, 0x08, 0x1e, 0x08, 0x08, 0x08, 0x08],
  g: [0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  h: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x11],
  i: [0x04, 0x00, 0x0c, 0x04, 0x04, 0x04, 0x0e],
  j: [0x02, 0x00, 0x06, 0x02, 0x02, 0x12, 0x0c],
  k: [0x10, 0x10, 0x12, 0x14, 0x18, 0x14, 0x12],
  l: [0x0c, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  m: [0x00, 0x00, 0x1a, 0x15, 0x15, 0x15, 0x15],
  n: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x11, 0x11],
  o: [0x00, 0x00, 0x0e, 0x11, 0x11, 0x11, 0x0e],
  p: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x1e, 0x10],
  q: [0x00, 0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01],
  r: [0x00, 0x00, 0x16, 0x19, 0x10, 0x10, 0x10],
  s: [0x00, 0x00, 0x0f, 0x10, 0x0e, 0x01, 0x1e],
  t: [0x04, 0x04, 0x1f, 0x04, 0x04, 0x04, 0x06],
  u: [0x00, 0x00, 0x11, 0x11, 0x11, 0x11, 0x0f],
  v: [0x00, 0x00, 0x11, 0x11, 0x11, 0x0a, 0x04],
  w: [0x00, 0x00, 0x11, 0x11, 0x15, 0x15, 0x0a],
  x: [0x00, 0x00, 0x11, 0x0a, 0x04, 0x0a, 0x11],
  y: [0x00, 0x00, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  z: [0x00, 0x00, 0x1f, 0x02, 0x04, 0x08, 0x1f],
};

const DIGITS: Record<string, number[]> = {
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
};

const PUNCT: Record<string, number[]> = {
  " ": [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
  ".": [0x00, 0x00, 0x00, 0x00, 0x00, 0x0c, 0x0c],
  ",": [0x00, 0x00, 0x00, 0x00, 0x0c, 0x04, 0x08],
  ":": [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x0c, 0x00],
  ";": [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x04, 0x08],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
  "-": [0x00, 0x00, 0x00, 0x1f, 0x00, 0x00, 0x00],
  "—": [0x00, 0x00, 0x00, 0x1f, 0x00, 0x00, 0x00],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "/": [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  "'": [0x04, 0x04, 0x08, 0x00, 0x00, 0x00, 0x00],
  '"': [0x0a, 0x0a, 0x0a, 0x00, 0x00, 0x00, 0x00],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  "+": [0x00, 0x04, 0x04, 0x1f, 0x04, 0x04, 0x00],
  "=": [0x00, 0x00, 0x1f, 0x00, 0x1f, 0x00, 0x00],
  "*": [0x00, 0x04, 0x15, 0x0e, 0x15, 0x04, 0x00],
  "·": [0x00, 0x00, 0x00, 0x0c, 0x0c, 0x00, 0x00],
};

const FONT: Record<string, number[]> = { ...GLYPHS, ...LOWER, ...DIGITS, ...PUNCT };

// ---------------------------------------------------------------------------
// Canvas: an RGB pixel buffer with rects, lines, circles, polygons and text.
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

const PAPER: RGB = [0xf8, 0xf3, 0xe6];
const INK: RGB = [0x14, 0x12, 0x10];
const RED: RGB = [0xa3, 0x1f, 0x1f];
const GREY: RGB = [0x6b, 0x65, 0x5c];

class Canvas {
  readonly w: number;
  readonly h: number;
  readonly buf: Buffer;

  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.buf = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      this.buf[i * 3] = bg[0];
      this.buf[i * 3 + 1] = bg[1];
      this.buf[i * 3 + 2] = bg[2];
    }
  }

  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }

  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
  }

  hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
    for (let t0 = 0; t0 < t; t0++) for (let x = x0; x <= x1; x++) this.set(x, y + t0, c);
  }

  vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
    for (let t0 = 0; t0 < t; t0++) for (let y = y0; y <= y1; y++) this.set(x + t0, y, c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }

  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r) this.set(cx + x, cy + y, c);
  }

  ring(cx: number, cy: number, r: number, c: RGB): void {
    for (let a = 0; a < 360; a += 2) {
      const rad = (a * Math.PI) / 180;
      this.set(Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c);
    }
  }

  // Even-odd scanline fill for a simple polygon.
  poly(points: [number, number][], c: RGB): void {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of points) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
      const xs: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [x0, y0] = points[i];
        const [x1, y1] = points[(i + 1) % points.length];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
          xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) this.set(x, y, c);
    }
  }

  // A many-pointed burst (explosion / star) centred at (cx, cy).
  burst(cx: number, cy: number, rOuter: number, rInner: number, points: number, c: RGB): void {
    const pts: [number, number][] = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = (i * Math.PI) / points - Math.PI / 2;
      pts.push([Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))]);
    }
    this.poly(pts, c);
  }

  textWidth(s: string, scale: number): number {
    return s.length * (5 * scale + scale) - scale;
  }

  drawChar(ch: string, x: number, y: number, scale: number, c: RGB): void {
    const g = FONT[ch];
    if (!g) return;
    for (let row = 0; row < 7; row++) {
      const bits = g[row];
      for (let col = 0; col < 5; col++) {
        if (bits & (1 << (4 - col))) {
          this.rect(x + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
  }

  text(s: string, x: number, y: number, scale: number, c: RGB): void {
    let cx = x;
    for (const ch of s) {
      this.drawChar(ch, cx, y, scale, c);
      cx += 5 * scale + scale;
    }
  }

  textCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
    this.text(s, cx - Math.floor(this.textWidth(s, scale) / 2), y, scale, c);
  }

  // Greedy word wrap; returns the lines for the given pixel width.
  wrap(s: string, maxWidth: number, scale: number): string[] {
    const words = s.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const trial = cur ? cur + " " + w : w;
      if (this.textWidth(trial, scale) <= maxWidth) {
        cur = trial;
      } else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  paragraph(s: string, x: number, y: number, maxWidth: number, scale: number, c: RGB, leading: number): number {
    const lines = this.wrap(s, maxWidth, scale);
    lines.forEach((ln, i) => this.text(ln, x, y + i * leading, scale, c));
    return y + lines.length * leading;
  }
}

// ---------------------------------------------------------------------------
// Lead illustration: a drone over the Gulf at dusk — sky bands, a low sun,
// a dark skyline and harbour on the horizon, the sea below, a quadcopter
// drone in silhouette and an orange burst where the strike landed.
// ---------------------------------------------------------------------------

function drawLeadArt(cv: Canvas, x: number, y: number, w: number, h: number): void {
  const SKY_TOP: RGB = [0xbf, 0xd6, 0xe2];
  const SKY_MID: RGB = [0xe8, 0xd9, 0xb0];
  const SKY_LOW: RGB = [0xf0, 0xc9, 0x8a];
  const SEA: RGB = [0x2e, 0x5f, 0x7a];
  const SEA_DARK: RGB = [0x24, 0x4c, 0x63];
  const SILH: RGB = [0x2b, 0x2a, 0x28];
  const ORANGE: RGB = [0xe8, 0x7a, 0x1e];
  const FLAME: RGB = [0xf2, 0xb1, 0x2e];
  const SUN: RGB = [0xf5, 0xe3, 0xa8];

  const horizon = y + Math.floor(h * 0.62);
  // Sky in three horizontal bands.
  cv.rect(x, y, w, Math.floor(h * 0.22), SKY_TOP);
  cv.rect(x, y + Math.floor(h * 0.22), w, Math.floor(h * 0.22), SKY_MID);
  cv.rect(x, y + Math.floor(h * 0.44), w, horizon - (y + Math.floor(h * 0.44)), SKY_LOW);
  // Low sun, upper right.
  cv.disc(x + Math.floor(w * 0.82), y + 34, 26, SUN);
  cv.ring(x + Math.floor(w * 0.82), y + 34, 32, SUN);
  // A few drifting clouds.
  cv.rect(x + 60, y + 26, 120, 8, [0xf4, 0xee, 0xdd]);
  cv.rect(x + 84, y + 18, 72, 8, [0xf4, 0xee, 0xdd]);
  cv.rect(x + Math.floor(w * 0.55), y + 58, 110, 7, [0xf4, 0xee, 0xdd]);
  // Distant skyline and harbour cranes on the horizon, left side.
  const base = horizon;
  const towers: [number, number][] = [
    [0, 52], [34, 74], [74, 44], [108, 66], [150, 38], [188, 58], [226, 82], [268, 48],
  ];
  for (const [tx, th] of towers) cv.rect(x + tx, base - th, 26, th, SILH);
  // Crane arms.
  cv.line(x + 300, base - 90, x + 300, base, SILH);
  cv.line(x + 300, base - 90, x + 356, base - 74, SILH);
  cv.line(x + 300, base - 90, x + 268, base - 78, SILH);
  cv.line(x + 380, base - 70, x + 380, base, SILH);
  cv.line(x + 380, base - 70, x + 424, base - 56, SILH);
  // The strike: an orange burst above the skyline, with smoke.
  cv.burst(x + 210, base - 84, 46, 20, 12, ORANGE);
  cv.burst(x + 210, base - 84, 30, 13, 12, FLAME);
  cv.disc(x + 176, base - 100, 11, [0x8a, 0x86, 0x7e]);
  cv.disc(x + 196, base - 112, 14, [0x8a, 0x86, 0x7e]);
  cv.disc(x + 218, base - 104, 10, [0x9a, 0x96, 0x8e]);
  // Sea.
  cv.rect(x, horizon, w, y + h - horizon, SEA);
  for (let i = 0; i < 5; i++) {
    const wy = horizon + 12 + i * 12;
    for (let wx = x + 10 + (i % 2) * 24; wx < x + w - 30; wx += 64) {
      cv.hline(wx, wx + 34, wy, SEA_DARK, 2);
    }
  }
  // A small patrol boat on the water.
  const bx = x + Math.floor(w * 0.62);
  const by = horizon + 34;
  cv.poly([[bx, by], [bx + 74, by], [bx + 62, by + 12], [bx + 8, by + 12]], SILH);
  cv.rect(bx + 26, by - 14, 18, 14, SILH);
  cv.line(bx + 35, by - 30, bx + 35, by - 14, SILH);
  // The drone, upper centre-right, in silhouette with spinning rotors.
  const dx = x + Math.floor(w * 0.56);
  const dy = y + 52;
  cv.rect(dx - 26, dy - 5, 52, 10, INK);
  cv.rect(dx - 8, dy - 9, 16, 18, INK);
  cv.line(dx - 34, dy - 12, dx - 52, dy - 20, INK);
  cv.line(dx + 34, dy - 12, dx + 52, dy - 20, INK);
  cv.line(dx - 34, dy + 12, dx - 52, dy + 20, INK);
  cv.line(dx + 34, dy + 12, dx + 52, dy + 20, INK);
  cv.hline(dx - 66, dx - 38, dy - 21, INK, 3);
  cv.hline(dx + 38, dx + 66, dy - 21, INK, 3);
  cv.hline(dx - 66, dx - 38, dy + 21, INK, 3);
  cv.hline(dx + 38, dx + 66, dy + 21, INK, 3);
  // Frame and caption bar.
  cv.rect(x, y, w, 3, INK);
  cv.rect(x, y + h - 3, w, 3, INK);
  cv.rect(x, y, 3, h, INK);
  cv.rect(x + w - 3, y, 3, h, INK);
  cv.rect(x + 3, y + h - 25, w - 6, 22, INK);
  cv.text("A DRONE OVER THE GULF  -  ARTIST'S IMPRESSION", x + 14, y + h - 19, 1, PAPER);
}

// ---------------------------------------------------------------------------
// The front page itself.
// ---------------------------------------------------------------------------

function drawPage(): Canvas {
  const W = 1024;
  const H = 1024;
  const MX = 36; // side margin
  const CW = W - 2 * MX; // content width
  const cv = new Canvas(W, H, PAPER);

  // Masthead.
  cv.textCentered("THE WORLD TODAY", W / 2, 24, 8, INK);
  cv.hline(MX, W - MX, 92, INK, 4);
  cv.hline(MX, W - MX, 100, INK, 1);
  cv.text("FRIDAY, 27 NOVEMBER 2026", MX, 110, 2, INK);
  const rightTag = "ONE IMAGE - THE DAY'S WORLD NEWS";
  cv.text(rightTag, W - MX - cv.textWidth(rightTag, 2), 110, 2, INK);
  cv.hline(MX, W - MX, 132, INK, 3);

  // Kicker + lead headline + deck.
  cv.text("GULF CRISIS", MX, 144, 2, RED);
  cv.text("DRONES KILL TWO", MX, 166, 6, INK);
  cv.text("ITALIANS IN KUWAIT", MX, 214, 6, INK);
  cv.text("TEHRAN DENIES ROLE AS GULF TENSIONS FLARE; ROME NAMES VICTIMS", MX, 264, 2, INK);

  // Lead illustration.
  drawLeadArt(cv, MX, 290, CW, 196);

  // Lead story body.
  const lead =
    "Two Italian technicians were killed on Thursday when drones struck an air-defence " +
    "station in Kuwait, Italy and Kuwait said, blaming Iran. Tehran denied any role. " +
    "The men, Antonio Saccoccio, 65, and Emanuele Lo Russo, 36, worked for Rheinmetall " +
    "Italia, maintaining detection antennas for Kuwait's Skyguard system. Two others " +
    "were wounded. The strike is the latest in a wave of attacks on Gulf shipping and " +
    "energy sites, and oil prices rose on supply fears.";
  cv.paragraph(lead, MX, 500, CW, 2, INK, 19);

  cv.hline(MX, W - MX, 648, INK, 2);

  // Row A: two stories side by side.
  const colW = Math.floor((CW - 24) / 2);
  const col2X = MX + colW + 24;
  cv.text("GAZA: 10 KILLED", MX, 662, 3, INK);
  cv.text("AS STRIKES HIT", MX, 688, 3, INK);
  cv.paragraph(
    "Israeli strikes killed 10 people across Gaza overnight and on Thursday, hospital " +
      "officials said, including senior Hamas figure Khaled Abu Nada. Hamas weighs its response.",
    MX, 720, colW, 2, INK, 17,
  );
  cv.text("STORMS SNARL", col2X, 662, 3, INK);
  cv.text("THANKSGIVING", col2X, 688, 3, INK);
  cv.paragraph(
    "Severe storms lashed the US on Thanksgiving, leaving 800,000 homes without power " +
      "and cancelling hundreds of flights. New York postponed the 100th Macy's parade to Saturday.",
    col2X, 720, colW, 2, INK, 17,
  );

  cv.hline(MX, W - MX, 812, INK, 2);

  // Row B: three short stories.
  const col3W = Math.floor((CW - 40) / 3);
  const c2 = MX + col3W + 20;
  const c3 = c2 + col3W + 20;
  cv.text("TANKER CAPSIZES", MX, 826, 2, INK);
  cv.text("OFF IBIZA", MX, 846, 2, INK);
  cv.paragraph(
    "A diesel tanker carrying up to 7,000 tonnes capsized near Ibiza, killing one person.",
    MX, 874, col3W, 2, INK, 17,
  );
  cv.text("BLACK FRIDAY,", c2, 826, 2, INK);
  cv.text("CAUTIOUS", c2, 846, 2, INK);
  cv.paragraph(
    "Shoppers head into Black Friday squeezed by inflation; 82% take steps to manage costs.",
    c2, 874, col3W, 2, INK, 17,
  );
  cv.text("UK MIGRATION AT", c3, 826, 2, INK);
  cv.text("29-YEAR LOW", c3, 846, 2, INK);
  cv.paragraph(
    "Net migration to Britain fell to its lowest since 1997, excluding the pandemic " +
      "years.",
    c3, 874, col3W, 2, INK, 17,
  );

  cv.hline(MX, W - MX, 952, INK, 2);
  cv.textCentered("ALSO: DEPARDIEU TO STAND TRIAL  ·  CHESS: GUKESH HOLDS SINDAROV IN GAME 3", W / 2, 964, 2, INK);
  cv.textCentered("SOURCES: REUTERS · BBC · AP · THE NEW YORK TIMES · CNN  —  FRIDAY 27 NOVEMBER 2026", W / 2, 990, 1, GREY);

  return cv;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const page = drawPage();
  const png = encodePng(page.w, page.h, page.buf);
  writeFileSync(join(outDir, "entry.png"), png);
}

main();
