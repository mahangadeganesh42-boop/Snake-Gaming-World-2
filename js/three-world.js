import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkinnedModel } from "three/addons/utils/SkeletonUtils.js";

const $=id=>document.getElementById(id);
const root=$("world");
const gltfLoader=new GLTFLoader();
let activeCharacterMixer=null,activeCharacterActions={},activeCharacterAnimationState="";
function setCharacterAnimation(state){
  if(!activeCharacterMixer||activeCharacterAnimationState===state)return;
  const action=activeCharacterActions[state]||activeCharacterActions.idle||Object.values(activeCharacterActions)[0];
  if(!action)return;
  for(const other of Object.values(activeCharacterActions)){if(other!==action&&other.isRunning())other.fadeOut(.18)}
  action.reset().fadeIn(.18).play();activeCharacterAnimationState=state;
}
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bc3ce);scene.fog=new THREE.Fog(0x9bc3ce,75,260);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,500);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe8f4ff,0x354a2c,2.1));
const sun=new THREE.DirectionalLight(0xffedce,2.5);sun.position.set(-35,70,25);sun.castShadow=false;scene.add(sun);
const mats={grass:new THREE.MeshStandardMaterial({color:0x496f39,roughness:1}),darkGrass:new THREE.MeshStandardMaterial({color:0x2f5633,roughness:1}),trunk:new THREE.MeshStandardMaterial({color:0x65442b}),leaf:[0x245431,0x316a3b,0x3d7842].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1})),water:new THREE.MeshStandardMaterial({color:0x258ca5,roughness:.2,metalness:.12}),wood:new THREE.MeshStandardMaterial({color:0x80542f}),roof:new THREE.MeshStandardMaterial({color:0x713c2d}),stone:new THREE.MeshStandardMaterial({color:0x85877b}),apple:new THREE.MeshStandardMaterial({color:0xe42e35,roughness:.25}),skin:new THREE.MeshStandardMaterial({color:0xc58e68}),shirt:new THREE.MeshStandardMaterial({color:0x273c55}),pants:new THREE.MeshStandardMaterial({color:0x252c32}),black:new THREE.MeshStandardMaterial({color:0x171b20})};
const floor=new THREE.Mesh(new THREE.PlaneGeometry(500,500),mats.grass);floor.rotation.x=-Math.PI/2;floor.position.y=-.15;scene.add(floor);
const grid=new THREE.GridHelper(500,100,0x6b9560,0x6b9560);grid.position.y=-.12;grid.material.opacity=.12;grid.material.transparent=true;scene.add(grid);
function tree(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);const t=new THREE.Mesh(new THREE.CylinderGeometry(.22,.36,3.3,7),mats.trunk);t.position.y=1.65;g.add(t);for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(2.1-i*.28,3.4,7),mats.leaf[(Math.abs(Math.floor(x+z))+i)%3]);c.position.y=3.1+i*1.25;g.add(c)}scene.add(g);return g}
const trees=[];for(let i=0;i<190;i++){const a=i*2.399,r=28+(i%17)*5.1,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<13&&Math.abs(z)<15)continue;trees.push(tree(x,z,.72+(i%5)*.13))}
const river=new THREE.Mesh(new THREE.PlaneGeometry(12,250),mats.water);river.rotation.x=-Math.PI/2;river.rotation.z=.13;river.position.set(25,.02,0);scene.add(river);
for(let i=0;i<48;i++){const x=25+Math.sin(i*.43)*6,z=-120+i*5.1;const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.7+(i%3)*.25,0),mats.stone);rock.position.set(x,.1,z);scene.add(rock)}
const path=new THREE.Mesh(new THREE.PlaneGeometry(7,150),new THREE.MeshStandardMaterial({color:0x9b8a67,roughness:1}));path.rotation.x=-Math.PI/2;path.position.set(-16,.015,0);scene.add(path);

const trailMat=new THREE.MeshStandardMaterial({color:0x9b8a67,roughness:1});
function addTrail(x1,z1,x2,z2,width=4){
  const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,len),trailMat);
  mesh.rotation.set(-Math.PI/2,Math.atan2(dx,dz),0);
  mesh.position.set((x1+x2)/2,.018,(z1+z2)/2);
  scene.add(mesh);
}
addTrail(-16,0,-48,-38,4.5);
addTrail(-48,-38,-77,-68,4);
addTrail(-16,0,4,48,4);
addTrail(4,48,52,78,4);
addTrail(-16,0,-48,42,3.5);
addTrail(-48,42,-75,77,3.5);
addTrail(4,48,31,88,3.5);
const mountainPins=[
  {x:-82,z:-78,r:20,h:30},
  {x:82,z:-82,r:24,h:36},
  {x:83,z:78,r:22,h:32},
  {x:-82,z:82,r:23,h:34}
];
const mountainRock=new THREE.MeshStandardMaterial({color:0x656b68,roughness:1});
const mountainShade=new THREE.MeshStandardMaterial({color:0x505c5b,roughness:1});
const snowMat=new THREE.MeshStandardMaterial({color:0xe4edf0,roughness:.95});
function addMountain(pin,index){
  const group=new THREE.Group();group.position.set(pin.x,0,pin.z);
  const base=new THREE.Mesh(new THREE.ConeGeometry(pin.r,pin.h,7,3),index%2?mountainRock:mountainShade);
  base.position.y=pin.h/2;base.rotation.y=index*.71;group.add(base);
  const shoulder=new THREE.Mesh(new THREE.ConeGeometry(pin.r*.68,pin.h*.72,7,2),mountainRock);
  shoulder.position.set((index%2?1:-1)*pin.r*.58,pin.h*.32,pin.r*.18);shoulder.rotation.y=index*1.13;group.add(shoulder);
  const snow=new THREE.Mesh(new THREE.ConeGeometry(pin.r*.31,pin.h*.28,7,2),snowMat);
  snow.position.y=pin.h*.83;snow.rotation.y=index*.71;group.add(snow);
  for(let j=0;j<7;j++){
    const a=j*Math.PI*2/7,rr=pin.r*(.72+(j%3)*.12);
    const boulder=new THREE.Mesh(new THREE.DodecahedronGeometry(1.2+(j%3)*.55,0),j%2?mountainRock:mountainShade);
    boulder.position.set(Math.cos(a)*rr,.65,Math.sin(a)*rr);
    boulder.scale.set(1.5,.8,1.2);group.add(boulder);
  }
  scene.add(group);return group;
}
mountainPins.forEach(addMountain);
const waterfallRock=new THREE.Mesh(new THREE.DodecahedronGeometry(8,1),mountainShade);
waterfallRock.position.set(25,6,-61);waterfallRock.scale.set(1.25,1.2,.7);scene.add(waterfallRock);
const waterfall=new THREE.Mesh(new THREE.PlaneGeometry(10,11),new THREE.MeshStandardMaterial({color:0x73d7e8,transparent:true,opacity:.82,roughness:.18,metalness:.08,side:THREE.DoubleSide}));
waterfall.position.set(25,5.6,-56.2);scene.add(waterfall);
const waterfallPool=new THREE.Mesh(new THREE.CircleGeometry(7,24),new THREE.MeshStandardMaterial({color:0x36a8bc,transparent:true,opacity:.78,roughness:.22}));
waterfallPool.rotation.x=-Math.PI/2;waterfallPool.position.set(25,.06,-52);scene.add(waterfallPool);
const waterfallMist=[];
for(let i=0;i<18;i++){
  const mist=new THREE.Mesh(new THREE.SphereGeometry(.16+(i%3)*.08,7,6),new THREE.MeshBasicMaterial({color:0xc9f5f7,transparent:true,opacity:.3}));
  mist.position.set(20+Math.sin(i*2.1)*4,.6+(i%5)*.3,-51+Math.cos(i*1.7)*3);
  scene.add(mist);waterfallMist.push({mesh:mist,base:mist.position.clone(),phase:i*.8});
}


