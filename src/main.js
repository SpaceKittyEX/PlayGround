import * as THREE from 'three';
import './style.css';

const canvas = document.querySelector('#world');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#b8d5b0');
scene.fog = new THREE.FogExp2('#b8d5b0', 0.012);
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 180);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.13;

scene.add(new THREE.HemisphereLight('#efffe1', '#6d8666', 2.05));
const sun = new THREE.DirectionalLight('#fff1ce', 2.55);
sun.position.set(-15, 24, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -35; sun.shadow.camera.right = 35;
sun.shadow.camera.top = 35; sun.shadow.camera.bottom = -35;
sun.shadow.bias = -0.0004;
scene.add(sun);
const fill = new THREE.DirectionalLight('#d9f3ff', 0.7);
fill.position.set(15, 10, -20); scene.add(fill);

const mat = (color, roughness = 1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const mats = {
  grass: mat('#83ad78'), grass2: mat('#91b980'), darkGrass: mat('#719b6c'), path: mat('#d9c18f'),
  bark: mat('#805c42'), leaf: mat('#518b61'), leafLight: mat('#70a96e'), leafDark: mat('#427756'),
  cream: mat('#fff0cb'), white: mat('#fff8e8'), ink: mat('#384b43'), blush: mat('#ee9d8d'),
  gold: mat('#f4c96d', 0.55, { emissive: '#7b4d16', emissiveIntensity: 0.12 }),
  water: mat('#75c5c4', 0.28, { transparent: true, opacity: 0.88, metalness: 0.08 }),
};
const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), mats.grass);
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; ground.receiveShadow = true; scene.add(ground);

function makePath() {
  const shape = new THREE.Shape();
  shape.moveTo(-20, -6); shape.bezierCurveTo(-9, -2, -12, 12, -1, 12);
  shape.bezierCurveTo(8, 12, 4, 3, 11, 1); shape.bezierCurveTo(18, -1, 22, 4, 25, 9);
  shape.lineTo(26, 13); shape.bezierCurveTo(19, 7, 16, 4, 11, 5);
  shape.bezierCurveTo(7, 7, 10, 17, -1, 17); shape.bezierCurveTo(-15, 17, -11, 2, -22, 0); shape.closePath();
  const path = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32), mats.path);
  path.rotation.x = -Math.PI / 2; path.position.set(0, -0.035, 1); path.receiveShadow = true; scene.add(path);
}
makePath();

function addMesh(parent, geometry, material, position, scale, rotation) {
  const mesh = new THREE.Mesh(geometry, material);
  if (position) mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
const sphere = new THREE.SphereGeometry(1, 16, 12);
const cone = new THREE.ConeGeometry(1, 1, 9);
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 9);

function makeTree(x, z, size = 1, type = 0) {
  const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(size); scene.add(group);
  addMesh(group, new THREE.CylinderGeometry(.2, .32, 2.3, 8), mats.bark, [0, 1.05, 0], [1, 1, 1]);
  if (type % 2 === 0) {
    addMesh(group, new THREE.IcosahedronGeometry(1.05, 1), mats.leaf, [0, 2.7, 0], [1.08, 1.04, 1]);
    addMesh(group, new THREE.IcosahedronGeometry(.76, 1), mats.leafLight, [-.65, 2.45, .2], [1, .85, .9]);
    addMesh(group, new THREE.IcosahedronGeometry(.76, 1), mats.leafDark, [.61, 2.5, -.12], [.94, .9, .9]);
  } else {
    addMesh(group, cone, mats.leafDark, [0, 2.1, 0], [1.25, 1.65, 1.25]);
    addMesh(group, cone, mats.leaf, [0, 2.9, 0], [1, 1.55, 1]);
    addMesh(group, cone, mats.leafLight, [0, 3.65, 0], [.74, 1.32, .74]);
  }
  return group;
}

