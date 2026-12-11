import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkinnedModel } from "three/addons/utils/SkeletonUtils.js";
import { applyOriginalRealisticAssets, enhanceCharacterMaterials } from "./realistic-assets.js";
import { loadOriginalMapAssets, setMapAssetLevel } from "./map-assets.js";

const $=id=>document.getElementById(id);
const root=$("world"),loader=new GLTFLoader();
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9ba99b);scene.fog=new THREE.Fog(0x9ba99b,95,260);
const camera=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,.1,500);
let renderer, fallback2D=false;
try {
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance",alpha:false});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;root.appendChild(renderer.domElement);
} catch(err) {
 fallback2D=true;
 const canvas=document.createElement("canvas");canvas.style.cssText="width:100%;height:100%;display:block";root.appendChild(canvas);
 const ctx=canvas.getContext("2d");
 renderer={domElement:canvas,setSize(w,h){canvas.width=w;canvas.height=h},render(){const w=canvas.width,h=canvas.height;ctx.fillStyle="#667b50";ctx.fillRect(0,0,w,h);ctx.fillStyle="#747467";ctx.fillRect(w*.46,0,w*.08,h);ctx.fillRect(0,h*.48,w,h*.06);ctx.fillStyle="#9a927e";for(const p of [[.2,.25],[.78,.22],[.2,.76],[.8,.75],[.5,.12],[.5,.88]]){ctx.fillRect(w*p[0]-28,h*p[1]-20,56,40)}ctx.fillStyle="#2c5032";for(let i=0;i<35;i++){const x=(i*97%w),y=(i*157%h);ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fill()}const px=w/2+player.position.x*3,py=h/2+player.position.z*3;ctx.fillStyle="#d8e6b8";ctx.beginPath();ctx.arc(px,py,10,0,Math.PI*2);ctx.fill();ctx.fillStyle="#c64f3d";for(const e of enemies){ctx.beginPath();ctx.arc(w/2+e.position.x*3,h/2+e.position.z*3,9,0,Math.PI*2);ctx.fill()}}};
 renderer.setSize(innerWidth,innerHeight);
}
window.addEventListener("error",e=>{const t=document.getElementById("toast");if(t){t.textContent="GAME ERROR: "+(e.message||"unknown");t.style.display="block"}});
window.addEventListener("unhandledrejection",e=>{const t=document.getElementById("toast");if(t){t.textContent="LOAD ERROR: "+String(e.reason||"unknown");t.style.display="block"}});
const hemiLight=new THREE.HemisphereLight(0xe8f2e8,0x394334,2);scene.add(hemiLight);
const sun=new THREE.DirectionalLight(0xffedcf,2.6);sun.position.set(-45,75,35);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-110;sun.shadow.camera.right=110;sun.shadow.camera.top=110;sun.shadow.camera.bottom=-110;sun.shadow.camera.near=1;sun.shadow.camera.far=220;sun.shadow.bias=-0.00025;scene.add(sun);
const moonLight=new THREE.DirectionalLight(0x9bb9e8,0);moonLight.position.set(-45,58,-30);scene.add(moonLight);
let torchOn=false,nightVisionOn=false;
const torchTarget=new THREE.Object3D();torchTarget.position.set(0,0,-24);camera.add(torchTarget);
const torchLight=new THREE.SpotLight(0xffefc7,0,58,Math.PI/7,.42,1.35);torchLight.position.set(0,0,0);torchLight.target=torchTarget;torchLight.castShadow=false;camera.add(torchLight);
const torchFill=new THREE.PointLight(0xffe8b4,0,9,2);torchFill.position.set(0,-.1,-.3);camera.add(torchFill);
function updateNightVision(){
 const night=level>=4,deep=level>=5;
 if(nightVisionOn){hemiLight.color.setHex(0x9bdaa0);hemiLight.groundColor.setHex(0x294d35);hemiLight.intensity=night?1.35:2.25;moonLight.intensity=night?1.5:0;scene.fog.near=night?45:95;scene.fog.far=night?230:260;}
 else {hemiLight.color.setHex(night?0x809ac7:level===3?0xf0a879:0xe8f2e8);hemiLight.groundColor.setHex(night?0x182337:level===3?0x514039:0x394334);hemiLight.intensity=deep?.48:night?.72:level===3?1.25:2;moonLight.intensity=deep?1.05:night?.72:0;scene.fog.near=night?28:level===3?65:95;scene.fog.far=night?155:level===3?205:260;}
 const overlay=$("nightVisionOverlay");if(overlay)overlay.style.display=nightVisionOn?"block":"none";
 const nv=$("nightVision");if(nv){nv.classList.toggle("on",nightVisionOn);nv.textContent=nightVisionOn?"NV ON":"NIGHT VISION";}
 const torch=$("torch");if(torch){torch.classList.toggle("on",torchOn);torch.textContent=torchOn?"TORCH ON":"TORCH";}
}
function toggleTorch(){torchOn=!torchOn;torchLight.intensity=torchOn?4.2:0;torchFill.intensity=torchOn?1.15:0;updateNightVision();toast(torchOn?"FLASHLIGHT ON":"FLASHLIGHT OFF")}
function toggleNightVision(){nightVisionOn=!nightVisionOn;updateNightVision();toast(nightVisionOn?"NIGHT VISION ON":"NIGHT VISION OFF")}
const moon=new THREE.Mesh(new THREE.SphereGeometry(5,20,16),new THREE.MeshBasicMaterial({color:0xdce8ff}));moon.position.set(-78,72,-112);moon.visible=false;scene.add(moon);
const starPositions=[];for(let i=0;i<260;i++){const a=Math.random()*Math.PI*2,y=42+Math.random()*95,r=150+Math.random()*45;starPositions.push(Math.cos(a)*r,y,Math.sin(a)*r)}
const starGeometry=new THREE.BufferGeometry();starGeometry.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
const stars=new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0xe8efff,size:.72,sizeAttenuation:false,transparent:true,opacity:.9}));stars.visible=false;scene.add(stars);
function applyLevelEnvironment(){
 setMapAssetLevel(level);
 const night=level>=4,deepNight=level>=5,dusk=level===3;
 const sky=deepNight?0x071326:night?0x101e35:dusk?0xb27658:0x9ba99b;
 const fog=deepNight?0x101b2c:night?0x202d43:dusk?0x9b765f:0x9ba99b;
 scene.background.setHex(sky);scene.fog.color.setHex(fog);
 scene.fog.near=night?28:dusk?65:95;scene.fog.far=night?155:dusk?205:260;
 hemiLight.color.setHex(night?0x809ac7:dusk?0xf0a879:0xe8f2e8);
 hemiLight.groundColor.setHex(night?0x182337:dusk?0x514039:0x394334);
 hemiLight.intensity=deepNight?.48:night?.72:dusk?1.25:2;
 sun.color.setHex(night?0x8094b8:dusk?0xffa36d:0xffedcf);
 sun.intensity=deepNight?.08:night?.16:dusk?1.05:2.6;
 moonLight.intensity=deepNight?1.05:night?.72:0;
 moon.visible=night;stars.visible=night;
 if(night)toast(deepNight?"LEVEL 5 — DEEP NIGHT":"LEVEL 4 — NIGHT MISSION");
 else if(dusk)toast("LEVEL 3 — SUNSET MISSION");
 updateNightVision();
}
const mat=(color,roughness=1)=>new THREE.MeshStandardMaterial({color,roughness});
const ground= new THREE.Mesh(new THREE.PlaneGeometry(420,420),mat(0x65734d));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground);
function makeGroundTexture(){const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d");x.fillStyle="#65734d";x.fillRect(0,0,512,512);for(let i=0;i<5200;i++){x.fillStyle=Math.random()>.52?"rgba(35,65,34,.20)":"rgba(190,174,112,.15)";x.beginPath();x.arc(Math.random()*512,Math.random()*512,Math.random()*2.4+.4,0,Math.PI*2);x.fill()}for(let i=0;i<90;i++){x.fillStyle="rgba(105,82,49,.10)";x.beginPath();x.ellipse(Math.random()*512,Math.random()*512,Math.random()*18+5,Math.random()*10+3,Math.random(),0,Math.PI*2);x.fill()}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(14,14);t.colorSpace=THREE.SRGBColorSpace;return t}ground.material.map=makeGroundTexture();ground.material.needsUpdate=true;
const roadMat=mat(0x77766a),concrete=mat(0x77796f),wall=mat(0x9a927e),roof=mat(0x514a40),trunk=mat(0x55402c);
function box(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
const houseBounds=[],houseWalls=[],worldObstacles=[],terraceRoutes=[],interactiveDoors=[];
function houseWall(w,h,d,m,x,y,z){const o=box(w,h,d,m,x,y,z);houseWalls.push(o);return o}
function building(x,z,w=12,d=10,h=5){
 const house={x,z,w,d,h,doorHalf:.95,windowHalf:1.05};houseBounds.push(house);
 const t=.32,front=z+d/2,back=z-d/2,left=x-w/2,right=x+w/2;
 // Four exterior walls are split around a walk-through door and two low windows.
 houseWall((w-1.9)/2,h,t,wall,x-(w+1.9)/4,h/2,front);
 houseWall((w-1.9)/2,h,t,wall,x+(w+1.9)/4,h/2,front);
 houseWall(1.9,h-2.25,t,wall,x, h-(h-2.25)/2,front);
 houseWall(w,h,t,wall,x,h/2,back);
 // Side windows are deliberately full-height openings at ground level for vaulting through.
 for(const side of [-1,1]){
  const sx=side<0?left:right;
  houseWall(t,h,(d-2.1)/2,wall,sx,h/2,z-(d+2.1)/4);
  houseWall(t,h,(d-2.1)/2,wall,sx,h/2,z+(d+2.1)/4);
  houseWall(t,h-2.15,.32,wall,sx,h-(h-2.15)/2,z);
  // window sill / lintel trim
  box(.18,.12,2.2,roof,sx,h-2.15,z);
 }
 // Interior floor, open door leaf, frame, and simple cover/furniture.
 const floor=new THREE.Mesh(new THREE.BoxGeometry(w-.5,.18,d-.5),mat(0x75634b));floor.position.set(x,.02,z);floor.receiveShadow=true;scene.add(floor);
 const door=new THREE.Group();door.position.set(x-house.doorHalf,0,front-.12);
 const leaf=new THREE.Mesh(new THREE.BoxGeometry(1.9,2.65,.12),mat(0x493523));leaf.position.set(.95,1.32,0);leaf.castShadow=true;leaf.receiveShadow=true;door.add(leaf);scene.add(door);interactiveDoors.push({pivot:door,leaf,house,open:false,angle:0,target:0});
 box(.16,2.9,.22,roof,x-1.03,1.45,front);
 box(.16,2.9,.22,roof,x+1.03,1.45,front);
 box(2.2,.16,.24,roof,x,2.82,front);
 // Interior furniture kept low enough not to block the doorway or windows.
 const tableX=x-w*.23,tableZ=z-d*.18,crateX=x+w*.22,crateZ=z-d*.22,boxX=x+w*.2,boxZ=z+d*.2;
 box(2.4,.55,1.25,mat(0x514333),tableX,.38,tableZ);
 box(1.3,.8,.7,mat(0x5d604c),crateX,.48,crateZ);
 box(1.1,.7,1.1,mat(0x66543e),boxX,.43,boxZ);
 worldObstacles.push({x:tableX,z:tableZ,hx:1.25,hz:.68,type:"table"},{x:crateX,z:crateZ,hx:.72,hz:.42,type:"crate"},{x:boxX,z:boxZ,hx:.62,hz:.62,type:"box"});
 // Roof slab gives the building a finished exterior; camera collision is handled separately.
 box(w+1,.35,d+1,roof,x,h+.18,z);
 // Reinforced rooftop terrace with a walkable exterior staircase and connecting landing.
 const stairX=right+1.75,stairStart=back-.35,stairEnd=front+.35,run=stairEnd-stairStart,stepCount=Math.max(12,Math.ceil(h/.28)),tread=run/stepCount;
 terraceRoutes.push({x:stairX,z0:stairStart,z1:stairEnd,run,height:h,bridgeZ:stairEnd,bridgeMinX:right-.25,bridgeMaxX:stairX+.8,roofY:h+.36});
 for(let i=0;i<stepCount;i++){
  const p=(i+1)/stepCount,sz=stairStart+p*run,sy=p*h;
  box(1.55,.18,tread+.08,concrete,stairX,sy-.09,sz);
  if(i%2===0)box(.12,.22,tread+.1,roof,stairX-.78,sy-.08,sz);
 }
 // Handrails on both sides and a top landing flush with the roof.
 for(const side of [-1,1]){
  const rx=stairX+side*.83;
  for(let i=0;i<=stepCount;i+=2){const p=i/stepCount;box(.12,.9,.12,roof,rx,p*h+.45,stairStart+p*run)}
  const rail=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,run),roof);rail.position.set(rx,h/2+.9,(stairStart+stairEnd)/2);rail.rotation.x=Math.atan2(h,run);scene.add(rail);
 }
 box(Math.max(1,stairX-right),.22,1.35,concrete,(stairX+right)/2,h+.24,stairEnd);
 // Low rooftop parapets leave the stair landing open for entry and exit.
 box(w,.85,.22,wall,x,h+.78,back);
 box(.22,.85,d,wall,left,h+.78,z);
 box(.22,.85,d,wall,right,h+.78,z);
 box(Math.max(1,w-2.3),.85,.22,wall,x,h+.78,front);
}
// Open combat area, roads, cover, houses and scattered trees.
const road=new THREE.Mesh(new THREE.PlaneGeometry(13,230),roadMat);road.rotation.x=-Math.PI/2;road.position.set(0,.015,0);road.receiveShadow=true;scene.add(road);
const cross=new THREE.Mesh(new THREE.PlaneGeometry(190,10),roadMat);cross.rotation.x=-Math.PI/2;cross.position.set(0,.02,0);cross.receiveShadow=true;scene.add(cross);
building(-28,-28,14,12,5);building(28,-35,12,14,6);building(-36,35,15,12,5);building(35,34,13,13,5);building(0,-68,18,14,7);building(0,67,17,13,6);
for(let i=0;i<38;i++){const a=i*2.399,r=55+(i%8)*8,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<23&&Math.abs(z)<23)continue;const g=new THREE.Group();g.position.set(x,0,z);worldObstacles.push({x,z,r:.62,type:"tree"});const t=new THREE.Mesh(new THREE.CylinderGeometry(.25,.4,3.8,7),trunk);t.position.y=1.9;g.add(t);for(let j=0;j<3;j++){const c=new THREE.Mesh(new THREE.ConeGeometry(2.4-j*.25,3.7,7),mat([0x294b31,0x345b38,0x426b3e][j]));c.position.y=3.1+j*1.2;g.add(c)}scene.add(g)}
for(let i=0;i<24;i++){const x=((i*37)%110)-55,z=((i*61)%130)-65;if(Math.abs(x)<15&&Math.abs(z)<15)continue;box(3,1.1,1.2,concrete,x,.55,z);worldObstacles.push({x,z,hx:1.7,hz:.82,type:"crate"})}
for(let i=0;i<115;i++){const x=((i*71)%178)-89,z=((i*43)%178)-89;if(Math.abs(x)<11||Math.abs(z)<9)continue;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.35+(i%4)*.16,0),mat(i%2?0x686b5b:0x777563));rock.position.set(x,.25+(i%3)*.05,z);rock.rotation.set(i*.3,i*.7,i*.2);worldObstacles.push({x,z,r:.48+(i%4)*.16,type:"rock"});rock.castShadow=true;rock.receiveShadow=true;scene.add(rock)}
for(let i=0;i<160;i++){const x=((i*29)%190)-95,z=((i*53)%190)-95;if(Math.abs(x)<9||Math.abs(z)<8)continue;const tuft=new THREE.Group();tuft.position.set(x,0,z);for(let k=0;k<3;k++){const blade=new THREE.Mesh(new THREE.ConeGeometry(.055,.55,4),mat(k%2?0x78904c:0x8a9953));blade.position.set((k-1)*.09,.25,0);blade.rotation.z=(k-1)*.22;tuft.add(blade)}scene.add(tuft)}
applyOriginalRealisticAssets(scene,renderer);
if(!fallback2D)loadOriginalMapAssets(scene,loader,({loaded,failed})=>{if(loaded)console.info(`Loaded ${loaded} original CC0 map assets${failed?`; ${failed} skipped`:""}`)}).catch(err=>console.warn("Optional world assets unavailable:",err));
const fallbackMat=mat(0x354d3c);
function walkableHeightAt(x,z){
 for(const r of terraceRoutes){
  if(Math.abs(x-r.x)<.98&&z>=r.z0-.35&&z<=r.z1+.35){
   const p=THREE.MathUtils.clamp((z-r.z0)/r.run,0,1);
   return p*r.height;
  }
  if(z>=r.bridgeZ-.8&&z<=r.bridgeZ+.8&&x>=r.bridgeMinX&&x<=r.bridgeMaxX)return r.roofY;
  // The roof deck is walkable after reaching the stair landing.
  const h=houseBounds.find(v=>Math.abs(v.h-r.height)<.01&&Math.abs((v.x+v.w/2)-r.bridgeMinX-.25)<.2);
  if(h&&x>=h.x-h.w/2&&x<=h.x+h.w/2&&z>=h.z-h.d/2&&z<=h.z+h.d/2)return r.roofY;
 }
 return 0;
}
function insideHouse(x,z,h){return Math.abs(x-h.x)<h.w/2-.35&&Math.abs(z-h.z)<h.d/2-.35}
function nearHouseOpening(x,z,h){const front=h.z+h.d/2;const atDoor=Math.abs(x-h.x)<h.doorHalf+.18&&Math.abs(z-front)<1.25;const atWindow=Math.abs(z-h.z)<h.windowHalf+.18&&(Math.abs(x-(h.x-h.w/2))<1.15||Math.abs(x-(h.x+h.w/2))<1.15);const atTerrace=terraceRoutes.some(r=>Math.abs(z-r.bridgeZ)<1.05&&x>=r.bridgeMinX-.25&&x<=r.bridgeMaxX+.25&&Math.abs(r.height-h.h)<.01);return atDoor||atWindow||atTerrace}
function canMoveThroughHouse(fromX,fromZ,toX,toZ){
 for(const h of houseBounds){const wasInside=insideHouse(fromX,fromZ,h),willBeInside=insideHouse(toX,toZ,h);
  if(wasInside!==willBeInside&&!nearHouseOpening(wasInside?fromX:toX,wasInside?fromZ:toZ,h))return false;
  if(!wasInside&&!willBeInside){const crossedX=Math.abs(fromX-h.x)<h.w/2+.45&&Math.abs(toX-h.x)<h.w/2+.45;const crossedZ=Math.abs(fromZ-h.z)<h.d/2+.45&&Math.abs(toZ-h.z)<h.d/2+.45;if(crossedX&&crossedZ&&!nearHouseOpening(toX,toZ,h))return false;}
 }
 return true;
}
function blockedByWorldObstacle(x,z,entity){const radius=entity===player ? .48 : .43;for(const o of worldObstacles){if(o.hx){if(Math.abs(x-o.x)<o.hx+radius&&Math.abs(z-o.z)<o.hz+radius)return true;}else if(Math.hypot(x-o.x,z-o.z)<o.r+radius)return true;}return false;}
function canOccupyWorld(x,z,entity){return canMoveThroughHouse(entity.position.x,entity.position.z,x,z)&&!blockedByWorldObstacle(x,z,entity)}
function moveEntityWithHouseCollision(entity,dir,speed,dt){
 const ox=entity.position.x,oz=entity.position.z,dx=dir.x*speed*dt,dz=dir.z*speed*dt;
 if(canOccupyWorld(ox+dx,oz,entity))entity.position.x=ox+dx;
 if(canOccupyWorld(entity.position.x,oz+dz,entity))entity.position.z=oz+dz;
 return Math.abs(entity.position.x-ox)+Math.abs(entity.position.z-oz)>.0001;
}
function moveWithHouseCollision(dir,speed,dt){moveEntityWithHouseCollision(player,dir,speed,dt)}
function findEnemyPathDirection(entity,target,preferred,speed,dt){
 const step=Math.max(.45,speed*dt*2.2),angles=[0,.52,-.52,1.05,-1.05,1.57,-1.57,2.35,-2.35,Math.PI];
 let best=null,bestScore=Infinity;
 for(const angle of angles){
  const c=Math.cos(angle),sn=Math.sin(angle);
  const dir=new THREE.Vector3(preferred.x*c-preferred.z*sn,0,preferred.x*sn+preferred.z*c).normalize();
  const nx=entity.position.x+dir.x*step,nz=entity.position.z+dir.z*step;
  if(!canOccupyWorld(nx,nz,entity))continue;
  const remaining=Math.hypot(target.x-nx,target.z-nz);
  const score=remaining+Math.abs(angle)*.16;
  if(score<bestScore){bestScore=score;best=dir;}
 }
 return best;
}
function makeFallback(color=0x354d3c){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.9,5,9),mat(color));body.position.y=1.15;g.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.27,14,12),mat(0xb98b69));head.position.y=2;g.add(head);const pack=new THREE.Mesh(new THREE.BoxGeometry(.55,.65,.25),mat(0x282e29));pack.position.set(0,1.3,-.36);g.add(pack);return g}
function fitModel(model){model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());const s=2.8/Math.max(size.y,.01);model.scale.setScalar(s);model.position.set(-center.x*s,-b.min.y*s,-center.z*s);return model}