function makePerson(shirtColor=0x273c55,profile="male"){
  // Original stylized-realistic village human. Profiles vary age, proportions, hair and clothing.
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const female=profile==="female",child=profile==="child",elder=profile==="elder";
  const scale=child ? .72 : elder ? .96 : 1;
  const shirt=new THREE.MeshStandardMaterial({color:shirtColor,roughness:.88});
  const pants=new THREE.MeshStandardMaterial({color:female?0x493c48:0x292e31,roughness:.94});
  const vest=new THREE.MeshStandardMaterial({color:elder?0x655c4a:0x3b4940,roughness:.92});
  const trim=new THREE.MeshStandardMaterial({color:0x202523,roughness:.85});
  const skin=new THREE.MeshStandardMaterial({color:elder?0x9c7258:0xc58e68,roughness:.9});
  const hair=new THREE.MeshStandardMaterial({color:elder?0xb9b8ad:female?0x241b18:0x292522,roughness:.98});
  const boot=new THREE.MeshStandardMaterial({color:0x211f1d,roughness:.95});
  const eye=new THREE.MeshStandardMaterial({color:0x171513,roughness:.5});
  const mouthMat=new THREE.MeshStandardMaterial({color:0x5d2925,roughness:.9});
  const add=(geo,mat,parent,x,y,z,sx=1,sy=1,sz=1)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m};
  // Natural torso silhouette, layered clothes and waist details
  add(new THREE.CapsuleGeometry(female?.32:.37,.78,7,12),shirt,body,0,1.58,0,1,1,.82);
  if(!female&&!child){add(new THREE.BoxGeometry(.67,.72,.19),vest,body,0,1.62,.29);for(const x of [-.24,.24])add(new THREE.BoxGeometry(.1,.72,.07),trim,body,x,1.65,.4)}
  else if(female){add(new THREE.CapsuleGeometry(.34,.35,5,10),shirt,body,0,1.34,.01,1,.8,.86)}
  add(new THREE.BoxGeometry(.66,.13,.34),trim,body,0,1.08,0);
  for(const x of [-.22,.22])add(new THREE.BoxGeometry(.16,.2,.12),vest,body,x,1.22,.31);
  // Backpack for adults; smaller school bag for child
  if(!female&&!child)add(new THREE.BoxGeometry(.48,.62,.22),vest,body,0,1.7,-.31);
  if(child){add(new THREE.BoxGeometry(.42,.48,.2),new THREE.MeshStandardMaterial({color:0x9a5635}),body,0,1.55,-.28)}
  // Neck and head group, so head can turn and nod while talking
  const head=new THREE.Group();head.position.set(0,2.12,0);body.add(head);
  add(new THREE.CylinderGeometry(.12,.14,.2,12),skin,head,0,0,0);
  add(new THREE.SphereGeometry(.285,24,18),skin,head,0,.3,.025,1,.98,.92);
  for(const x of [-.27,.27])add(new THREE.SphereGeometry(.065,12,10),skin,head,x,.29,0);
  for(const x of [-.1,.1]){add(new THREE.SphereGeometry(.032,10,8),eye,head,x,.34,.27);add(new THREE.BoxGeometry(.075,.018,.018),hair,head,x,.39,.265)}
  add(new THREE.SphereGeometry(.045,10,8),skin,head,0,.24,.29,.8,1,1);
  const mouth=add(new THREE.BoxGeometry(.105,.018,.018),mouthMat,head,0,.16,.273);
  if(female){
    add(new THREE.SphereGeometry(.3,16,12),hair,head,0,.43,-.015,1.03,1,.95);
    add(new THREE.CapsuleGeometry(.075,.38,5,8),hair,head,-.27,.16,-.01,.9,1,1);
    add(new THREE.CapsuleGeometry(.075,.38,5,8),hair,head,.27,.16,-.01,.9,1,1);
  }else{
    add(new THREE.SphereGeometry(.29,16,10,0,Math.PI*2,0,Math.PI*.48),hair,head,0,.48,0,1.08,.72,1);
    if(elder){add(new THREE.SphereGeometry(.07,10,8),hair,head,-.25,.28,.05);add(new THREE.SphereGeometry(.07,10,8),hair,head,.25,.28,.05)}
  }
  if(elder){
    add(new THREE.BoxGeometry(.23,.018,.018),hair,head,0,.08,.27);
    const glasses=new THREE.MeshStandardMaterial({color:0x343a39,metalness:.5,roughness:.4});
    for(const x of [-.1,.1])add(new THREE.TorusGeometry(.07,.012,6,14),glasses,head,x,.34,.29,1,.8,1);
  }
  const limbs=[],arms=[],elbows=[],legs=[],knees=[];
  for(const side of [-1,1]){
    // Shoulder and elbow joints: the hand follows the forearm instead of swinging as one rigid stick.
    const shoulder=new THREE.Group();shoulder.position.set(side*.43,1.88,0);body.add(shoulder);
    add(new THREE.SphereGeometry(.155,12,10),shirt,shoulder,0,0,0);
    add(new THREE.CapsuleGeometry(.112,.34,6,10),shirt,shoulder,0,-.23,0);
    const elbow=new THREE.Group();elbow.position.set(0,-.43,0);shoulder.add(elbow);
    add(new THREE.SphereGeometry(.085,10,8),skin,elbow,0,0,0);
    add(new THREE.CapsuleGeometry(.092,.3,6,10),skin,elbow,0,-.19,.015);
    add(new THREE.SphereGeometry(.105,12,10),skin,elbow,0,-.39,.035);
    arms.push(shoulder);elbows.push(elbow);limbs.push(shoulder);
    // Separate knee joint gives the foot a real lift and trailing phase.
    const hip=new THREE.Group();hip.position.set(side*.19,1.02,0);body.add(hip);
    add(new THREE.CapsuleGeometry(female?.15:.17,.4,6,10),pants,hip,0,-.27,0,1,1,1);
    const knee=new THREE.Group();knee.position.set(0,-.49,0);hip.add(knee);
    add(new THREE.SphereGeometry(.105,10,8),pants,knee,0,0,0);
    add(new THREE.CapsuleGeometry(.105,.27,6,10),pants,knee,0,-.19,0);
    add(new THREE.BoxGeometry(.27,.14,.4),boot,knee,0,-.39,.09);
    legs.push(hip);knees.push(knee);limbs.push(hip);
  }
  g.scale.setScalar(scale);
  if(elder)body.rotation.x=-.045;
  g.userData.limbs=limbs;g.userData.arms=arms;g.userData.elbows=elbows;g.userData.legs=legs;g.userData.knees=knees;g.userData.body=body;g.userData.head=head;g.userData.mouth=mouth;g.userData.profile=profile;
  return g;
}
let player=makePerson();scene.add(player);player.position.set(0,0,0);
const appleMeshes=[],applePositions=[];function addApple(x,z){const g=new THREE.Group();const a=new THREE.Mesh(new THREE.SphereGeometry(.42,16,12),mats.apple);a.scale.set(1,.9,1);g.add(a);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,.22,6),mats.trunk);stem.position.y=.48;g.add(stem);g.position.set(x,.55,z);scene.add(g);appleMeshes.push(g);applePositions.push({x,z,mesh:g})}
for(let i=0;i<18;i++){const a=i*2.4,r=9+(i%4)*4;addApple(Math.cos(a)*r,Math.sin(a)*r)}
let house=null;
function buildHouse(){if(house)return;const g=new THREE.Group();const base=new THREE.Mesh(new THREE.BoxGeometry(7,.35,6),mats.stone);base.position.y=.18;g.add(base);const body=new THREE.Mesh(new THREE.BoxGeometry(6,3.2,5),mats.wood);body.position.y=1.9;g.add(body);const roof=new THREE.Mesh(new THREE.ConeGeometry(4.6,2.5,4),mats.roof);roof.position.y=4.65;roof.rotation.y=Math.PI/4;g.add(roof);const door=new THREE.Mesh(new THREE.BoxGeometry(1.1,2.1,.15),mats.trunk);door.position.set(0,1.25,2.58);g.add(door);g.position.set(-9,0,-10);scene.add(g);house=g}
let coins=Number(localStorage.getItem("snakeWorldCoins")||0),level=Number(localStorage.getItem("snakeWorldLevel")||1),apples=Number(localStorage.getItem("snakeWorldApples")||0),health=100,houseBuilt=localStorage.getItem("snakeWorldHouse")==="true";
let collectedThisLevel=Number(localStorage.getItem("snakeWorldLevelApples")||0),enemyKillsThisLevel=Number(localStorage.getItem("snakeWorldEnemyKills")||0);
if(houseBuilt)buildHouse();
function save(){for(const [k,v] of Object.entries({snakeWorldCoins:coins,snakeWorldLevel:level,snakeWorldApples:apples,snakeWorldHouse:houseBuilt,snakeWorldLevelApples:collectedThisLevel,snakeWorldEnemyKills:enemyKillsThisLevel}))localStorage.setItem(k,String(v))}
function toast(t){const el=$("toast");el.textContent=t;el.style.display="block";clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display="none",2100)}
function ui(){ $("level").textContent=level;$("coins").textContent=coins;$("apples").textContent=apples;$("health").textContent=health;$("missionTitle").textContent="LEVEL "+level+" • BATTLE MISSION";$("missionText").textContent="3 दुश्मनों को हराओ ("+enemyKillsThisLevel+"/3)। दुश्मन हर Level पर बढ़ेंगे।";$("progress").style.width=Math.min(100,enemyKillsThisLevel/3*100)+"%"}
function completeLevel(){coins+=level*25;level++;collectedThisLevel=0;enemyKillsThisLevel=0;syncEnemyWave();save();ui();toast("LEVEL UNLOCKED! +"+(level-1)*25+" COINS • दुश्मन बढ़ गए!");if(level===2&&!houseBuilt)toast("अब BUILD दबाकर 100 कॉइन में घर बनाओ।")}
function nearbyApple(){let best=-1,d=3.2;applePositions.forEach((p,i)=>{const n=Math.hypot(player.position.x-p.x,player.position.z-p.z);if(n<d){d=n;best=i}});if(best<0){toast("सेब के पास जाओ");return}const p=applePositions.splice(best,1)[0];scene.remove(p.mesh);appleMeshes.splice(best,1);apples++;collectedThisLevel++;if(collectedThisLevel===10){coins+=25;toast("10 सेब पूरे! +25 कॉइन")}else toast("सेब मिला!");addApple((Math.random()-.5)*42,(Math.random()-.5)*42);save();ui()}
function build(){if(houseBuilt){toast("आपका घर पहले से बना है");return}if(level<2){toast("घर बनाने के लिए Level 2 पूरा करो");return}if(coins<100){toast("घर के लिए 100 कॉइन चाहिए");return}coins-=100;houseBuilt=true;buildHouse();save();ui();toast("घर बन गया! आपका पहला घर 🏡")}
function panel(title,html){$("panelTitle").textContent=title;$("panelBody").innerHTML=html;$("panel").style.display="block"}
function shop(){panel("🛒 CHARACTER SHOP",'<p>नए Characters Level के साथ अनलॉक होंगे। कॉइन से खरीदें।</p><div class="item"><span>Explorer • Level 1</span><b>FREE</b></div><div class="item"><span>Ranger • Level 3</span><button data-buy="ranger">100 🪙</button></div><div class="item"><span>Survivor • Level 5</span><button data-buy="survivor">200 🪙</button></div><div class="item"><span>Forest Guard • Level 8</span><button data-buy="guard">350 🪙</button></div>');$("panelBody").querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>buyCharacter(b.dataset.buy))}
function buyCharacter(id){const data={ranger:[3,100,0x476a48],survivor:[5,200,0x8a5435],guard:[8,350,0x253d35]}[id];if(level<data[0]){toast("यह Character Level "+data[0]+" पर खुलेगा");return}const owned=JSON.parse(localStorage.getItem("snakeWorldOwned")||'["explorer"]');if(owned.includes(id)){selectCharacter(id,data[2]);return}if(coins<data[1]){toast("कॉइन कम हैं");return}coins-=data[1];owned.push(id);localStorage.setItem("snakeWorldOwned",JSON.stringify(owned));selectCharacter(id,data[2]);save()}
function selectCharacter(id,color){
  if(id==="elena"||id==="marcus"){
    const modelPath=id==="elena"?"./models/elena.glb":"./models/marcus.glb";
    toast(id.toUpperCase()+" 3D character लोड हो रहा है…");
    gltfLoader.load(modelPath,(gltf)=>{
      const model=gltf.scene;
      model.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(model);
      const size=bounds.getSize(new THREE.Vector3());
      const center=bounds.getCenter(new THREE.Vector3());
      const scale=2.8/Math.max(size.y,.01);
      model.scale.setScalar(scale);
      model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
      const characterRoot=new THREE.Group();
      characterRoot.add(model);
      characterRoot.userData.isGLB=true;
      characterRoot.userData.arms=[];
      characterRoot.userData.elbows=[];
      characterRoot.userData.legs=[];
      characterRoot.userData.knees=[];
      characterRoot.userData.body=new THREE.Group();
      characterRoot.userData.head=new THREE.Group();
      characterRoot.userData.jump=0;
      scene.remove(player);
      player=characterRoot;attachGun(player);
      scene.add(player);
      player.position.set(0,0,0);
      activeCharacterMixer=gltf.animations.length?new THREE.AnimationMixer(model):null;
      if(activeCharacterMixer)activeCharacterMixer.clipAction(gltf.animations[0]).play();
      localStorage.setItem("snakeWorldCharacter",id);
      toast(id.toUpperCase()+" character तैयार है!");
    },undefined,(error)=>{console.error("Character model load failed",error);toast("Character लोड नहीं हुआ। दोबारा कोशिश करें।")});
    return;
  }
  if(activeCharacterMixer){activeCharacterMixer.stopAllAction();activeCharacterMixer=null;activeCharacterActions={};activeCharacterAnimationState=""}
  scene.remove(player);
  player=makePerson(color);attachGun(player);
  scene.add(player);
  player.position.set(0,0,0);
  localStorage.setItem("snakeWorldCharacter",id);
  ui();
  toast("Character बदल गया");
}
function characters(){
  const owned=JSON.parse(localStorage.getItem("snakeWorldOwned")||'["explorer"]');
  panel("🧍 CHARACTER",
    '<p>Elena और Marcus के 3D characters भी अब आपके game में उपलब्ध हैं।</p>'+
    '<div class="item"><span>Explorer • Original</span><button data-char="explorer">SELECT</button></div>'+
    '<div class="item"><span>Elena • 3D Character</span><button data-char="elena">SELECT</button></div>'+
    '<div class="item"><span>Marcus • 3D Character</span><button data-char="marcus">SELECT</button></div>'+
    owned.filter(x=>x!=="explorer").map(x=>'<div class="item"><span>'+x+'</span><button data-char="'+x+'">SELECT</button></div>').join(""));
  $("panelBody").querySelectorAll("[data-char]").forEach(b=>{
    b.onclick=()=>{
      const id=b.dataset.char;
      const colors={explorer:0x273c55,ranger:0x476a48,survivor:0x8a5435,guard:0x253d35};
      selectCharacter(id,colors[id]||0x273c55);
    };
  });
}
function missions(){
  const rows=['<div class="item"><span>🎯 दुश्मनों को हराओ</span><b>'+enemyKillsThisLevel+'/3</b></div>','<div class="item"><span>⚔ सक्रिय दुश्मन</span><b>'+forestEnemies.filter(e=>!e.dead).length+'</b></div>','<div class="item"><span>🏡 गाँव विकसित करो</span><b>Level '+level+' • '+coins+' Coins</b></div>'].join("");
  panel("📋 LEVEL "+level+" • BATTLE MISSIONS",'<p>अगला Level खोलने के लिए 3 दुश्मनों को हराओ। हर Level पर दुश्मन ज्यादा और मजबूत होंगे।</p><div class="bar"><i style="width:'+Math.min(100,enemyKillsThisLevel/3*100)+'%"></i></div>'+rows+'<p>दुश्मनों के लिए FIGHT या SHOOT इस्तेमाल करें।</p>');
}
$("panelClose").onclick=()=>$("panel").style.display="none";$("shopBtn").onclick=shop;$("characterBtn").onclick=characters;$("missionBtn").onclick=missions;$("build").onclick=build;$("collect").onclick=nearbyApple;
$("jump").onclick=()=>{if(player.userData.jump)return;player.userData.jump=1;toast("JUMP!")};
let sprinting=false,crouching=false;
const sprintButton=$("sprint"),crouchButton=$("crouch");
sprintButton.addEventListener("pointerdown",e=>{e.preventDefault();sprinting=true;sprintButton.classList.add("active");sprintButton.setPointerCapture(e.pointerId)});
function stopSprint(){sprinting=false;sprintButton.classList.remove("active")}
sprintButton.addEventListener("pointerup",stopSprint);
sprintButton.addEventListener("pointercancel",stopSprint);
sprintButton.addEventListener("lostpointercapture",stopSprint);
crouchButton.onclick=()=>{crouching=!crouching;crouchButton.classList.toggle("active",crouching);crouchButton.textContent=crouching?"STAND":"CROUCH";toast(crouching?"धीरे चलने के लिए झुक गए":"अब सीधे खड़े हैं")};