// A loose ring of pines, round-canopy oaks and tiny meadow flowers frames the trail.
for (const [x,z,s,t] of [[-16,-12,1.55,0],[-10,-18,1.25,1],[-2,-22,1.5,0],[8,-20,1.35,1],[17,-13,1.7,0],[23,-5,1.25,1],[22,9,1.55,0],[14,17,1.6,1],[1,21,1.35,0],[-12,17,1.55,0],[-22,8,1.7,1],[-23,-4,1.3,0],[-30,1,1.9,1],[30,0,1.8,0],[-27,-15,1.4,1],[28,16,1.8,1]]) makeTree(x,z,s,t);
for (let i=0;i<34;i++) {
  const a = i * 2.399, r = 7 + (i % 7) * 2.15, x = Math.cos(a)*r + (i%3)*1.7, z = Math.sin(a)*r;
  if (Math.abs(x) < 5 && Math.abs(z) < 5) continue;
  const flower = new THREE.Group(); flower.position.set(x,0,z); scene.add(flower);
  addMesh(flower, new THREE.CylinderGeometry(.018,.025,.25,5), mats.leafLight, [0,.12,0]);
  const petalMat = [mat('#f7e6a2'),mat('#fff5dc'),mat('#e8a1a0')][i%3];
  addMesh(flower, sphere, petalMat, [0,.27,0], [.13,.08,.13]);
}

// Little pond tucked into the eastern side of the grove, with stepping-stone reeds.
const pond = new THREE.Mesh(new THREE.CircleGeometry(4.2, 48), mats.water);
pond.rotation.x = -Math.PI/2; pond.position.set(13,.015,-5); pond.scale.set(1.45,.72,1); pond.receiveShadow=true; scene.add(pond);
const pondEdge = new THREE.Mesh(new THREE.TorusGeometry(4.1,.18,8,48), mat('#b6ca8a'));
pondEdge.rotation.x=-Math.PI/2; pondEdge.position.set(13,.03,-5); pondEdge.scale.set(1.45,.72,1); scene.add(pondEdge);
for (let i=0;i<6;i++) {
  const a=i*1.7; const pad=addMesh(scene,new THREE.CircleGeometry(.34,7),mats.leaf,[13+Math.cos(a)*(2+i%2),.06,-5+Math.sin(a)*1.4],[1,.7,1],[-Math.PI/2,0,a]);
  addMesh(scene,sphere,mats.cream,[pad.position.x,.12,pad.position.z],[.09,.07,.09]);
}

// Tall grass tufts create texture and softly sway in the breeze.
const grassBlades=[];
for(let i=0;i<115;i++){
  const angle=i*2.399, radius=5.5+(i%13)*1.35, x=Math.cos(angle)*radius, z=Math.sin(angle)*radius;
  if(Math.abs(x)>18||Math.abs(z)>17||(x>7&&x<19&&z>-10&&z<0))continue;
  const tuft=new THREE.Group(); tuft.position.set(x,0,z); scene.add(tuft);
  for(let b=0;b<3;b++){
    const blade=addMesh(tuft,cone,[mats.grass2,mats.darkGrass,mats.leafLight][(i+b)%3],[Math.sin(b*2)*.12,.22,Math.cos(b*2)*.12],[.08,.4,.08],[.1, b*2, (b-1)*.16]);
    grassBlades.push({blade,phase:i*.8+b});
  }
}

// A few softly layered hills give the miniature valley a horizon.
for(const [x,z,sx,sy,sz] of [[-35,-25,17,7,12],[33,-22,19,8,14],[-37,20,15,6,12],[35,22,19,8,13]]){
  const hill=addMesh(scene,new THREE.SphereGeometry(1,20,14),mats.grass2,[x,-2,z],[sx,sy,sz]); hill.castShadow=false;
}

