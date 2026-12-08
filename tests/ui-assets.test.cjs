const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");

test("NPC portrait atlas is assembled as a complete WebP", () => {
  const atlasPath = path.join(root, "public", "art", "npc-portraits-atlas.webp");
  assert.ok(fs.existsSync(atlasPath), "portrait atlas should be generated before tests");
  const image = fs.readFileSync(atlasPath);
  assert.equal(image.subarray(0, 4).toString("ascii"), "RIFF");
  assert.equal(image.subarray(8, 12).toString("ascii"), "WEBP");
  assert.ok(image.length >= 20000, "portrait atlas should not be truncated");
});

test("all nine NPC portraits have a dedicated atlas position", () => {
  const page = fs.readFileSync(path.join(root, "src", "app", "page.tsx"), "utf8");
  const block = page.match(/const PORTRAIT_POSITION[\s\S]*?\n};/);
  assert.ok(block, "portrait position map should exist");
  for (const id of ["mara", "orin", "seren", "liva", "kael", "bruna", "elian", "celene", "ava"]) {
    assert.match(block[0], new RegExp(`\\b${id}:\\s*"`), `${id} should have a unique crop position`);
  }
  assert.ok(page.includes("npc-portraits-atlas.webp"));
  assert.ok(!page.includes("-portrait.svg"), "all NPC portrait views should use the shared atlas");
});

test("portrait sprite geometry is defined once and focus remains visible", () => {
  const css = fs.readFileSync(path.join(root, "src", "app", "globals.css"), "utf8");
  assert.match(css, /\.portrait-sprite\s*\{[^}]*background-size:\s*300%\s+300%/s);
  assert.match(css, /\.dialogue-portrait\.portrait-sprite[^}]*aspect-ratio:\s*4\s*\/\s*5/s);
  assert.match(css, /:focus-visible/);
});