$("mapBtn").onclick=()=>{$("minimap").style.display=$("minimap").style.display==="block"?"none":"block"};
$("lookBack").onclick=()=>{cameraYaw+=Math.PI;$("lookBack").textContent=$("lookBack").textContent==="LOOK BACK"?"LOOK FRONT":"LOOK BACK"};
$("cameraMode").onclick=()=>{firstPersonCamera=!firstPersonCamera;$("cameraMode").textContent=firstPersonCamera?"FIRST PERSON":"THIRD PERSON";cameraPitch=firstPersonCamera?0:.23;toast(firstPersonCamera?"First-person camera":"Third-person camera")};
$("cameraReset").onclick=()=>{cameraYaw=0;cameraPitch=.23;cameraDistance=10;firstPersonCamera=false;$("cameraMode").textContent="THIRD PERSON";$("lookBack").textContent="LOOK BACK";toast("Camera reset")};
$("zoomIn").onclick=()=>cameraDistance=Math.max(5,cameraDistance-2);$("zoomOut").onclick=()=>cameraDistance=Math.min(22,cameraDistance+2);
$("hudBtn").onclick=()=>{editHUD=!editHUD;$("editHint").style.display=editHUD?"block":"none";$("hudBtn").textContent=editHUD?"DONE HUD":"⚙ CUSTOM HUD";if(!editHUD)toast("HUD layout saved")};
let editHUD=false;for(const el of [$("joystick"),$("actions"),$("camera")]){el.addEventListener("pointerdown",e=>{if(!editHUD)return;const start={x:e.clientX,y:e.clientY,l:el.offsetLeft,t:el.offsetTop};el.setPointerCapture(e.pointerId);const move=ev=>{el.style.left=Math.max(0,Math.min(innerWidth-el.offsetWidth,start.l+ev.clientX-start.x))+"px";el.style.top=Math.max(0,Math.min(innerHeight-el.offsetHeight,start.t+ev.clientY-start.y))+"px";el.style.right="auto";el.style.bottom="auto"};const end=()=>{el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",end)};el.addEventListener("pointermove",move);el.addEventListener("pointerup",end)})}
let moveX=0,moveY=0;const joy=$("joystick"),stick=$("stick");joy.addEventListener("pointerdown",e=>{joy.setPointerCapture(e.pointerId);updateJoy(e)});joy.addEventListener("pointermove",e=>{if(e.buttons)updateJoy(e)});joy.addEventListener("pointerup",()=>{moveX=moveY=0;stick.style.transform="translate(-50%,-50%)"});joy.addEventListener("pointercancel",()=>{moveX=moveY=0;stick.style.transform="translate(-50%,-50%)"});
function updateJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,len/(r.width*.34));moveX=dx/len*scale;moveY=dy/len*scale;stick.style.transform="translate(calc(-50% + "+moveX*35+"px),calc(-50% + "+moveY*35+"px))"}
let cameraYaw=0,cameraPitch=.23,cameraDistance=10,lookPointer=null,firstPersonCamera=false;
renderer.domElement.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button!==0)return;lookPointer={x:e.clientX,y:e.clientY,id:e.pointerId};renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener("pointermove",e=>{if(!lookPointer||lookPointer.id!==e.pointerId)return;e.preventDefault();cameraYaw-=(e.clientX-lookPointer.x)*cameraSensitivity;cameraPitch=Math.max(-.18,Math.min(.9,cameraPitch+(e.clientY-lookPointer.y)*cameraSensitivity*.65));lookPointer.x=e.clientX;lookPointer.y=e.clientY},{passive:false});
renderer.domElement.addEventListener("pointerup",()=>lookPointer=null);renderer.domElement.addEventListener("pointercancel",()=>lookPointer=null);
document.addEventListener("keydown",e=>{if(e.key==="w"||e.key==="ArrowUp")moveY=-1;if(e.key==="s"||e.key==="ArrowDown")moveY=1;if(e.key==="a"||e.key==="ArrowLeft")moveX=-1;if(e.key==="d"||e.key==="ArrowRight")moveX=1});
document.addEventListener("keyup",e=>{if(["w","s","a","d","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)){moveX=0;moveY=0}});
let last=performance.now(),walkTime=0;
const vForward=new THREE.Vector3(),vRight=new THREE.Vector3(),wish=new THREE.Vector3(),look=new THREE.Vector3();
function drawMap(){
  const c=$("minimap"),x=c.getContext("2d");x.clearRect(0,0,128,128);
  x.fillStyle="#315b35";x.fillRect(0,0,128,128);
  x.fillStyle="#268aa3";x.fillRect(88,0,9,128);
  x.fillStyle="#bca47b";x.fillRect(25,0,5,128);
  const px=v=>Math.max(3,Math.min(125,64+v*.48));
  const pz=v=>Math.max(3,Math.min(125,64+v*.48));
  x.fillStyle="#ef4242";applePositions.forEach(p=>{x.beginPath();x.arc(px(p.x),pz(p.z),2,0,Math.PI*2);x.fill()});
  x.fillStyle="#f07855";forestEnemies.forEach(e=>{if(!e.dead){x.beginPath();x.arc(px(e.mesh.position.x),pz(e.mesh.position.z),2.5,0,Math.PI*2);x.fill()}});
  x.fillStyle="#72d98a";villageNPCs.forEach(n=>{x.fillRect(px(n.mesh.position.x)-1.5,pz(n.mesh.position.z)-1.5,3,3)});
  if(houseBuilt){x.fillStyle="#e8e1c7";x.fillRect(px(-9)-3,pz(-10)-3,6,6)}
  x.fillStyle="#9aa5a5";mountainPins.forEach(p=>{x.beginPath();x.moveTo(px(p.x),pz(p.z)-3);x.lineTo(px(p.x)-3,pz(p.z)+2);x.lineTo(px(p.x)+3,pz(p.z)+2);x.closePath();x.fill()});x.fillStyle="#65dce8";x.fillRect(px(25)-2,pz(-52)-2,4,4);x.fillStyle="#ffcf55";x.beginPath();x.arc(px(player.position.x),pz(player.position.z),4,0,Math.PI*2);x.fill();
  x.strokeStyle="#fff";x.lineWidth=1.5;x.beginPath();x.moveTo(px(player.position.x),pz(player.position.z));x.lineTo(px(player.position.x)-Math.sin(cameraYaw)*8,pz(player.position.z)-Math.cos(cameraYaw)*8);x.stroke();
}
// ===== SNAKE WORLD VILLAGE NPC SYSTEM =====
const villageNPCs=[];
const npcRoster=[
  {name:"रामू किसान",color:0x4d8b45,type:"male",hello:"नमस्ते! खेत में फसल उगाने के लिए गाँव को साफ और सुंदर रखो।"},
  {name:"सीता",color:0xc65b83,type:"female",hello:"नमस्ते! गाँव में आपका स्वागत है। क्या आप मेरी मदद करेंगे?"},
  {name:"मोहन",color:0x3977a8,type:"child",hello:"भैया, गाँव में घूमो और नए स्थान खोजो।"},
  {name:"गीता",color:0xe0a23b,type:"female",hello:"नमस्ते! सेब इकट्ठा करना मत भूलना।"},
  {name:"श्याम काका",color:0x78553b,type:"elder",hello:"बेटा, मेहनत से गाँव तरक्की करेगा। मिशन पूरे करते रहो।"},
  {name:"रवि",color:0x6a58a6,type:"child",hello:"मुझे 5 सेब चाहिए। ला दोगे तो 40 कॉइन दूँगा।"}
];
const npcQuestKey="snakeWorldRaviAppleQuest";
let raviQuestDone=localStorage.getItem(npcQuestKey)==="done";
let nearbyNPC=null;
const talkButton=document.createElement("button");
talkButton.id="npcTalkButton";
talkButton.type="button";
talkButton.textContent="💬 बात करें";
Object.assign(talkButton.style,{
  position:"fixed",left:"50%",bottom:"178px",transform:"translateX(-50%)",
  zIndex:"12",display:"none",padding:"14px 22px",border:"2px solid #f6df91",
  borderRadius:"14px",background:"#173d2bef",color:"#fff",fontSize:"16px",
  fontWeight:"900",boxShadow:"0 4px 16px #000b",touchAction:"manipulation",
  pointerEvents:"auto"
});
document.body.appendChild(talkButton);
npcRoster.forEach((data,i)=>{
  const npc=makePerson(data.color,data.type||"male");
  npc.position.set(-25+(i%3)*8,0,-27+Math.floor(i/3)*8);
  scene.add(npc);
  villageNPCs.push({
    mesh:npc,data,origin:npc.position.clone(),target:npc.position.clone(),
    wait:Math.random()*2,phase:Math.random()*6
  });
});
function chooseNPCTarget(n){
  n.target.set(
    n.origin.x+(Math.random()-.5)*8,0,
    n.origin.z+(Math.random()-.5)*8
  );
}
function talkToNPC(n){
  if(n.data.name==="रवि"){
    if(raviQuestDone){
      panel("रवि",'<p>बहुत धन्यवाद! आपने मेरी मदद की।</p><p>आपका 40 कॉइन का इनाम पहले ही मिल चुका है।</p>');
    }else{
      panel("रवि का मिशन",'<p>मुझे गाँव के लिए <b>5 सेब</b> चाहिए। क्या आप ला सकते हैं?</p><p>इनाम: <b>40 कॉइन 🪙</b></p><button id="raviQuestButton">मिशन पूरा करें</button>');
      $("raviQuestButton").onclick=()=>{
        if(apples<5){toast("रवि के लिए 5 सेब इकट्ठा करो।");return}
        apples-=5;coins+=40;raviQuestDone=true;
        localStorage.setItem(npcQuestKey,"done");save();ui();
        panel("मिशन पूरा!",'<p>शाबाश! रवि खुश है। आपको 40 कॉइन मिले।</p>');
        speakHindi("बहुत धन्यवाद! आपका मिशन पूरा हुआ। आपको 40 कॉइन मिले।");
      };
    }
  }else{
    panel(n.data.name,"<p>"+n.data.hello+"</p><p>गाँव में घूमते रहें और अपने मिशन पूरे करें।</p>");
  }
  n.mesh.userData.talkingUntil=performance.now()+Math.max(2600,n.data.hello.length*85);
  speakHindi(n.data.hello);
}
talkButton.addEventListener("click",()=>{if(nearbyNPC)talkToNPC(nearbyNPC)});
function updateVillageNPCs(dt){
  let closest=null,closestDistance=4.8;
  villageNPCs.forEach(n=>{
    n.wait-=dt;
    const dx=n.target.x-n.mesh.position.x,dz=n.target.z-n.mesh.position.z;
    const distance=Math.hypot(dx,dz);
    let walking=false;
    if(n.wait<=0){
      if(distance>.35){
        walking=true;
        n.mesh.position.x+=(dx/distance)*dt*1.05;
        n.mesh.position.z+=(dz/distance)*dt*1.05;
        n.mesh.rotation.y=Math.atan2(dx,dz);
      }else{
        n.wait=1.2+Math.random()*2;
        chooseNPCTarget(n);
      }
    }
    n.phase+=dt*(walking?8:1.4);
    n.mesh.position.y=walking?Math.abs(Math.sin(n.phase*2))*.035:Math.sin(n.phase)*.012;
    const gait=walking?Math.sin(n.phase):0;
    n.mesh.userData.arms.forEach((arm,j)=>{arm.rotation.x=gait*(j===0?.48:-.48);arm.rotation.z=walking?Math.sin(n.phase+(j===0?0:Math.PI))*.025:0});
    n.mesh.userData.elbows.forEach((elbow,j)=>{elbow.rotation.x=walking?-.12-Math.max(0,Math.sin(n.phase+(j===0?0:Math.PI)))*.28:0});
    n.mesh.userData.legs.forEach((leg,j)=>{leg.rotation.x=gait*(j===0?-.58:.58)});
    n.mesh.userData.knees.forEach((knee,j)=>{knee.rotation.x=walking?Math.max(0,Math.sin(n.phase+(j===0?0:Math.PI)))*.72:0});
    n.mesh.userData.body.rotation.z=walking?Math.sin(n.phase)*.012:0;
    n.mesh.userData.body.rotation.x=walking?Math.abs(gait)*.012:0;
    n.mesh.userData.head.rotation.x=0;
    if(n.talkingUntil>performance.now()){
      n.mesh.userData.mouth.scale.y=.8+Math.abs(Math.sin(performance.now()*.018))*.9;
      n.mesh.userData.head.rotation.y=Math.sin(performance.now()*.003)*.07;
    }else{n.mesh.userData.mouth.scale.y=1;n.mesh.userData.head.rotation.y=0}
    const d=Math.hypot(player.position.x-n.mesh.position.x,player.position.z-n.mesh.position.z);
    if(d<closestDistance){closestDistance=d;closest=n}
  });
  nearbyNPC=closest;
  talkButton.style.display=(gameStarted&&closest)?"block":"none";
  if(closest)talkButton.textContent="💬 "+closest.data.name+" से बात करें";
}


// ===== FOREST ENEMY AI & NON-GRAPHIC COMBAT =====
const forestEnemies=[];
const enemySpawns=[[-42,-18],[38,-35],[-54,36],[56,42],[4,76]];
let attackCooldown=0,playerShootCooldown=0;
const enemyBullets=[],playerBullets=[];
const enemyBulletGeometry=new THREE.SphereGeometry(.14,10,8),playerBulletGeometry=new THREE.SphereGeometry(.12,10,8);
const enemyBulletMaterial=new THREE.MeshBasicMaterial({color:0xff673d}),playerBulletMaterial=new THREE.MeshBasicMaterial({color:0x54e8ff});
function makeGun(){const gun=new THREE.Group();const dark=new THREE.MeshStandardMaterial({color:0x202a2b,metalness:.72,roughness:.28}),wood=new THREE.MeshStandardMaterial({color:0x68452b,roughness:.8});const body=new THREE.Mesh(new THREE.BoxGeometry(.16,.17,.62),dark);gun.add(body);const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.48,8),dark);barrel.rotation.x=Math.PI/2;barrel.position.z=-.48;gun.add(barrel);const stock=new THREE.Mesh(new THREE.BoxGeometry(.13,.14,.28),wood);stock.position.z=.39;gun.add(stock);const sight=new THREE.Mesh(new THREE.BoxGeometry(.045,.08,.08),dark);sight.position.y=.11;gun.add(sight);const flash=new THREE.Group();const glow=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:0xffd36a,transparent:true,opacity:.95}));glow.scale.set(.8,.8,2.1);flash.add(glow);const flare=new THREE.Mesh(new THREE.ConeGeometry(.105,.42,8),new THREE.MeshBasicMaterial({color:0xff7a24,transparent:true,opacity:.9}));flare.rotation.x=-Math.PI/2;flare.position.z=-.22;flash.add(flare);flash.position.set(0,0,-.78);flash.visible=false;gun.add(flash);const light=new THREE.PointLight(0xffa33b,0,5);light.position.set(0,0,-.78);gun.add(light);gun.userData.muzzleFlash=flash;gun.userData.muzzleLight=light;gun.userData.flashUntil=0;gun.position.set(.39,1.48,.22);gun.rotation.x=-.04;return gun}
function attachGun(mesh){if(mesh&&!mesh.userData.gun){const gun=makeGun();mesh.add(gun);mesh.userData.gun=gun}}
attachGun(player);
 const impactEffects=[];