function makePerson({coat='#e78b68',hair='#574538',hat=false,scale=1}={}){
  const root=new THREE.Group(); root.scale.setScalar(scale);
  const body=new THREE.Group(); root.add(body);
  addMesh(body,sphere,mat(coat),[0,.79,0],[.34,.43,.25]);
  addMesh(body,sphere,mat('#efc7a0'),[0,1.39,0],[.29,.31,.28]);
  addMesh(body,sphere,mat(hair),[0,1.61,-.025],[.3,.18,.28]);
  addMesh(body,sphere,mat('#efc7a0'),[0,1.42,.18],[.245,.22,.17]);
  const eyeMat=mat('#39433d');
  addMesh(body,sphere,eyeMat,[-.09,1.45,.324],[.025,.036,.018]); addMesh(body,sphere,eyeMat,[.09,1.45,.324],[.025,.036,.018]);
  addMesh(body,sphere,mat('#d98273'),[0,1.35,.34],[.045,.023,.018]);
  for(const side of [-1,1]){
    addMesh(body,sphere,mat(coat),[side*.37,.84,0],[.13,.34,.13],[0,0,side*.16]);
    addMesh(body,sphere,mat('#f0c29d'),[side*.38,.55,.025],[.13,.12,.14]);
    addMesh(body,cylinder,mat('#6f6453'),[side*.15,.27,0],[.105,.48,.11]);
    addMesh(body,sphere,mat('#6f6453'),[side*.15,.08,.06],[.15,.08,.22]);
  }
  addMesh(body,sphere,mat('#bd6f55'),[0,.83,-.24],[.22,.28,.12]);
  if(hat){
    addMesh(body,cylinder,mat('#d6ac64'),[0,1.66,0],[.3,.09,.3]);
    addMesh(body,cone,mat('#d6ac64'),[0,1.82,0],[.22,.28,.22]);
  }
  return {root,body};
}

function makeCritter(kind='moss'){
  const root=new THREE.Group(), body=new THREE.Group(); root.add(body); scene.add(root);
  const palette={moss:{body:'#c8df9b',dark:'#82aa70',accent:'#f2d580',ear:'#7f9c64'},peach:{body:'#efb28e',dark:'#cf806d',accent:'#f8dfa5',ear:'#d88978'},blue:{body:'#9dd5d0',dark:'#63a7a4',accent:'#f5dc9b',ear:'#729f9d'},mochi:{body:'#f2e7c8',dark:'#d9cba8',accent:'#f3bf71',ear:'#b9a988'}}[kind];
  const fur=mat(palette.body), dark=mat(palette.dark), accent=mat(palette.accent), earMat=mat(palette.ear);
  addMesh(body,sphere,fur,[0,.42,0],[.48,.39,.39]);
  addMesh(body,sphere,fur,[0,.79,.07],[.32,.31,.3]);
  if(kind==='moss'){
    addMesh(body,cone,earMat,[-.22,1.13,-.005],[.16,.48,.16],[0,0,.16]); addMesh(body,cone,earMat,[.22,1.13,-.005],[.16,.48,.16],[0,0,-.16]);
    addMesh(body,sphere,accent,[0,.94,.32],[.13,.09,.04]);
  }else if(kind==='peach'){
    addMesh(body,sphere,earMat,[-.34,1.07,.02],[.13,.3,.12],[0,0,.35]); addMesh(body,sphere,earMat,[.34,1.07,.02],[.13,.3,.12],[0,0,-.35]);
    addMesh(body,sphere,accent,[0,.91,.32],[.16,.11,.04]);
  }else if(kind==='blue'){
    addMesh(body,cone,earMat,[-.21,1.1,0],[.13,.37,.13],[0,0,.12]); addMesh(body,cone,earMat,[.21,1.1,0],[.13,.37,.13],[0,0,-.12]);
    addMesh(body,sphere,accent,[0,.97,.33],[.15,.1,.04]);
  }else{
    addMesh(body,sphere,earMat,[-.25,1.12,-.02],[.14,.29,.13],[0,0,.25]); addMesh(body,sphere,earMat,[.25,1.12,-.02],[.14,.29,.13],[0,0,-.25]);
    addMesh(body,sphere,accent,[0,.99,.34],[.13,.09,.04]);
    const tail=addMesh(body,sphere,fur,[0,.38,-.52],[.22,.25,.2],[.2,0,0]);
    addMesh(body,sphere,accent,[0,.45,-.62],[.1,.1,.08]);
  }
  const eyes=mat('#39463c');
  addMesh(body,sphere,eyes,[-.115,.81,.332],[.035,.05,.025]); addMesh(body,sphere,eyes,[.115,.81,.332],[.035,.05,.025]);
  addMesh(body,sphere,mat('#ee9689'),[0,.69,.37],[.05,.035,.025]);
  addMesh(body,sphere,mat('#fff9e9'),[-.12,.83,.354],[.012,.016,.008]); addMesh(body,sphere,mat('#fff9e9'),[.11,.83,.354],[.012,.016,.008]);
  for(const side of [-1,1]) for(const z of [-.19,.2]) addMesh(body,sphere,dark,[side*.28,.14,z],[.1,.15,.1]);
  if(kind!=='mochi'){
    const tail=addMesh(body,sphere,fur,[.38,.49,-.15],[.27,.17,.16],[0,0,-.7]);
    addMesh(body,sphere,accent,[.54,.61,-.15],[.11,.1,.11]);
  }
  root.userData={body,kind}; return root;
}

