// The World in One Page — Sunday 29 November 2026
// make.fun news-image-20261129 entry by kiowayyy.
//
// A one-page newspaper that sums up the world news of Sunday
// 29 November 2026 in a single 1024x1024 image. Drawn entirely in
// code with the Node.js standard library only: a hand-made 5x7
// bitmap font, rectangle primitives, a 2x supersampled canvas and
// its own PNG encoder. No network, no fonts, no image libraries,
// no stored picture — the program draws the front page from
// scratch on every run and writes identical bytes every time.
//
// Anchor (drand quicknet, quoted in the build session before any
// code was written, after the competition opened 2026-11-29T00:00Z):
//   round 34369979, signature
//   8b5b776409dcc97e8e151af2d6067132fcf9b4f28ab86c56313336384a1a4901
//
// Output: $MAKEFUN_OUTPUT_DIR/entry.png (default /output).

import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------- PNG encoder

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width: number, height: number, rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    raw.set(rgb.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph is 7 rows of 5 pixels, '#' = ink. The text routine folds
// lowercase to uppercase (small-caps newspaper style) and maps an
// en dash to '-' and a bullet to a drawn square.

const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "....#", "####."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  ".": [".....", ".....", ".....", ".....", ".....", ".....", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".....", ".##..", ".#..."],
  ":": [".....", ".##..", ".....", ".....", ".....", ".##..", "....."],
  ";": [".....", ".##..", ".....", ".....", ".....", ".##..", ".#..."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "'": ["..#..", "..#..", ".....", ".....", ".....", ".....", "....."],
  "/": ["....#", "....#", "...#.", "...#.", "..#..", "..#..", ".#..."],
  "%": ["#...#", "#..#.", "...#.", "..#..", ".#...", "#..#.", "#...#"],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "&": [".###.", "#...#", "#...#", ".#...", "#.#.#", "#..#.", ".##.#"],
  "+": [".....", "..#..", "..#..", ".###.", "..#..", "..#..", "....."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".....", ".....", ".....", ".....", "....."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

const BLANK = [".....", ".....", ".....", ".....", ".....", ".....", "....."];

// ---------------------------------------------------------------- canvas
// Everything is laid out in 1024-space and drawn at SS=2, then
// downsampled by averaging each 2x2 block: smooth edges, no blur.

const SS = 2;
const W = 1024;
const H = 1024;
const CW = W * SS;
const CH = H * SS;

const PAPER: [number, number, number] = [246, 241, 229];
const INK: [number, number, number] = [20, 20, 20];
const RED: [number, number, number] = [163, 22, 33];
const BLUE: [number, number, number] = [29, 78, 137];
const GREY: [number, number, number] = [110, 105, 95];
const LIGHT: [number, number, number] = [232, 226, 210];
const WHITE: [number, number, number] = [252, 250, 244];

type RGB = [number, number, number];

const buf = new Uint8Array(CW * CH * 3);
for (let i = 0; i < CW * CH; i++) {
  buf[i * 3] = PAPER[0];
  buf[i * 3 + 1] = PAPER[1];
  buf[i * 3 + 2] = PAPER[2];
}

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= CW || y >= CH) return;
  const i = (y * CW + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = Math.round(y * SS); yy < Math.round((y + h) * SS); yy++) {
    for (let xx = Math.round(x * SS); xx < Math.round((x + w) * SS); xx++) px(xx, yy, c);
  }
}

function hline(x: number, y: number, w: number, t: number, c: RGB): void {
  rect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, t: number, c: RGB): void {
  rect(x, y, t, h, c);
}

// Draw one glyph cell at 1024-space (x, y); scale s = pixel size of
// one font cell row unit in 1024-space (glyph is 5*s wide, 7*s tall).
function glyph(ch: string, x: number, y: number, s: number, c: RGB): void {
  const g = FONT[ch] ?? BLANK;
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r][col] === "#") rect(x + col * s, y + r * s, s, s, c);
    }
  }
}

