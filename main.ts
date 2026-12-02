// SPDX-License-Identifier: MIT
// Cutest Kitten Picture Showdown — entry copier.
//
// This program produces the entry image: it takes kitten.png, the
// AI-generated picture of a tiny orange tabby kitten wrapped in a cream
// knitted blanket that ships in this repository, validates it against the
// competition gate, and copies it byte-for-byte to $OUTPUT_DIR/entry.png
// (default /output). Nothing is generated or fetched at run time — the
// picture is already in the repo, so the run is deterministic.
//
// Gate (from the kit's RULES.txt): /output/entry.png must be a whole PNG
// or JPEG, at most 1 MiB (1,048,576 bytes) and at most 1024 x 1024 pixels.

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;

// The eight magic bytes every PNG file starts with.
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
// The two magic bytes every JPEG file starts with.
const JPEG_MAGIC = Buffer.from([0xff, 0xd8]);

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function readPngDimensions(buf: Buffer): { width: number; height: number } {
  // A PNG's IHDR chunk starts at byte 8 (length) + 4 ("IHDR") = 16,
  // and holds width (4 bytes, big-endian) then height (4 bytes).
  if (buf.length < 24 || buf.toString("ascii", 12, 16) !== "IHDR") {
    fail("kitten.png has a broken PNG header (no IHDR chunk where expected)");
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, "kitten.png");

const outDir = process.env.OUTPUT_DIR ? resolve(process.env.OUTPUT_DIR) : "/output";
const target = join(outDir, "entry.png");

if (!existsSync(source)) {
  fail(`kitten.png not found next to main.ts (looked at ${source})`);
}

const size = statSync(source).size;
if (size === 0) {
  fail("kitten.png is empty");
}
if (size > MAX_BYTES) {
  fail(`kitten.png is ${size} bytes, over the 1 MiB gate limit (${MAX_BYTES} bytes)`);
}

const bytes = readFileSync(source);
const isPng = bytes.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC);
const isJpeg = bytes.subarray(0, JPEG_MAGIC.length).equals(JPEG_MAGIC);
if (!isPng && !isJpeg) {
  fail("kitten.png is neither a PNG nor a JPEG (bad magic bytes)");
}

if (isPng) {
  const { width, height } = readPngDimensions(bytes);
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    fail(`kitten.png is ${width}x${height}, over the ${MAX_DIMENSION}x${MAX_DIMENSION} gate limit`);
  }
  console.log(`kitten.png: PNG ${width}x${height}, ${size} bytes — within the gate`);
} else {
  console.log(`kitten.png: JPEG, ${size} bytes — within the gate`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

console.log(`Wrote ${target} (${size} bytes)`);