const playerModel=makePerson({coat:'#e9986f',hair:'#594a3a',hat:true,scale:1});
const player=playerModel.root; scene.add(player); player.position.set(-2,0,5);
const companion=makeCritter('mochi'); companion.scale.setScalar(.7); companion.position.set(-3.5,0,6.5);

const guide=makePerson({coat:'#7eaa83',hair:'#654c40',hat:true,scale:1.07});
guide.root.position.set(-8,0,-8); guide.root.rotation.y=.6; scene.add(guide.root);
const guideMarker=new THREE.Group(); guideMarker.position.set(-8,2.55,-8); scene.add(guideMarker);
const markerGlow=addMesh(guideMarker,new THREE.TorusGeometry(.23,.045,8,24),mats.gold,[0,0,0]);
const markerDot=addMesh(guideMarker,sphere,mats.gold,[0,.38,0],[.08,.08,.08]);

const wild=[];
for(const [kind,x,z,phase] of [['moss',-10,-1,0.3],['peach',9,7,2.4],['blue',17,-13,4.6]]){
  const model=makeCritter(kind); model.position.set(x,0,z); model.scale.setScalar(.78); model.userData.home=new THREE.Vector3(x,0,z); model.userData.phase=phase; model.userData.befriended=false; wild.push(model);
}

const collectibles=[];
const berryMat=mat('#ec8d76',.55,{emissive:'#60241c',emissiveIntensity:.15});
const berryGold=mat('#f5d37f',.5,{emissive:'#73531b',emissiveIntensity:.16});
function makeBerry(x,z,index){
  const group=new THREE.Group(); group.position.set(x,0,z); scene.add(group);
  addMesh(group,new THREE.CylinderGeometry(.035,.045,.19,6),mats.leafDark,[0,.28,0]);
  const berry=addMesh(group,sphere,index%3===0?berryGold:berryMat,[0,.2,0],[.18,.2,.18]);
  addMesh(group,sphere,mat('#fff2d5'),[-.055,.27,.12],[.035,.04,.025]);
  const ring=addMesh(group,new THREE.TorusGeometry(.25,.025,7,24),mats.cream,[0,.05,0],[1,1,1],[-Math.PI/2,0,0]);
  collectibles.push({group,ring,phase:index*1.8,collected:false});
}
[[-5,-3],[3,-7],[6,9],[16,2],[-12,5],[1,14],[20,-1],[-15,-10]].forEach(([x,z],i)=>makeBerry(x,z,i));

