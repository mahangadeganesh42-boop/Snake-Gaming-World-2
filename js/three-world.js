import * as THREE from "three";

const $=id=>document.getElementById(id);
const root=$("world");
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

function makePerson(shirtColor=0x273c55){const g=new THREE.Group();const shirt=new THREE.MeshStandardMaterial({color:shirtColor,roughness:.8}),pants=new THREE.MeshStandardMaterial({color:0x262c32,roughness:.9}),skin=new THREE.MeshStandardMaterial({color:0xc58e68,roughness:.8}),boots=new THREE.MeshStandardMaterial({color:0x17191a});const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.85,5,10),shirt);torso.position.y=1.65;g.add(torso);const head=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),skin);head.position.y=2.55;g.add(head);const hair=new THREE.Mesh(new THREE.SphereGeometry(.35,14,9,0,Math.PI*2,0,Math.PI*.55),mats.black);hair.position.y=2.68;g.add(hair);const limbs=[];for(const x of [-.28,.28]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.65,4,8),shirt);arm.position.set(x,1.72,0);g.add(arm);limbs.push(arm);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.18,.7,4,8),pants);leg.position.set(x*.72,.62,0);g.add(leg);const foot=new THREE.Mesh(new THREE.BoxGeometry(.25,.16,.42),boots);foot.position.set(x*.72,.16,.1);g.add(foot);limbs.push(leg)}g.userData.limbs=limbs;return g}
let player=makePerson();scene.add(player);player.position.set(0,0,0);
const appleMeshes=[],applePositions=[];function addApple(x,z){const g=new THREE.Group();const a=new THREE.Mesh(new THREE.SphereGeometry(.42,16,12),mats.apple);a.scale.set(1,.9,1);g.add(a);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,.22,6),mats.trunk);stem.position.y=.48;g.add(stem);g.position.set(x,.55,z);scene.add(g);appleMeshes.push(g);applePositions.push({x,z,mesh:g})}
for(let i=0;i<18;i++){const a=i*2.4,r=9+(i%4)*4;addApple(Math.cos(a)*r,Math.sin(a)*r)}
const mouseMat=new THREE.MeshStandardMaterial({color:0x91877e,roughness:.9}),pink=new THREE.MeshStandardMaterial({color:0xd88e9b});const mice=[];
function addMouse(x,z){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(.42,14,10),mouseMat);body.scale.set(1.2,.75,1.5);g.add(body);for(const s of [-1,1]){const ear=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),pink);ear.position.set(s*.27,.22,.2);g.add(ear);const eye=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),mats.black);eye.position.set(s*.2,.08,.47);g.add(eye)}const tail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.1,-.5),new THREE.Vector3(.2,0,-.85),new THREE.Vector3(.35,.05,-1.2)]),10,.035,5,false),pink);g.add(tail);g.position.set(x,.38,z);scene.add(g);mice.push({mesh:g,x,z,phase:Math.random()*6})}
for(let i=0;i<8;i++){const a=i*2.2,r=11+(i%3)*4;addMouse(Math.cos(a)*r,Math.sin(a)*r)}
let house=null;
function buildHouse(){if(house)return;const g=new THREE.Group();const base=new THREE.Mesh(new THREE.BoxGeometry(7,.35,6),mats.stone);base.position.y=.18;g.add(base);const body=new THREE.Mesh(new THREE.BoxGeometry(6,3.2,5),mats.wood);body.position.y=1.9;g.add(body);const roof=new THREE.Mesh(new THREE.ConeGeometry(4.6,2.5,4),mats.roof);roof.position.y=4.65;roof.rotation.y=Math.PI/4;g.add(roof);const door=new THREE.Mesh(new THREE.BoxGeometry(1.1,2.1,.15),mats.trunk);door.position.set(0,1.25,2.58);g.add(door);g.position.set(-9,0,-10);scene.add(g);house=g}
let coins=Number(localStorage.getItem("snakeWorldCoins")||0),level=Number(localStorage.getItem("snakeWorldLevel")||1),apples=Number(localStorage.getItem("snakeWorldApples")||0),miceCaught=Number(localStorage.getItem("snakeWorldMice")||0),health=100,houseBuilt=localStorage.getItem("snakeWorldHouse")==="true";
let collectedThisLevel=Number(localStorage.getItem("snakeWorldLevelApples")||0),caughtThisLevel=Number(localStorage.getItem("snakeWorldLevelMice")||0);
if(houseBuilt)buildHouse();
function save(){for(const [k,v] of Object.entries({snakeWorldCoins:coins,snakeWorldLevel:level,snakeWorldApples:apples,snakeWorldMice:miceCaught,snakeWorldHouse:houseBuilt,snakeWorldLevelApples:collectedThisLevel,snakeWorldLevelMice:caughtThisLevel}))localStorage.setItem(k,String(v))}
function toast(t){const el=$("toast");el.textContent=t;el.style.display="block";clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display="none",2100)}
function ui(){ $("level").textContent=level;$("coins").textContent=coins;$("apples").textContent=collectedThisLevel+"/10";$("health").textContent=health;$("missionTitle").textContent="LEVEL "+level+" • "+(level===1?"जंगल की सफाई":"गाँव का विकास");$("missionText").textContent="10 सेब इकट्ठा करो ("+collectedThisLevel+"/10), 3 चूहे पकड़ो ("+caughtThisLevel+"/3)।";$("progress").style.width=Math.min(100,(collectedThisLevel/10+caughtThisLevel/3)*50)+"%"}
function completeLevel(){coins+=level*25;level++;collectedThisLevel=0;caughtThisLevel=0;save();ui();toast("LEVEL UNLOCKED! +"+(level-1)*25+" COINS");if(level===2&&!houseBuilt)toast("अब BUILD दबाकर 100 कॉइन में घर बनाओ।")}
function nearbyApple(){let best=-1,d=3.2;applePositions.forEach((p,i)=>{const n=Math.hypot(player.position.x-p.x,player.position.z-p.z);if(n<d){d=n;best=i}});if(best<0){toast("सेब के पास जाओ");return}const p=applePositions.splice(best,1)[0];scene.remove(p.mesh);appleMeshes.splice(best,1);apples++;collectedThisLevel++;if(collectedThisLevel===10){coins+=25;toast("10 सेब पूरे! +25 कॉइन")}else toast("सेब मिला!");addApple((Math.random()-.5)*42,(Math.random()-.5)*42);save();ui();if(collectedThisLevel>=10&&caughtThisLevel>=3)completeLevel()}
function catchMouse(){let best=-1,d=3.8;mice.forEach((m,i)=>{const n=Math.hypot(player.position.x-m.x,player.position.z-m.z);if(n<d){d=n;best=i}});if(best<0){toast("चूहे के पास जाओ");return}scene.remove(mice[best].mesh);mice.splice(best,1);miceCaught++;caughtThisLevel++;coins+=5;addMouse((Math.random()-.5)*46,(Math.random()-.5)*46);save();ui();toast("चूहा पकड़ा! +5 कॉइन");if(collectedThisLevel>=10&&caughtThisLevel>=3)completeLevel()}
function build(){if(houseBuilt){toast("आपका घर पहले से बना है");return}if(level<2){toast("घर बनाने के लिए Level 2 पूरा करो");return}if(coins<100){toast("घर के लिए 100 कॉइन चाहिए");return}coins-=100;houseBuilt=true;buildHouse();save();ui();toast("घर बन गया! आपका पहला घर 🏡")}
function panel(title,html){$("panelTitle").textContent=title;$("panelBody").innerHTML=html;$("panel").style.display="block"}
function shop(){panel("🛒 CHARACTER SHOP",'<p>नए Characters Level के साथ अनलॉक होंगे। कॉइन से खरीदें।</p><div class="item"><span>Explorer • Level 1</span><b>FREE</b></div><div class="item"><span>Ranger • Level 3</span><button data-buy="ranger">100 🪙</button></div><div class="item"><span>Survivor • Level 5</span><button data-buy="survivor">200 🪙</button></div><div class="item"><span>Forest Guard • Level 8</span><button data-buy="guard">350 🪙</button></div>');$("panelBody").querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>buyCharacter(b.dataset.buy))}
function buyCharacter(id){const data={ranger:[3,100,0x476a48],survivor:[5,200,0x8a5435],guard:[8,350,0x253d35]}[id];if(level<data[0]){toast("यह Character Level "+data[0]+" पर खुलेगा");return}const owned=JSON.parse(localStorage.getItem("snakeWorldOwned")||'["explorer"]');if(owned.includes(id)){selectCharacter(id,data[2]);return}if(coins<data[1]){toast("कॉइन कम हैं");return}coins-=data[1];owned.push(id);localStorage.setItem("snakeWorldOwned",JSON.stringify(owned));selectCharacter(id,data[2]);save()}
function selectCharacter(id,color){scene.remove(player);player=makePerson(color);scene.add(player);player.position.set(0,0,0);localStorage.setItem("snakeWorldCharacter",id);ui();toast("Character बदल गया")}
function characters(){const owned=JSON.parse(localStorage.getItem("snakeWorldOwned")||'["explorer"]');panel("🧍 CHARACTER",'<p>अनलॉक और खरीदे हुए Character चुनें।</p><div class="item"><span>Explorer</span><button data-char="explorer">SELECT</button></div>'+owned.filter(x=>x!=="explorer").map(x=>'<div class="item"><span>'+x+'</span><button data-char="'+x+'">SELECT</button></div>').join(""));$("panelBody").querySelectorAll("[data-char]").forEach(b=>b.onclick=()=>{const id=b.dataset.char;const colors={explorer:0x273c55,ranger:0x476a48,survivor:0x8a5435,guard:0x253d35};selectCharacter(id,colors[id]||0x273c55)})}
function missions(){panel("📋 MISSIONS",'<p>Level '+level+' के लिए:</p><div class="item"><span>🍎 10 सेब इकट्ठा</span><b>'+collectedThisLevel+'/10</b></div><div class="item"><span>🐁 3 चूहे पकड़ो</span><b>'+caughtThisLevel+'/3</b></div><div class="item"><span>🏡 घर बनाओ</span><b>'+(houseBuilt?"DONE":"Level 2 • 100 Coins")+'</b></div><p>Level पूरा करने पर '+(level*25)+' बोनस कॉइन मिलेंगे। अगला Level तभी खुलेगा जब दोनों मिशन पूरे होंगे।</p>')}
$("panelClose").onclick=()=>$("panel").style.display="none";$("shopBtn").onclick=shop;$("characterBtn").onclick=characters;$("missionBtn").onclick=missions;$("build").onclick=build;$("collect").onclick=nearbyApple;$("catch").onclick=catchMouse;
$("jump").onclick=()=>{if(player.userData.jump)return;player.userData.jump=1;toast("JUMP!")};
$("mapBtn").onclick=()=>{$("minimap").style.display=$("minimap").style.display==="block"?"none":"block"};
$("lookBack").onclick=()=>{cameraYaw+=Math.PI;$("lookBack").textContent=$("lookBack").textContent==="LOOK BACK"?"LOOK FRONT":"LOOK BACK"};
$("zoomIn").onclick=()=>cameraDistance=Math.max(5,cameraDistance-2);$("zoomOut").onclick=()=>cameraDistance=Math.min(22,cameraDistance+2);
$("hudBtn").onclick=()=>{editHUD=!editHUD;$("editHint").style.display=editHUD?"block":"none";$("hudBtn").textContent=editHUD?"DONE HUD":"⚙ CUSTOM HUD";if(!editHUD)toast("HUD layout saved")};
let editHUD=false;for(const el of [$("joystick"),$("actions"),$("camera")]){el.addEventListener("pointerdown",e=>{if(!editHUD)return;const start={x:e.clientX,y:e.clientY,l:el.offsetLeft,t:el.offsetTop};el.setPointerCapture(e.pointerId);const move=ev=>{el.style.left=Math.max(0,Math.min(innerWidth-el.offsetWidth,start.l+ev.clientX-start.x))+"px";el.style.top=Math.max(0,Math.min(innerHeight-el.offsetHeight,start.t+ev.clientY-start.y))+"px";el.style.right="auto";el.style.bottom="auto"};const end=()=>{el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",end)};el.addEventListener("pointermove",move);el.addEventListener("pointerup",end)})}
let moveX=0,moveY=0;const joy=$("joystick"),stick=$("stick");joy.addEventListener("pointerdown",e=>{joy.setPointerCapture(e.pointerId);updateJoy(e)});joy.addEventListener("pointermove",e=>{if(e.buttons)updateJoy(e)});joy.addEventListener("pointerup",()=>{moveX=moveY=0;stick.style.transform="translate(-50%,-50%)"});joy.addEventListener("pointercancel",()=>{moveX=moveY=0;stick.style.transform="translate(-50%,-50%)"});
function updateJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,len/(r.width*.34));moveX=dx/len*scale;moveY=dy/len*scale;stick.style.transform="translate(calc(-50% + "+moveX*35+"px),calc(-50% + "+moveY*35+"px))"}
let cameraYaw=0,cameraPitch=.23,cameraDistance=10,lookPointer=null;
renderer.domElement.addEventListener("pointerdown",e=>{lookPointer={x:e.clientX,y:e.clientY,id:e.pointerId};renderer.domElement.setPointerCapture(e.pointerId)});
renderer.domElement.addEventListener("pointermove",e=>{if(!lookPointer||lookPointer.id!==e.pointerId)return;cameraYaw-=(e.clientX-lookPointer.x)*.006;cameraPitch=Math.max(-.1,Math.min(.75,cameraPitch+(e.clientY-lookPointer.y)*.003));lookPointer.x=e.clientX;lookPointer.y=e.clientY});
renderer.domElement.addEventListener("pointerup",()=>lookPointer=null);renderer.domElement.addEventListener("pointercancel",()=>lookPointer=null);
document.addEventListener("keydown",e=>{if(e.key==="w"||e.key==="ArrowUp")moveY=-1;if(e.key==="s"||e.key==="ArrowDown")moveY=1;if(e.key==="a"||e.key==="ArrowLeft")moveX=-1;if(e.key==="d"||e.key==="ArrowRight")moveX=1});
document.addEventListener("keyup",e=>{if(["w","s","a","d","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)){moveX=0;moveY=0}});
let last=performance.now(),walkTime=0;
const vForward=new THREE.Vector3(),vRight=new THREE.Vector3(),wish=new THREE.Vector3(),look=new THREE.Vector3();
function drawMap(){const c=$("minimap"),x=c.getContext("2d");x.clearRect(0,0,128,128);x.fillStyle="#315b35";x.fillRect(0,0,128,128);x.fillStyle="#268aa3";x.fillRect(89,0,9,128);x.fillStyle="#bca47b";x.fillRect(25,0,5,128);x.fillStyle="#ffcf55";x.beginPath();x.arc(64+player.position.x*.7,64+player.position.z*.7,4,0,Math.PI*2);x.fill();if(houseBuilt){x.fillStyle="#e8e1c7";x.fillRect(55,55,8,8)}}
function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000);last=now;const moving=Math.hypot(moveX,moveY)>.12;if(moving){const forward=new THREE.Vector3(-Math.sin(cameraYaw),0,-Math.cos(cameraYaw)),right=new THREE.Vector3(Math.cos(cameraYaw),0,-Math.sin(cameraYaw));wish.copy(forward).multiplyScalar(-moveY).addScaledVector(right,moveX).normalize();player.position.addScaledVector(wish,dt*5.1);player.rotation.y=Math.atan2(wish.x,wish.z);walkTime+=dt*10}else walkTime+=dt*2;player.position.x=THREE.MathUtils.clamp(player.position.x,-105,105);player.position.z=THREE.MathUtils.clamp(player.position.z,-115,115);player.userData.limbs.forEach((m,i)=>{m.rotation.x=moving?Math.sin(walkTime+(i%2)*Math.PI)*.7:0});if(player.userData.jump){player.position.y=Math.sin(player.userData.jump*Math.PI)*1.7;player.userData.jump+=dt*1.6;if(player.userData.jump>=1){player.userData.jump=0;player.position.y=0}}mice.forEach((m,i)=>{m.phase+=dt*1.5;m.mesh.position.x=m.x+Math.sin(m.phase)*.45;m.mesh.position.z=m.z+Math.cos(m.phase*.8)*.45;m.mesh.rotation.y=Math.sin(m.phase)*.5});applePositions.forEach((p,i)=>{p.mesh.position.y=.55+Math.sin(now*.002+i)*.12;p.mesh.rotation.y=now*.0007});const cp=new THREE.Vector3(Math.sin(cameraYaw)*cameraDistance,3.8+cameraPitch*5,Math.cos(cameraYaw)*cameraDistance);camera.position.lerp(player.position.clone().add(cp),.12);look.copy(player.position).add(new THREE.Vector3(0,1.5,0));camera.lookAt(look);renderer.render(scene,camera);if(now%400<20)drawMap()}
requestAnimationFrame(animate);function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}addEventListener("resize",resize);ui();toast("स्वागत है! 10 सेब और 3 चूहे खोजो।");


// SNAKE WORLD: staged village-development progression (persistent across sessions).
const villageStages = {
  2:{name:"घर",id:"house",cost:100,apples:5,mice:2},
  3:{name:"खेती का खेत",id:"farm",cost:150,apples:6,mice:2},
  4:{name:"पानी का कुआँ",id:"well",cost:175,apples:6,mice:2},
  5:{name:"गाँव की सड़क",id:"road",cost:200,apples:7,mice:2},
  6:{name:"नदी का पुल",id:"bridge",cost:250,apples:7,mice:3},
  7:{name:"गाँव की दुकान",id:"shop",cost:300,apples:8,mice:3},
  8:{name:"स्कूल",id:"school",cost:400,apples:8,mice:3},
  9:{name:"अस्पताल",id:"hospital",cost:500,apples:9,mice:3},
  10:{name:"पार्क",id:"park",cost:350,apples:9,mice:3},
  11:{name:"बिजली घर",id:"power",cost:600,apples:10,mice:4}
};
let villageBuilt=JSON.parse(localStorage.getItem("snakeWorldVillage")||"[]");
if(houseBuilt&&!villageBuilt.includes("house")){villageBuilt.push("house");localStorage.setItem("snakeWorldVillage",JSON.stringify(villageBuilt))}
function saveVillage(){localStorage.setItem("snakeWorldVillage",JSON.stringify(villageBuilt))}
function makeVillageBuilding(id){
 const g=new THREE.Group(),wood=new THREE.MeshStandardMaterial({color:0x916039}),roofMat=new THREE.MeshStandardMaterial({color:0x8b4932}),green=new THREE.MeshStandardMaterial({color:0x427b3d}),stone=new THREE.MeshStandardMaterial({color:0x898b82}),blue=new THREE.MeshStandardMaterial({color:0x438baf});
 const box=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);g.add(m);return m};
 if(id==="house"||id==="shop"||id==="school"||id==="hospital"){box(id==="hospital"?8:6,3.2,5,wood,0,1.7,0);const r=new THREE.Mesh(new THREE.ConeGeometry(4.8,2.2,4),roofMat);r.position.y=4.4;r.rotation.y=Math.PI/4;g.add(r);box(1.1,2,.15,stone,0,1.1,2.58);if(id==="school")for(let i=-1;i<=1;i++)box(.65,.7,.12,blue,i*1.5,2.2,2.57);if(id==="hospital")box(1.2,1.2,.15,blue,0,2.4,2.59)}
 if(id==="farm"){box(9,.12,8,green,0,.08,0);for(let i=-3;i<=3;i+=1.5)box(.12,.2,7,wood,i,.2,0);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)box(.45,.5,.45,green,i,.48,j)}
 if(id==="well"){const ring=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,.8,12,1,true),stone);ring.position.y=.45;g.add(ring);box(.15,2,.15,wood,-1,1.3,0);box(.15,2,.15,wood,1,1.3,0);box(2.3,.16,.18,wood,0,2.25,0)}
 if(id==="road"){const road=new THREE.Mesh(new THREE.BoxGeometry(14,.12,3),new THREE.MeshStandardMaterial({color:0x9a8c70}));road.position.y=.05;g.add(road);for(let x=-5;x<=5;x+=2)box(.8,.025,.12,stone,x,.13,0)}
 if(id==="bridge"){box(14,.45,5,wood,0,.55,0);for(let x=-6;x<=6;x+=3){box(.22,1.2,.22,stone,x,1,2.2);box(.22,1.2,.22,stone,x,1,-2.2)}}
 if(id==="park"){const lawn=new THREE.Mesh(new THREE.CylinderGeometry(5,.0,.15,20),green);lawn.position.y=.08;g.add(lawn);for(let i=0;i<4;i++){const t=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1.4,8),wood);t.position.set(Math.cos(i*Math.PI/2)*2,.8,Math.sin(i*Math.PI/2)*2);g.add(t)}}
 if(id==="power"){box(1.4,5,.25,stone,0,2.5,0);box(5,.18,.18,wood,0,4.5,0);for(let x=-2;x<=2;x+=2)box(.12,.5,.12,wood,x,4.2,0)}
 g.position.set(-18+(villageBuilt.length%4)*7,0,-18-Math.floor(villageBuilt.length/4)*8);scene.add(g);return g;
}
const villageMeshes=[];villageBuilt.forEach(id=>{if(id==="house"){if(!houseBuilt){houseBuilt=true;buildHouse()}}else villageMeshes.push(makeVillageBuilding(id))});
function stage(){return villageStages[level]||null}
function stageReady(){const s=stage();return collectedThisLevel>=(s?s.apples:10)&&caughtThisLevel>=(s?s.mice:3)&&(!s||villageBuilt.includes(s.id))}
function ui(){
 const s=stage(),needA=s?s.apples:10,needM=s?s.mice:3;
 $("level").textContent=level;$("coins").textContent=coins;$("apples").textContent=collectedThisLevel+"/"+needA;$("health").textContent=health;
 $("missionTitle").textContent="LEVEL "+level+" • "+(s?s.name+" का निर्माण":"जंगल की खोज");
 $("missionText").textContent=needA+" सेब ("+collectedThisLevel+"/"+needA+"), "+needM+" चूहे ("+caughtThisLevel+"/"+needM+")"+(s?" और "+s.name+" बनाओ।":" और जंगल खोजो।");
 $("progress").style.width=Math.min(100,((Math.min(collectedThisLevel,needA)/needA)+(Math.min(caughtThisLevel,needM)/needM)+(s&&villageBuilt.includes(s.id)?1:(!s?1:0)))*100/(s?3:2))+"%";
}
function completeLevel(){
 const reward=level*25;coins+=reward;level++;collectedThisLevel=0;caughtThisLevel=0;save();ui();toast("LEVEL "+(level-1)+" पूरा! +"+reward+" कॉइन");
}
function nearbyApple(){
 let best=-1,d=3.2;applePositions.forEach((p,i)=>{const n=Math.hypot(player.position.x-p.x,player.position.z-p.z);if(n<d){d=n;best=i}});
 if(best<0){toast("सेब के पास जाओ");return}
 const p=applePositions.splice(best,1)[0];scene.remove(p.mesh);appleMeshes.splice(best,1);apples++;collectedThisLevel++;
 if(apples%10===0){coins+=25;toast("10 सेब पूरे! +25 कॉइन")}else toast("सेब मिला!");
 addApple((Math.random()-.5)*42,(Math.random()-.5)*42);save();ui();if(stageReady())completeLevel();
}
function catchMouse(){
 let best=-1,d=3.8;mice.forEach((m,i)=>{const n=Math.hypot(player.position.x-m.x,player.position.z-m.z);if(n<d){d=n;best=i}});
 if(best<0){toast("चूहे के पास जाओ");return}
 scene.remove(mice[best].mesh);mice.splice(best,1);miceCaught++;caughtThisLevel++;coins+=5;addMouse((Math.random()-.5)*46,(Math.random()-.5)*46);save();ui();toast("चूहा पकड़ा! +5 कॉइन");if(stageReady())completeLevel();
}
function build(){
 const s=stage();if(!s){toast("अभी सभी शुरुआती गाँव मिशन पूरे हैं!");return}
 if(villageBuilt.includes(s.id)){toast(s.name+" पहले से बन चुका है");return}
 if(collectedThisLevel<s.apples||caughtThisLevel<s.mice){toast("पहले इस Level के सेब और चूहे वाले मिशन पूरे करो");return}
 if(coins<s.cost){toast(s.name+" के लिए "+s.cost+" कॉइन चाहिए");return}
 coins-=s.cost;villageBuilt.push(s.id);saveVillage();if(s.id==="house"){houseBuilt=true;buildHouse();localStorage.setItem("snakeWorldHouse","true")}else villageMeshes.push(makeVillageBuilding(s.id));
 save();ui();toast(s.name+" बन गया!");if(stageReady())completeLevel();
}
function villagePanel(){
 const s=stage();let html='<p>गाँव को एक-एक Level करके विकसित करो। हर निर्माण के लिए मिशन और कॉइन पूरे करने होंगे।</p>';
 if(s){html+='<div class="item"><span>'+s.name+' • Level '+level+'</span><b>'+s.cost+' 🪙</b></div><p>मिशन: '+s.apples+' सेब और '+s.mice+' चूहे। निर्माण के बाद अगला Level खुलेगा।</p>'+(collectedThisLevel>=s.apples&&caughtThisLevel>=s.mice?'<button id="buildNow">BUILD '+s.name+'</button>':'<p>पहले मिशन पूरे करें।</p>')}
 else html+='<p>मुख्य गाँव विकास के सभी शुरुआती निर्माण पूरे हो गए हैं। आगे नए क्षेत्र और सुविधाएँ जोड़ी जाएँगी।</p>';
 html+='<h3>बने हुए निर्माण</h3>'+ (villageBuilt.length?villageBuilt.map(x=>'<div class="item"><span>'+x.toUpperCase()+'</span><b>DONE</b></div>').join(""):'<p>अभी कोई निर्माण नहीं।</p>');
 panel("🏘 VILLAGE DEVELOPMENT",html);const b=$("panelBody").querySelector("#buildNow");if(b)b.onclick=()=>{$("panel").style.display="none";build()};
}
$("build").onclick=build;
$("mapBtn").onclick=()=>{$("minimap").style.display=$("minimap").style.display==="block"?"none":"block"};
const villageButton=document.createElement("button");villageButton.id="villageBtn";villageButton.textContent="🏘 VILLAGE";$("world").parentElement.querySelector(".menu").appendChild(villageButton);villageButton.onclick=villagePanel;
const oldMissionButton=$("missionBtn");oldMissionButton.onclick=()=>{const s=stage();panel("📋 MISSIONS",'<p>Level '+level+' के मिशन:</p><div class="item"><span>🍎 सेब</span><b>'+collectedThisLevel+'/'+(s?s.apples:10)+'</b></div><div class="item"><span>🐁 चूहे</span><b>'+caughtThisLevel+'/'+(s?s.mice:3)+'</b></div>'+(s?'<div class="item"><span>🏗 '+s.name+'</span><b>'+(villageBuilt.includes(s.id)?"DONE":s.cost+" 🪙")+'</b></div>':'')+'<p>Level पूरा करने पर '+(level*25)+' बोनस कॉइन मिलेंगे। अगला Level अपने आप तभी खुलेगा जब सभी मिशन पूरे होंगे।</p>')};


