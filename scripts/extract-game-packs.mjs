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

// Download a compact, phone-friendly selection of original CC0 GLB assets.
// The files are bundled into the APK, so gameplay does not depend on a live CDN.
const worldAssets = [
  ["assets/buildings/k-city-suburban-building-type-a.glb", "public/models/world/suburban-house.glb"],
  ["assets/buildings/k-city-commercial-building-a.glb", "public/models/world/commercial-building-a.glb"],
  ["assets/buildings/k-city-commercial-building-f.glb", "public/models/world/commercial-building-f.glb"],
  ["assets/buildings/k-city-commercial-building-j.glb", "public/models/world/commercial-building-j.glb"],
  ["assets/buildings/k-city-industrial-building-a.glb", "public/models/world/industrial-building-a.glb"],
  ["assets/buildings/k-city-industrial-building-c.glb", "public/models/world/industrial-building-c.glb"],
  ["assets/buildings/k-city-commercial-building-b.glb", "public/models/world/commercial-building-b.glb"],
  ["assets/buildings/k-city-commercial-building-c.glb", "public/models/world/commercial-building-c.glb"],
  ["assets/buildings/k-city-commercial-building-d.glb", "public/models/world/commercial-building-d.glb"],
  ["assets/buildings/k-city-industrial-building-b.glb", "public/models/world/industrial-building-b.glb"],
  ["assets/buildings/k-city-industrial-building-d.glb", "public/models/world/industrial-building-d.glb"],
  ["assets/buildings/k-building-stairs-open.glb", "public/models/world/interior-stairs.glb"],
  ["assets/buildings/k-building-wall-window-square-detailed.glb", "public/models/world/interior-window-wall.glb"],
  ["assets/buildings/k-building-wall-doorway-square.glb", "public/models/world/interior-doorway.glb"],
  ["assets/props/k-furniture-beddouble.glb", "public/models/world/interior-bed.glb"],
  ["assets/props/k-furniture-chairmoderncushion.glb", "public/models/world/interior-chair.glb"],
  ["assets/props/k-furniture-desk.glb", "public/models/world/interior-desk.glb"],
  ["assets/props/k-furniture-bookcasecloseddoors.glb", "public/models/world/interior-bookcase.glb"],
  ["assets/props/k-furniture-loungesofa.glb", "public/models/world/interior-sofa.glb"],
  ["assets/props/k-furniture-table.glb", "public/models/world/interior-table.glb"],
  ["assets/props/k-furniture-lampsquareceiling.glb", "public/models/world/interior-ceiling-light.glb"],
  ["assets/props/k-survival-barrel.glb", "public/models/world/interior-barrel.glb"],
  ["assets/props/k-mini-market-shelf-boxes.glb", "public/models/world/interior-shelf.glb"],
  ["assets/buildings/k-city-industrial-building-h.glb", "public/models/world/industrial-building.glb"],
  ["assets/nature/k-nature-tree-oak.glb", "public/models/world/tree-oak.glb"],
  ["assets/nature/k-nature-tree-pinetalla.glb", "public/models/world/tree-pine.glb"],
  ["assets/nature/q-nature150-commontree-3.glb", "public/models/world/tree-common.glb"],
  ["assets/nature/k-nature-rock-smalla.glb", "public/models/world/rock-a.glb"],
  ["assets/nature/k-nature-cliff-rock.glb", "public/models/world/cliff-rock.glb"],
  ["assets/nature/k-nature-plant-bush.glb", "public/models/world/bush.glb"],
  ["assets/weapons/q-guns50-assaultrifle-1.glb", "public/models/world/assault-rifle.glb"],
  ["assets/weapons/k-weapon-pistol.glb", "public/models/world/pistol.glb"],
  ["assets/buildings/k-building-barricade-doorway-a.glb", "public/models/world/barricade-door.glb"],
  ["assets/buildings/k-building-barricade-window-a.glb", "public/models/world/barricade-window.glb"],
  ["assets/buildings/k-building-border-high.glb", "public/models/world/border-high.glb"],
  ["assets/weapons/k-weapon-shotgun.glb", "public/models/world/shotgun.glb"],
  ["assets/weapons/k-weapon-uzi.glb", "public/models/world/uzi.glb"],
  ["assets/weapons/q-guns50-assaultrifle-2.glb", "public/models/world/assault-rifle-2.glb"],
  ["assets/weapons/k-weapon-grenade.glb", "public/models/world/grenade.glb"],
  ["assets/weapons/k-weapon-sniper.glb", "public/models/world/sniper.glb"],
  ["assets/weapons/k-weapon-machinegun.glb", "public/models/world/machinegun.glb"],
  ["assets/weapons/q-guns50-assaultrifle-3.glb", "public/models/world/assault-rifle-3.glb"],
  ["assets/weapons/q-guns50-assaultrifle-4.glb", "public/models/world/assault-rifle-4.glb"]
];

for (const [remotePath, outputPath] of worldAssets) {
  const destination = resolve(outputPath);
  mkdirSync(dirname(destination), { recursive: true });
  const url = `https://raw.githubusercontent.com/Touhid-HZ/shooter-asset-library/main/${remotePath}`;
  let response;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${remotePath}`);
      const data = Buffer.from(await response.arrayBuffer());
      if (data.length < 20 || data.toString("ascii", 0, 4) !== "glTF") {
        throw new Error(`Invalid GLB data for ${remotePath}`);
      }
      writeFileSync(destination, data);
      console.log(`Downloaded CC0 map asset: ${remotePath} -> ${outputPath} (${data.length} bytes)`);
      lastError = null;
      break;
    } catch (error) {
      lastError = error;
      console.warn(`Asset download attempt ${attempt}/3 failed: ${remotePath}`, error.message);
    }
  }
  if (lastError) throw lastError;
}