function spawnHitEffect(position){
  const group=new THREE.Group();group.position.copy(position);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.28,.045,6,16),new THREE.MeshBasicMaterial({color:0xffb34d,transparent:true,opacity:.95}));
  group.add(ring);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.16,8,6),new THREE.MeshBasicMaterial({color:0xffe2a0,transparent:true,opacity:.9}));
  group.add(core);
  const sparks=[];
  for(let i=0;i<7;i++){
    const spark=new THREE.Mesh(new THREE.SphereGeometry(.045,6,5),new THREE.MeshBasicMaterial({color:i%2?0xff6a32:0xffdf76}));
    group.add(spark);
    const a=i*Math.PI*2/7;
    sparks.push({mesh:spark,velocity:new THREE.Vector3(Math.cos(a)*2.6,1.1+(i%3)*.45,Math.sin(a)*2.6)});
  }
  scene.add(group);impactEffects.push({group,ring,core,sparks,life:.32,maxLife:.32});
}
function updateImpactEffects(dt){
  for(let i=impactEffects.length-1;i>=0;i--){
    const fx=impactEffects[i];fx.life-=dt;const t=1-fx.life/fx.maxLife;
    fx.ring.scale.setScalar(1+t*3.4);fx.ring.material.opacity=Math.max(0,1-t);
    fx.core.scale.setScalar(Math.max(.05,1-t));fx.core.material.opacity=Math.max(0,.9-t);
    fx.sparks.forEach(p=>{p.mesh.position.addScaledVector(p.velocity,dt);p.velocity.y-=7*dt});
    if(fx.life<=0){scene.remove(fx.group);fx.group.traverse(o=>{if(o.material)o.material.dispose()});impactEffects.splice(i,1)}
  }
}
function addBullet(list,material,geometry,position,direction,speed,damage,life=2.6){const mesh=new THREE.Mesh(geometry,material);mesh.position.copy(position);scene.add(mesh);list.push({mesh,velocity:direction.clone().normalize().multiplyScalar(speed),damage,life})}
function gunfireSound(power=1){
  if(!soundEnabled)return;
  try{
    audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
    if(audioCtx.state==="suspended")audioCtx.resume();
    const now=audioCtx.currentTime,volume=Math.max(.01,Math.min(1,masterVolume))*power;
    const length=Math.floor(audioCtx.sampleRate*.16),buffer=audioCtx.createBuffer(1,length,audioCtx.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<length;i++){const fade=1-i/length;data[i]=(Math.random()*2-1)*fade*fade}
    const noise=audioCtx.createBufferSource();noise.buffer=buffer;
    const filter=audioCtx.createBiquadFilter();filter.type="lowpass";filter.frequency.setValueAtTime(2600,now);filter.frequency.exponentialRampToValueAtTime(420,now+.14);
    const noiseGain=audioCtx.createGain();noiseGain.gain.setValueAtTime(.24*volume,now);noiseGain.gain.exponentialRampToValueAtTime(.001,now+.16);
    noise.connect(filter);filter.connect(noiseGain);noiseGain.connect(audioCtx.destination);noise.start(now);noise.stop(now+.16);
    const boom=audioCtx.createOscillator(),boomGain=audioCtx.createGain();boom.type="sawtooth";boom.frequency.setValueAtTime(125,now);boom.frequency.exponentialRampToValueAtTime(48,now+.12);
    boomGain.gain.setValueAtTime(.19*volume,now);boomGain.gain.exponentialRampToValueAtTime(.001,now+.13);
    boom.connect(boomGain);boomGain.connect(audioCtx.destination);boom.start(now);boom.stop(now+.14);
  }catch(e){}
}
function defeatEnemy(e){if(e.dead)return;e.dead=true;e.deathStarted=performance.now();e.respawnAt=e.deathStarted+9000;e.deathDirection=Math.random()<.5?-1:1;coins+=20;enemyKillsThisLevel++;save();ui();toast("दुश्मन पर जीत! +20 कॉइन 🪙");if(enemyKillsThisLevel>=3)completeLevel();speakHindi("शाबाश! आपने दुश्मन को हरा दिया।")}
function firePlayerGun(){if(!gameStarted||playerShootCooldown>0)return;playerShootCooldown=.32;const target=nearestEnemy(60);const origin=player.position.clone().add(new THREE.Vector3(0,1.55,0));let direction;if(target){direction=target.enemy.mesh.position.clone().add(new THREE.Vector3(0,1.35,0)).sub(origin)}else direction=new THREE.Vector3(-Math.sin(cameraYaw),.015,-Math.cos(cameraYaw));direction.normalize();player.rotation.y=Math.atan2(-direction.x,-direction.z);if(player.userData.gun){const gun=player.userData.gun;gun.rotation.y=0;gun.userData.flashUntil=performance.now()+95;gun.userData.recoil=1;gun.userData.muzzleFlash.visible=true;gun.userData.muzzleLight.intensity=3.8}if(player.userData.arms?.length){player.userData.arms[1].rotation.x=-1.05;player.userData.elbows[1].rotation.x=-.72}addBullet(playerBullets,playerBulletMaterial,playerBulletGeometry,origin,direction,48,42,2.2);gunfireSound(1.25)}
function updateBullets(dt){updateImpactEffects(dt);playerShootCooldown=Math.max(0,playerShootCooldown-dt);for(let i=playerBullets.length-1;i>=0;i--){const b=playerBullets[i];b.life-=dt;b.mesh.position.addScaledVector(b.velocity,dt);let hit=null;for(const e of forestEnemies){if(!e.dead&&b.mesh.position.distanceTo(e.mesh.position.clone().add(new THREE.Vector3(0,1.25,0)))<1.05){hit=e;break}}if(hit){hit.hp=Math.max(0,hit.hp-b.damage);spawnHitEffect(b.mesh.position);hit.hitFlashUntil=performance.now()+180;if(!hit.mesh.userData.isGLB){hit.mesh.userData.body.rotation.z=.16;hit.mesh.userData.head.rotation.x=-.12}else{hit.mesh.rotation.z=.1}if(hit.hp<=0)defeatEnemy(hit);scene.remove(b.mesh);playerBullets.splice(i,1)}else if(b.life<=0){scene.remove(b.mesh);playerBullets.splice(i,1)}}for(let i=enemyBullets.length-1;i>=0;i--){const b=enemyBullets[i];b.life-=dt;b.mesh.position.addScaledVector(b.velocity,dt);if(b.mesh.position.distanceTo(player.position.clone().add(new THREE.Vector3(0,1.2,0)))<1.05){health=Math.max(0,health-b.damage);ui();toast("दुश्मन की गोली लगी! Health -"+b.damage);soundNote(90,.12,"sawtooth",.03);if(health<=0){health=100;player.position.set(0,0,0);coins=Math.max(0,coins-15);save();ui();toast("आप घायल हुए! सुरक्षित स्थान पर लौटे • 15 कॉइन कम")}scene.remove(b.mesh);enemyBullets.splice(i,1)}else if(b.life<=0){scene.remove(b.mesh);enemyBullets.splice(i,1)}}}
const enemyStatus=document.createElement("div");
enemyStatus.id="enemyStatus";
Object.assign(enemyStatus.style,{position:"fixed",left:"50%",top:"112px",transform:"translateX(-50%)",zIndex:"4",display:"none",padding:"7px 12px",borderRadius:"10px",background:"#351714dd",border:"1px solid #e58c70",color:"#fff",fontSize:"11px",fontWeight:"900",textAlign:"center",pointerEvents:"none",minWidth:"150px"});
enemyStatus.innerHTML='<div id="enemyName">दुश्मन</div><div style="height:5px;background:#55302a;border-radius:6px;margin-top:5px;overflow:hidden"><i id="enemyHealthBar" style="display:block;width:100%;height:100%;background:#e45b4e"></i></div>';
document.body.appendChild(enemyStatus);
const enemyTemplates={};
function prepareEnemyTemplate(id){
  if(enemyTemplates[id]!==undefined)return;
  enemyTemplates[id]=null;
  gltfLoader.load(id==="elena"?"./models/elena.glb":"./models/marcus.glb",gltf=>{
    enemyTemplates[id]=gltf;
    forestEnemies.forEach((enemy,index)=>{
      if(enemy.modelId===id&&!enemy.dead)replaceEnemyWithGLB(enemy,index);
    });
  },undefined,error=>{console.warn("Enemy GLB load failed:",id,error);enemyTemplates[id]=false});
}
function makeEnemyGLB(gltf,x,z,index){
  const model=cloneSkinnedModel(gltf.scene);
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model);
  const size=bounds.getSize(new THREE.Vector3());
  const center=bounds.getCenter(new THREE.Vector3());
  const scale=2.8/Math.max(size.y,.01);
  model.scale.setScalar(scale);
  model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
  const root=new THREE.Group();root.add(model);root.position.set(x,0,z);
  root.userData.enemy=true;root.userData.isGLB=true;
  const mixer=new THREE.AnimationMixer(model);
  const clips=gltf.animations||[];
  const findClip=words=>clips.find(c=>words.some(w=>c.name.toLowerCase().includes(w)));
  const idleClip=findClip(["idle","stand","breath"])||clips[0];
  const walkClip=findClip(["walk","run","move"])||idleClip;
  const attackClip=findClip(["attack","punch","hit","fight"])||walkClip;
  const actions={idle:idleClip?mixer.clipAction(idleClip):null,walk:walkClip?mixer.clipAction(walkClip):null,attack:attackClip?mixer.clipAction(attackClip):null};
  const initial=actions.idle||actions.walk;if(initial)initial.play();
  return {root,mixer,actions,state:"idle",index};
}
function setEnemyAnimation(enemy,state){
  if(!enemy.actions)return;
  const next=enemy.actions[state]||enemy.actions.idle||enemy.actions.walk;
  const current=enemy.actions[enemy.state];
  if(!next||next===current)return;
  if(current)current.fadeOut(.16);
  next.reset().fadeIn(.16).play();enemy.state=state;
}
function replaceEnemyWithGLB(enemy,index){
  const template=enemyTemplates[enemy.modelId];
  if(!template||enemy.dead)return;
  if(enemy.mesh)scene.remove(enemy.mesh);
  const visual=makeEnemyGLB(template,enemy.mesh?.position.x??enemy.x,enemy.mesh?.position.z??enemy.z,index);
  enemy.mesh=visual.root;enemy.mixer=visual.mixer;enemy.actions=visual.actions;enemy.state=visual.state;attachGun(enemy.mesh);
  scene.add(enemy.mesh);
}
function spawnEnemy(x,z,index){
  const modelId=index%2===0?"marcus":"elena";
  const mesh=makePerson(0x542b25,"male");
  mesh.scale.setScalar(.96);mesh.position.set(x,0,z);mesh.userData.enemy=true;attachGun(mesh);scene.add(mesh);
  const maxHp=100+Math.min(180,(level-1)*18);
  const enemy={mesh,x,z,hp:maxHp,maxHp,attackWait:.8+Math.random(),shootWait:1+Math.random(),phase:Math.random()*6,respawnAt:0,dead:false,modelId,mixer:null,actions:null,state:"idle"};
  forestEnemies.push(enemy);prepareEnemyTemplate(modelId);
}
function syncEnemyWave(){const target=Math.min(25,5+(level-1)*2);forestEnemies.forEach(e=>{e.maxHp=100+Math.min(180,(level-1)*18);e.hp=Math.min(e.maxHp,e.hp+(level>1?18:0))});for(let i=forestEnemies.length;i<target;i++){const a=i*2.399,r=34+(i%5)*9;spawnEnemy(THREE.MathUtils.clamp(Math.cos(a)*r,-92,92),THREE.MathUtils.clamp(Math.sin(a)*r,-100,100),i)}}
enemySpawns.forEach(([x,z],index)=>spawnEnemy(x,z,index));syncEnemyWave();
function nearestEnemy(maxDistance=Infinity){
  let best=null,dist=maxDistance;
  for(const enemy of forestEnemies){if(enemy.dead)continue;const d=Math.hypot(player.position.x-enemy.mesh.position.x,player.position.z-enemy.mesh.position.z);if(d<dist){dist=d;best=enemy}}
  return best?{enemy:best,distance:dist}:null;
}
function enemyAttack(){
  if(!gameStarted||attackCooldown>0)return;
  const target=nearestEnemy(4.4);
  if(!target){toast("दुश्मन के पास जाओ");return}
  attackCooldown=.62;
  const e=target.enemy;
  e.hp=Math.max(0,e.hp-35);
  if(!e.mesh.userData.isGLB)e.mesh.userData.arms.forEach((arm,i)=>{arm.rotation.x=i===0?-1.15:-.45});
  setEnemyAnimation(e,"attack");
  player.userData.arms?.forEach((arm,i)=>{arm.rotation.x=i===0?-1.05:-.35});
  soundNote(145,.12,"square",.045);
  if(e.hp<=0)defeatEnemy(e);else toast("वार सफल! दुश्मन की ताकत "+e.hp+"%");
}
$("fight").addEventListener("click",enemyAttack);
$("shoot").addEventListener("click",firePlayerGun);
function updateEnemies(dt,now){
  attackCooldown=Math.max(0,attackCooldown-dt);updateBullets(dt);
  let closest=null,closestDistance=14;
  forestEnemies.forEach(e=>{
    if(e.dead){
      const fallen=Math.min(1,(now-(e.deathStarted||now))/720);
      if(e.mesh){
        e.mesh.rotation.z=e.deathDirection*fallen*1.48;
        e.mesh.position.y=-fallen*.28;
        if(e.mesh.userData.gun){e.mesh.userData.gun.rotation.x=-.04+fallen*.32}
        if(fallen>=1){scene.remove(e.mesh);e.mesh=null}
      }
      if(now>=e.respawnAt){
        e.dead=false;e.hp=e.maxHp;e.attackWait=.8+Math.random();e.shootWait=1+Math.random();
        if(enemyTemplates[e.modelId])replaceEnemyWithGLB(e,forestEnemies.indexOf(e));
        else{e.mesh=makePerson(0x542b25,"male");e.mesh.scale.setScalar(.96);e.mesh.position.set(e.x,0,e.z);e.mesh.userData.enemy=true;attachGun(e.mesh);scene.add(e.mesh)}
      }
      return;
    }
    const dx=player.position.x-e.mesh.position.x,dz=player.position.z-e.mesh.position.z,d=Math.hypot(dx,dz);
    const chasing=gameStarted&&d<24&&d>2.05;
    if(chasing&&d>.001){e.mesh.position.x+=(dx/d)*dt*1.55;e.mesh.position.z+=(dz/d)*dt*1.55;e.mesh.rotation.y=Math.atan2(dx,dz)}
    e.phase+=dt*(chasing?8:1.5);
    const gait=chasing?Math.sin(e.phase):0;
    if(e.mesh.userData.gun){const gun=e.mesh.userData.gun,flash=now<gun.userData.flashUntil;gun.userData.muzzleFlash.visible=flash;gun.userData.muzzleLight.intensity=flash?2.8:0;gun.userData.recoil=Math.max(0,(gun.userData.recoil||0)-dt*7);gun.position.z=.22+gun.userData.recoil*.12;gun.rotation.x=-.04-gun.userData.recoil*.13}
    if(!e.mesh.userData.isGLB){e.mesh.userData.arms?.forEach((arm,i)=>{arm.rotation.x=chasing?gait*(i===0?.48:-.48):0});e.mesh.userData.legs?.forEach((leg,i)=>{leg.rotation.x=gait*(i===0?-.58:.58)});if(e.hitFlashUntil>now){e.mesh.userData.body.rotation.z=.12;e.mesh.userData.head.rotation.x=-.1}else{e.mesh.userData.body.rotation.z=0;e.mesh.userData.head.rotation.x=0}}else if(e.mixer)e.mixer.update(dt);
    if(gameStarted&&d>5.5&&d<32){e.shootWait-=dt;if(e.shootWait<=0){const origin=e.mesh.position.clone().add(new THREE.Vector3(0,1.55,0));const aim=player.position.clone().add(new THREE.Vector3(0,1.2,0)).sub(origin);addBullet(enemyBullets,enemyBulletMaterial,enemyBulletGeometry,origin,aim,15+Math.min(7,level*.5),Math.min(20,6+level),3.4);if(e.mesh.userData.gun){const gun=e.mesh.userData.gun;gun.userData.flashUntil=now+85;gun.userData.recoil=1;gun.userData.muzzleFlash.visible=true;gun.userData.muzzleLight.intensity=2.8}if(!e.mesh.userData.isGLB&&e.mesh.userData.arms?.length){e.mesh.userData.arms[0].rotation.x=-.92;e.mesh.userData.arms[1].rotation.x=-.72}gunfireSound(.62);e.shootWait=Math.max(.72,2.35-level*.11)+Math.random()*.45}}
    if(gameStarted&&d<2.25){
      e.attackWait-=dt;
      if(e.attackWait<=0){health=Math.max(0,health-8);e.attackWait=1.25;ui();toast("दुश्मन ने हमला किया! Health -8");soundNote(90,.18,"sawtooth",.035);
        if(health<=0){health=100;player.position.set(0,0,0);coins=Math.max(0,coins-15);save();ui();toast("आप घायल हुए! सुरक्षित स्थान पर लौटे • 15 कॉइन कम")}
      }
    }
    if(d<closestDistance){closestDistance=d;closest=e}
  });
  if(closest&&gameStarted){
    enemyStatus.style.display="block";
    $("enemyName").textContent="⚔ "+(closest.hp>0?"दुश्मन • "+Math.ceil(closestDistance)+"m":"");
    $("enemyHealthBar").style.width=closest.hp+"%";
  }else enemyStatus.style.display="none";
}

