import AdmZip from "adm-zip";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const packs = [
  { source: "Game Files/Elena/elena-pack.zip", output: "public/models/elena.glb", label: "Elena combat" },
  { source: "Game Files/Elena/elena-locomotion-pack.zip", output: "public/models/elena-locomotion.glb", label: "Elena locomotion" },
  { source: "Game Files/Marcus/marcus-pack.zip", output: "public/models/marcus.glb", label: "Marcus" }
];

for (const pack of packs) {
  const source = resolve(pack.source);
  if (!existsSync(source)) throw new Error(`Missing character pack: ${pack.source}`);
  const zip = new AdmZip(source);
  console.log(`\\n--- ${pack.label}: ${pack.source} ---`);
  for (const item of zip.getEntries()) {
    if (!item.isDirectory) console.log(`ZIP FILE: ${item.entryName} (${item.header.size} bytes)`);
  }

  // Match .glb filenames, including files stored at the ZIP root.
  const glbEntries = zip.getEntries().filter(item => !item.isDirectory && /\.glb$/i.test(item.entryName));
  if (!glbEntries.length) throw new Error(`No .glb model found inside ${pack.source}`);

  for (const entry of glbEntries) {
    const data = zip.readFile(entry);
    if (!data || data.length < 20 || data.toString("ascii", 0, 4) !== "glTF") {
      throw new Error(`Invalid GLB model in ${pack.source}: ${entry.entryName}`);
    }
    const jsonLength = data.readUInt32LE(12);
    const jsonEnd = 20 + jsonLength;
    if (jsonEnd > data.length) throw new Error(`Invalid GLB JSON chunk in ${entry.entryName}`);
    const json = JSON.parse(data.toString("utf8", 20, jsonEnd).trim());
    const animations = Array.isArray(json.animations) ? json.animations : [];
    console.log(`GLB: ${entry.entryName}`);
    console.log(`ANIMATION COUNT: ${animations.length}`);
    for (const [index, animation] of animations.entries()) {
      console.log(`ANIMATION ${index + 1}: ${animation.name || "(unnamed)"}`);
    }
  }

  const entry = glbEntries[0];
  const data = zip.readFile(entry);
  const destination = resolve(pack.output);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, data);
  console.log(`Extracted ${pack.label}: ${entry.entryName} -> ${pack.output} (${data.length} bytes)`);
}
