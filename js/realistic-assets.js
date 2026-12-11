import * as THREE from "three";

// Original, runtime-generated PBR surface detail. No third-party game assets.
function makeSurfaceMaps(seed = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  let state = seed >>> 0;
  const rand = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296);
  ctx.fillStyle = "#e8e8e8";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) {
    const v = Math.floor(115 + rand() * 125);
    ctx.fillStyle = `rgba(${v},${v},${v},${0.08 + rand() * 0.22})`;
    const r = 0.35 + rand() * 1.8;
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 34; i++) {
    ctx.strokeStyle = `rgba(90,90,90,${0.04 + rand() * 0.09})`;
    ctx.lineWidth = 0.5 + rand() * 1.4;
    ctx.beginPath();
    const x = rand() * 256, y = rand() * 256;
    ctx.moveTo(x, y);
    ctx.lineTo(x + rand() * 34 - 17, y + rand() * 34 - 17);
    ctx.stroke();
  }
  const bump = new THREE.CanvasTexture(canvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2);
  bump.generateMipmaps = true;
  bump.minFilter = THREE.LinearMipmapLinearFilter;
  const rough = bump.clone();
  rough.needsUpdate = true;
  rough.colorSpace = THREE.NoColorSpace;
  return { bump, rough };
}

export function applyOriginalRealisticAssets(scene, renderer) {
  const maps = makeSurfaceMaps(20261212);
  const seen = new Set();
  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const material of materials) {
      if (!material || !material.isMeshStandardMaterial || seen.has(material)) continue;
      seen.add(material);
      if (!material.bumpMap) {
        material.bumpMap = maps.bump;
        material.bumpScale = obj.geometry && obj.geometry.type === "PlaneGeometry" ? 0.018 : 0.028;
      }
      if (!material.roughnessMap) material.roughnessMap = maps.rough;
      material.roughness = Math.max(material.roughness ?? 0.8, 0.58);
      material.envMapIntensity = 0.7;
      material.needsUpdate = true;
    }
    obj.castShadow = true;
    obj.receiveShadow = true;
  });

  if (renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.shadowMap.needsUpdate = true;
  }
  scene.traverse((obj) => {
    if (obj.isLight && obj.isDirectionalLight && obj.castShadow) {
      obj.shadow.mapSize.set(1536, 1536);
      obj.shadow.bias = -0.00018;
      obj.shadow.normalBias = 0.025;
    }
  });
  return scene;
}

export function enhanceCharacterMaterials(model) {
  if (!model) return;
  model.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const material of materials) {
      if (!material || !material.isMeshStandardMaterial) continue;
      material.roughness = Math.max(material.roughness ?? 0.8, 0.52);
      material.envMapIntensity = 0.75;
      material.needsUpdate = true;
    }
  });
}