function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000);last=now;if(activeCharacterMixer)activeCharacterMixer.update(dt);updateVillageNPCs(dt);updateEnemies(dt,now);const moving=Math.hypot(moveX,moveY)>.12;if(player.userData.isGLB)setCharacterAnimation(player.userData.jump?"jump":moving?"walk":"idle");if(moving){const forward=new THREE.Vector3(-Math.sin(cameraYaw),0,-Math.cos(cameraYaw)),right=new THREE.Vector3(Math.cos(cameraYaw),0,-Math.sin(cameraYaw));wish.copy(forward).multiplyScalar(-moveY).addScaledVector(right,moveX).normalize();const step=dt*(crouching?2.4:sprinting?8.2:5.1);movePlayerWithTownCollision(wish.x*step,wish.z*step);player.rotation.y=Math.atan2(wish.x,wish.z);walkTime+=dt*10}else walkTime+=dt*2;if(!isInsideBuilding){player.position.x=THREE.MathUtils.clamp(player.position.x,-105,105);player.position.z=THREE.MathUtils.clamp(player.position.z,-115,115)}else{player.position.x=THREE.MathUtils.clamp(player.position.x,81,95);player.position.z=THREE.MathUtils.clamp(player.position.z,82,99)}player.position.y=0;player.scale.y=crouching?.78:1;const gait=moving?Math.sin(walkTime):0;if(!player.userData.isGLB){player.userData.arms.forEach((arm,i)=>{arm.rotation.x=gait*(i===0?.52:-.52);arm.rotation.z=moving?Math.sin(walkTime+(i===0?0:Math.PI))*.025:0});player.userData.elbows.forEach((elbow,i)=>{elbow.rotation.x=moving?-.14-Math.max(0,Math.sin(walkTime+(i===0?0:Math.PI)))*.3:0});player.userData.legs.forEach((leg,i)=>{leg.rotation.x=gait*(i===0?-.62:.62)});player.userData.knees.forEach((knee,i)=>{knee.rotation.x=moving?Math.max(0,Math.sin(walkTime+(i===0?0:Math.PI)))*.78:0});player.userData.body.rotation.z=moving?Math.sin(walkTime)*.012:0;player.userData.body.rotation.x=moving?Math.abs(gait)*.012:0;player.userData.head.rotation.x=0;}if(player.userData.jump){player.position.y=Math.sin(player.userData.jump*Math.PI)*1.7;player.userData.jump+=dt*1.6;if(player.userData.jump>=1){player.userData.jump=0;player.position.y=0}}waterfallMist.forEach(p=>{p.phase+=dt*1.4;p.mesh.position.y=p.base.y+Math.sin(p.phase)*.38;p.mesh.position.x=p.base.x+Math.sin(p.phase*.7)*.35;p.mesh.material.opacity=.18+(.14*(.5+.5*Math.sin(p.phase*1.8)))});applePositions.forEach((p,i)=>{p.mesh.position.y=.55+Math.sin(now*.002+i)*.12;p.mesh.rotation.y=now*.0007});if(firstPersonCamera){const eye=player.position.clone().add(new THREE.Vector3(0,2.35,0));const forward=new THREE.Vector3(-Math.sin(cameraYaw),0,-Math.cos(cameraYaw));camera.position.lerp(eye,.22);look.copy(eye).add(forward.multiplyScalar(9)).add(new THREE.Vector3(0,cameraPitch*3,0));}else{const cp=new THREE.Vector3(Math.sin(cameraYaw)*cameraDistance,3.8+cameraPitch*5,Math.cos(cameraYaw)*cameraDistance);camera.position.lerp(player.position.clone().add(cp),.12);look.copy(player.position).add(new THREE.Vector3(0,1.5,0));}camera.lookAt(look);updateBuildingInteraction();const playerGun=player.userData.gun;if(playerGun){const active=now<playerGun.userData.flashUntil;playerGun.userData.muzzleFlash.visible=active;playerGun.userData.muzzleLight.intensity=active?3.8:0;playerGun.userData.recoil=Math.max(0,(playerGun.userData.recoil||0)-dt*7.5);playerGun.position.z=.22+playerGun.userData.recoil*.13;playerGun.rotation.x=-.04-playerGun.userData.recoil*.15;if(!active&&player.userData.arms?.length){player.userData.arms[1].rotation.x=moving?gait*.52:0;player.userData.elbows[1].rotation.x=moving?-.14-Math.max(0,Math.sin(walkTime+Math.PI))*.3:0}}renderer.render(scene,camera);if(now%400<20)drawMap()}

