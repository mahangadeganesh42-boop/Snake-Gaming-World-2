import * as THREE from "three";

// CC0 GLB map assets, downloaded and bundled by scripts/extract-game-packs.mjs.
let activeMapLevel = 1;
const loadedMapModels = [];
export function setMapAssetLevel(level) {
  activeMapLevel = Math.max(1, Math.min(5, Number(level) || 1));
  for (const model of loadedMapModels) model.visible = (model.userData.unlockLevel || 1) <= activeMapLevel;
}

const WORLD_ASSETS = [
  { file: "suburban-house.glb", kind: "building", position: [-69, 0, 24], height: 10, rotation: 0 },
  { file: "commercial-building-a.glb", kind: "building", position: [-70, 0, 76], height: 15, rotation: 0, level: 1 },
  { file: "commercial-building-f.glb", kind: "building", position: [70, 0, 76], height: 17, rotation: Math.PI, level: 2 },
  { file: "commercial-building-j.glb", kind: "building", position: [-70, 0, -76], height: 19, rotation: 0, level: 3 },
  { file: "industrial-building-a.glb", kind: "building", position: [70, 0, -76], height: 14, rotation: Math.PI, level: 4 },
  { file: "industrial-building-c.glb", kind: "building", position: [0, 0, 82], height: 13, rotation: Math.PI / 2, level: 5 },
  { file: "commercial-building-b.glb", kind: "building", position: [-92, 0, 8], height: 14, rotation: Math.PI / 2, level: 1 },
  { file: "commercial-building-c.glb", kind: "building", position: [92, 0, 8], height: 16, rotation: -Math.PI / 2, level: 2 },
  { file: "commercial-building-d.glb", kind: "building", position: [-92, 0, -42], height: 17, rotation: 0, level: 3 },
  { file: "industrial-building-b.glb", kind: "building", position: [92, 0, -42], height: 13, rotation: Math.PI, level: 4 },
  { file: "industrial-building-d.glb", kind: "building", position: [0, 0, -92], height: 15, rotation: 0, level: 5 },
  { file: "industrial-building.glb", kind: "building", position: [70, 0, -24], height: 11, rotation: Math.PI, level: 3 },
  { file: "tree-oak.glb", kind: "tree", position: [-58, 0, -52], height: 8 },
  { file: "tree-pine.glb", kind: "tree", position: [-76, 0, -43], height: 9 },
  { file: "tree-common.glb", kind: "tree", position: [-65, 0, 53], height: 8 },
  { file: "tree-pine.glb", kind: "tree", position: [61, 0, 56], height: 9 },
  { file: "tree-oak.glb", kind: "tree", position: [79, 0, 42], height: 8 },
  { file: "tree-common.glb", kind: "tree", position: [68, 0, -58], height: 8 },
  { file: "rock-a.glb", kind: "rock", position: [-48, 0, -65], height: 2.8 },
  { file: "cliff-rock.glb", kind: "rock", position: [48, 0, 68], height: 4.5 },
  { file: "bush.glb", kind: "bush", position: [-54, 0, 42], height: 2.2 },
  { file: "assault-rifle.glb", kind: "loot", position: [-12, 0.12, 18], height: 1.25, rotation: Math.PI / 2 },
  { file: "pistol.glb", kind: "loot", position: [13, 0.12, -16], height: 0.7, rotation: Math.PI / 2 },
  { file: "barricade-door.glb", kind: "cover", position: [-24, 0, -52], height: 3.2, level: 2 },
  { file: "barricade-window.glb", kind: "cover", position: [25, 0, -54], height: 3.2, rotation: Math.PI, level: 2 },
  { file: "shotgun.glb", kind: "loot", position: [-18, 0.12, 22], height: 0.9, rotation: Math.PI / 2, level: 2 },
  { file: "uzi.glb", kind: "loot", position: [20, 0.12, 24], height: 0.75, rotation: Math.PI / 2, level: 2 },
  { file: "assault-rifle-2.glb", kind: "loot", position: [-42, 0.12, -12], height: 1.25, rotation: Math.PI / 2, level: 3 },
  { file: "grenade.glb", kind: "loot", position: [42, 0.12, 12], height: 0.42, level: 3 },
  { file: "border-high.glb", kind: "cover", position: [-26, 0, 55], height: 4.4, level: 4 },
  { file: "sniper.glb", kind: "loot", position: [32, 0.12, -42], height: 1.1, rotation: Math.PI / 2, level: 4 },
  { file: "machinegun.glb", kind: "loot", position: [-34, 0.12, 42], height: 1.15, rotation: Math.PI / 2, level: 4 },
  { file: "barricade-door.glb", kind: "cover", position: [26, 0, 55], height: 3.8, rotation: Math.PI, level: 5 },
  { file: "assault-rifle-3.glb", kind: "loot", position: [44, 0.12, -38], height: 1.25, rotation: Math.PI / 2, level: 5 },
  { file: "assault-rifle-4.glb", kind: "loot", position: [-46, 0.12, -38], height: 1.25, rotation: Math.PI / 2, level: 5 }
];

function fitAsset(root, targetHeight) {
  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = targetHeight / Math.max(size.y, 0.001);
  root.scale.setScalar(scale);
  root.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  root.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    if (node.material && node.material.isMeshStandardMaterial) {
      node.material.roughness = Math.max(node.material.roughness ?? 0.8, 0.58);
      node.material.envMapIntensity = 0.7;
    }
  });
}

export async function loadOriginalMapAssets(scene, loader, onStatus = () => {}) {
  const templates = new Map();
  const loadTemplate = async (file) => {
    if (!templates.has(file)) {
      templates.set(file, loader.loadAsync(`./models/world/${file}`).then((gltf) => gltf.scene));
    }
    return templates.get(file);
  };

  const results = await Promise.allSettled(WORLD_ASSETS.map(async (asset) => {
    const template = await loadTemplate(asset.file);
    const model = template.clone(true);
    fitAsset(model, asset.height);
    model.position.add(new THREE.Vector3(...asset.position));
    model.rotation.y = asset.rotation || 0;
    model.name = `CC0_${asset.kind}_${asset.file}`;
    model.userData.unlockLevel = asset.level || 1;
    model.visible = model.userData.unlockLevel <= activeMapLevel;
    loadedMapModels.push(model);
    model.userData.assetKind = asset.kind;
    scene.add(model);
    return model;
  }));

  const loaded = results.filter((result) => result.status === "fulfilled").length;
  const failed = results.length - loaded;
  onStatus({ loaded, failed, total: results.length });
  if (failed) console.warn("Some optional CC0 map assets could not be loaded:", results.filter((r) => r.status === "rejected").map((r) => r.reason));
  setMapAssetLevel(activeMapLevel);
  return { loaded, failed, total: results.length };
}
