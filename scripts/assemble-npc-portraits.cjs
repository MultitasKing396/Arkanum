const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const partsDirectory = path.join(root, "assets-src", "npc-portraits");
const outputPath = path.join(root, "public", "art", "npc-portraits-atlas.webp");
const partNames = ["part-00.b64", "part-01.b64", "part-02.b64", "part-03.b64"];

const encoded = partNames
  .map((name) => fs.readFileSync(path.join(partsDirectory, name), "utf8").trim())
  .join("");

if (!encoded || encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
  throw new Error("The NPC portrait atlas source is incomplete or contains invalid Base64 data.");
}

const image = Buffer.from(encoded, "base64");
const isWebp = image.subarray(0, 4).toString("ascii") === "RIFF"
  && image.subarray(8, 12).toString("ascii") === "WEBP";

if (!isWebp || image.length < 20000) {
  throw new Error("The NPC portrait atlas did not decode to a valid, complete WebP image.");
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, image);
process.stdout.write(`NPC portrait atlas ready: ${image.length.toLocaleString("en-US")} bytes\n`);