const outfitNames=["WOODLAND RECRUIT","FIELD TACTICAL","DESERT RAIDER","NIGHT OPS","ELITE COMMANDO"];let selectedOutfitTier=1;
function applyLevelOutfit(model=player){
 if(!model)return;
 if(model.userData.levelOutfit){model.remove(model.userData.levelOutfit);model.userData.levelOutfit.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}
 const tier=Math.max(1,Math.min(5,selectedOutfitTier)),gear=new THREE.Group();
 {
  const palette=[0x53634a,0x344b3b,0x80613b,0x1c302c,0x263c35],accent=[0x8b9b63,0x667b52,0xc29a55,0x526b62,0xd1b45d];
  const armor=new THREE.MeshStandardMaterial({color:palette[tier-1],roughness:.82,metalness:.12});
  const trim=new THREE.MeshStandardMaterial({color:accent[tier-1],roughness:.58,metalness:.22});
  const dark=new THREE.MeshStandardMaterial({color:0x202923,roughness:.9});
  const add=(geo,material,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;gear.add(m);};
  // Original layered tactical outfit pieces: vest, webbing, shoulder pads, gloves, boots and field pouches.
  add(new THREE.BoxGeometry(.76,.66,.34),armor,0,1.34,-.015);
  add(new THREE.BoxGeometry(.78,.09,.37),dark,0,1.03,-.015);
  for(const side of [-1,1]){add(new THREE.BoxGeometry(.23,.34,.25),dark,side*.19,.22,-.015);add(new THREE.BoxGeometry(.25,.14,.38),armor,side*.19,.08,-.035);add(new THREE.BoxGeometry(.16,.19,.18),dark,side*.57,1.34,-.01);add(new THREE.BoxGeometry(.13,.17,.16),trim,side*.56,.91,-.02)}
  add(new THREE.BoxGeometry(.79,.12,.36),trim,0,1.66,-.02);
  for(const side of [-1,1]){
   add(new THREE.SphereGeometry(.23,10,8),tier>=4?trim:armor,side*.47,1.69,0,0,0,side*.12);
   add(new THREE.BoxGeometry(.22,.18,.3),dark,side*.23,.62,-.015);
  }
  // Field pack, belt pouches and protective helmet.
  add(new THREE.BoxGeometry(.48,.62,.24),dark,0,1.39,.29);
  for(const side of [-1,1])add(new THREE.BoxGeometry(.18,.22,.16),trim,side*.31,1.12,-.2);
  if(tier>=2){
   add(new THREE.SphereGeometry(.34,14,10,0,Math.PI*2,0,Math.PI*.56),armor,0,2.48,0);
   add(new THREE.BoxGeometry(.48,.055,.12),trim,0,2.42,-.12);
  }
  if(tier>=3){
   add(new THREE.BoxGeometry(.9,.16,.38),trim,0,1.12,-.03);
   add(new THREE.BoxGeometry(.22,.34,.24),armor,-.49,1.35,0);
   add(new THREE.BoxGeometry(.22,.34,.24),armor,.49,1.35,0);
  }
  if(tier>=4){
   const badge=new THREE.MeshStandardMaterial({color:0xf0cf69,metalness:.65,roughness:.3,emissive:0x49340b,emissiveIntensity:.35});
   add(new THREE.BoxGeometry(.16,.18,.035),badge,0,1.42,-.205);
   add(new THREE.TorusGeometry(.18,.025,6,16),badge,0,2.49,-.08,Math.PI/2,0,0);
  }
 }
 model.add(gear);model.userData.levelOutfit=gear;
 const label=$( "outfit" );if(label)label.textContent=outfitNames[tier-1];
}