// ===== HD WORLD GRAPHICS PASS =====
// Procedural ground texture, atmospheric sky, foliage details and real-time shadows.
function makeGroundTexture(){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext("2d");ctx.fillStyle="#526f3d";ctx.fillRect(0,0,512,512);
  let seed=731;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<14500;i++){const x=rand()*512,y=rand()*512,r=.5+rand()*2.2;ctx.fillStyle=rand()>.5?"rgba(164,174,99,.20)":"rgba(24,54,25,.22)";ctx.beginPath();ctx.ellipse(x,y,r,r*(.35+rand()),rand()*Math.PI,0,Math.PI*2);ctx.fill()}
  for(let i=0;i<180;i++){const x=rand()*512,y=rand()*512;ctx.strokeStyle="rgba(190,178,119,.12)";ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rand()*7-3,y-2-rand()*5);ctx.stroke()}
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(24,24);tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return tex;
}
mats.grass.map=makeGroundTexture();mats.grass.color.set(0xffffff);mats.grass.needsUpdate=true;
const skyCanvas=document.createElement("canvas");skyCanvas.width=2;skyCanvas.height=256;
const skyCtx=skyCanvas.getContext("2d"),skyGrad=skyCtx.createLinearGradient(0,0,0,256);
skyGrad.addColorStop(0,"#244c78");skyGrad.addColorStop(.48,"#82b7ce");skyGrad.addColorStop(1,"#d6d9bd");skyCtx.fillStyle=skyGrad;skyCtx.fillRect(0,0,2,256);
const skyTex=new THREE.CanvasTexture(skyCanvas);
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(470,24,16),new THREE.MeshBasicMaterial({map:skyTex,side:THREE.BackSide,depthWrite:false}));
skyDome.renderOrder=-10;scene.add(skyDome);
const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(4.2,20,16),new THREE.MeshBasicMaterial({color:0xffe8b0}));
sunDisc.position.copy(sun.position).normalize().multiplyScalar(360);scene.add(sunDisc);
const detailRockMat=new THREE.MeshStandardMaterial({color:0x777b6b,roughness:1});
const bushMats=[0x294f2d,0x38683a,0x4b7540].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
for(let i=0;i<115;i++){
  const a=i*2.399,r=18+(i%23)*4.1,x=Math.cos(a)*r,z=Math.sin(a)*r;
  if(Math.abs(x)<12&&Math.abs(z)<13)continue;
  const bush=new THREE.Group();bush.position.set(x,0,z);
  for(let j=0;j<3;j++){const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(.65+(j%2)*.22,1),bushMats[(i+j)%3]);leaf.position.set((j-1)*.48,.48+(j%2)*.16,(j%2)*.28);leaf.scale.set(1,.8,1);bush.add(leaf)}
  bush.rotation.y=(i%9)*.7;scene.add(bush);
  if(i%3===0){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.35+(i%4)*.12,1),detailRockMat);rock.position.set(x+1.1,.18,z-.8);rock.scale.set(1.4,.7,1);scene.add(rock)}
}

 
// ===== REALISTIC TOWN DISTRICT: ASPHALT ROADS, BUILDINGS & LARGE TREES =====
const roadCanvas=document.createElement("canvas");roadCanvas.width=256;roadCanvas.height=256;
const roadCtx=roadCanvas.getContext("2d");roadCtx.fillStyle="#343a3c";roadCtx.fillRect(0,0,256,256);
let roadSeed=9182;const roadRand=()=>{roadSeed=(roadSeed*1664525+1013904223)>>>0;return roadSeed/4294967296};
for(let i=0;i<5200;i++){const v=roadRand();roadCtx.fillStyle=v>.5?"rgba(255,255,255,.045)":"rgba(0,0,0,.10)";roadCtx.fillRect(roadRand()*256,roadRand()*256,1+roadRand()*2,1+roadRand()*2)}
const asphaltTex=new THREE.CanvasTexture(roadCanvas);asphaltTex.wrapS=asphaltTex.wrapT=THREE.RepeatWrapping;asphaltTex.repeat.set(2,18);asphaltTex.colorSpace=THREE.SRGBColorSpace;
const asphaltMat=new THREE.MeshStandardMaterial({map:asphaltTex,color:0xffffff,roughness:.96});
const sidewalkMat=new THREE.MeshStandardMaterial({color:0xaaa99d,roughness:1});
const lineMat=new THREE.MeshStandardMaterial({color:0xe8dfb9,roughness:.8});
const curbMat=new THREE.MeshStandardMaterial({color:0x777b79,roughness:1});
function roadStrip(x,z,length,width,rotation=0){
  const road=new THREE.Mesh(new THREE.PlaneGeometry(length,width),asphaltMat);road.rotation.x=-Math.PI/2;road.rotation.z=rotation;road.position.set(x,.012,z);scene.add(road);
}
function sidewalk(x,z,length,width,rotation=0){
  const walk=new THREE.Mesh(new THREE.PlaneGeometry(length,width),sidewalkMat);walk.rotation.x=-Math.PI/2;walk.rotation.z=rotation;walk.position.set(x,.035,z);scene.add(walk);
}
function townRoadZ(z,x1,x2){
  const mid=(x1+x2)/2,len=x2-x1;roadStrip(mid,z,len,10);
  sidewalk(mid,z-5.9,len,1.7);sidewalk(mid,z+5.9,len,1.7);
  for(let x=x1+5;x<x2-3;x+=10){const dash=new THREE.Mesh(new THREE.BoxGeometry(4,.025,.16),lineMat);dash.position.set(x,.035,z);scene.add(dash)}
  for(const side of [-1,1]){const curb=new THREE.Mesh(new THREE.BoxGeometry(len,.16,.18),curbMat);curb.position.set(mid,.09,z+side*6.85);scene.add(curb)}
}
function townRoadX(x,z1,z2){
  const mid=(z1+z2)/2,len=z2-z1;roadStrip(x,mid,len,10,Math.PI/2);
  sidewalk(x-5.9,mid,len,1.7,Math.PI/2);sidewalk(x+5.9,mid,len,1.7,Math.PI/2);
  for(let z=z1+5;z<z2-3;z+=10){const dash=new THREE.Mesh(new THREE.BoxGeometry(.16,.025,4),lineMat);dash.position.set(x,.035,z);scene.add(dash)}
  for(const side of [-1,1]){const curb=new THREE.Mesh(new THREE.BoxGeometry(.18,.16,len),curbMat);curb.position.set(x+side*6.85,.09,mid);scene.add(curb)}
}
townRoadX(-16,-104,104);
townRoadZ(-48,-76,14);townRoadZ(0,-76,14);townRoadZ(48,-76,14);
const buildingMaterials=[0xb9a58b,0x9badae,0xc3b9a4,0x8c9a91,0xc4a18a,0xa8a6a0].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.9}));
const windowMat=new THREE.MeshStandardMaterial({color:0x243e4a,metalness:.18,roughness:.28,emissive:0x172d37,emissiveIntensity:.35});
const trimMat=new THREE.MeshStandardMaterial({color:0xe0d9c8,roughness:.8});
const roofDark=new THREE.MeshStandardMaterial({color:0x555b59,roughness:.9});
const townCollisionBoxes=[];
function townBlocked(x,z){
  const radius=.72;
  return townCollisionBoxes.some(b=>x+radius>b.minX&&x-radius<b.maxX&&z+radius>b.minZ&&z-radius<b.maxZ);
}
let isInsideBuilding=false,exteriorPosition=null;
function movePlayerWithTownCollision(dx,dz){
  const nx=player.position.x+dx,nz=player.position.z+dz;
  if(isInsideBuilding){
    // Interior room boundaries; the front doorway is the only exit.
    if(nx>80.8&&nx<95.2)player.position.x=nx;
    if(nz>81.8&&nz<98.2)player.position.z=nz;
    return;
  }
  if(!townBlocked(nx,player.position.z))player.position.x=nx;
  if(!townBlocked(player.position.x,nz))player.position.z=nz;
}
function makeTownBuilding(x,z,index,floors=2){
  const g=new THREE.Group(),w=10+(index%3)*1.8,d=9+(index%2)*2,h=floors*3.15;
  const wall=buildingMaterials[index%buildingMaterials.length];
  const base=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wall);base.position.y=h/2+.18;g.add(base);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.35,.32,d+.35),roofDark);roof.position.y=h+.34;g.add(roof);
  const foundation=new THREE.Mesh(new THREE.BoxGeometry(w+.55,.32,d+.55),curbMat);foundation.position.y=.16;g.add(foundation);
  // Street-facing windows, lintels and small balconies.
  for(let level=0;level<floors;level++)for(let col=0;col<2;col++){
    const wx=(col-.5)*(w*.48),wy=1.25+level*3.15;
    const win=new THREE.Mesh(new THREE.BoxGeometry(1.55,1.35,.12),windowMat);win.position.set(wx,wy,d/2+.07);g.add(win);
    const sill=new THREE.Mesh(new THREE.BoxGeometry(1.9,.12,.28),trimMat);sill.position.set(wx,wy-.78,d/2+.14);g.add(sill);
    const lintel=new THREE.Mesh(new THREE.BoxGeometry(1.9,.12,.2),trimMat);lintel.position.set(wx,wy+.78,d/2+.12);g.add(lintel);
    if(level===0){const rail=new THREE.Mesh(new THREE.BoxGeometry(1.9,.12,.45),roofDark);rail.position.set(wx,wy-.42,d/2+.35);g.add(rail)}
  }
  const door=new THREE.Mesh(new THREE.BoxGeometry(1.35,2.35,.16),mats.trunk);door.position.set(0,1.35,d/2+.1);g.add(door);
  const awning=new THREE.Mesh(new THREE.BoxGeometry(2.2,.18,.9),trimMat);awning.position.set(0,2.65,d/2+.4);g.add(awning);
  // Rooftop water tank and ventilation units add a lived-in urban silhouette.
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(.8,.8,1.35,12),new THREE.MeshStandardMaterial({color:0x687b80,metalness:.35,roughness:.5}));tank.position.set(w*.28,h+1.18,-d*.22);g.add(tank);
  const ac=new THREE.Mesh(new THREE.BoxGeometry(1.15,.65,.8),roofDark);ac.position.set(-w*.28,h+.72,-d*.2);g.add(ac);
  townCollisionBoxes.push({minX:x-w/2-.65,maxX:x+w/2+.65,minZ:z-d/2-.65,maxZ:z+d/2+.65});
  g.position.set(x,0,z);g.rotation.y=(index%2?Math.PI:0);scene.add(g);return g;
}
[
  [-43,-65,0,2],[-43,-27,1,3],[-43,18,2,2],[-43,64,3,3],
  [4,-65,4,2],[4,64,5,2],[-65,-2,2,2],[-65,46,1,2]

].forEach((p,i)=>makeTownBuilding(p[0],p[1],i,p[3]));