const decorativeRocks=[];
for(let i=0;i<20;i++){
  const angle=i*2.4,r=5+(i%5)*2,x=Math.cos(angle)*r,z=Math.sin(angle)*r+1;
  if(Math.abs(x)<3&&Math.abs(z)<3)continue;
  const rock=addMesh(scene,new THREE.DodecahedronGeometry(.35,0),mat(i%2?'#9b9d78':'#aaa483'),[x,.08,z],[1,.65,.9],[i*.2,i*.5,i*.1]);
  rock.castShadow=false; decorativeRocks.push(rock);
}

const keys=new Set();
let active=false, questStep=0, berryCount=0, befriendedCount=0, dialogueOpen=false;
let toastTimer=0, soundOn=true, elapsed=0;
const prompt=document.querySelector('#interaction-prompt');
const promptText=document.querySelector('#prompt-text');
const dialogue=document.querySelector('#dialogue');
const questTitle=document.querySelector('#quest-title');
const questCopy=document.querySelector('#quest-copy');
const progressFill=document.querySelector('#progress-fill');
const progressLabel=document.querySelector('#progress-label');
const toast=document.querySelector('#creature-toast');
const neighbor=new THREE.Vector3();

function setToast(title,copy){
  document.querySelector('#toast-title').textContent=title;
  document.querySelector('#toast-copy').textContent=copy;
  toast.classList.add('visible'); toastTimer=3.3;
}
function updateQuest(){
  if(questStep===0){questTitle.textContent='A warm welcome';questCopy.textContent='Find Fern the trail guide near the old oak.';progressLabel.textContent='0 / 1';progressFill.style.width='0%';}
  if(questStep===1){questTitle.textContent='Dewberry picnic';questCopy.textContent='Gather three ripe dew berries for the camp picnic.';progressLabel.textContent=`${berryCount} / 3`;progressFill.style.width=`${berryCount/3*100}%`;}
  if(questStep===2){questTitle.textContent='Picnic provisions';questCopy.textContent='Bring the berries back to Fern at the old oak.';progressLabel.textContent='3 / 3';progressFill.style.width='100%';}
  if(questStep===3){questTitle.textContent='Meadow magic';questCopy.textContent='The picnic is ready! Befriend a curious meadow creature.';progressLabel.textContent=`${befriendedCount} / 1`;progressFill.style.width=`${Math.min(100,befriendedCount*100)}%`;}
  if(questStep>=4){questTitle.textContent='Trailblazer';questCopy.textContent='The grove is yours to explore. See who else you meet!';progressLabel.textContent='✓';progressFill.style.width='100%';}
  guideMarker.visible=questStep===0||questStep===2;
}
function showDialogue(name,text){
  dialogueOpen=true; document.querySelector('#dialogue-name').textContent=name; document.querySelector('#dialogue-text').textContent=text; dialogue.classList.add('visible'); prompt.classList.remove('visible');
}
function closeDialogue(){dialogueOpen=false;dialogue.classList.remove('visible');}
function closestTarget(){
  let best=null, bestD=2.45;
  const consider=(type,object,position,label,extra)=>{
    const d=player.position.distanceTo(position);
    if(d<bestD){best={type,object,label,...extra};bestD=d;}
  };
  if(questStep===0||questStep===2)consider('guide',guide.root,guide.root.position,questStep===0?'Meet Fern':'Bring berries to Fern');
  for(const item of collectibles)if(!item.collected)consider('berry',item,item.group.position,'Pick a dew berry');
  for(const critter of wild)if(!critter.userData.befriended)consider('critter',critter,critter.position,'Make a little friend');
  return best;
}
function interact(){
  if(dialogueOpen){closeDialogue();return;}
  const target=closestTarget(); if(!target)return;
  if(target.type==='guide'){
    if(questStep===0){questStep=1;updateQuest();showDialogue('Fern · Trail guide','You made it! The dew berries around camp are ripe — could you find three for our picnic? Mochi can help sniff them out.');setToast('Quest started','Find three glowing dew berries.');}
    else if(questStep===2){questStep=3;updateQuest();showDialogue('Fern · Trail guide','Perfect timing! These berries are the sweetest. Picnic is on me — go make a new friend while I set everything up!');setToast('Picnic provisions delivered','Fern is setting up camp.');}
  }else if(target.type==='berry'){
    target.object.collected=true;target.object.group.visible=false;berryCount++;
    if(berryCount>=3&&questStep===1){questStep=2;showDialogue('Mochi · Your trail buddy','Sniff sniff… that’s three! Let’s take them back to Fern.');setToast('Three dew berries','Take them to Fern at the old oak.');}
    else{setToast('Dew berry gathered',`${Math.max(0,3-berryCount)} more for the picnic.`);}
    updateQuest();
  }else if(target.type==='critter'){
    target.object.userData.befriended=true;target.object.userData.body.rotation.y=.35;
    befriendedCount++;document.querySelector('#buddy-state').textContent=`${befriendedCount+1} pals on the trail`;
    if(questStep===3){questStep=4;updateQuest();showDialogue('A new trail friend!','A shy little neighbor decided you seem kind. The meadow has a way of bringing good hearts together.');}
    else setToast('A new friend!',`${['Pip','Peaches','Tide'][wild.indexOf(target.object)]} trusts you now.`);
    updateQuest();
  }
}