function buildRifle(){
 const g=new THREE.Group();
 const dark=mat(0x202522,.55),black=mat(0x111715,.42),metal=mat(0x59615f,.28),steel=mat(0x343b39,.32),poly=mat(0x303a36,.62),wood=mat(0x514333);
 const part=(geo,material,x,y,z,rx=0,ry=0,rz=0)=>{const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
 const box=(w,h,d,material,x,y,z,rx=0,ry=0,rz=0)=>part(new THREE.BoxGeometry(w,h,d),material,x,y,z,rx,ry,rz);
 const tube=(r1,r2,len,material,x,y,z,rx=Math.PI/2)=>part(new THREE.CylinderGeometry(r1,r2,len,12),material,x,y,z,rx);
 // Main receiver and upper receiver
 box(.19,.2,.68,dark,.32,1.28,-.55);
 box(.17,.075,.76,steel,.32,1.405,-.58);
 box(.205,.12,.34,poly,.32,1.27,-.92);
 // Handguard with cooling slots and top rail
 box(.18,.17,.52,poly,.32,1.29,-1.02);
 for(let side of [-1,1])for(let n=0;n<5;n++)box(.012,.035,.055,black,.32+side*.094,1.29,-.86-n*.075,0,0,side*.08);
 box(.075,.045,.66,black,.32,1.51,-.66);
 for(let n=0;n<9;n++)box(.018,.018,.055,metal,.32,1.54,-.37-n*.07);
 // Barrel, gas tube and detailed muzzle brake
 tube(.027,.027,.78,metal,.32,1.31,-1.39);
 tube(.045,.045,.18,steel,.32,1.31,-1.83);
 for(let n=0;n<3;n++)box(.095,.018,.035,black,.32,1.31,-1.78-n*.045);
 tube(.018,.018,.48,steel,.32,1.43,-1.2);
 // Rear stock and buffer tube
 tube(.045,.045,.28,metal,.32,1.28,-.04);
 box(.14,.16,.42,wood,.32,1.28,.22,0,0,0);
 box(.16,.19,.12,black,.32,1.28,.43);
 box(.145,.06,.27,poly,.32,1.18,.24);
 // Pistol grip and magazine
 box(.13,.25,.16,poly,.32,1.12,-.18,.22,0,0);
 box(.105,.32,.18,black,.32,1.04,-.72,-.12,0,0);
 box(.11,.055,.19,steel,.32,.88,-.72,-.12,0,0);
 // Sights and charging handle
 box(.07,.11,.09,metal,.32,1.49,-.43);
 box(.13,.035,.055,black,.32,1.55,-.43);
 box(.12,.045,.1,steel,.32,1.43,-.16);
 box(.055,.06,.13,black,.42,1.35,-.5);
 // Front sight block
 box(.105,.1,.09,steel,.32,1.42,-1.57);
 box(.025,.13,.035,black,.32,1.52,-1.57);
 // Flash is kept at the exact muzzle coordinates used by shooting logic
 const flash=new THREE.Mesh(new THREE.SphereGeometry(.16,10,10),new THREE.MeshBasicMaterial({color:0xffd16a}));
 flash.position.set(.32,1.31,-1.58);flash.visible=false;g.add(flash);g.userData.flash=flash;
 const flashLight=new THREE.PointLight(0xffb347,0,4);flashLight.position.set(.32,1.31,-1.58);g.add(flashLight);g.userData.flashLight=flashLight;
 g.userData.weaponName="Detailed Assault Rifle";return g
}
function fitPlayerWeapon(g){g.scale.setScalar(.8);g.position.set(.064,.256,0);return g;}
function buildPistol(){const g=new THREE.Group(),dark=mat(0x202522,.5),metal=mat(0x626966,.28),black=mat(0x111715,.42);const box=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};const tube=(r,len,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,12),m);o.rotation.x=Math.PI/2;o.position.set(x,y,z);g.add(o);return o};box(.14,.16,.38,dark,.32,1.28,-.55);box(.15,.07,.48,metal,.32,1.39,-.58);box(.12,.25,.15,black,.32,1.12,-.35);box(.1,.29,.13,metal,.32,1.02,-.66);box(.08,.04,.12,black,.32,.87,-.66);tube(.025,.36,metal,.32,1.31,-.96);box(.07,.07,.09,black,.32,1.42,-.42);box(.06,.06,.08,metal,.32,1.43,-.78);const flash=new THREE.Mesh(new THREE.SphereGeometry(.12,8,8),new THREE.MeshBasicMaterial({color:0xffd16a}));flash.position.set(.32,1.31,-1.13);flash.visible=false;g.add(flash);g.userData.flash=flash;const light=new THREE.PointLight(0xffb347,0,3);light.position.copy(flash.position);g.add(light);g.userData.flashLight=light;g.userData.weaponName="Backup Pistol";return g}
function buildExtraWeapon(kind){const g=new THREE.Group(),dark=mat(0x202522,.5),metal=mat(0x626966,.28),poly=mat(0x303a36,.62),black=mat(0x111715,.42);const part=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};const b=(w,h,d,m,x,y,z)=>part(new THREE.BoxGeometry(w,h,d),m,x,y,z);const tube=(r,len,m,x,y,z)=>{const o=part(new THREE.CylinderGeometry(r,r,len,12),m,x,y,z);o.rotation.x=Math.PI/2;return o};
 if(kind==="shotgun"){b(.2,.2,.7,dark,.32,1.28,-.55);b(.18,.16,.62,poly,.32,1.27,-1.02);tube(.045,.9,metal,.32,1.31,-1.42);tube(.06,.52,black,.32,1.15,-.98);b(.14,.16,.4,poly,.32,1.28,.15);}
 else if(kind==="sniper"){b(.18,.18,.72,dark,.32,1.28,-.55);b(.13,.13,.9,poly,.32,1.28,-1.25);tube(.025,1.25,metal,.32,1.31,-1.55);b(.12,.16,.62,poly,.32,1.27,.22);tube(.07,.32,black,.32,1.56,-.55);tube(.09,.12,metal,.32,1.56,-.55);}
 else if(kind==="smg"){b(.18,.18,.55,dark,.32,1.28,-.55);b(.16,.16,.5,poly,.32,1.28,-.95);tube(.035,.58,metal,.32,1.31,-1.28);b(.12,.22,.16,black,.32,1.08,-.62);b(.12,.16,.32,poly,.32,1.28,.08);}
 else {const body=part(new THREE.SphereGeometry(.16,14,12),dark,.32,1.28,-.55);body.scale.set(.9,1.1,1.15);b(.08,.23,.12,poly,.32,1.07,-.55);b(.12,.05,.12,metal,.32,1.45,-.55);}
 const flash=new THREE.Mesh(new THREE.SphereGeometry(.14,8,8),new THREE.MeshBasicMaterial({color:0xffd16a}));flash.position.set(.32,1.31,-(kind==="shotgun"?1.87:kind==="sniper"?2.18:kind==="smg"?1.57:0.8));flash.visible=false;g.add(flash);g.userData.flash=flash;const light=new THREE.PointLight(0xffb347,0,3);light.position.copy(flash.position);g.add(light);g.userData.flashLight=light;g.userData.weaponName=kind;return g}
let rifleWeapon=fitPlayerWeapon(buildRifle()),pistolWeapon=fitPlayerWeapon(buildPistol()),shotgunWeapon=fitPlayerWeapon(buildExtraWeapon("shotgun")),sniperWeapon=fitPlayerWeapon(buildExtraWeapon("sniper")),smgWeapon=fitPlayerWeapon(buildExtraWeapon("smg")),grenadeWeapon=fitPlayerWeapon(buildExtraWeapon("grenade")),weapon=rifleWeapon;let player=makeFallback(0x384b45);player.add(rifleWeapon);player.add(pistolWeapon);player.add(shotgunWeapon);player.add(sniperWeapon);player.add(smgWeapon);player.add(grenadeWeapon);pistolWeapon.visible=false;shotgunWeapon.visible=false;sniperWeapon.visible=false;smgWeapon.visible=false;grenadeWeapon.visible=false;scene.add(player);player.position.set(0,0,10);
const weaponOrder=["rifle","pistol","shotgun","sniper","smg","grenade"];
const weaponData={rifle:{mag:30,ammo:30,reserve:90,damage:34,rate:170},pistol:{mag:12,ammo:12,reserve:48,damage:24,rate:300},shotgun:{mag:6,ammo:6,reserve:30,damage:78,rate:850},sniper:{mag:5,ammo:5,reserve:20,damage:100,rate:1100},smg:{mag:35,ammo:35,reserve:105,damage:19,rate:95},grenade:{mag:3,ammo:3,reserve:0,damage:100,rate:900}};
const weaponModels={rifle:()=>rifleWeapon,pistol:()=>pistolWeapon,shotgun:()=>shotgunWeapon,sniper:()=>sniperWeapon,smg:()=>smgWeapon,grenade:()=>grenadeWeapon};
const grenadeProjectiles=[];
function setScopedBodyHidden(hidden){if(!player)return;const weaponGroups=new Set([rifleWeapon,pistolWeapon,shotgunWeapon,sniperWeapon,smgWeapon,grenadeWeapon]);player.traverse(o=>{if(!o.isMesh)return;let p=o,isWeapon=false;while(p&&p!==player){if(weaponGroups.has(p)){isWeapon=true;break}p=p.parent;}if(isWeapon)return;if(o.userData.scopeOriginalVisible===undefined)o.userData.scopeOriginalVisible=o.visible;o.visible=hidden?false:o.userData.scopeOriginalVisible;});}
 function syncAimView(){const scoped=aiming&&weaponType==="sniper";camera.fov=scoped?22:aiming?48:66;camera.updateProjectionMatrix();setScopedBodyHidden(scoped);const overlay=$("scopeOverlay");if(overlay)overlay.style.display=scoped?"block":"none";const reticle=$("aimReticle");if(reticle){reticle.style.display="block";reticle.classList.remove("firing")}}
function equipWeapon(kind){weaponType=kind;weapon=weaponModels[kind]();for(const [k,get] of Object.entries(weaponModels))get().visible=k===kind;ammo=weaponData[kind].ammo;reserve=weaponData[kind].reserve;fireHeld=false;lastShot=0;syncAimView();updateUI();$("switchWeapon").textContent="↶";toast(kind.toUpperCase()+" EQUIPPED")}
function switchWeapon(){if(!gameStarted||gameOver||isReloading)return;const i=weaponOrder.indexOf(weaponType);equipWeapon(weaponOrder[(i+1)%weaponOrder.length])}

let playerReady=false,selectedCharacter="Elena",enemyTemplate=null,enemyAnimations=[],enemyElenaTemplate=null,enemyElenaAnimations=[],playerMixer=null,playerMoveAction=null,playerWalkAction=null,playerRunAction=null,playerIdleAction=null,playerShootAction=null,playerAimAction=null,playerJumpAction=null,playerReloadAction=null;const enemies=[],bullets=[],enemyBullets=[],effects=[];
let health=100,kills=0,shotsFired=0,shotsHit=0,gameStartedAt=0,ammo=30,reserve=90,rifleAmmo=30,rifleReserve=90,pistolAmmo=12,pistolReserve=48,weaponType="rifle",level=1,gameStarted=false,gameOver=false,playerDying=false,playerDeathElapsed=0,isReloading=false,reloadTimer=0,crouched=false,sprinting=false,autoSprint=false,aiming=false,lookBack=false,yaw=0,pitch=.12,camDistance=7,moveX=0,moveY=0,jumpV=0,isJumping=false,fireHeld=false,lastShot=0,lastEnemyShot=0,recoil=0,firePose=0;
let soundOn=true,audioCtx=null,lootCrates=[],sfxBus=null,ambienceSource=null,ambienceGain=null,ambienceFilter=null,birdTimer=null,footstepClock=0,footstepSide=0;
let musicOn=true,musicVolume=.34,musicTimer=null,musicStep=0,musicScene="lobby",musicGain=null,musicCombatTimer=null;
const musicPatterns={lobby:{tempo:390,scale:[0,3,7,10,7,3,5,7,0,3,8,10,7,5,3,2],root:110,chord:[0,3,7]},battle:{tempo:300,scale:[0,3,5,7,10,7,5,3,0,3,7,10,12,10,7,5],root:82.41,chord:[0,3,7]},combat:{tempo:210,scale:[0,7,10,12,10,7,5,3,0,7,12,15,12,10,7,5],root:73.42,chord:[0,3,7]},victory:{tempo:430,scale:[0,4,7,12,11,9,7,4,0,4,7,12,16,14,12,7],root:98,chord:[0,4,7]},defeat:{tempo:470,scale:[0,3,5,3,0,-2,0,3,0,3,5,7,5,3,0,-2],root:73.42,chord:[0,3,5]}};
function ensureAudio(){try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==="suspended")audioCtx.resume();if(!musicGain){musicGain=audioCtx.createGain();musicGain.gain.value=0;musicGain.connect(audioCtx.destination)}return true}catch(e){return false}}
function synthMusicNote(freq,duration,volume,wave="sine",filter=1800){if(!audioCtx||!musicGain||!musicOn)return;const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain(),f=audioCtx.createBiquadFilter();o.type=wave;o.frequency.setValueAtTime(freq,t);f.type="lowpass";f.frequency.setValueAtTime(filter,t);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.045);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(f);f.connect(g);g.connect(musicGain);o.start(t);o.stop(t+duration+.02)}
function musicTick(){if(!musicOn||!audioCtx||audioCtx.state!=="running")return;const p=musicPatterns[musicScene]||musicPatterns.lobby,s=musicStep%16,base=p.root;if(s%8===0){p.chord.forEach((n,i)=>synthMusicNote(base*Math.pow(2,n/12),1.85,i===0?.052:.027,"triangle",620));synthMusicNote(base/2,1.2,.075,"sine",260)}if(s%2===0)synthMusicNote(base*Math.pow(2,p.scale[s]/12),.42,.035,"triangle",950);if(s%4===2)synthMusicNote(base*2*Math.pow(2,p.scale[(s+3)%16]/12),.24,musicScene==="combat"?.028:.018,"sine",2200);if(musicScene==="combat"&&s%4===0)synthMusicNote(48,.12,.025,"sawtooth",180);musicStep++}
function playCombatMusic(){if(musicCombatTimer)clearTimeout(musicCombatTimer);setMusicScene("combat");musicCombatTimer=setTimeout(()=>{if(gameStarted&&!gameOver)setMusicScene("battle")},8500)}
function setMusicScene(scene){if(!musicPatterns[scene])scene="lobby";musicScene=scene;musicStep=0;if(!ensureAudio())return;musicGain.gain.setTargetAtTime(musicOn?musicVolume:0,audioCtx.currentTime,.65);if(musicTimer){clearInterval(musicTimer);musicTimer=null}if(musicOn)musicTimer=setInterval(musicTick,musicPatterns[scene].tempo)}
function setMusicEnabled(on){musicOn=!!on;if(!ensureAudio())return;musicGain.gain.setTargetAtTime(musicOn?musicVolume:0,audioCtx.currentTime,.25);if(musicTimer){clearInterval(musicTimer);musicTimer=null}if(musicOn){musicStep=0;musicTimer=setInterval(musicTick,musicPatterns[musicScene].tempo)}}
function setMusicVolume(v){musicVolume=Math.max(0,Math.min(.65,Number(v)||0));if(musicGain&&audioCtx)musicGain.gain.setTargetAtTime(musicOn?musicVolume:0,audioCtx.currentTime,.15)}