// ===== ENTERABLE 3D BUILDING INTERIOR =====
// A furnished walk-in room is placed in a safe interior scene area. Existing
// exterior town buildings, roads, collision and village progression stay intact.
const interiorGroup=new THREE.Group();interiorGroup.position.set(88,0,88);scene.add(interiorGroup);
const roomFloor=new THREE.Mesh(new THREE.BoxGeometry(16,.24,14),new THREE.MeshStandardMaterial({color:0x9b8060,roughness:.92}));roomFloor.position.set(0,.02,0);interiorGroup.add(roomFloor);
const roomWallMat=new THREE.MeshStandardMaterial({color:0xd9c8a8,roughness:.95});
const roomTrimMat=new THREE.MeshStandardMaterial({color:0x68452e,roughness:.85});
function roomBox(w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);interiorGroup.add(m);return m}
roomBox(16,4,.35,roomWallMat,0,2,-7);
roomBox(.35,4,14,roomWallMat,-8,2,0);roomBox(.35,4,14,roomWallMat,8,2,0);
// Front wall leaves a wide, clearly visible doorway in the centre.
roomBox(5.2,4,.35,roomWallMat,-5.4,2,7);roomBox(5.2,4,.35,roomWallMat,5.4,2,7);
roomBox(5.2,.35,.35,roomTrimMat,0,3.82,7);
roomBox(1.6,.18,14,roomTrimMat,0,3.95,0); // ceiling beam detail
// Large windows with wooden frames.
for(const x of [-5.2,5.2]){
  roomBox(2.2,1.55,.12,new THREE.MeshStandardMaterial({color:0x5b91a2,metalness:.15,roughness:.25,emissive:0x18333a}),x,2.45,-6.78);
  roomBox(2.45,.12,.22,roomTrimMat,x,1.62,-6.65);
  roomBox(2.45,.12,.22,roomTrimMat,x,3.27,-6.65);
}
// Sofa, cushions, coffee table, rug and television.
const sofaMat=new THREE.MeshStandardMaterial({color:0x315b56,roughness:.88});
roomBox(5.2,.65,1.35,sofaMat,-4,.62,-2.7);roomBox(5.2,1.15,.38,sofaMat,-4,1.15,-3.25);
for(const x of [-5.8,-4,-2.2])roomBox(1.45,.22,1.05,new THREE.MeshStandardMaterial({color:0xb8a18a}),x,1.05,-2.65);
roomBox(3.2,.18,1.8,new THREE.MeshStandardMaterial({color:0x805333}),0,.72,-.7);
for(const x of [-1.25,1.25])roomBox(.12,.68,.12,roomTrimMat,x,.35,-.7);
roomBox(5.5,.08,3.6,new THREE.MeshStandardMaterial({color:0x9a5943}),-3,.17,-2.2);
roomBox(3.4,1.9,.18,new THREE.MeshStandardMaterial({color:0x20272b}),0,2.0,-6.55);
roomBox(3.05,1.55,.05,new THREE.MeshStandardMaterial({color:0x6c9eaa,emissive:0x182b30}),0,2.0,-6.42);
// Bed and bedside tables on the right side.
const bedMat=new THREE.MeshStandardMaterial({color:0xeee5d2,roughness:1});
roomBox(3.4,.48,5.2,roomTrimMat,5, .48,1.4);
roomBox(3.25,.22,4.9,bedMat,5,.82,1.4);
roomBox(3.25,.55,1.25,new THREE.MeshStandardMaterial({color:0x66879a}),5,1.05,-.45);
roomBox(.9,.75,.9,roomTrimMat,2.6,.42,-.5);roomBox(.9,.75,.9,roomTrimMat,7.4,.42,-.5);
// Kitchen counter, cupboards and a small dining table.
roomBox(5.2,.85,1.15,new THREE.MeshStandardMaterial({color:0x806044}),-4,.55,5.3);
roomBox(5.2,.16,1.2,new THREE.MeshStandardMaterial({color:0xd0c9b9}),-4,1.05,5.3);
for(const x of [-5.7,-4,-2.3])roomBox(1.35,1.1,.12,new THREE.MeshStandardMaterial({color:0x9b744c}),x,2.1,-6.72);
roomBox(2.2,.16,1.6,roomTrimMat,2.2,.85,4.2);
for(const x of [1.35,3.05])for(const z of [3.55,4.85])roomBox(.12,.75,.12,roomTrimMat,x,.38,z);
// Warm ceiling lamp and entrance marker.
const roomLamp=new THREE.PointLight(0xffd59a,2.2,24);roomLamp.position.set(0,3.5,0);interiorGroup.add(roomLamp);
const lampShade=new THREE.Mesh(new THREE.SphereGeometry(.34,12,8),new THREE.MeshStandardMaterial({color:0xffe3ad,emissive:0xffc56d,emissiveIntensity:.7}));lampShade.position.set(0,3.55,0);interiorGroup.add(lampShade);
const interiorDoor=new THREE.Mesh(new THREE.BoxGeometry(2.4,2.9,.18),roomTrimMat);interiorDoor.position.set(1.35,1.45,7.02);interiorGroup.add(interiorDoor);
interiorGroup.visible=false;
const buildingInteract=document.createElement("button");
buildingInteract.textContent="🏠 ENTER BUILDING";
Object.assign(buildingInteract.style,{position:"fixed",left:"50%",bottom:"178px",transform:"translateX(-50%)",zIndex:"120",display:"none",padding:"13px 20px",border:"2px solid #e8c879",borderRadius:"14px",background:"#183b2c",color:"#fff",fontWeight:"900",fontSize:"14px",boxShadow:"0 5px 18px #0009"});
document.body.appendChild(buildingInteract);
function enterTownInterior(){
  if(isInsideBuilding)return;
  exteriorPosition=player.position.clone();isInsideBuilding=true;interiorGroup.visible=true;
  player.position.set(88,0,89.5);player.rotation.y=0;cameraYaw=0;
  toast("घर के अंदर आ गए! कमरे में घूमकर देखें।");
}
function leaveTownInterior(){
  if(!isInsideBuilding)return;
  isInsideBuilding=false;interiorGroup.visible=false;
  player.position.copy(exteriorPosition||new THREE.Vector3(0,0,0));exteriorPosition=null;
  toast("आप बिल्डिंग के बाहर आ गए।");
}
buildingInteract.addEventListener("click",()=>isInsideBuilding?leaveTownInterior():enterTownInterior());
function updateBuildingInteraction(){
  if(!gameStarted){buildingInteract.style.display="none";return}
  if(isInsideBuilding){buildingInteract.textContent="🚪 EXIT BUILDING";buildingInteract.style.display="block";return}
  let nearest=Infinity;
  for(const b of townCollisionBoxes){
    const cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
    const front=b.maxZ+1,back=b.minZ-1;nearest=Math.min(nearest,Math.hypot(player.position.x-cx,player.position.z-front),Math.hypot(player.position.x-cx,player.position.z-back));
  }
  buildingInteract.textContent="🏠 ENTER BUILDING";
  buildingInteract.style.display=nearest<13?"block":"none";
}
const oakTrunks=new THREE.MeshStandardMaterial({color:0x59402b,roughness:1});
const oakLeaves=[0x244f2e,0x32683a,0x477b42,0x587f43].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1}));
function makeLargeOak(x,z,s=1){
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.42,.72,5.6,10),oakTrunks);trunk.position.y=2.8;g.add(trunk);
  for(let b=0;b<4;b++){const branch=new THREE.Mesh(new THREE.CylinderGeometry(.13,.23,2.8,7),oakTrunks);branch.position.set(Math.cos(b*Math.PI/2)*.75,4.45,Math.sin(b*Math.PI/2)*.75);branch.rotation.z=Math.cos(b*Math.PI/2)*-.55;branch.rotation.x=Math.sin(b*Math.PI/2)*.55;g.add(branch)}
  for(let j=0;j<9;j++){const a=j*Math.PI*2/9,canopy=new THREE.Mesh(new THREE.IcosahedronGeometry(2.05+(j%3)*.28,1),oakLeaves[(j+Math.floor(x))%oakLeaves.length]);canopy.position.set(Math.cos(a)*1.25,5.4+(j%3)*.72,Math.sin(a)*1.25);canopy.scale.set(1.1,.9,1);g.add(canopy)}
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(2.2,1),oakLeaves[1]);crown.position.y=7.25;g.add(crown);
  scene.add(g);return g;
}
[[-72,-72],[-72,-27],[-72,24],[-72,78],[17,-78],[17,-25],[17,25],[17,78],[-57,-82],[-57,82],[8,-88],[8,88],[-87,0],[-87,48]].forEach((p,i)=>makeLargeOak(p[0],p[1],1.05+(i%3)*.13));
const lampMat=new THREE.MeshStandardMaterial({color:0x343b3d,metalness:.55,roughness:.42});
const lampGlow=new THREE.MeshStandardMaterial({color:0xffe6a6,emissive:0xffd27a,emissiveIntensity:.7});
function streetLamp(x,z){
  const g=new THREE.Group(),pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,6.4,8),lampMat);pole.position.y=3.2;g.add(pole);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(1.25,.12,.12),lampMat);arm.position.set(.48,6.15,0);g.add(arm);
  const head=new THREE.Mesh(new THREE.BoxGeometry(.65,.22,.42),lampGlow);head.position.set(.98,6.03,0);g.add(head);
  g.position.set(x,0,z);scene.add(g);
}
for(const z of [-76,-24,24,76]){streetLamp(-22,z);streetLamp(-10,z)}

sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-125;sun.shadow.camera.right=125;sun.shadow.camera.top=125;sun.shadow.camera.bottom=-125;sun.shadow.camera.near=1;sun.shadow.camera.far=260;sun.shadow.bias=-.00018;sun.shadow.normalBias=.025;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
scene.traverse(obj=>{if(obj.isMesh){obj.castShadow=true;obj.receiveShadow=true}});
floor.receiveShadow=true;
function applyGraphicsQuality(q){
  const ratios={Low:1,Medium:1.25,High:1.5,Ultra:1.7};
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,ratios[q]||1.5));
  renderer.shadowMap.enabled=q!=="Low";
  sun.castShadow=q==="High"||q==="Ultra";
  sun.shadow.mapSize.set(q==="Ultra"?3072:q==="High"?2048:1024,q==="Ultra"?3072:q==="High"?2048:1024);
  renderer.setSize(innerWidth,innerHeight);
}
applyGraphicsQuality(localStorage.getItem("snakeWorldGraphics")||"High");

requestAnimationFrame(animate);function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}addEventListener("resize",resize);ui();toast("स्वागत है! दुश्मनों से मुकाबला शुरू करें।");


// ===== SNAKE WORLD EXPANSION: VILLAGE, MISSIONS, REWARDS & AUDIO =====
const villageBuildings = [
  {id:"farm",name:"खेती का खेत",cost:60,level:2,color:0x658b3e,kind:"farm"},
  {id:"well",name:"पानी का कुआँ",cost:80,level:3,color:0x87928a,kind:"well"},
  {id:"road",name:"गाँव की सड़क",cost:100,level:4,color:0x9b8969,kind:"road"},
  {id:"bridge",name:"लकड़ी का पुल",cost:120,level:5,color:0x80552f,kind:"bridge"},
  {id:"shop",name:"गाँव की दुकान",cost:160,level:6,color:0x9a6837,kind:"shop"},
  {id:"school",name:"स्कूल",cost:220,level:7,color:0xd4c18b,kind:"school"},
  {id:"hospital",name:"अस्पताल",cost:280,level:8,color:0xe6e5dc,kind:"hospital"},
  {id:"park",name:"पार्क",cost:180,level:9,color:0x397d45,kind:"park"},
  {id:"power",name:"बिजली घर",cost:320,level:10,color:0x68777d,kind:"power"}
];
const builtSet = new Set(JSON.parse(localStorage.getItem("snakeWorldBuildings") || "[]"));
function saveBuildings(){localStorage.setItem("snakeWorldBuildings",JSON.stringify([...builtSet]));}
function placeBuilding(def){
  const g=new THREE.Group(), wall=new THREE.MeshStandardMaterial({color:def.color,roughness:.85});
  if(def.kind==="farm"){
    const soil=new THREE.Mesh(new THREE.BoxGeometry(9,.18,7),new THREE.MeshStandardMaterial({color:0x765337}));soil.position.y=.08;g.add(soil);
    for(let i=0;i<5;i++){const row=new THREE.Mesh(new THREE.BoxGeometry(.13,.65,6),new THREE.MeshStandardMaterial({color:0x6e9b42}));row.position.set(-3.5+i*1.7,.45,0);g.add(row)}
  } else if(def.kind==="well"){
    const ring=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.4,1,12),wall);ring.position.y=.5;g.add(ring);
    const water=new THREE.Mesh(new THREE.CircleGeometry(1.05,16),mats.water);water.rotation.x=-Math.PI/2;water.position.y=1.02;g.add(water);
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,2.8,6),mats.trunk);post.position.set(1.3,1.4,0);g.add(post);
  } else if(def.kind==="road"){
    const slab=new THREE.Mesh(new THREE.BoxGeometry(12,.18,4),wall);slab.position.y=.1;g.add(slab);
    const stripe=new THREE.Mesh(new THREE.BoxGeometry(11,.03,.12),new THREE.MeshStandardMaterial({color:0xe7d9a2}));stripe.position.y=.21;g.add(stripe);
  } else if(def.kind==="bridge"){
    const deck=new THREE.Mesh(new THREE.BoxGeometry(11,.35,3.8),wall);deck.position.y=.7;g.add(deck);
    for(const x of [-4.5,4.5])for(const z of [-1.6,1.6]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.2,1.1,.2),mats.trunk);rail.position.set(x,1.35,z);g.add(rail)}
  } else {
    const w=def.kind==="school"?8:6,d=def.kind==="hospital"?7:5,h=def.kind==="shop"?3:4;
    const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wall);body.position.y=h/2;g.add(body);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(w*.72,2.1,4),def.kind==="hospital"?new THREE.MeshStandardMaterial({color:0xc84b4b}):mats.roof);roof.position.y=h+1;roof.rotation.y=Math.PI/4;g.add(roof);
    const door=new THREE.Mesh(new THREE.BoxGeometry(1.2,2,.15),mats.trunk);door.position.set(0,1,d/2+.08);g.add(door);
    if(def.kind==="park"){for(let i=0;i<3;i++){const treeMesh=tree(-2+i*2,0,.32);treeMesh.position.z=0;g.add(treeMesh)}}
    if(def.kind==="power"){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.13,.2,7,7),mats.stone);pole.position.set(4,5,0);g.add(pole);const arm=new THREE.Mesh(new THREE.BoxGeometry(3,.15,.15),mats.stone);arm.position.set(4,7.8,0);g.add(arm)}
  }
  g.position.set(-17+(builtSet.size%3)*11,.02,-18+Math.floor(builtSet.size/3)*11);scene.add(g);
}
function restoreBuildings(){for(const d of villageBuildings)if(builtSet.has(d.id))placeBuilding(d)}
restoreBuildings();
function villagePanel(){
  const rows=villageBuildings.map(d=>'<div class="item"><span>'+d.name+'<br><small>Level '+d.level+' • '+d.cost+' 🪙</small></span><button data-building="'+d.id+'" '+(builtSet.has(d.id)?'disabled':'')+'>'+(builtSet.has(d.id)?'BUILT':'BUILD')+'</button></div>').join("");
  panel("🏘 VILLAGE DEVELOPMENT",'<p>अपने जंगल को विकसित गाँव में बदलो। हर इमारत खरीदने के लिए Level और Coins चाहिए।</p>'+rows+'<p>बनी हुई इमारतें गेम बंद करने के बाद भी सेव रहेंगी।</p>');
  $("panelBody").querySelectorAll("[data-building]").forEach(b=>b.onclick=()=>buyBuilding(b.dataset.building));
}
function buyBuilding(id){
  const d=villageBuildings.find(x=>x.id===id);if(!d)return;
  if(builtSet.has(id)){toast("यह इमारत पहले से बनी है");return}
  if(level<d.level){toast("यह Level "+d.level+" पर खुलेगी");return}
  if(coins<d.cost){toast("कॉइन कम हैं • "+d.cost+" चाहिए");return}
  coins-=d.cost;builtSet.add(id);placeBuilding(d);saveBuildings();save();ui();villagePanel();toast(d.name+" बन गया!");
}
$("villageBtn").onclick=villagePanel;
$("rewardBtn").onclick=()=>{
  const today=new Date().toISOString().slice(0,10),last=localStorage.getItem("snakeWorldDailyReward");
  if(last===today){toast("आज का Daily Reward मिल चुका है");return}
  const reward=50+Math.min(level,10)*5;coins+=reward;localStorage.setItem("snakeWorldDailyReward",today);save();ui();toast("Daily Reward +"+reward+" Coins 🎁");
};
let audioCtx=null,audioTimer=null,soundEnabled=localStorage.getItem("snakeWorldSound")!=="off",musicStep=0;
function soundNote(freq,duration=.22,type="sine",gain=.035){
  if(!soundEnabled)return;
  try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==="suspended")audioCtx.resume();
    const osc=audioCtx.createOscillator(),amp=audioCtx.createGain();osc.type=type;osc.frequency.value=freq;amp.gain.setValueAtTime(gain*masterVolume,audioCtx.currentTime);amp.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);osc.connect(amp);amp.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration);
  }catch(e){}
}
const melody=[392,494,587,494,440,523,659,523,392,494,587,784,659,587,494,440];
function startMusic(){if(audioTimer)clearInterval(audioTimer);if(!soundEnabled)return;audioTimer=setInterval(()=>{soundNote(melody[musicStep%melody.length],.32,"triangle",.018);if(musicStep%4===0)soundNote(98,.42,"sine",.012);musicStep++},390)}
function refreshSoundButton(){$("soundBtn").textContent=soundEnabled?"🔊 SOUND ON":"🔇 SOUND OFF"}
$("soundBtn").onclick=()=>{soundEnabled=!soundEnabled;localStorage.setItem("snakeWorldSound",soundEnabled?"on":"off");refreshSoundButton();if(soundEnabled)startMusic();else{clearInterval(audioTimer);audioTimer=null}toast(soundEnabled?"Original game music चालू":"आवाज़ बंद")};
refreshSoundButton();
document.addEventListener("pointerdown",()=>{if(soundEnabled&&!audioTimer)startMusic()},{once:true});
const oldToast=toast;
toast=function(message){oldToast(message);if(soundEnabled){if(/मिला|पकड़ा|बन गया|UNLOCKED|Reward/i.test(message))soundNote(660,.16,"sine",.05);else soundNote(220,.08,"square",.012)}};
const oldBuild=build;
build=function(){if(!houseBuilt){oldBuild();return}villagePanel();};
function restoreSelectedCharacter(){
  const id=localStorage.getItem("snakeWorldCharacter");if(!id||id==="explorer")return;
  const colors={ranger:0x476a48,survivor:0x8a5435,guard:0x253d35};
  if(id==="elena"||id==="marcus"){selectCharacter(id,0x273c55);return}
  if(colors[id]){scene.remove(player);player=makePerson(colors[id]);attachGun(player);scene.add(player);player.position.set(0,0,0)}
}
restoreSelectedCharacter();
function restoreHudPositions(){
  for(const id of ["joystick","actions","camera"]){const p=JSON.parse(localStorage.getItem("snakeWorldHud_"+id)||"null");if(p){const el=$(id);el.style.left=p.left;el.style.top=p.top;el.style.right="auto";el.style.bottom="auto"}}
}
restoreHudPositions();
for(const el of [$("joystick"),$("actions"),$("camera")]){
  const savePosition=()=>{if(editHUD){localStorage.setItem("snakeWorldHud_"+el.id,JSON.stringify({left:el.style.left||el.offsetLeft+"px",top:el.style.top||el.offsetTop+"px"}))}};
  el.addEventListener("pointerup",savePosition);
}