function setMovementKey(key,on){
  const k=key.toLowerCase(); if(on)keys.add(k);else keys.delete(k);
}
window.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault();
  setMovementKey(key,true);
  if((key==='e'||key==='enter')&&!e.repeat&&active)interact();
});
window.addEventListener('keyup',e=>setMovementKey(e.key,false));
window.addEventListener('blur',()=>keys.clear());
for(const button of document.querySelectorAll('.dpad button')){
  const map={up:'w',down:'s',left:'a',right:'d'},key=map[button.dataset.dir];
  button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);setMovementKey(key,true);});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(ev,()=>setMovementKey(key,false));
}
document.querySelector('#mobile-action').addEventListener('click',()=>{if(active)interact();});
document.querySelector('#start-button').addEventListener('click',()=>{
  active=true; document.querySelector('#start-overlay').classList.add('dismissed');
  setToast('Welcome to Meadowlight','Wander over and say hello to Fern.');
});
document.querySelector('#sound-toggle').addEventListener('click',e=>{
  soundOn=!soundOn; e.currentTarget.innerHTML=soundOn?'♫ <span>AMBIENCE ON</span>':'♫ <span>AMBIENCE OFF</span>';
});
updateQuest();

const clock=new THREE.Clock();
const cameraOffset=new THREE.Vector3(0,7.5,12.5);
const cameraLook=new THREE.Vector3();
const desiredCamera=new THREE.Vector3();
const moveDirection=new THREE.Vector3();
const worldLimit=27;
player.rotation.y=Math.PI;
camera.position.set(player.position.x,8.5,player.position.z+13);
camera.lookAt(player.position.x,1,player.position.z-2);