function soundBus(){if(!ensureAudio())return null;if(!sfxBus){sfxBus=audioCtx.createGain();sfxBus.gain.value=1;sfxBus.connect(audioCtx.destination)}return sfxBus}
function playTone(freq=180,duration=.08,kind="square",volume=.035){if(!soundOn)return;try{const bus=soundBus();if(!bus)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=kind;o.frequency.setValueAtTime(freq,audioCtx.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(35,freq*.48),audioCtx.currentTime+duration);g.gain.setValueAtTime(volume,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(bus);o.start();o.stop(audioCtx.currentTime+duration)}catch(e){}}
function playNoiseBurst(duration=.18,volume=.12,filterFreq=1400,pan=0){if(!soundOn)return;try{const bus=soundBus();if(!bus)return;const t=audioCtx.currentTime,n=Math.max(1,Math.floor(audioCtx.sampleRate*duration)),buf=audioCtx.createBuffer(1,n,audioCtx.sampleRate),data=buf.getChannelData(0);for(let i=0;i<n;i++){const x=i/n;data[i]=(Math.random()*2-1)*Math.pow(1-x,2.6)}const src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain(),p=audioCtx.createStereoPanner();src.buffer=buf;filter.type="bandpass";filter.frequency.setValueAtTime(filterFreq,t);filter.Q.value=.8;gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);p.pan.value=Math.max(-1,Math.min(1,pan));src.connect(filter);filter.connect(gain);gain.connect(p);p.connect(bus);src.start(t)}catch(e){}}
function soundPanFromWorld(pos){if(!pos||!player)return 0;const to=pos.clone().sub(player.position);const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));return THREE.MathUtils.clamp(to.normalize().dot(right),-1,1)}
function playGunshot(position=null,enemy=false){if(!soundOn)return;try{const bus=soundBus();if(!bus)return;const t=audioCtx.currentTime,pan=enemy?soundPanFromWorld(position):0,p=audioCtx.createStereoPanner();p.pan.setValueAtTime(pan,t);p.connect(bus);const comp=audioCtx.createDynamicsCompressor();comp.threshold.setValueAtTime(-12,t);comp.knee.setValueAtTime(6,t);comp.ratio.setValueAtTime(9,t);comp.attack.setValueAtTime(.002,t);comp.release.setValueAtTime(.18,t);comp.connect(p);const n=Math.floor(audioCtx.sampleRate*.24),buf=audioCtx.createBuffer(1,n,audioCtx.sampleRate),data=buf.getChannelData(0);for(let i=0;i<n;i++){const x=i/n;data[i]=(Math.random()*2-1)*Math.pow(1-x,3.4)}const noise=audioCtx.createBufferSource(),bp=audioCtx.createBiquadFilter(),ng=audioCtx.createGain();noise.buffer=buf;bp.type="bandpass";bp.frequency.setValueAtTime(1500,t);bp.Q.value=.72;ng.gain.setValueAtTime(.78,t);ng.gain.exponentialRampToValueAtTime(.001,t+.22);noise.connect(bp);bp.connect(ng);ng.connect(comp);noise.start(t);const boom=audioCtx.createOscillator(),bg=audioCtx.createGain();boom.type="sine";boom.frequency.setValueAtTime(118,t);boom.frequency.exponentialRampToValueAtTime(38,t+.21);bg.gain.setValueAtTime(.72,t);bg.gain.exponentialRampToValueAtTime(.001,t+.22);boom.connect(bg);bg.connect(comp);boom.start(t);boom.stop(t+.23);const crack=audioCtx.createOscillator(),cg=audioCtx.createGain();crack.type="triangle";crack.frequency.setValueAtTime(1100,t);crack.frequency.exponentialRampToValueAtTime(210,t+.065);cg.gain.setValueAtTime(.34,t);cg.gain.exponentialRampToValueAtTime(.001,t+.07);crack.connect(cg);cg.connect(comp);crack.start(t);crack.stop(t+.075);const delay=audioCtx.createDelay(.35),echo=audioCtx.createGain(),low=audioCtx.createBiquadFilter();delay.delayTime.value=enemy?.16:.095;echo.gain.value=enemy?.20:.13;low.type="lowpass";low.frequency.value=900;comp.connect(delay);delay.connect(low);low.connect(echo);echo.connect(bus);setTimeout(()=>{try{p.disconnect()}catch(e){}},520)}catch(e){}}
function playFootstep(){if(!soundOn||!gameStarted)return;const low=crouched?.035:sprinting||autoSprint?.095:.065;playNoiseBurst(.075,low,footstepSide++%2?480:720);playTone(crouched?68:sprinting||autoSprint?92:78,.085,"sine",crouched?.018:.032)}
function playReloadSound(){playTone(420,.045,"square",.025);setTimeout(()=>playTone(255,.055,"square",.028),180);setTimeout(()=>playTone(520,.065,"triangle",.022),920)}
function playExplosionSound(){if(!soundOn)return;playNoiseBurst(.8,.42,420);playTone(78,.72,"sine",.22);setTimeout(()=>playNoiseBurst(.5,.13,950),90);setTimeout(()=>playTone(42,.65,"sine",.12),130)}
function setGameAmbience(on){if(!ensureAudio())return;if(!on){if(ambienceSource){try{ambienceSource.stop()}catch(e){}ambienceSource=null}if(birdTimer){clearTimeout(birdTimer);birdTimer=null}return}if(ambienceSource)return;const n=audioCtx.sampleRate*3,buf=audioCtx.createBuffer(1,n,audioCtx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*.45;ambienceSource=audioCtx.createBufferSource();ambienceSource.buffer=buf;ambienceSource.loop=true;ambienceFilter=audioCtx.createBiquadFilter();ambienceFilter.type="lowpass";ambienceFilter.frequency.value=520;ambienceGain=audioCtx.createGain();ambienceGain.gain.value=soundOn?.045:0;ambienceSource.connect(ambienceFilter);ambienceFilter.connect(ambienceGain);ambienceGain.connect(audioCtx.destination);ambienceSource.start();const bird=()=>{if(!gameStarted||gameOver||!soundOn){birdTimer=setTimeout(bird,9000);return}const f=1450+Math.random()*950;playTone(f,.18,"sine",.012);setTimeout(()=>playTone(f*1.22,.22,"sine",.009),150);birdTimer=setTimeout(bird,9000+Math.random()*11000)};birdTimer=setTimeout(bird,5000+Math.random()*5000)}

function dropLoot(pos){const g=new THREE.Group();const crate=new THREE.Mesh(new THREE.BoxGeometry(.8,.65,.8),mat(0x8b713d));crate.position.y=.34;g.add(crate);const stripe=new THREE.Mesh(new THREE.BoxGeometry(.84,.12,.84),mat(0xd1b45e));stripe.position.y=.4;g.add(stripe);g.position.copy(pos);scene.add(g);lootCrates.push(g)}
function collectLoot(){for(let i=lootCrates.length-1;i>=0;i--){if(player.position.distanceTo(lootCrates[i].position)<3){reserve=Math.min(240,reserve+30);health=Math.min(100,health+12);scene.remove(lootCrates[i]);lootCrates.splice(i,1);playTone(650,.12,"sine",.05);toast("SUPPLY COLLECTED +AMMO +HEALTH");updateUI()}}}
const clock=new THREE.Clock();
function cachePoseBones(model){const bones=[];model.traverse(o=>{if(o.isBone){const n=o.name.toLowerCase().replace(/[^a-z]/g,"");bones.push({bone:o,name:n,base:o.rotation.clone()})}});model.userData.poseBones=bones}
function applyCharacterPose(model,isPlayer=false){const bones=model.userData.poseBones||[];if(!isPlayer||!bones.length)return;for(const p of bones){const o=p.poseOffset||{x:0,y:0,z:0};p.bone.rotation.x-=o.x;p.bone.rotation.y-=o.y;p.bone.rotation.z-=o.z;p.poseOffset={x:0,y:0,z:0}}const find=re=>bones.filter(p=>re.test(p.name));const set=(re,axis,amount)=>find(re).forEach(p=>{p.bone.rotation[axis]+=amount;p.poseOffset[axis]+=amount});if(crouched){set(/upleg|thigh|upperleg|femur/,"x",-.48);set(/leg|calf|shin|lowerleg/,"x",.82);set(/hips|pelvis/,"x",-.16);set(/spine|chest/,"x",.12)}if(aiming||firePose>0){/* Procedural two-hand rifle hold layered over the character animation. */set(/upperarm|arm.*shoulder|shoulder/,"x",-.48);set(/forearm|lowerarm/,"x",-.34);set(/spine|chest/,"x",-.09)}if(aiming){set(/clavicle|collar/,"x",-.09);set(/hand|wrist/,"x",-.14)}if(firePose>0){const kick=Math.min(1,firePose/.18);set(/upperarm|arm.*shoulder|shoulder/,"z",-.12*kick);set(/forearm|lowerarm/,"z",-.08*kick);set(/spine|chest/,"x",-.06*kick)}}
function animateEnemyArms(enemy,kick=.12){
 const bones=enemy.userData.poseBones||[];
 for(const p of bones){
  if(/upperarm|arm.*shoulder|shoulder/.test(p.name))p.bone.rotation.x=-.52;
  else if(/forearm|lowerarm/.test(p.name))p.bone.rotation.x=-.38+kick;
  else if(/hand|wrist/.test(p.name))p.bone.rotation.x=-.16;
 }
}
function applyFallbackReloadPose(model,active,elapsed=0){if(!active||model.userData.reloadAction)return;const bones=model.userData.poseBones||[];const phase=THREE.MathUtils.clamp(elapsed/1.5,0,1);for(const p of bones){if(/upperarm|arm|forearm|lowerarm|hand|wrist/.test(p.name)){p.bone.rotation.copy(p.base);if(/upperarm|arm/.test(p.name))p.bone.rotation.x+=-.42+Math.sin(phase*Math.PI*4)*.12;if(/forearm|lowerarm/.test(p.name))p.bone.rotation.x+=.58;if(/hand|wrist/.test(p.name))p.bone.rotation.x+=.18}}}
function setupCharacterAnimations(model,clips,isPlayer=false){cachePoseBones(model);if(!clips||!clips.length)return null;const mixer=new THREE.AnimationMixer(model);const find=words=>clips.find(c=>words.test(c.name));const idle=find(/idle|stand|breath/i)||clips[0];const walk=find(/^walk$|walk/i);const run=find(/run|jog|sprint/i);const move=walk||run||find(/move|locomotion/i)||idle;const crouchClip=find(/crouch|squat|kneel/i);const aimClip=find(/^(pistol aim|rifle aim|aim)$/i)||find(/aim|ads|riflehold/i);const shootClip=find(/^(shoot a gun|fire a gun|pistol shot|rifle shot)$/i)||find(/shoot|fire|attack|rifle/i);const hitClip=find(/hit.?react|react.?hit|hurt|stagger|flinch|take.?damage/i);const hitAction=hitClip?mixer.clipAction(hitClip):null;const jumpClip=find(/jump|leap|hop/i);const reloadClip=find(/reload|reloading|magazine|ammo/i);const reloadAction=reloadClip?mixer.clipAction(reloadClip):null;const deathClip=find(/death|die|dying|fall|knockout/i);const deathAction=deathClip?mixer.clipAction(deathClip):null;const crouchAction=crouchClip?mixer.clipAction(crouchClip):null;const aimAction=aimClip?mixer.clipAction(aimClip):null;const shootAction=shootClip?mixer.clipAction(shootClip):null;if(aimAction){aimAction.setLoop(THREE.LoopRepeat,Infinity);aimAction.enabled=true;aimAction.setEffectiveWeight(0)}const jumpAction=jumpClip?mixer.clipAction(jumpClip):null;const idleAction=mixer.clipAction(idle);const moveAction=mixer.clipAction(move);const walkAction=walk?mixer.clipAction(walk):moveAction;const runAction=run?mixer.clipAction(run):null;if(!isPlayer&&moveAction)moveAction.timeScale=.62;idleAction.play();for(const a of new Set([moveAction,walkAction,runAction]))if(a&&a!==idleAction){a.play();a.enabled=true;a.setEffectiveWeight(0)}for(const a of [shootAction,hitAction,jumpAction,reloadAction,deathAction])if(a){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true;a.enabled=true;a.setEffectiveWeight(0)}model.userData.deathAction=deathAction;model.userData.idleAction=idleAction;model.userData.moveAction=moveAction;model.userData.walkAction=walkAction;model.userData.runAction=runAction;model.userData.crouchAction=crouchAction;model.userData.aimAction=aimAction;model.userData.shootAction=shootAction;model.userData.hitAction=hitAction;model.userData.jumpAction=jumpAction;model.userData.reloadAction=reloadAction;if(isPlayer){playerMixer=mixer;playerIdleAction=idleAction;playerMoveAction=moveAction;playerWalkAction=walkAction;playerRunAction=runAction;playerShootAction=shootAction;playerAimAction=aimAction;playerJumpAction=jumpAction;playerReloadAction=reloadAction;mixer.addEventListener("finished",e=>{if(e.action===playerShootAction||e.action===playerJumpAction||e.action===playerReloadAction)e.action.fadeOut(.12);if(e.action===playerShootAction&&aiming&&playerAimAction)playerAimAction.reset().fadeIn(.12).play()})}return mixer}
function setPlayerModel(model,clips,label){const old=player;player=fitModel(model);player.position.copy(old.position);player.rotation.copy(old.rotation);rifleWeapon=fitPlayerWeapon(buildRifle());pistolWeapon=fitPlayerWeapon(buildPistol());shotgunWeapon=fitPlayerWeapon(buildExtraWeapon("shotgun"));sniperWeapon=fitPlayerWeapon(buildExtraWeapon("sniper"));smgWeapon=fitPlayerWeapon(buildExtraWeapon("smg"));grenadeWeapon=fitPlayerWeapon(buildExtraWeapon("grenade"));weapon=weaponModels[weaponType]();for(const [k,get] of Object.entries(weaponModels)){get().rotation.y=Math.PI;player.add(get());get().visible=k===weaponType;}scene.remove(old);scene.add(player);setupCharacterAnimations(player,clips,true);applyLevelOutfit(player);playerReady=true;toast(label)}
function replaceFallbackEnemies(character,template,clips){enemies.forEach((e,i)=>{if(!e.userData.fallback||e.userData.character!==character)return;const m=cloneSkinnedModel(template);fitModel(m);m.position.copy(e.position);m.rotation.copy(e.rotation);m.userData={...e.userData,fallback:false};m.userData.mixer=setupCharacterAnimations(m,clips);scene.remove(e);enemies[i]=m;scene.add(m)})}
function loadModels(){loader.load("./models/marcus.glb",g=>{enemyTemplate=g.scene;enemyAnimations=g.animations||[];enemyTemplate.traverse(o=>{if(o.isMesh){o.visible=true;o.castShadow=true;o.receiveShadow=true}});enhanceCharacterMaterials(enemyTemplate);if(selectedCharacter==="Marcus")setPlayerModel(cloneSkinnedModel(enemyTemplate),enemyAnimations,gameStarted?"MARCUS READY":"");replaceFallbackEnemies("Marcus",enemyTemplate,enemyAnimations);toast("MARCUS MODEL READY");},undefined,err=>{console.error("Marcus model load failed:",err);toast("MARCUS LOAD FAILED — CHECK MODEL FILE")});Promise.all([loader.loadAsync("./models/elena.glb"),loader.loadAsync("./models/elena-locomotion.glb")]).then(([combat,locomotion])=>{enemyElenaTemplate=combat.scene;enemyElenaAnimations=[...combat.animations,...locomotion.animations];enemyElenaTemplate.traverse(o=>{if(o.isMesh){o.visible=true;o.castShadow=true;o.receiveShadow=true}});enhanceCharacterMaterials(enemyElenaTemplate);if(selectedCharacter==="Elena")setPlayerModel(cloneSkinnedModel(enemyElenaTemplate),enemyElenaAnimations,gameStarted?"ELENA READY — IDLE / WALK / SHOOT / JUMP":"");replaceFallbackEnemies("Elena",enemyElenaTemplate,enemyElenaAnimations);toast("ELENA MODEL READY");}).catch(err=>{console.error("Elena model load failed:",err);toast("ELENA MODEL LOAD FAILED")})}
function addEnemyHealthBar(enemy){const group=new THREE.Group();const back=new THREE.Mesh(new THREE.PlaneGeometry(1.35,.16),new THREE.MeshBasicMaterial({color:0x171b18,transparent:true,opacity:.9,depthTest:false}));back.position.z=0;back.renderOrder=20;const fill=new THREE.Mesh(new THREE.PlaneGeometry(1.25,.09),new THREE.MeshBasicMaterial({color:0x36e05b,depthTest:false}));fill.position.set(0,0,.012);fill.renderOrder=21;group.add(back,fill);group.position.set(0,3.15,0);group.userData.fill=fill;group.userData.maxWidth=1.25;enemy.add(group);enemy.userData.healthBar=group;enemy.userData.healthFill=fill;}function damageEnemy(enemy,amount){if(!enemy||enemy.userData.dead)return;shotsHit++;enemy.userData.hp=Math.max(0,enemy.userData.hp-amount);if(enemy.userData.hp>0){enemy.userData.hitTimer=.34;enemy.userData.hitLean=(Math.random()<.5?-1:1)*.2;const hit=enemy.userData.hitAction;if(hit){hit.reset();hit.setLoop(THREE.LoopOnce,1);hit.clampWhenFinished=true;hit.setEffectiveWeight(1);hit.fadeIn(.07).play();}}const ratio=THREE.MathUtils.clamp(enemy.userData.hp/100,0,1);const fill=enemy.userData.healthFill;if(fill){fill.scale.x=ratio;fill.position.x=-(1-ratio)*.625;fill.material.color.set(ratio>.6?0x36e05b:ratio>.3?0xffc247:0xff3939);}if(enemy.userData.hp<=0)triggerDeath(enemy)}
function spawnEnemies(){enemies.forEach(e=>scene.remove(e));enemies.length=0;const count=4+level*2,pts=[];for(let i=0;i<count;i++){const a=Math.PI*2*i/count+(Math.random()-.5)*.4,r=40+Math.random()*25;pts.push([Math.cos(a)*r,Math.sin(a)*r])}pts.forEach((p,i)=>{const character=i%2===0?"Marcus":"Elena";const template=character==="Marcus"?enemyTemplate:enemyElenaTemplate;const clips=character==="Marcus"?enemyAnimations:enemyElenaAnimations;let e;if(template){e=cloneSkinnedModel(template);fitModel(e);e.userData.mixer=setupCharacterAnimations(e,clips)}else{e=makeFallback(character==="Marcus"?0x633b31:0x384c75);e.userData.fallback=true}e.userData.character=character;e.position.set(p[0],0,p[1]);const enemyGun=buildRifle();enemyGun.name="Enemy Rifle";enemyGun.scale.setScalar(.78);enemyGun.position.set(-.08,0,0);enemyGun.rotation.y=0;e.add(enemyGun);e.userData.enemyGun=enemyGun;e.userData.hp=100;addEnemyHealthBar(e);e.userData.cooldown=1+Math.random()*2;e.userData.magAmmo=30;e.userData.reloading=false;e.userData.reloadTimer=0;e.userData.speed=1.15+Math.random()*.35;e.userData.pathSide=Math.random()<.5?-1:1;e.userData.pathTimer=.8+Math.random()*1.2;e.userData.flankSign=Math.random()<.5?-1:1;e.userData.flankTimer=2+Math.random()*2;e.userData.coverTimer=0;e.userData.coverPoint=null;e.userData.brainTimer=0;e.userData.homePosition=e.position.clone();e.userData.lastKnownPlayer=e.position.clone();e.userData.alerted=false;e.userData.searchTimer=0;e.userData.patrolAngle=Math.random()*Math.PI*2;scene.add(e);enemies.push(e)});$("alive").textContent=enemies.length+1}
function start(){ensureAudio();setMusicScene("battle");$("lobby").style.display="none";$("levelComplete").style.display="none";$("hud").style.display="block";$("end").style.display="none";gameStarted=true;setGameAmbience(true);gameOver=false;playerDying=false;playerDeathElapsed=0;health=100;kills=0;shotsFired=0;shotsHit=0;level=1;gameStartedAt=Date.now();applyLevelOutfit(player);torchOn=false;nightVisionOn=false;torchLight.intensity=0;torchFill.intensity=0;applyLevelEnvironment();for(const k of weaponOrder){weaponData[k].ammo=weaponData[k].mag}equipWeapon("rifle");isReloading=false;reloadTimer=0;crouched=false;sprinting=false;autoSprint=false;moveX=moveY=0;player.position.set(0,0,10);yaw=0;pitch=.12;spawnEnemies();if(!fallback2D)loadModels();updateUI();toast(fallback2D?"BATTLE STARTED — COMPATIBILITY MODE":"BATTLE STARTED — ENEMIES INCOMING")}

const LEVEL_NAMES=["TRAINING GROUNDS","ABANDONED OUTPOST","SUNSET FRONTLINE","NIGHT RAID","DEEP NIGHT ASSAULT"];
let maxUnlockedLevel=1;
try{maxUnlockedLevel=Math.max(1,Math.min(5,Number(localStorage.getItem("bfs_max_level")||1)))}catch(e){}
function showMenuScreen(id){document.querySelectorAll("#lobby .menuScreen").forEach(el=>el.style.display=el.id===id?"flex":"none");$("lobby").style.display="flex";}
function renderOutfitPicker(){const box=$("outfitPicker");if(!box)return;box.innerHTML="";outfitNames.forEach((name,i)=>{const tier=i+1,unlocked=tier<=maxUnlockedLevel,btn=document.createElement("button");btn.className="outfitChoice"+(selectedOutfitTier===tier?" active":"");btn.disabled=!unlocked;btn.innerHTML='<span class="outfitSwatch"></span><span>'+name+'<br><small>'+(unlocked?(selectedOutfitTier===tier?"EQUIPPED":"UNLOCKED"):"🔒 LEVEL "+tier)+'</small></span>';btn.addEventListener("click",()=>{if(!unlocked)return;selectedOutfitTier=tier;applyLevelOutfit(player);renderOutfitPicker();});box.appendChild(btn)})}
function renderLevelList(){
 const list=$("levelList");if(!list)return;list.innerHTML="";
 LEVEL_NAMES.forEach((name,index)=>{const n=index+1,unlocked=n<=maxUnlockedLevel,done=n<maxUnlockedLevel;const row=document.createElement("button");row.className="levelRow "+(unlocked?"unlocked":"locked");row.disabled=!unlocked;const themes=["training","outpost","sunset","night","deep"];row.innerHTML='<span class="levelNum">'+(unlocked?n:"🔒")+'</span><span class="levelScene '+themes[index]+'"><i></i><i></i><i></i><span class="tree"></span></span><span class="levelInfo"><b>LEVEL '+n+' — '+name+'</b><small>'+(done?"MISSION COMPLETED":unlocked?"READY TO DEPLOY":"COMPLETE LEVEL "+(n-1)+" TO UNLOCK")+'</small></span><span class="levelState">'+(done?"✓ DONE":unlocked?"PLAY ▶":"LOCKED")+'</span>';row.addEventListener("click",()=>{if(unlocked){selectedStartLevel=n;startSelectedLevel()}});list.appendChild(row)});
}
let selectedStartLevel=1;
function startSelectedLevel(){ensureAudio();setMusicScene("battle");if(selectedStartLevel===1){start();return;}$("lobby").style.display="none";$("hud").style.display="block";$("levelComplete").style.display="none";$("end").style.display="none";gameStarted=true;setGameAmbience(true);gameOver=false;playerDying=false;playerDeathElapsed=0;level=selectedStartLevel;health=100;kills=0;shotsFired=0;shotsHit=0;gameStartedAt=Date.now();applyLevelOutfit(player);applyLevelEnvironment();for(const k of weaponOrder){weaponData[k].ammo=weaponData[k].mag}equipWeapon("rifle");isReloading=false;reloadTimer=0;crouched=false;sprinting=false;moveX=moveY=0;player.position.set(0,0,10);yaw=0;pitch=.12;spawnEnemies();if(!fallback2D)loadModels();updateUI();toast("LEVEL "+level+" — MISSION STARTED")}
function formatMissionTime(){const seconds=Math.max(0,Math.floor((Date.now()-gameStartedAt)/1000));return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0")}
function showLevelComplete(){
  setMusicScene("victory");gameStarted=false;fireHeld=false;sprinting=false;const completed=level;
 maxUnlockedLevel=Math.max(maxUnlockedLevel,Math.min(5,completed+1));try{localStorage.setItem("bfs_max_level",String(maxUnlockedLevel))}catch(e){}
 $("resultLevel").textContent="LEVEL "+completed+" CLEARED";
 $("resultKills").textContent=String(kills);
 $("resultPoints").textContent=String(kills*100+completed*250);
 $("resultTime").textContent=formatMissionTime();
 $("resultAccuracy").textContent=shotsFired?Math.min(100,Math.round(shotsHit/shotsFired*100))+"%":"—";
 $("resultDetail").textContent=completed===5?"All five missions completed. Campaign victory!":"Mission "+completed+" completed. Level "+(completed+1)+" is now unlocked.";
 $("nextLevel").textContent=completed===5?"CAMPAIGN COMPLETE":"NEXT LEVEL "+(completed+1)+" ›";
 $("nextLevel").disabled=completed===5;
 $("nextLevel").style.opacity=completed===5?".5":"1";
 $("levelComplete").style.display="flex";renderLevelList();
}
function continueNextLevel(){
  if(level>=5)return;setMusicScene("battle");
 selectedStartLevel=level+1;const next=selectedStartLevel;
 $("levelComplete").style.display="none";$("hud").style.display="block";gameStarted=true;gameOver=false;health=100;kills=0;gameStartedAt=Date.now();shotsFired=0;shotsHit=0;applyLevelOutfit(player);applyLevelEnvironment();reserve=Math.min(240,reserve+30);for(const k of weaponOrder){weaponData[k].ammo=weaponData[k].mag}equipWeapon("rifle");isReloading=false;reloadTimer=0;crouched=false;sprinting=false;moveX=moveY=0;player.position.set(0,0,10);yaw=0;pitch=.12;spawnEnemies();updateUI();toast("LEVEL "+next+" UNLOCKED — DEPLOY")}
function initFrontEnd(){
 setTimeout(()=>{if($("splashScreen"))showMenuScreen("mainMenu")},2600);
 $("openLevels").onclick=()=>{ensureAudio();if(!gameStarted)setMusicScene("lobby");renderLevelList();showMenuScreen("levelsScreen")};
 $("openCharacters").onclick=()=>{ensureAudio();if(!gameStarted)setMusicScene("lobby");renderOutfitPicker();showMenuScreen("characterScreen")};
 $("openSettings").onclick=()=>{ensureAudio();if(!gameStarted)setMusicScene("lobby");showMenuScreen("settingsScreen")};
 document.querySelectorAll("[data-back]").forEach(b=>b.onclick=()=>showMenuScreen(b.dataset.back));
 $("saveSettings").onclick=()=>{soundOn=$("settingSound").value==="on";$("sound").textContent=soundOn?"SOUND ON":"SOUND OFF";setMusicEnabled($("settingMusic").value==="on");setMusicVolume($("settingMusicVolume").value);const quality=$("settingGraphics").value;const ratio=quality==="low"?1:quality==="balanced"?1.2:1.5;renderer.setPixelRatio(Math.min(devicePixelRatio||1,ratio));renderer.shadowMap.enabled=quality!=="low";toast("SETTINGS SAVED");showMenuScreen("mainMenu")};
 $("nextLevel").onclick=continueNextLevel;
 $("resultMenu").onclick=()=>{$("levelComplete").style.display="none";$("hud").style.display="none";setMusicScene("lobby");renderLevelList();showMenuScreen("mainMenu")};
 $("again").onclick=()=>{ $("end").style.display="none";$("hud").style.display="none";setMusicScene("lobby");renderLevelList();showMenuScreen("mainMenu")};
 renderLevelList();
}
function toast(t){const e=$("toast");e.textContent=t;e.style.display="block";clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.style.display="none",1700)}
function updateUI(){$("level").textContent=level+"/5";const outfitLabel=$("outfit");if(outfitLabel)outfitLabel.textContent=outfitNames[selectedOutfitTier-1];$("hp").textContent=Math.max(0,Math.ceil(health));$("hpbar").style.width=Math.max(0,health)+"%";$("kills").textContent=kills;$("ammo").textContent=ammo+"/"+reserve;$("alive").textContent=enemies.length+1;$("switchWeapon").textContent="↶"}
function playPainCry(){if(!soundOn)return;try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==="suspended")audioCtx.resume();const now=audioCtx.currentTime;const master=audioCtx.createGain();const limiter=audioCtx.createDynamicsCompressor();limiter.threshold.setValueAtTime(-8,now);limiter.knee.setValueAtTime(4,now);limiter.ratio.setValueAtTime(12,now);limiter.attack.setValueAtTime(.003,now);limiter.release.setValueAtTime(.18,now);master.gain.setValueAtTime(.0001,now);master.gain.linearRampToValueAtTime(.95,now+.09);master.gain.exponentialRampToValueAtTime(.0001,now+1.05);master.connect(limiter);limiter.connect(audioCtx.destination);for(const part of [{f:390,detune:-13,gain:.55},{f:575,detune:11,gain:.28},{f:780,detune:4,gain:.13}]){const o=audioCtx.createOscillator(),g=audioCtx.createGain(),v=audioCtx.createOscillator(),vg=audioCtx.createGain();o.type="sawtooth";o.frequency.setValueAtTime(part.f,now);o.frequency.exponentialRampToValueAtTime(part.f*.58,now+.72);o.detune.value=part.detune;v.frequency.value=6.2;vg.gain.value=part.f*.035;v.connect(vg);vg.connect(o.frequency);g.gain.value=part.gain;o.connect(g);g.connect(master);o.start(now);v.start(now);o.stop(now+1.08);v.stop(now+1.08)}}catch(e){}}function triggerDeath(model){if(model.userData.dead)return;model.userData.dead=true;model.userData.deathElapsed=0;playPainCry();const actions=[model.userData.aimAction,model.userData.shootAction,model.userData.moveAction,model.userData.walkAction,model.userData.runAction,model.userData.idleAction];for(const a of actions)if(a&&a.isRunning())a.fadeOut(.12);const death=model.userData.deathAction;if(death){death.reset();death.setLoop(THREE.LoopOnce,1);death.clampWhenFinished=true;death.setEffectiveWeight(1);death.fadeIn(.12).play()}model.userData.deathStartZ=model.rotation.z||0}function applyDeathFall(model,dt){model.userData.deathElapsed=(model.userData.deathElapsed||0)+dt;if(!model.userData.deathAction){const t=THREE.MathUtils.clamp(model.userData.deathElapsed/1.15,0,1);const ease=t*t*(3-2*t);model.rotation.z=model.userData.deathStartZ+1.42*ease}return model.userData.deathElapsed>=1.4}function endGame(win){setMusicScene(win?"victory":"defeat");setGameAmbience(false);gameOver=true;gameStarted=false;$("end").style.display="flex";$("endtitle").textContent=win?"WINNER WINNER!":"BATTLE OVER";$("endtext").textContent=win?"All enemies eliminated. Kills: "+kills:"You were eliminated. Kills: "+kills;if(!win){$("endtext").textContent+=" | Level "+level+" | Points "+(kills*100);}}
function reload(){const cfg=weaponData[weaponType];if(!gameStarted||gameOver||isReloading||weaponType==="grenade"||ammo===cfg.mag||reserve===0)return;isReloading=true;reloadTimer=1.55;fireHeld=false;playReloadSound();if(playerAimAction&&playerAimAction.isRunning())playerAimAction.fadeOut(.1);if(playerReloadAction){playerReloadAction.reset();playerReloadAction.setLoop(THREE.LoopOnce,1);playerReloadAction.clampWhenFinished=true;playerReloadAction.setEffectiveWeight(1);playerReloadAction.fadeIn(.12).play()}toast("RELOADING...")}
function addBullet(start,end,enemy=false){const dir=end.clone().sub(start);const len=dir.length();const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,len,6),enemy?mat(0xff7744):mat(0xffdf86));mesh.position.copy(start).add(end).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());scene.add(mesh);(enemy?enemyBullets:bullets).push({mesh,life:.22,target:end.clone(),enemy})}
function explodeGrenade(item){const p=item.mesh.position.clone();const blast=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshBasicMaterial({color:0xff9b42,transparent:true,opacity:.65,wireframe:true}));blast.position.copy(p);scene.add(blast);effects.push({mesh:blast,life:.42});for(const e of enemies){if(e.userData.dead)continue;const d=e.position.distanceTo(p);if(d<8)damageEnemy(e,Math.max(0,100*(1-d/8)))}playExplosionSound();scene.remove(item.mesh);updateUI()}
function throwGrenade(){if(ammo<=0){toast("NO GRENADES");return}ammo--;weaponData.grenade.ammo=ammo;const start=player.position.clone().add(new THREE.Vector3(0,1.35,0));const dir=new THREE.Vector3(-Math.sin(yaw),.28,-Math.cos(yaw)).normalize();const mesh=new THREE.Mesh(new THREE.SphereGeometry(.18,12,10),mat(0x344c32));mesh.position.copy(start);scene.add(mesh);grenadeProjectiles.push({mesh,velocity:dir.multiplyScalar(13),fuse:2.1});playTone(170,.08,"square",.05);updateUI()}
function updateAutoAim(dt){
 if((!aiming&&!fireHeld)||!gameStarted||gameOver)return;
 let chosen=null,bestScore=Infinity;
 for(const e of enemies){
  if(e.userData.dead)continue;
  const dx=e.position.x-player.position.x,dz=e.position.z-player.position.z;
  const distance=Math.hypot(dx,dz);if(distance>30||distance<1.1)continue;
  if(!hasClearSight(player,e))continue;
  const desired=Math.atan2(-dx,-dz);
  const delta=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));
  const score=distance*.045+Math.abs(delta)*.18;
  if(score<bestScore){bestScore=score;chosen={delta,distance};}
 }
 if(chosen){
  if(fireHeld){
   // On the trigger press, snap the aim direction to the visible enemy.
   // The player body and rifle use this same yaw, so the shot cannot go
   // in a different direction from the character's facing direction.
   yaw+=chosen.delta;
   player.rotation.y=yaw+Math.PI;
  }else{
   const strength=weaponType==="sniper"?2.2:4.2;
   yaw+=chosen.delta*(1-Math.exp(-strength*Math.max(dt,.016)));
  }
 }
}
function spawnMuzzleSmoke(origin){
 for(let i=0;i<3;i++){
  const puff=new THREE.Mesh(new THREE.SphereGeometry(.075+i*.018,7,6),new THREE.MeshBasicMaterial({color:0x9a9b94,transparent:true,opacity:.34,depthWrite:false}));
  puff.position.copy(origin).add(new THREE.Vector3((Math.random()-.5)*.12,(Math.random()-.5)*.1,-.12-i*.07));
  scene.add(puff);effects.push({mesh:puff,life:.28+i*.035});
 }
}
function spawnBulletImpact(point,direction){
 const side=new THREE.Vector3(-direction.z,0,direction.x).normalize();
 for(let i=0;i<6;i++){
  const material=new THREE.MeshBasicMaterial({color:i%2?0xffb34d:0xffe6a1,transparent:true,opacity:.95,depthWrite:false});
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(.035+Math.random()*.025,6,5),material);
  mesh.position.copy(point);scene.add(mesh);
  const velocity=direction.clone().multiplyScalar(-.7-Math.random()*1.4).addScaledVector(side,(Math.random()-.5)*2).add(new THREE.Vector3(0,.35+Math.random()*1.1,0));
  effects.push({mesh,life:.22+Math.random()*.16,velocity});
 }
}
function getShotBlockDistance(origin,direction,maxDistance){
 let nearest=maxDistance;
 // Rectangular cover blocks, tables and crates.
 for(const o of worldObstacles){
  if(o.hx){
   const minX=o.x-o.hx-.12,maxX=o.x+o.hx+.12,minZ=o.z-o.hz-.12,maxZ=o.z+o.hz+.12;
   let tMin=0,tMax=nearest;
   for(const [pos,dir,min,max] of [[origin.x,direction.x,minX,maxX],[origin.z,direction.z,minZ,maxZ]]){
    if(Math.abs(dir)<1e-7){if(pos<min||pos>max){tMin=Infinity;break;}}
    else{let a=(min-pos)/dir,b=(max-pos)/dir;if(a>b){const q=a;a=b;b=q;}tMin=Math.max(tMin,a);tMax=Math.min(tMax,b);}
   }
   if(tMax>=tMin&&tMin>0&&tMin<nearest)nearest=tMin;
  }else{
   const ox=origin.x-o.x,oz=origin.z-o.z;
   const b=ox*direction.x+oz*direction.z,c=ox*ox+oz*oz-(o.r+.12)*(o.r+.12),disc=b*b-c;
   if(disc>=0){const t=-b-Math.sqrt(disc);if(t>0&&t<nearest)nearest=t;}
  }
 }
 // Real house wall meshes also stop bullets; door and window gaps remain open.
 if(houseWalls.length){
  const ray=new THREE.Raycaster(origin,direction,0,nearest);
  const hits=ray.intersectObjects(houseWalls,false);
  if(hits.length)nearest=Math.min(nearest,hits[0].distance);
 }
 return nearest;
}
function shoot(){if(!gameStarted||gameOver||isReloading)return;const now=performance.now();if(ammo<=0){toast(weaponType==="grenade"?"NO GRENADES":"RELOAD!");return}const cfg=weaponData[weaponType];if(now-lastShot<cfg.rate)return;if(fireHeld)updateAutoAim(.16);playCombatMusic();lastShot=now;const aimMark=$("aimReticle");if(aiming&&weaponType!=="sniper"&&aimMark){aimMark.classList.add("firing");clearTimeout(aimMark._fireColorTimer);aimMark._fireColorTimer=setTimeout(()=>aimMark.classList.remove("firing"),180)}if(weaponType==="grenade"){throwGrenade();return}shotsFired++;ammo--;cfg.ammo=ammo;updateUI();const muzzleLocal=weapon.userData.flash.position.clone();const origin=weapon.localToWorld(muzzleLocal);const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)).normalize();const range=weaponType==="sniper"?180:weaponType==="shotgun"?42:95;const target=origin.clone().add(forward.clone().multiplyScalar(range));const blockDistance=getShotBlockDistance(origin,forward,range);let hit=null,best=blockDistance,headshot=false;const viewDir=camera.getWorldDirection(new THREE.Vector3()).normalize();const viewRay=new THREE.Ray(camera.position.clone(),viewDir);for(const e of enemies){if(e.userData.dead)continue;const ep=e.position.clone().add(new THREE.Vector3(0,1.2,0));const delta=ep.clone().sub(origin);const dist=delta.length();const dot=forward.dot(delta.clone().normalize());const spread=weaponType==="shotgun"?.94:weaponType==="sniper"?.995:.975;if(dot>spread&&dist<best){best=dist;hit=e;headshot=false}const head=e.position.clone().add(new THREE.Vector3(0,2.35,0));const headDelta=head.clone().sub(camera.position);const headAlong=viewDir.dot(headDelta);const body=e.position.clone().add(new THREE.Vector3(0,1.2,0));const bodyAlong=viewDir.dot(body.clone().sub(camera.position));const precise=weaponType==="sniper"&&aiming;const headTolerance=precise?.34:.48;const bodyTolerance=precise?.82:1.05;if(headAlong>0&&headAlong<range&&viewRay.distanceToPoint(head)<headTolerance&&dist<best+2){best=dist;hit=e;headshot=true;target.copy(head)}else if((aiming||weaponType==="sniper")&&bodyAlong>0&&bodyAlong<range&&viewRay.distanceToPoint(body)<bodyTolerance&&dist<best+2){best=dist;hit=e;headshot=false;target.copy(body)}}if(blockDistance<range&&(!hit||blockDistance<=best)){hit=null;headshot=false;target.copy(origin).add(forward.clone().multiplyScalar(Math.max(.1,blockDistance-.08)));spawnBulletImpact(target,forward);}if(hit&&!hit.userData.dead){const baseDamage=cfg.damage*(weaponType==="shotgun"?Math.max(.45,1-best/55):1);damageEnemy(hit,baseDamage*(headshot?2.5:1));if(!headshot)target.copy(hit.position).add(new THREE.Vector3(0,1.2,0))}addBullet(origin,target);spawnMuzzleSmoke(origin);weapon.userData.flash.visible=true;if(weapon.userData.flashLight)weapon.userData.flashLight.intensity=3.5;weapon.userData.flash.userData.until=now+75;recoil=Math.min(.32,recoil+(weaponType==="sniper"?.24:weaponType==="shotgun"?.2:.13));firePose=.18;playCharacterAction(playerShootAction);playGunshot(null,false);if(headshot)toast("HEADSHOT! 2.5X DAMAGE");else if(aiming)toast(hit?"TARGET HIT":"FIRING")}
function hasClearSight(shooter,target){const from=shooter.position.clone().add(new THREE.Vector3(0,1.45,0));const to=target.position.clone().add(new THREE.Vector3(0,1.15,0));const delta=to.clone().sub(from);const distance=delta.length();const ray=new THREE.Raycaster(from,delta.normalize(),0,distance);const belongsTo=(object,root)=>{let node=object;while(node){if(node===root)return true;node=node.parent}return false};const hits=ray.intersectObjects(scene.children,true);for(const hit of hits){if(belongsTo(hit.object,shooter)||belongsTo(hit.object,target))continue;return false}return true}
function enemyFire(e){if(e.userData.reloading||e.userData.magAmmo<=0)return;playCombatMusic();e.userData.magAmmo--;const gun=e.userData.enemyGun;let from=e.position.clone().add(new THREE.Vector3(0,1.4,0));if(gun&&gun.userData.flash){gun.updateMatrixWorld(true);from=gun.userData.flash.getWorldPosition(new THREE.Vector3());gun.userData.flash.visible=true;gun.userData.flashUntil=performance.now()+85;if(gun.userData.flashLight)gun.userData.flashLight.intensity=3.2;}const to=player.position.clone().add(new THREE.Vector3((Math.random()-.5)*.18,1.15+(Math.random()-.5)*.16,(Math.random()-.5)*.18));const aim=e.userData.aimAction,shot=e.userData.shootAction;if(aim){aim.enabled=true;if(!aim.isRunning())aim.reset().fadeIn(.12).play();}if(shot){shot.reset();shot.setLoop(THREE.LoopOnce,1);shot.clampWhenFinished=true;shot.setEffectiveWeight(1);shot.fadeIn(.06).play();}else{animateEnemyArms(e,.16);}addBullet(from,to,true);playGunshot(e.position,true);if(from.distanceTo(to)<42&&!playerDying){const skill=level<=2?0.72:level<=4?1:1.22;health-=4.5*skill;if(health<=0){health=0;playerDying=true;playerDeathElapsed=0;triggerDeath(player);fireHeld=false;updateUI()}updateUI()}}
function setCrouch(){crouched=!crouched;$("crouch").classList.toggle("on",crouched);if(player.userData.crouchAction){if(crouched)player.userData.crouchAction.reset().fadeIn(.18).play();else player.userData.crouchAction.fadeOut(.18)}applyCharacterPose(player,true);toast(crouched?"CROUCH":"STAND")}
function playCharacterAction(action){if(!action)return;action.reset();action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.setEffectiveWeight(1);action.fadeIn(.08).play()}function jump(){if(!isJumping&&gameStarted){jumpV=6;isJumping=true;playCharacterAction(playerJumpAction);playTone(260,.07,"triangle",.018)}}
function nearestDoor(){let best=null,bestD=3.35;for(const d of interactiveDoors){const dx=player.position.x-d.pivot.position.x-.95,dz=player.position.z-d.pivot.position.z,dist=Math.hypot(dx,dz);if(dist<bestD){best=d;bestD=dist}}return best}
function updateDoorInteraction(dt){const near=nearestDoor(),button=$("doorInteract");if(button){button.style.display=near?"block":"none";if(near){button.textContent=near.open?"CLOSE DOOR":"OPEN DOOR";button.classList.toggle("on",near.open)}}for(const d of interactiveDoors){d.angle=THREE.MathUtils.damp(d.angle,d.target,8,dt);d.pivot.rotation.y=d.angle}}
function toggleNearestDoor(){const d=nearestDoor();if(!d){toast("MOVE CLOSER TO A DOOR");return}d.open=!d.open;d.target=d.open?-1.42:0;playTone(d.open?360:210,.12,"triangle",.035);toast(d.open?"DOOR OPENED":"DOOR CLOSED")}
function update(dt){if(!gameStarted||gameOver)return;updateDoorInteraction(dt);if(playerDying){playerDeathElapsed+=dt;if(playerMixer)playerMixer.update(dt);if(!player.userData.deathAction){const t=THREE.MathUtils.clamp(playerDeathElapsed/1.15,0,1),ease=t*t*(3-2*t);player.rotation.z=1.42*ease}if(playerDeathElapsed>=1.4)endGame(false);return;}
 updateAutoAim(dt);const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const dir=forward.clone().multiplyScalar(moveY).add(right.multiplyScalar(moveX));if(dir.lengthSq()>1)dir.normalize();const speed=crouched?1.5:(sprinting||autoSprint)?4.4:2.7;moveWithHouseCollision(dir,speed,dt);if(dir.lengthSq()>.035&&!isJumping){footstepClock-=dt;if(footstepClock<=0){playFootstep();footstepClock=crouched?.62:(sprinting||autoSprint)?.29:.43}}else footstepClock=Math.min(footstepClock,.12);player.position.x=THREE.MathUtils.clamp(player.position.x,-92,92);player.position.z=THREE.MathUtils.clamp(player.position.z,-92,92);player.rotation.y=((aiming||fireHeld)?yaw:(dir.lengthSq()>.01?Math.atan2(-dir.x,-dir.z):yaw))+Math.PI;applyCharacterPose(player,true);if(playerMixer){const moving=dir.lengthSq()>.01;const walkAction=playerWalkAction||playerMoveAction;const runAction=playerRunAction;if(playerIdleAction)playerIdleAction.setEffectiveWeight(moving?0:1);if(runAction&&walkAction&&runAction!==walkAction){walkAction.setEffectiveWeight(moving&&!(sprinting||autoSprint)?1:0);runAction.setEffectiveWeight(moving&&(sprinting||autoSprint)?1:0);walkAction.timeScale=1;runAction.timeScale=1.08;}else{const movingAction=playerMoveAction||playerIdleAction;if(movingAction&&movingAction!==playerIdleAction){movingAction.setEffectiveWeight(moving?1:0);movingAction.timeScale=sprinting?1.25:1;}}if(player.userData.crouchAction)player.userData.crouchAction.setEffectiveWeight(crouched?1:0);if(playerAimAction){if(aiming&&!playerAimAction.isRunning())playerAimAction.reset().fadeIn(.15).play();if(!aiming&&playerAimAction.isRunning())playerAimAction.fadeOut(.15)}playerMixer.update(dt);if(playerShootAction&&playerShootAction.isRunning()){playerShootAction.setEffectiveWeight(moving||crouched?.38:1);}}if(isReloading)applyFallbackReloadPose(player,true,1.55-reloadTimer);applyCharacterPose(player,true);weapon.position.y=aiming?.16:0;weapon.position.z=recoil*.42+(aiming?-.08:0);weapon.rotation.x=(aiming?-.055:0)-recoil;weapon.rotation.y=Math.PI;
 const floorY=walkableHeightAt(player.position.x,player.position.z);if(isJumping){player.position.y+=jumpV*dt;jumpV-=14*dt;if(player.position.y<=floorY){player.position.y=floorY;isJumping=false;jumpV=0}}else player.position.y=floorY;
 const now=performance.now();if(isReloading){reloadTimer-=dt;if(reloadTimer<=0){const magSize=weaponData[weaponType].mag;const n=Math.min(magSize-ammo,reserve);ammo+=n;reserve-=n;weaponData[weaponType].ammo=ammo;weaponData[weaponType].reserve=reserve;isReloading=false;if(playerReloadAction&&playerReloadAction.isRunning())playerReloadAction.fadeOut(.1);updateUI();toast("RELOADED")}}if(fireHeld&&!isReloading)shoot();recoil=Math.max(0,recoil-dt*1.7);firePose=Math.max(0,firePose-dt);weapon.position.z=recoil*.42+(aiming?-.08:0);weapon.rotation.x=(aiming?-.055:0)-recoil;if(weapon.userData.flashLight&&weapon.userData.flash&&now>weapon.userData.flash.userData.until){weapon.userData.flashLight.intensity=0;weapon.userData.flash.visible=false;}
 for(let i=0;i<enemies.length;i++){const e=enemies[i];if(e.userData.enemyGun&&e.userData.enemyGun.userData.flashUntil&&performance.now()>e.userData.enemyGun.userData.flashUntil){e.userData.enemyGun.userData.flash.visible=false;if(e.userData.enemyGun.userData.flashLight)e.userData.enemyGun.userData.flashLight.intensity=0;e.userData.enemyGun.userData.flashUntil=0;}if(e.userData.healthBar)e.userData.healthBar.quaternion.copy(camera.quaternion);if(e.userData.dead){if(e.userData.mixer)e.userData.mixer.update(dt);if(applyDeathFall(e,dt)){const lootAt=e.position.clone();scene.remove(e);enemies.splice(i,1);i--;dropLoot(lootAt);kills++;updateUI();if(enemies.length===0){showLevelComplete()}}continue;}const to=player.position.clone().sub(e.position);const dist=to.length();if(e.userData.reloading){e.userData.reloadTimer-=dt;if(e.userData.mixer)e.userData.mixer.update(dt);applyFallbackReloadPose(e,true,1.8-e.userData.reloadTimer);if(e.userData.reloadTimer<=0){e.userData.reloading=false;e.userData.magAmmo=30;if(e.userData.reloadAction&&e.userData.reloadAction.isRunning())e.userData.reloadAction.fadeOut(.12)}continue}if(e.userData.magAmmo<=0){e.userData.reloading=true;e.userData.reloadTimer=1.8;if(e.userData.aimAction&&e.userData.aimAction.isRunning())e.userData.aimAction.fadeOut(.1);if(e.userData.reloadAction){e.userData.reloadAction.reset();e.userData.reloadAction.setLoop(THREE.LoopOnce,1);e.userData.reloadAction.clampWhenFinished=true;e.userData.reloadAction.setEffectiveWeight(1);e.userData.reloadAction.fadeIn(.12).play()}continue}const difficulty=level<=2?"EASY":level<=4?"MEDIUM":"HARD";const skill=difficulty==="EASY"?.72:difficulty==="MEDIUM"?1:1.22;e.userData.flankTimer-=dt;e.userData.brainTimer-=dt;if(e.userData.brainTimer<=0){e.userData.brainTimer=.55+Math.random()*.45;if(Math.random()<.48)e.userData.flankSign*=-1;const canSeePlayer=dist<52&&hasClearSight(e,player);const heardGunfire=performance.now()-lastShot<7500&&dist<78;if(canSeePlayer||heardGunfire){e.userData.alerted=true;e.userData.searchTimer=canSeePlayer?11:7;e.userData.lastKnownPlayer.copy(player.position);}else if(e.userData.alerted){e.userData.searchTimer-=.7;if(e.userData.searchTimer<=0)e.userData.alerted=false;}if(!e.userData.alerted)e.userData.patrolAngle+=((Math.random()-.5)*1.2);}const underFire=performance.now()-lastShot<1350||fireHeld;if(underFire&&e.userData.coverTimer<=0){let best=null,bestScore=Infinity;for(const h of houseBounds){const center=new THREE.Vector3(h.x,0,h.z),away=center.clone().sub(player.position);if(away.length()<.1)continue;away.normalize();const p=center.clone().addScaledVector(away,Math.max(h.w,h.d)*.5+2.2);const score=e.position.distanceTo(p)+player.position.distanceTo(center)*.08;if(score<bestScore){bestScore=score;best=p}}if(best&&bestScore<dist+24){e.userData.coverPoint=best;e.userData.coverTimer=2.2+Math.random()*1.2;}}else if(!underFire&&e.userData.coverTimer>0)e.userData.coverTimer=Math.max(0,e.userData.coverTimer-dt);const usingCover=!!e.userData.coverPoint&&e.userData.coverTimer>0;const retreat=dist<12;const approach=dist>19;const flankTarget=player.position.clone().add(new THREE.Vector3(-Math.sin(yaw+e.userData.flankSign*1.05),0,-Math.cos(yaw+e.userData.flankSign*1.05)).multiplyScalar(15));const patrolTarget=e.userData.homePosition.clone().add(new THREE.Vector3(Math.cos(e.userData.patrolAngle)*9,0,Math.sin(e.userData.patrolAngle)*9));const searchTarget=e.userData.lastKnownPlayer||player.position;const tacticalTarget=usingCover?e.userData.coverPoint:(e.userData.alerted?((dist>12&&dist<24)?flankTarget:searchTarget):patrolTarget);const enemyMoving=usingCover||e.userData.alerted||e.position.distanceTo(patrolTarget)>2.2;if(e.userData.idleAction&&e.userData.moveAction&&e.userData.idleAction!==e.userData.moveAction){const walk=e.userData.walkAction||e.userData.moveAction,run=e.userData.runAction;const runNow=enemyMoving&&dist>25&&!!run;if(walk&&walk!==e.userData.idleAction)walk.setEffectiveWeight(enemyMoving&&!runNow?1:0);if(run&&run!==walk)run.setEffectiveWeight(runNow?1:0);e.userData.idleAction.setEffectiveWeight(enemyMoving?0:1);if(walk)walk.timeScale=enemyMoving?1.05:.8;if(run)run.timeScale=1.12;}if(e.userData.mixer)e.userData.mixer.update(dt);if(e.userData.hitTimer>0){e.userData.hitTimer=Math.max(0,e.userData.hitTimer-dt);const t=e.userData.hitTimer/.34;e.rotation.z=(e.userData.hitLean||.2)*Math.sin((1-t)*Math.PI)*t;}else e.rotation.z=THREE.MathUtils.damp(e.rotation.z,0,9,dt);const toward=to.clone().normalize();const side=new THREE.Vector3(-toward.z,0,toward.x);if(enemyMoving){const moveTarget=usingCover?tacticalTarget:(e.userData.alerted?((dist>12&&dist<24)?flankTarget:(retreat?e.position.clone().add(toward.clone().negate().multiplyScalar(12)):searchTarget)):patrolTarget);const desired=moveTarget.clone().sub(e.position);desired.y=0;const desiredDist=desired.length();const travel=desiredDist>.1?desired.normalize():new THREE.Vector3();const travelSpeed=(e.userData.speed||1.3)*(difficulty==="HARD"?1.22:difficulty==="MEDIUM"?1:.82)*(retreat ? .82 : usingCover ? .88 : 1)*(e.userData.hitTimer>0?.48:1);let moved=false;if(desiredDist>(usingCover?1.8:2.4)){moved=moveEntityWithHouseCollision(e,travel,travelSpeed,dt);if(!moved){const route=findEnemyPathDirection(e,moveTarget,travel,travelSpeed,dt);if(route)moved=moveEntityWithHouseCollision(e,route,travelSpeed,dt);}}if(!moved){e.userData.pathTimer-=dt;if(e.userData.pathTimer<=0){e.userData.pathSide*=-1;e.userData.pathTimer=1.1+Math.random()*1.2}const sidestep=side.clone().multiplyScalar(e.userData.pathSide||1);if(!moveEntityWithHouseCollision(e,sidestep,(e.userData.speed||1.3)*.9,dt))moveEntityWithHouseCollision(e,sidestep.multiplyScalar(-1),(e.userData.speed||1.3)*.9,dt)}}const aimTo=player.position.clone().sub(e.position);e.rotation.y=Math.atan2(-aimTo.x,-aimTo.z);const facing=new THREE.Vector3(-Math.sin(e.rotation.y),0,-Math.cos(e.rotation.y));const facingDot=facing.dot(aimTo.clone().normalize());e.userData.cooldown-=dt;const clearSight=dist<=32&&dist>=5&&facingDot>0.97&&hasClearSight(e,player)&&!usingCover;if(e.userData.aimAction){if(clearSight&&!e.userData.aimAction.isRunning())e.userData.aimAction.reset().fadeIn(.16).play();else if(!clearSight&&e.userData.aimAction.isRunning())e.userData.aimAction.fadeOut(.18)}if(clearSight&&e.userData.cooldown<=0){enemyFire(e);e.userData.cooldown=(difficulty==="HARD"?.95:difficulty==="MEDIUM"?1.45:2.05)+Math.random()*(difficulty==="HARD"?.7:1.1)}}
 collectLoot();if(weapon.userData.flash.visible&&performance.now()>weapon.userData.flash.userData.until)weapon.userData.flash.visible=false;
 for(let i=grenadeProjectiles.length-1;i>=0;i--){const g=grenadeProjectiles[i];g.fuse-=dt;g.velocity.y-=9.8*dt;g.mesh.position.addScaledVector(g.velocity,dt);if(g.mesh.position.y<.18){g.mesh.position.y=.18;g.velocity.y=Math.abs(g.velocity.y)*.28;g.velocity.x*=.68;g.velocity.z*=.68}if(g.fuse<=0){explodeGrenade(g);grenadeProjectiles.splice(i,1)}}for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life-=dt;if(e.velocity){e.mesh.position.addScaledVector(e.velocity,dt);e.velocity.y-=5.5*dt;}e.mesh.scale.multiplyScalar(e.velocity? .91:1.12);e.mesh.material.opacity=Math.max(0,e.life/.42*.95);if(e.life<=0){scene.remove(e.mesh);effects.splice(i,1)}}
 for(let i=bullets.length-1;i>=0;i--){bullets[i].life-=dt;if(bullets[i].life<=0){scene.remove(bullets[i].mesh);bullets.splice(i,1)}}for(let i=enemyBullets.length-1;i>=0;i--){enemyBullets[i].life-=dt;if(enemyBullets[i].life<=0){scene.remove(enemyBullets[i].mesh);enemyBullets.splice(i,1)}}
}
const cameraRaycaster=new THREE.Raycaster();
let introTime=0;
function splashShowing(){const el=$("splashScreen");return !!el&&el.style.display!=="none"&&$("lobby").style.display!=="none"}
function cameraUpdate(){if(!gameStarted&&splashShowing()){player.rotation.y=Math.PI+Math.sin(introTime*.32)*.08;camera.fov=42;camera.updateProjectionMatrix();camera.position.set(player.position.x+Math.sin(introTime*.22)*2.25,1.72+Math.sin(introTime*.7)*.08,player.position.z+6.2);camera.lookAt(player.position.clone().add(new THREE.Vector3(0,1.32,0)));return}const target=player.position.clone().add(new THREE.Vector3(0,1.5,0));const dir=new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).normalize();if(aiming&&weaponType==="sniper"){camera.position.copy(player.position).add(new THREE.Vector3(0,1.62,0));camera.lookAt(camera.position.clone().add(dir.multiplyScalar(220)));return}if(aiming){const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const desired=target.clone().add(new THREE.Vector3(0,.16,0)).addScaledVector(right,.72).addScaledVector(dir,-2.75);cameraRaycaster.set(target,desired.clone().sub(target).normalize());cameraRaycaster.far=desired.distanceTo(target);const hits=cameraRaycaster.intersectObjects(houseWalls,false);if(hits.length)desired.copy(target).addScaledVector(desired.clone().sub(target).normalize(),Math.max(.9,hits[0].distance-.22));camera.position.copy(desired);camera.lookAt(target.clone().addScaledVector(dir,45));return}const angle=yaw+(lookBack?Math.PI:0);const offset=new THREE.Vector3(Math.sin(angle)*camDistance,2.4+pitch*5,Math.cos(angle)*camDistance);const desired=target.clone().add(offset);cameraRaycaster.set(target,desired.clone().sub(target).normalize());cameraRaycaster.far=desired.distanceTo(target);const hits=cameraRaycaster.intersectObjects(houseWalls,false);if(hits.length)desired.copy(target).addScaledVector(desired.clone().sub(target).normalize(),Math.max(1.15,hits[0].distance-.28));camera.position.copy(desired);camera.lookAt(target)}
function drawMap(){const c=$("map"),ctx=c.getContext("2d"),scale=.55,cx=64,cy=64;ctx.clearRect(0,0,128,128);ctx.fillStyle="#263d2d";ctx.fillRect(0,0,128,128);ctx.strokeStyle="#8e907d";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(cx,0);ctx.lineTo(cx,128);ctx.moveTo(0,cy);ctx.lineTo(128,cy);ctx.stroke();ctx.strokeStyle="#c3b18a";ctx.lineWidth=1.5;for(const h of houseBounds){const x=cx+(h.x-h.w/2)*scale,y=cy+(h.z-h.d/2)*scale;ctx.fillStyle="#746a55";ctx.fillRect(x,y,h.w*scale,h.d*scale);ctx.strokeRect(x,y,h.w*scale,h.d*scale)}ctx.fillStyle="#f06b55";for(const e of enemies){if(e.userData.dead)continue;ctx.beginPath();ctx.arc(cx+e.position.x*scale,cy+e.position.z*scale,3,0,Math.PI*2);ctx.fill()}const px=cx+player.position.x*scale,py=cy+player.position.z*scale;ctx.save();ctx.translate(px,py);ctx.rotate(-yaw);ctx.fillStyle="#63ed9a";ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.restore();ctx.strokeStyle="#dce9d1";ctx.lineWidth=1;ctx.strokeRect(1,1,126,126)}
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.04);if(!gameStarted&&splashShowing()){introTime+=dt;if(playerMixer)playerMixer.update(dt)}update(dt);cameraUpdate();renderer.render(scene,camera);if(gameStarted)drawMap()}loop();
initFrontEnd();
$("pickElena").onclick=()=>{selectedCharacter="Elena";$("pickElena").classList.add("active");$("pickMarcus").classList.remove("active")};$("pickMarcus").onclick=()=>{selectedCharacter="Marcus";$("pickMarcus").classList.add("active");$("pickElena").classList.remove("active")};$("sound").onclick=()=>{soundOn=!soundOn;$("sound").textContent=soundOn?"SOUND ON":"SOUND OFF";if(soundOn)playTone(520,.1,"sine",.04)};$("again").onclick=()=>{ $("end").style.display="none";$("hud").style.display="none";renderLevelList();showMenuScreen("mainMenu")};$("reload").onclick=reload;$("doorInteract").onclick=toggleNearestDoor;$("jump").onclick=jump;$("crouch").onclick=setCrouch;$("sprint").onpointerdown=e=>{e.preventDefault();try{$("sprint").setPointerCapture(e.pointerId)}catch(err){}sprinting=true;$("sprint").classList.add("on")};$("sprint").onpointerup=$("sprint").onpointercancel=$("sprint").onlostpointercapture=()=>{sprinting=false;$("sprint").classList.remove("on")};$("switchWeapon").onclick=switchWeapon;$("fire").onpointerdown=e=>{e.preventDefault();fireHeld=true;shoot()};$("fire").onpointerup=$("fire").onpointercancel=()=>fireHeld=false;$("aim").onclick=()=>{aiming=!aiming;$("aim").classList.toggle("on",aiming);syncAimView();if(player.userData.aimAction){if(aiming)player.userData.aimAction.reset().fadeIn(.15).play();else player.userData.aimAction.fadeOut(.15)}applyCharacterPose(player,true)};$("zoomIn").onclick=()=>camDistance=Math.max(4,camDistance-1);$("zoomOut").onclick=()=>camDistance=Math.min(12,camDistance+1);$("look").onclick=()=>lookBack=!lookBack;$("torch").onclick=toggleTorch;$("nightVision").onclick=toggleNightVision;
const joy=$("joy"),knob=$("knob");let joyId=null;function joyMove(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=r.width*.34,d=Math.hypot(dx,dy),rawY=dy/max;if(rawY<-.82)autoSprint=true;if(rawY>.25||Math.abs(dx/max)>.72)autoSprint=false;if(d>max){dx=dx/d*max;dy=dy/d*max}knob.style.left=(50+dx/r.width*100)+"%";knob.style.top=(50+dy/r.height*100)+"%";moveX=dx/max;moveY=-dy/max;if(autoSprint&&moveY>-.25&&Math.abs(moveX)<.72){moveX=0;moveY=1}}joy.onpointerdown=e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e)};joy.onpointermove=e=>{if(e.pointerId===joyId)joyMove(e)};function joyEnd(){joyId=null;if(autoSprint){moveX=0;moveY=1}else{moveX=moveY=0}knob.style.left="50%";knob.style.top="50%"}joy.onpointerup=joy.onpointercancel=joyEnd;
let drag=null;renderer.domElement.addEventListener("pointerdown",e=>{if(e.clientX<innerWidth*.55&&e.clientY>innerHeight*.25)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;yaw-=dx*.006;pitch=THREE.MathUtils.clamp(pitch+dy*.003,-.12,.45);drag.x=e.clientX;drag.y=e.clientY});renderer.domElement.addEventListener("pointerup",()=>drag=null);renderer.domElement.addEventListener("pointercancel",()=>drag=null);
addEventListener("keydown",e=>{if((e.key==="e"||e.key==="E")&&gameStarted&&!gameOver)toggleNearestDoor()});
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

