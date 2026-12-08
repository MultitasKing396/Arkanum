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

test("world map has detailed atlas artwork and separate region maps", () => {
  const map = fs.readFileSync(path.join(root, "public", "art", "kingdom-map.svg"), "utf8");
  const city = fs.readFileSync(path.join(root, "public", "art", "aurelion-district-map.svg"), "utf8");
  const forest = fs.readFileSync(path.join(root, "public", "art", "eastern-wilds-map.svg"), "utf8");
  assert.match(map, /AURELION/);
  assert.match(map, /KÖNIGREICH ARTEMIS/);
  assert.match(city, /MARKTPLATZ/);
  assert.match(forest, /VERSUNKENE RUINEN/);
});
test("player character illustration adapts to race, class and equipment", () => {
  const page = fs.readFileSync(path.join(root, "src", "app", "page.tsx"), "utf8");
  assert.match(page, /function CharacterIllustration/);
  assert.match(page, /race=\{player\.race\} classOrigin=\{player\.classOrigin\}/);
  assert.match(page, /weapon=\{equippedWeapon\?\.name\} armor=\{equippedArmor\?\.name\}/);
  assert.match(page, /race=\{race\} classOrigin=\{classOrigin\}/);
});

test("cinematic hero, developer guardian and tavern scene assets are wired into the game", () => {
  const page = fs.readFileSync(path.join(root, "src", "app", "page.tsx"), "utf8");
  for (const asset of ["elf-hero.webp", "developer-guardian.webp", "scene-inn.webp"]) assert.ok(fs.existsSync(path.join(root, "public", "art", asset)), asset + " should exist");
  assert.match(page, /player\.race === "Elf" \? <img className="profile-artwork"/);
  assert.match(page, /gameMode === "developer" \? <img className="profile-artwork"/);
  assert.match(page, /Himmlischer Wächter/);
});

test("developer profile is a separate angelic Elf test character and migrates older saves", () => {
  const page = fs.readFileSync(path.join(root, "src", "app", "page.tsx"), "utf8");
  assert.match(page, /createCharacter\("Der Seraphim", "Elf", "Kleriker"/);
  assert.match(page, /savedDeveloper\?\.player\?\.name === "Der Seraphim"/);
  assert.match(page, /saveDeveloperGame\(developerGame\)/);
  assert.match(page, /ENTWICKLERGESTALT/);
});


test("approved cinematic start screen and gold navigation are present", () => {
  const page = fs.readFileSync(path.join(root, "src", "app", "page.tsx"), "utf8");
  const css = fs.readFileSync(path.join(root, "src", "app", "globals.css"), "utf8");
  assert.match(page, /start-menu-brand/);
  assert.match(page, /Das Königreich wartet/);
  assert.match(page, /Entwicklermodus/);
  assert.match(page, /map-marker-layer/);
  assert.match(page, /map-marker-city/);
  assert.match(page, /map-marker-forest/);
  assert.match(css, /\.start-menu-content/);
  assert.match(css, /\.main-navigation/);
  assert.match(css, /\.map-marker-icon/);
});