function held(...names){return names.some(name=>keys.has(name));}
function animate(){
  requestAnimationFrame(animate);
  const delta=Math.min(clock.getDelta(),.05);
  elapsed+=delta;
  const time=elapsed;
  const moving=active&&!dialogueOpen&&(held('w','arrowup')||held('s','arrowdown')||held('a','arrowleft')||held('d','arrowright'));
  moveDirection.set(
    (held('d','arrowright')?1:0)-(held('a','arrowleft')?1:0),
    0,
    (held('s','arrowdown')?1:0)-(held('w','arrowup')?1:0),
  );
  if(moveDirection.lengthSq()>0){
    moveDirection.normalize();
    const nextX=THREE.MathUtils.clamp(player.position.x+moveDirection.x*4.3*delta,-worldLimit,worldLimit);
    const nextZ=THREE.MathUtils.clamp(player.position.z+moveDirection.z*4.3*delta,-worldLimit,worldLimit);
    player.position.set(nextX,0,nextZ);
    player.rotation.y=Math.atan2(moveDirection.x,moveDirection.z);
  }
  const gait=moving?Math.sin(time*12):0;
  playerModel.body.position.y=moving?Math.abs(gait)*.055:Math.sin(time*1.7)*.012;
  playerModel.body.rotation.z=moving?Math.sin(time*6)*.035:Math.sin(time*.8)*.012;

  const forward=new THREE.Vector3(Math.sin(player.rotation.y),0,Math.cos(player.rotation.y));
  desiredCamera.copy(player.position).addScaledVector(forward,-cameraOffset.z);
  desiredCamera.y=player.position.y+cameraOffset.y;
  camera.position.lerp(desiredCamera,1-Math.exp(-delta*4.6));
  cameraLook.set(player.position.x,1.15,player.position.z).addScaledVector(forward,1.6);
  camera.lookAt(cameraLook);

  // Mochi and any befriended neighbors scamper along behind the player.
  const buddies=[companion,...wild.filter(critter=>critter.userData.befriended)];
  buddies.forEach((buddy,index)=>{
    const behind=new THREE.Vector3(-Math.sin(player.rotation.y),0,-Math.cos(player.rotation.y));
    const side=new THREE.Vector3(Math.cos(player.rotation.y),0,-Math.sin(player.rotation.y));
    const slot=player.position.clone().addScaledVector(behind,1.6+index*.9).addScaledVector(side,index%2===0?-.8:.8);
    const distance=buddy.position.distanceTo(slot);
    if(distance>.5){
      buddy.position.lerp(slot,1-Math.exp(-delta*(distance>5?5:2.8)));
      const heading=slot.clone().sub(buddy.position);
      if(heading.lengthSq()>.01)buddy.rotation.y=Math.atan2(heading.x,heading.z);
    }
    const hopping=Math.sin(time*5+index*1.4);
    buddy.userData.body.position.y=Math.max(0,hopping)*.12;
    buddy.userData.body.rotation.z=Math.sin(time*2+index)*.035;
  });
  wild.forEach((critter,index)=>{
    if(critter.userData.befriended)return;
    const phase=critter.userData.phase+time*.34;
    critter.position.x=critter.userData.home.x+Math.sin(phase)*.7;
    critter.position.z=critter.userData.home.z+Math.cos(phase*.8)*.55;
    critter.userData.body.position.y=.045+Math.max(0,Math.sin(time*3+index))*.07;
    critter.rotation.y=Math.sin(phase)*.38;
  });
  collectibles.forEach(item=>{
    if(item.collected)return;
    item.group.position.y=.05+Math.sin(time*2.2+item.phase)*.08;
    item.group.rotation.y=time*.55+item.phase;
  });
  grassBlades.forEach(({blade,phase})=>{blade.rotation.z=Math.sin(time*1.35+phase)*.11;});
  guideMarker.position.y=2.55+Math.sin(time*2.4)*.12;
  guideMarker.rotation.y=time*.65;
  markerGlow.rotation.x=Math.PI/2+Math.sin(time)*.12;

  const target=active&&!dialogueOpen?closestTarget():null;
  if(target){promptText.textContent=target.label;prompt.classList.add('visible');}
  else prompt.classList.remove('visible');
  if(toastTimer>0){toastTimer-=delta;if(toastTimer<=0)toast.classList.remove('visible');}

  renderer.render(scene,camera);
}
animate();

window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<700?55:48;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  renderer.setSize(innerWidth,innerHeight);
});