/* Custom mobile control layout: drag, resize, save and reset. */
(()=>{
 const hud=$("hud"),panel=$("layoutPanel"),edit=$("customizeControls"),joyControl=$("joy"),actionButtons=[...document.querySelectorAll(".actions .act")],controls=[joyControl,...actionButtons];
 let scale=1,editing=false,activeDrag=null;
 const key="battlefield-control-layout-v1";
 const setSize=()=>{hud.style.setProperty("--control-scale",String(scale));$("layoutSize").textContent="Button size: "+Math.round(scale*100)+"%";};
 const save=()=>{const rect=hud.getBoundingClientRect(),data={scale,items:{}};for(const el of controls){const r=el.getBoundingClientRect();data.items[el.id]={x:(r.left-rect.left)/rect.width,y:(r.top-rect.top)/rect.height};}try{localStorage.setItem(key,JSON.stringify(data));}catch(e){}};
 const apply=(data)=>{if(!data)return;hud.classList.add("custom-layout");scale=Math.max(.72,Math.min(1.35,Number(data.scale)||1));setSize();const rect=hud.getBoundingClientRect();for(const el of controls){const p=data.items&&data.items[el.id];if(!p)continue;el.style.left=(Math.max(0,Math.min(1,p.x))*rect.width)+"px";el.style.top=(Math.max(0,Math.min(1,p.y))*rect.height)+"px";el.style.right="auto";el.style.bottom="auto";}};
 const load=()=>{try{const raw=localStorage.getItem(key);if(raw)apply(JSON.parse(raw));}catch(e){}};
 const reset=()=>{hud.classList.remove("custom-layout");scale=1;setSize();for(const el of controls){el.style.left="";el.style.top="";el.style.right="";el.style.bottom="";el.style.position="";}try{localStorage.removeItem(key);}catch(e){}};
 const presets={
  two:{joy:{x:.035,y:.73},fire:{x:.865,y:.72},aim:{x:.865,y:.56},crouch:{x:.865,y:.86},jump:{x:.73,y:.86},sprint:{x:.73,y:.70},reload:{x:.73,y:.55},switchWeapon:{x:.60,y:.70}},
  three:{joy:{x:.035,y:.73},fire:{x:.43,y:.08},aim:{x:.865,y:.48},crouch:{x:.865,y:.84},jump:{x:.73,y:.84},sprint:{x:.73,y:.68},reload:{x:.865,y:.67},switchWeapon:{x:.60,y:.68}},
  four:{joy:{x:.035,y:.73},fire:{x:.06,y:.12},aim:{x:.865,y:.40},crouch:{x:.865,y:.84},jump:{x:.73,y:.84},sprint:{x:.73,y:.67},reload:{x:.865,y:.66},switchWeapon:{x:.60,y:.67}}
 };
 const usePreset=name=>{const p=presets[name];if(!p)return;hud.classList.add("custom-layout");for(const el of controls){const pos=p[el.id];if(!pos)continue;el.style.left=(pos.x*innerWidth)+"px";el.style.top=(pos.y*innerHeight)+"px";el.style.right="auto";el.style.bottom="auto";}save();toast(name.toUpperCase()+" FINGER LAYOUT APPLIED");};
 $("preset2").addEventListener("click",()=>usePreset("two"));
 $("preset3").addEventListener("click",()=>usePreset("three"));
 $("preset4").addEventListener("click",()=>usePreset("four"));
 $("presetCustom").addEventListener("click",()=>{toast("CUSTOM: DRAG BUTTONS TO MOVE");});
 const open=()=>{const rect=hud.getBoundingClientRect();for(const el of controls){const r=el.getBoundingClientRect();el.style.left=(r.left-rect.left)+"px";el.style.top=(r.top-rect.top)+"px";el.style.right="auto";el.style.bottom="auto";}editing=true;hud.classList.add("custom-layout","layout-edit");panel.style.display="flex";edit.textContent="EDITING...";toast("DRAG BUTTONS TO MOVE");};
 const close=()=>{editing=false;activeDrag=null;hud.classList.remove("layout-edit");panel.style.display="none";edit.textContent="EDIT BUTTONS";};
 edit.addEventListener("click",()=>editing?close():open());
 $("layoutClose").addEventListener("click",close);
 $("layoutSave").addEventListener("click",()=>{save();close();toast("BUTTON LAYOUT SAVED");});
 $("layoutReset").addEventListener("click",()=>{reset();toast("DEFAULT LAYOUT RESTORED");});
 $("sizeUp").addEventListener("click",()=>{scale=Math.min(1.35,scale+.08);setSize();});
 $("sizeDown").addEventListener("click",()=>{scale=Math.max(.72,scale-.08);setSize();});
 let aimSize=28;const setAimSize=()=>{const mark=$("aimReticle");if(mark)mark.style.setProperty("--aim-size",aimSize+"px");const label=$("aimSizeLabel");if(label)label.textContent="Aim size: "+aimSize+"px";};$("aimSizeUp").addEventListener("click",()=>{aimSize=Math.min(64,aimSize+4);setAimSize();});$("aimSizeDown").addEventListener("click",()=>{aimSize=Math.max(12,aimSize-4);setAimSize();});setAimSize();
 for(const el of controls){
  el.addEventListener("pointerdown",e=>{
   if(!editing)return;
   e.preventDefault();e.stopImmediatePropagation();
   const rect=hud.getBoundingClientRect(),r=el.getBoundingClientRect();
   if(!el.style.position) {el.style.left=(r.left-rect.left)+"px";el.style.top=(r.top-rect.top)+"px";el.style.right="auto";el.style.bottom="auto";}
   activeDrag={el,id:e.pointerId,dx:e.clientX-r.left,dy:e.clientY-r.top};
   try{el.setPointerCapture(e.pointerId);}catch(err){}
  },true);
  el.addEventListener("pointermove",e=>{
   if(!editing||!activeDrag||activeDrag.id!==e.pointerId||activeDrag.el!==el)return;
   e.preventDefault();const rect=hud.getBoundingClientRect(),r=el.getBoundingClientRect();
   const x=Math.max(0,Math.min(rect.width-r.width,e.clientX-rect.left-activeDrag.dx));
   const y=Math.max(0,Math.min(rect.height-r.height,e.clientY-rect.top-activeDrag.dy));
   el.style.left=x+"px";el.style.top=y+"px";el.style.right="auto";el.style.bottom="auto";
  },true);
  const end=e=>{if(activeDrag&&activeDrag.el===el&&activeDrag.id===e.pointerId)activeDrag=null;};
  el.addEventListener("pointerup",end,true);el.addEventListener("pointercancel",end,true);
 }
 load();setSize();
 addEventListener("resize",()=>{if(!editing){try{const raw=localStorage.getItem(key);if(raw)apply(JSON.parse(raw));}catch(e){}}});
})();