function clean(s: string): string {
  return s
    .toUpperCase()
    .replace(/[–—]/g, "-")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"');
}

function textWidth(s: string, s_: number): number {
  return clean(s).length * 6 * s_ - s_;
}

function text(s: string, x: number, y: number, sc: number, c: RGB): void {
  const t = clean(s);
  for (let i = 0; i < t.length; i++) glyph(t[i], x + i * 6 * sc, y, sc, c);
}

function textCentered(s: string, cx: number, y: number, sc: number, c: RGB): void {
  text(s, cx - textWidth(s, sc) / 2, y, sc, c);
}

// Wrap a paragraph to lines of at most maxW (1024-space) at scale s.
function wrap(s: string, maxW: number, s_: number): string[] {
  const words = clean(s).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const cand = cur ? cur + " " + w : w;
    if (textWidth(cand, s_) <= maxW || !cur) cur = cand;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function para(s: string, x: number, y: number, maxW: number, sc: number, c: RGB, lh: number): number {
  const lines = wrap(s, maxW, sc);
  for (let i = 0; i < lines.length; i++) text(lines[i], x, y + i * lh, sc, c);
  return y + lines.length * lh;
}

// ---------------------------------------------------------------- layout
// Masthead
rect(0, 0, W, 8, INK);
textCentered("THE WORLD IN ONE PAGE", W / 2, 24, 7, INK);
textCentered("SUNDAY, 29 NOVEMBER 2026  •  THE DAY'S WORLD NEWS IN ONE IMAGE", W / 2, 84, 2, RED);
hline(28, 112, W - 56, 3, INK);
hline(28, 118, W - 56, 1, INK);

// Hero: Taiwan
const HX = 36;
const HW = 640;
text("TAIWAN DECIDES", HX, 136, 3, RED);
text("TAIWAN VOTES", HX, 166, 9, INK);
text("NUCLEAR BACK", HX, 250, 9, INK);
hline(HX, 330, HW, 2, RED);
para(
  "KMT HOLDS TAIPEI: CHIANG WAN-AN BEATS PUMA SHEN 53.8% TO 45.6%. DPP WINS 9 OF 22 RACES, ITS BEST IN A DECADE. THE NUCLEAR REFERENDUM PASSES 62%, ENDING THE NUCLEAR-FREE HOMELAND. BEIJING SENDS 33 WARPLANES AND 8 WARSHIPS.",
  HX, 344, HW, 2, INK, 20,
);

// Hero graphic: a 62% YES badge, right of the hero text.
const BX = 730;
const BY = 150;
rect(BX, BY, 258, 258, WHITE);
hline(BX, BY, 258, 4, INK);
hline(BX, BY + 254, 258, 4, INK);
vline(BX, BY, 258, 4, INK);
vline(BX + 254, BY, 258, 4, INK);
textCentered("REFERENDUM", BX + 129, BY + 20, 2, GREY);
textCentered("62%", BX + 129, BY + 52, 12, RED);
textCentered("YES", BX + 129, BY + 152, 8, INK);
textCentered("7.43M TO 4.56M", BX + 129, BY + 222, 2, INK);

// Divider under hero
hline(28, 470, W - 56, 2, INK);

// Row 2: Spain (left) and Kunar (right)
const R2Y = 486;
const COLW = 464;
text("SPAIN VOTES TODAY", 36, R2Y, 4, BLUE);
para(
  "SPANIARDS VOTE IN A SNAP GENERAL ELECTION. THE PEOPLE'S PARTY LEADS POLLS AT 31.5%, THE SOCIALISTS NEAR 29%, VOX AT 18%. PP AND VOX TOGETHER COULD WIN A MAJORITY, PUTTING THE FAR RIGHT IN GOVERNMENT FOR THE FIRST TIME SINCE FRANCO.",
  36, R2Y + 32, COLW, 2, INK, 20,
);
vline(512, R2Y, 162, 2, GREY);
text("KUNAR SCHOOL BLAST", 540, R2Y, 4, RED);
para(
  "AN EXPLOSION AT A MINING-EXPLOSIVES DEPOT BESIDE A SCHOOL IN ASADABAD KILLS 10 AND WOUNDS 110, MOST OF THEM CHILDREN. THE BLAST HIT A MIDDLE SCHOOL ON SATURDAY MORNING.",
  540, R2Y + 32, COLW, 2, INK, 20,
);
hline(28, 664, W - 56, 2, INK);

// Row 3: three columns — Ukraine, Hormuz, Myanmar
const R3Y = 680;
const C3W = 300;
const C3X = [36, 362, 688];
const C3T = ["UKRAINE: DRONE NIGHT", "HORMUZ: TANKERS HIT", "MYANMAR: STRIKES"];
const C3C: RGB[] = [BLUE, RED, INK];
const C3B = [
  "RUSSIA SAYS IT DOWNED 1,246 UKRAINIAN DRONES OVERNIGHT. AT LEAST 10 CIVILIANS KILLED, 7 IN NIZHYN. UKRAINE HITS 3 REFINERIES.",
  "TWO MORE TANKERS EXPLODE AFTER HITTING MINES NEAR KHASAB. IRAN SAYS IT DOWNED A DRONE OVER THE STRAIT.",
  "THREE DAYS OF AIRSTRIKES KILL ABOUT 60, INCLUDING 21 AT A WEDDING IN MOE BYE, WITNESSES SAY.",
];
for (let i = 0; i < 3; i++) {
  text(C3T[i], C3X[i], R3Y, 2, C3C[i]);
  para(C3B[i], C3X[i], R3Y + 24, C3W, 2, INK, 19);
  if (i < 2) vline(C3X[i] + C3W + 13, R3Y, 146, 2, GREY);
}
hline(28, 846, W - 56, 2, INK);

// Bottom strip: also today
text("ALSO TODAY", 36, 862, 3, RED);
para(
  "DAVIS CUP: SPAIN BEATS BRITAIN 2-0 INTO THE FINAL. LA SHAKEN BY A 5.0 QUAKE OFF MANHATTAN BEACH. HACKERS BREACH THE US AIR FORCE CLOUD ONE PLATFORM. GAZA: MSF'S DEATH TOLL REACHES 17. KARACHI COLLAPSE TOLL 11. OPEC+ MEETS SUNDAY. CHESS: GUKESH-SINDAROV 2-2. MACY'S 100TH PARADE STEPS OFF.",
  36, 892, W - 72, 2, INK, 18,
);
hline(28, 982, W - 56, 1, GREY);
textCentered("EVENTS OF SUNDAY 29 NOVEMBER 2026, AS REPORTED THAT DAY  •  THE WORLD IN ONE PAGE", W / 2, 994, 2, GREY);

// ---------------------------------------------------------------- downsample + write
const out = new Uint8Array(W * H * 3);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    let r = 0;
    let g = 0;
    let b = 0;
    for (let dy = 0; dy < SS; dy++) {
      for (let dx = 0; dx < SS; dx++) {
        const i = ((y * SS + dy) * CW + (x * SS + dx)) * 3;
        r += buf[i];
        g += buf[i + 1];
        b += buf[i + 2];
      }
    }
    const o = (y * W + x) * 3;
    const n = SS * SS;
    out[o] = Math.round(r / n);
    out[o + 1] = Math.round(g / n);
    out[o + 2] = Math.round(b / n);
  }
}

const png = encodePng(W, H, out);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
const sha = createHash("sha256").update(png).digest("hex");
console.error(`entry.png ${png.length} bytes sha256 ${sha}`);
if (png.length > 1048576) {
  console.error("picture cap: over 1 MiB");
  process.exit(1);
}