// Hindi voice guide and automatic day/night ambience
let hindiVoiceOn=localStorage.getItem("snakeWorldVoice")!=="off";
function speakHindi(line){
  if(!hindiVoiceOn||!("speechSynthesis" in window))return;
  try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(line);u.lang="hi-IN";u.rate=.94;u.pitch=1.02;speechSynthesis.speak(u)}catch(e){}
}
function updateVoiceButton(){$("voiceBtn").textContent=hindiVoiceOn?"🗣 HINDI VOICE ON":"🗣 HINDI VOICE OFF"}
$("voiceBtn").onclick=()=>{hindiVoiceOn=!hindiVoiceOn;localStorage.setItem("snakeWorldVoice",hindiVoiceOn?"on":"off");updateVoiceButton();if(hindiVoiceOn)speakHindi("नमस्ते खिलाड़ी, स्नेक वर्ल्ड में आपका स्वागत है। मिशन पूरा करके अपना गाँव विकसित करें।");else if("speechSynthesis" in window)speechSynthesis.cancel()};
updateVoiceButton();
$("collect").addEventListener("click",()=>speakHindi("शाबाश! सेब इकट्ठा करें और कॉइन कमाएँ।"));

$("build").addEventListener("click",()=>speakHindi("गाँव बनाने के लिए अपनी पसंद की इमारत चुनें।"));
$("villageBtn").addEventListener("click",()=>speakHindi("यह आपका गाँव है। कॉइन और लेवल के अनुसार इमारतें बनाएँ।"));
let worldClock=0;
setInterval(()=>{
  worldClock=(worldClock+.003)%1;
  const daylight=.25+.75*(.5+.5*Math.sin(worldClock*Math.PI*2-Math.PI/2));
  sun.intensity=.35+2.25*daylight;
  scene.background.setRGB(.035+.35*daylight,.07+.42*daylight,.10+.48*daylight);
  scene.fog.color.copy(scene.background);
  sun.color.setRGB(1,.72+.25*daylight,.52+.42*daylight);
},1000);


// ===== CINEMATIC STARTUP, OFFLINE LOBBY & SETTINGS =====
let gameStarted=false;
let masterVolume=Number(localStorage.getItem("snakeWorldVolume")||"0.65");
let cameraSensitivity=Number(localStorage.getItem("snakeWorldSensitivity")||"0.006");
function showLobby(){
  $("introScreen").style.display="none";
  $("mainMenu").style.display="flex";
  $("mainMenu").style.opacity="0";
  requestAnimationFrame(()=>{$("mainMenu").style.transition="opacity .7s";$("mainMenu").style.opacity="1"});
}
function enterGame(){
  gameStarted=true;
  $("mainMenu").style.display="none";
  $("introScreen").style.display="none";
  document.querySelector(".hud").style.display="block";
  toast("स्वागत है Ganesh! आपका Adventure शुरू होता है।");
  if(hindiVoiceOn)speakHindi("नमस्ते गणेश महांगड़े! आपका स्नेक वर्ल्ड एडवेंचर शुरू होता है।");
  if(soundEnabled&&!audioTimer)startMusic();
}
$("introScreen").addEventListener("click",showLobby);
setTimeout(()=>{if(!gameStarted&&$("introScreen").style.display!=="none")showLobby()},5200);
$("startGameBtn").onclick=enterGame;
function lobbyPanel(title,html){
  $("mainMenu").style.display="none";
  panel(title,html);
  $("panelClose").onclick=()=>{
    $("panel").style.display="none";
    if(!gameStarted)$("mainMenu").style.display="flex";
  };
}
function settingsPanel(){
  const html='<p>अपनी पसंद के अनुसार गेम सेट करें। बदलाव इसी मोबाइल में सेव होंगे।</p>'+
    '<div class="item"><span>🎵 Music / Sound Volume</span><b id="volumeLabel">'+Math.round(masterVolume*100)+'%</b></div>'+
    '<input id="volumeSetting" type="range" min="0" max="100" value="'+Math.round(masterVolume*100)+'" style="width:100%;accent-color:#e9c56d">'+
    '<div class="item"><span>🎥 Camera Sensitivity</span><b id="sensitivityLabel">'+Math.round(cameraSensitivity*1000)/10+'</b></div>'+
    '<input id="sensitivitySetting" type="range" min="2" max="15" value="'+Math.round(cameraSensitivity*1000)+'" style="width:100%;accent-color:#e9c56d">'+
    '<div class="item"><span>🖥 Graphics Quality</span><select id="graphicsSetting" style="background:#294737;color:white;padding:8px;border-radius:8px"><option>Low</option><option>Medium</option><option>High</option><option>Ultra</option></select></div>'+
    '<div class="item"><span>🔊 Game Sound</span><button id="settingsSound">'+(soundEnabled?'ON':'OFF')+'</button></div>'+
    '<div class="item"><span>🗣 Hindi Voice Guide</span><button id="settingsVoice">'+(hindiVoiceOn?'ON':'OFF')+'</button></div>'+
    '<div class="item"><span>🎮 HUD Layout</span><button id="settingsHud">CUSTOMIZE</button></div>'+
    '<p style="font-size:11px">Graphics आपके मोबाइल की क्षमता के अनुसार काम करेंगे। बेहतर FPS के लिए Low या Medium चुनें।</p>'+
    '<button id="saveSettings">SAVE SETTINGS</button>';
  lobbyPanel("⚙ GAME SETTINGS",html);
  const quality=localStorage.getItem("snakeWorldGraphics")||"High";
  $("graphicsSetting").value=quality;
  $("volumeSetting").oninput=e=>{$("volumeLabel").textContent=e.target.value+"%";masterVolume=Number(e.target.value)/100;localStorage.setItem("snakeWorldVolume",String(masterVolume))};
  $("sensitivitySetting").oninput=e=>{$("sensitivityLabel").textContent=(Number(e.target.value)/10).toFixed(1);cameraSensitivity=Number(e.target.value)/1000;localStorage.setItem("snakeWorldSensitivity",String(cameraSensitivity))};
  $("settingsSound").onclick=()=>{$("soundBtn").click();$("settingsSound").textContent=soundEnabled?"ON":"OFF"};
  $("settingsVoice").onclick=()=>{$("voiceBtn").click();$("settingsVoice").textContent=hindiVoiceOn?"ON":"OFF"};
  $("settingsHud").onclick=()=>{ $("panel").style.display="none";$("mainMenu").style.display="none";enterGame();$("hudBtn").click(); };
  $("saveSettings").onclick=()=>{
    const q=$("graphicsSetting").value;localStorage.setItem("snakeWorldGraphics",q);
    applyGraphicsQuality(q);
    toast("Settings सेव हो गईं");$("panel").style.display="none";
    if(!gameStarted)$("mainMenu").style.display="flex";
  };
}
$("settingsMenuBtn").onclick=settingsPanel;
$("characterMenuBtn").onclick=()=>lobbyPanel("🧍 CHARACTER",'<p>Character चुनने और खरीदने के लिए Start Game दबाकर गेम में Character मेन्यू खोलें।</p><button id="openCharacterNow">OPEN CHARACTER MENU</button>');
$("missionsMenuBtn").onclick=()=>lobbyPanel("📋 MISSIONS",'<p>दुश्मनों को हराकर Level बढ़ाएँ। हर Level पर दुश्मनों की संख्या और ताकत बढ़ेगी।</p><button id="openMissionsNow">VIEW MISSIONS</button>');
$("shopMenuBtn").onclick=()=>lobbyPanel("🛒 SHOP",'<p>गेम में कॉइन कमाकर नए Characters और गाँव की इमारतें खरीदें।</p><button id="openShopNow">OPEN SHOP</button>');
$("panelBody").addEventListener("click",e=>{
  if(e.target.id==="openCharacterNow"){ $("panel").style.display="none";enterGame();characters()}
  if(e.target.id==="openMissionsNow"){ $("panel").style.display="none";enterGame();missions()}
  if(e.target.id==="openShopNow"){ $("panel").style.display="none";enterGame();shop()}
});
document.querySelector(".hud").style.display="none";
