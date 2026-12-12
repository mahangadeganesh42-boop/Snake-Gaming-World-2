import AdmZip from "adm-zip";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const packs = [
  { source: "Game Files/Elena/elena-pack.zip", output: "public/models/elena.glb", label: "Elena" },
  { source: "Game Files/Marcus/marcus-pack.zip", output: "public/models/marcus.glb", label: "Marcus" },
  { source: "Game Files/dante-pack.zip", output: "public/models/dante.glb", label: "Dante" }
];

for (const pack of packs) {
  const source = resolve(pack.source);
  if (!existsSync(source)) throw new Error(`Missing character pack: ${pack.source}`);
  const zip = new AdmZip(source);
  const entry = zip.getEntries().find(item => !item.isDirectory && /\.glb$/i.test(item.entryName));
  if (!entry) throw new Error(`No .glb model found inside ${pack.source}`);
  const data = zip.readFile(entry);
  if (!data || data.length < 20 || data.toString("ascii", 0, 4) !== "glTF") {
    throw new Error(`Invalid GLB model in ${pack.source}`);
  }
  const destination = resolve(pack.output);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, data);
  console.log(`Extracted ${pack.label}: ${entry.entryName} -> ${pack.output} (${data.length} bytes)`);
}