// Original cinematic adventure ambience and lightweight game sound effects.
let audioContext=null,musicTimer=null,musicEnabled=localStorage.getItem("snakeWorldMusic")!=="off";
function audioSetup(){if(!audioContext){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audioContext=new C()}if(audioContext.state==="suspended")audioContext.resume()}
function tone(freq,duration,volume=.035,type="sine",delay=0){
 if(!audioContext)return;const o=audioContext.createOscillator(),g=audioContext.createGain(),t=audioContext.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(audioContext.destination);o.start(t);o.stop(t+duration+.03);
}
function startMusic(){audioSetup();if(!audioContext||musicTimer||!musicEnabled)return;const notes=[196,246.94,293.66,246.94,174.61,220,261.63,220];let n=0;const play=()=>{if(!musicEnabled)return;const base=notes[n%notes.length];tone(base,2.8,.018,"sine");tone(base*1.5,2.4,.009,"triangle",.08);if(n%4===0)tone(65.4,3,.025,"sine");n++};play();musicTimer=setInterval(play,2600)}
function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null}}
function gameSound(kind){audioSetup();if(!audioContext)return;const sounds={apple:[660,880],mouse:[440,330],build:[220,330,440],level:[392,494,587,784],jump:[260]};(sounds[kind]||[440]).forEach((f,i)=>tone(f,.22,.045,"triangle",i*.09))}
const soundButton=document.createElement("button");soundButton.id="soundBtn";soundButton.textContent=musicEnabled?"♫ MUSIC ON":"♫ MUSIC OFF";$("world").parentElement.querySelector(".menu").appendChild(soundButton);
soundButton.onclick=()=>{musicEnabled=!musicEnabled;localStorage.setItem("snakeWorldMusic",musicEnabled?"on":"off");soundButton.textContent=musicEnabled?"♫ MUSIC ON":"♫ MUSIC OFF";if(musicEnabled)startMusic();else stopMusic()};
document.addEventListener("pointerdown",()=>{if(musicEnabled)startMusic()},{once:true});
const originalAppleSound=nearbyApple;nearbyApple=function(){const before=apples;originalAppleSound();if(apples>before)gameSound("apple")};
const originalCatchSound=catchMouse;catchMouse=function(){const before=miceCaught;originalCatchSound();if(miceCaught>before)gameSound("mouse")};
const originalBuildSound=build;build=function(){const before=villageBuilt.length;originalBuildSound();if(villageBuilt.length>before)gameSound("build")};
const originalCompleteSound=completeLevel;completeLevel=function(){originalCompleteSound();gameSound("level")};
$("jump").addEventListener("click",()=>gameSound("jump"));

$("collect").onclick=nearbyApple;$("catch").onclick=catchMouse;$("build").onclick=build;


// Persist custom mobile HUD placement so the player's layout survives app restarts.
const hudElements={joystick:$("joystick"),actions:$("actions"),camera:$("camera")};
try{const savedHUD=JSON.parse(localStorage.getItem("snakeWorldHUD")||"{}");for(const [key,el] of Object.entries(hudElements)){const p=savedHUD[key];if(p&&Number.isFinite(p.left)&&Number.isFinite(p.top)){el.style.left=p.left+"px";el.style.top=p.top+"px";el.style.right="auto";el.style.bottom="auto"}}}catch(e){}
function saveHUDLayout(){const layout={};for(const [key,el] of Object.entries(hudElements)){layout[key]={left:el.offsetLeft,top:el.offsetTop}}localStorage.setItem("snakeWorldHUD",JSON.stringify(layout))}
Object.values(hudElements).forEach(el=>{el.addEventListener("pointerup",()=>{if(editHUD)saveHUDLayout()});el.addEventListener("pointercancel",()=>{if(editHUD)saveHUDLayout()})});
