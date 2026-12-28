(() => {
  'use strict';
  const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
  const W=40,H=25,T=16;
  const palette={grass:['#79a96e','#76a66b','#7eae72','#73a369']};
  const seedRand=(x,y,n=0)=>{let v=Math.sin(x*127.1+y*311.7+n*74.7)*43758.5453;return v-Math.floor(v)};
  const saved=(()=>{try{return JSON.parse(localStorage.getItem('wildroot-save')||'null')}catch{return null}})();
  const state={player:{x:saved?.player?.x??337,y:saved?.player?.y??264,dir:'down',moving:false},seeds:saved?.seeds??3,berries:saved?.berries??2,dew:saved?.dew??1,met:!!saved?.met,friend:!!saved?.friend,planted:saved?.planted||{},creature:!!saved?.creature,toastTimer:0,walk:0};
  const crops={};for(const [k,v]of Object.entries(state.planted))crops[k]=v;
  const tileAt=(px,py)=>[Math.floor(px/T),Math.floor(py/T)],keyOf=(x,y)=>`${x},${y}`;
  const plotTiles=[];for(let y=20;y<=21;y++)for(let x=28;x<=32;x++)plotTiles.push([x,y]);
  const obj={npc:{x:16*T+8,y:13*T+8},creature:{x:12*T+8,y:18*T+8},well:{x:19*T+8,y:12*T+8},dew:{x:23*T+8,y:8*T+8},berry:{x:8*T+8,y:19*T+8}};
  function pathTile(x,y){if(y>=13&&x>=17&&x<=19)return true;if(y>=17&&x>=18&&x<=21)return true;if(y>=11&&y<=14&&x>=9&&x<=24)return true;if(x>=23&&x<=27&&y>=12&&y<=16&&Math.abs((x-23)-(y-12))<2)return true;if(x>=25&&x<=28&&y>=15&&y<=17)return true;if(x>=15&&x<=18&&y>=14&&y<=16)return true;return false;}
  function inRiver(x,y){return x>=3&&x<=6&&y>=7&&y<=23;}
  function inPond(x,y){return x>=31&&x<=36&&y>=4&&y<=8;}
  function terrain(x,y){if(inRiver(x,y)||inPond(x,y))return'water';if(pathTile(x,y))return'path';if(plotTiles.some(p=>p[0]===x&&p[1]===y))return'soil';return'grass';}
  function px(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  function line(x,y,w,c){px(x,y,w,1,c)}
  function drawGrass(x,y){let i=seedRand(x,y,1)*4|0;px(x,y,T,T,palette.grass[i]);let r=seedRand(x,y,2);if(r>.24){px(x+2+(r*8|0),y+3+(seedRand(x,y,3)*9|0),1,1,r>.67?'#a4c47a':'#679963');px(x+10,y+11,1,1,'#689863')}if(seedRand(x,y,5)>.86){px(x+5,y+13,2,1,'#91b976');px(x+6,y+12,1,2,'#91b976')}}
  function drawPath(x,y){let r=seedRand(x,y,10);px(x,y,T,T,r>.65?'#cdb685':r>.3?'#c7ad7d':'#c3a779');px(x+2+(r*9|0),y+3+(seedRand(x,y,12)*10|0),2,1,'#b79c6f');if(r>.52)px(x+10,y+12,2,1,'#ddc89c');if(seedRand(x,y,14)>.8){px(x+5,y+7,1,1,'#ad956b');px(x+6,y+7,2,1,'#d9c397')}}
  function drawSoil(x,y,planted){px(x,y,T,T,planted?'#755640':'#92704e');for(let i=0;i<5;i++)line(x+1,y+3+i*3,14,i%2?'#9b7957':'#684c3a');px(x+1,y+1,14,1,'#a2835e');if(planted){px(x+7,y+6,2,3,'#648e52');px(x+5,y+7,3,2,'#7eaa5e');px(x+8,y+5,3,2,'#83b866');px(x+6,y+7,1,1,'#bbd281');px(x+10,y+6,1,1,'#b3ce79');if(planted.watered){px(x+4,y+12,1,1,'#91c6c0');px(x+11,y+11,1,1,'#91c6c0')}}else if(seedRand(x,y,22)>.76)px(x+7,y+7,2,1,'#af9a74')}
  function drawWater(x,y){let r=seedRand(x,y,30);px(x,y,T,T,r>.5?'#65a9a3':'#60a3a0');px(x+2+(r*7|0),y+4,4,1,'#88c3b5');px(x+8,y+11+(r*2|0),3,1,'#4f9292');if(r>.73){px(x+11,y+3,2,1,'#b0d4b2');px(x+12,y+4,1,1,'#b0d4b2')}}
  function drawTile(x,y){let k=terrain(x,y),a=x*T,b=y*T;if(k==='grass')drawGrass(a,b);if(k==='path')drawPath(a,b);if(k==='water')drawWater(a,b);if(k==='soil')drawSoil(a,b,crops[keyOf(x,y)])}
  function drawFlower(x,y,kind=0){let c=kind===0?'#f2d98e':kind===1?'#e9a9a0':'#e5e9cf';px(x+3,y+8,2,2,'#f7edc8');px(x+5,y+7,2,2,c);px(x+7,y+8,2,2,c);px(x+5,y+9,2,2,c);px(x+6,y+8,1,1,'#d79354');px(x+6,y+10,1,4,'#548553');px(x+4,y+12,3,1,'#77a464')}
  function drawTree(tx,ty){let x=tx*T,y=ty*T;px(x+2,y+13,13,3,'#426e50');px(x+5,y+11,7,5,'#765438');px(x+1,y+4,14,8,'#467a53');px(x+3,y+1,10,10,'#548b5b');px(x+5,y,7,8,'#609765');px(x,y+6,6,5,'#51865a');px(x+10,y+5,6,6,'#4b8055');px(x+3,y+3,4,3,'#79a969');px(x+8,y+2,3,3,'#75a566');px(x+2,y+8,3,2,'#689b63');px(x+11,y+8,3,2,'#3f744e');px(x+6,y+5,2,2,'#86b16f');px(x+6,y+12,4,2,'#8b6544');px(x+7,y+12,1,2,'#a07a4f')}
  function drawBush(tx,ty,berry=false){let x=tx*T,y=ty*T;px(x+1,y+9,14,3,'#4c7950');px(x+2,y+5,12,7,'#528556');px(x+4,y+3,8,7,'#649461');px(x+4,y+5,3,2,'#84ad70');if(berry){px(x+5,y+8,2,2,'#bb5e55');px(x+11,y+7,2,2,'#b6534e');px(x+8,y+10,2,2,'#d17b61')}}
  function drawHouse(x,y,w,h,kind){let a=x*T,b=y*T,ww=w*T,hh=h*T;px(a+5,b+hh-5,ww-10,7,'#506749');px(a+8,b+hh-7,ww-16,5,'#d9c49a');px(a+10,b+14,ww-20,hh-20,kind==='farm'?'#ead5a9':'#ead9b7');px(a+10,b+14,ww-20,3,'#f5e8c8');px(a+ww-13,b+17,3,hh-24,'#c9ad85');for(let row=0;row<7;row++){let inset=Math.abs(3-row)*5;px(a+inset,b+row*2,ww-inset*2,4,row<2?'#a95646':row<5?'#ad5947':'#974b42');px(a+inset+2,b+row*2+1,ww-inset*2-4,1,'#c87154')}px(a+ww/2-2,b+1,4,13,'#e1c69b');px(a+ww/2-1,b+2,2,10,'#f0d9ad');for(let xx=a+5;xx<a+ww-5;xx+=12){px(xx,b+5,1,7,'#92473e');px(xx+5,b+13,1,3,'#954940')}px(a+7,b+14,ww-14,2,'#70915a');px(a+18,b+25,9,10,'#745b48');px(a+19,b+26,7,8,'#8fceca');px(a+22,b+26,1,8,'#f2dfb9');px(a+19,b+29,7,1,'#f2dfb9');px(a+17,b+35,11,2,'#a86a4e');px(a+18,b+37,9,1,'#eab891');px(a+ww-28,b+26,10,14,'#77513b');px(a+ww-27,b+27,8,12,'#986749');px(a+ww-21,b+32,1,1,'#f2cf79');px(a+ww-29,b+25,12,2,'#b75f4c');px(a+ww-30,b+40,14,2,'#c5ab7b');px(a+ww-17,b+16,1,8,'#75543d');px(a+ww-23,b+19,13,7,'#e9ce94');px(a+ww-22,b+20,11,5,kind==='farm'?'#71915b':'#c58359');px(a+ww-19,b+21,2,3,'#e9d79e')}
  function drawWell(){let x=19*T,y=12*T;px(x+1,y+12,15,3,'#537451');px(x+3,y+6,10,7,'#ab8b62');px(x+4,y+7,8,5,'#719f9a');px(x+2,y+5,12,2,'#ded0ad');px(x+4,y+4,1,2,'#8d704e');px(x+11,y+4,1,2,'#8d704e');px(x+4,y+3,8,1,'#8d704e');px(x+6,y+2,4,1,'#b9895c');px(x+6,y+8,4,1,'#a3c6b1')}
  function drawBridge(){let x=3*T,y=16*T;px(x-1,y+2,5*T+2,13,'#916d4d');for(let i=0;i<5;i++){px(x+i*T,y+3,14,9,i%2?'#caa779':'#d3b58a');px(x+i*T+2,y+4,1,7,'#a8855c');px(x+i*T+10,y+4,1,7,'#e0c79c')}px(x,y+1,5*T,2,'#e1c79a');px(x,y+12,5*T,2,'#9a7652')}
  function drawReeds(tx,ty){let x=tx*T,y=ty*T;for(let i=0;i<4;i++){let dx=2+i*3;px(x+dx,y+8,1,6,'#547f54');px(x+dx-2,y+7,2,1,'#719e61');px(x+dx+1,y+5+(i%2)*2,1,3,'#8cac60')}}
  const trees=[[1,2],[3,2],[8,2],[12,2],[15,1],[21,2],[25,1],[28,2],[38,2],[2,5],[8,4],[1,9],[2,13],[1,20],[2,23],[9,23],[13,23],[16,22],[22,23],[25,23],[34,23],[38,22],[38,18],[37,11],[39,8],[27,9],[29,10],[8,8],[25,5],[27,4],[30,2],[38,3],[34,10],[35,11]];
  const bushes=[[8,17,true],[9,18,false],[24,8,false],[26,19,false],[33,19,true],[13,18,false],[14,17,false],[7,12,false],[24,5,false],[11,20,true]];
  function drawWorld(){
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)drawTile(x,y);
    for(let y=2;y<23;y++)for(let x=1;x<39;x++)if(terrain(x,y)==='grass'&&!trees.some(p=>Math.abs(p[0]-x)<1&&Math.abs(p[1]-y)<1)&&seedRand(x,y,88)>.965)drawFlower(x*T+3+(seedRand(x,y,89)*5|0),y*T+5+(seedRand(x,y,90)*5|0),seedRand(x,y,91)*3|0);
    drawBridge();for(let x=31;x<=36;x++){drawReeds(x,3);drawReeds(x,8)}px(30*T+5,9*T+4,9,4,'#778b59');px(31*T+2,9*T+2,6,3,'#c7b58c');px(36*T+6,8*T+8,6,3,'#d3bd8f');px(33*T+6,6*T+6,3,2,'#81ba9e');px(34*T+9,6*T+7,2,2,'#b3cc77');px(34*T+10,6*T+6,1,2,'#b3cc77');
    trees.forEach(t=>drawTree(...t));bushes.forEach(b=>drawBush(...b));drawHouse(10,4,8,7,'village');for(let i=0;i<5;i++){px(9*T+i*4,10*T,3,2,'#a68761');drawFlower(9*T+i*4,10*T-2,i%3)}
    drawHouse(28,12,8,7,'farm');for(let x=27;x<=33;x++){px(x*T,19*T,16,2,'#a47b53');px(x*T+2,19*T-2,2,5,'#d7bd8c');px(x*T+12,19*T-2,2,5,'#d7bd8c')}px(27*T,19*T,16,2,'#6e8e5d');for(let x=28;x<=32;x++)if(seedRand(x,20,5)>.38)drawFlower(x*T+4,20*T+6,x%3);
    plotTiles.forEach(([x,y])=>{px(x*T,y*T,16,16,'#755640');px(x*T+1,y*T+1,14,14,'#987654');drawSoil(x*T,y*T,crops[keyOf(x,y)])});drawWell();for(const [x,y]of[[20,14],[21,14],[22,15],[23,15],[24,16]]){px(x*T+3,y*T+8,9,4,'#b9a37b');px(x*T+4,y*T+8,6,1,'#d3c19b')}px(27*T,19*T,2,16,'#936e4c');px(27*T+13,19*T,2,16,'#936e4c');px(27*T,19*T+2,15,2,'#c1a174');px(27*T,19*T+10,15,2,'#c1a174');
  }

  function drawPlayer(){
    const p=state.player,x=Math.round(p.x),y=Math.round(p.y),step=p.moving?Math.floor(state.walk/7)%2:0;
    px(x-6,y-3,12,3,'#466847');px(x-4,y-4,8,2,'#628759');
    // Boots and little alternating walk cycle.
    px(x-5,y-5,4,3,'#684936');px(x+1+(step?1:0),y-5,4,3,'#684936');
    px(x-5,y-9,4,5,'#738b56');px(x+1+(step?1:0),y-9,4,5,'#82965c');
    // Warm ochre satchel and cream shirt.
    px(x+4,y-15,3,7,'#b77a49');px(x+4,y-14,2,4,'#d59a5e');
    px(x-5,y-15,10,7,'#e9d5a9');px(x-6,y-14,2,5,'#e4c590');px(x+4,y-14,2,5,'#e4c590');
    px(x-5,y-18,10,5,'#e9bd91');px(x-5,y-19,9,2,'#6f4938');px(x-6,y-18,2,3,'#6f4938');px(x+4,y-18,2,3,'#6f4938');
    // Soft fringe and a little fern-green hair.
    px(x-5,y-20,10,3,'#76503c');px(x-4,y-21,8,2,'#835941');px(x-4,y-18,2,2,'#835941');px(x+1,y-19,2,2,'#835941');
    px(x-2,y-16,1,1,'#493e34');px(x+3,y-16,1,1,'#493e34');px(x,y-14,2,1,'#d88b73');
    px(x-2,y-9,4,1,'#faf0d8');
  }
  function drawMira(){
    const x=obj.npc.x,y=obj.npc.y;
    px(x-7,y-3,14,3,'#47704c');px(x-5,y-4,10,2,'#698d60');
    px(x-5,y-6,4,4,'#77513c');px(x+1,y-6,4,4,'#77513c');
    px(x-5,y-13,10,8,'#77956b');px(x-7,y-12,3,6,'#9aa96f');px(x+4,y-12,3,6,'#9aa96f');
    px(x-5,y-17,10,5,'#efc49b');px(x-6,y-17,2,4,'#7d523d');px(x+4,y-17,2,4,'#7d523d');
    px(x-6,y-20,12,3,'#b7795c');px(x-4,y-22,8,3,'#c48765');px(x-2,y-18,1,1,'#594238');px(x+3,y-18,1,1,'#594238');px(x,y-16,2,1,'#da8d73');
    px(x+5,y-9,4,4,'#d5ab65');px(x+6,y-9,2,2,'#8faa6d');
  }
  function drawWildling(){
    if(state.creature)return;
    const x=obj.creature.x,y=obj.creature.y,bob=Math.sin(state.walk/11)*1|0;
    px(x-10,y-3,20,3,'#527249');px(x-7,y-4,14,2,'#789264');
    // Round mossy body, russet feet and overlapping leaf ears.
    px(x-6,y-13+bob,12,9,'#71965e');px(x-8,y-11+bob,16,5,'#83a96b');px(x-5,y-15+bob,10,4,'#83a96a');
    px(x-8,y-12+bob,4,4,'#9bb777');px(x+4,y-12+bob,4,4,'#638b59');
    px(x-7,y-17+bob,5,6,'#67915b');px(x-9,y-20+bob,5,6,'#7da564');px(x-5,y-18+bob,2,3,'#b9cb78');
    px(x+3,y-17+bob,5,6,'#568251');px(x+5,y-21+bob,5,7,'#76a264');px(x+7,y-19+bob,2,3,'#b9cb78');
    px(x-3,y-10+bob,2,2,'#263f36');px(x+3,y-10+bob,2,2,'#263f36');px(x,y-7+bob,2,1,'#d49a7d');
    px(x-5,y-5,3,2,'#8b6546');px(x+2,y-5,3,2,'#8b6546');
    if(Math.floor(state.walk/26)%2===0){px(x+11,y-21,2,2,'#fff0ad');px(x+13,y-23,1,1,'#fff0ad');}
  }
  function drawMarker(x,y,char,color){px(x-5,y-30,10,9,'#fff5d5');px(x-4,y-29,8,7,color);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x-2,y-22);ctx.lineTo(x+2,y-22);ctx.lineTo(x,y-19);ctx.fill();ctx.fillStyle='#fff7da';ctx.font='bold 6px sans-serif';ctx.textAlign='center';ctx.fillText(char,x,y-24);}
  function drawWorldActors(){
    drawMira();drawWell();if(!state.met)drawMarker(obj.npc.x,obj.npc.y,'!','#b9814e');
    if(!state.creature){drawWildling();drawMarker(obj.creature.x,obj.creature.y,'✦','#729967');}
    const dewX=obj.dew.x,dewY=obj.dew.y;if(state.dew>0){px(dewX-3,dewY-4,6,7,'#d5e9cf');px(dewX-2,dewY-3,4,5,'#91c9b7');px(dewX-1,dewY-3,2,3,'#e4f3d8');if(Math.floor(state.walk/20)%2===0)px(dewX+4,dewY-8,1,1,'#fff3bd');}
    if(state.berries>0){px(obj.berry.x-2,obj.berry.y-5,4,4,'#bb5e55');px(obj.berry.x-5,obj.berry.y-3,3,3,'#d17960');}
    drawPlayer();
  }
  const blockers=[];
  trees.forEach(([x,y])=>blockers.push({x:x*T+8,y:y*T+10,r:7}));
  bushes.forEach(([x,y])=>blockers.push({x:x*T+8,y:y*T+9,r:6}));
  blockers.push({x:obj.well.x,y:obj.well.y+3,r:9});
  function isBlocked(x,y){
    if(x<10||y<13||x>630||y>393)return true;
    const tx=Math.floor(x/T),ty=Math.floor(y/T);
    // Water is impassable except for the little timber bridge.
    if((inRiver(tx,ty)||inPond(tx,ty))&&!(ty>=16&&ty<=18&&tx>=2&&tx<=7))return true;
    if(x>=10*T&&x<=18*T&&y>=4*T&&y<11*T+10)return true;
    if(x>=28*T&&x<=36*T&&y>=12*T&&y<19*T+8)return true;
    for(const b of blockers)if(Math.hypot(x-b.x,y-b.y)<b.r+4)return true;
    return false;
  }
  const keys=new Set();
  const directionForKey=k=>({ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'})[k];
  window.addEventListener('keydown',e=>{
    if(directionForKey(e.key)){keys.add(directionForKey(e.key));e.preventDefault();}
    if(e.key==='e'||e.key==='E'||e.key===' '){e.preventDefault();interact();}
  });
  window.addEventListener('keyup',e=>{const d=directionForKey(e.key);if(d)keys.delete(d)});
  window.addEventListener('blur',()=>keys.clear());
  document.querySelectorAll('.mobile-pad [data-dir]').forEach(button=>{
    const d=button.dataset.dir;
    button.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(d);button.setPointerCapture(e.pointerId)});
    const release=()=>keys.delete(d);button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
  });
  document.querySelector('[data-action="interact"]').addEventListener('pointerdown',e=>{e.preventDefault();interact()});

  function update(dt){
    const p=state.player;let dx=0,dy=0;
    if(keys.has('left'))dx--;if(keys.has('right'))dx++;if(keys.has('up'))dy--;if(keys.has('down'))dy++;
    if(dx&&dy){dx*=.7071;dy*=.7071;}
    p.moving=!!(dx||dy);if(p.moving){p.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');state.walk+=dt*16;let nx=p.x+dx*67*dt,ny=p.y+dy*67*dt;if(!isBlocked(nx,p.y))p.x=nx;if(!isBlocked(p.x,ny))p.y=ny;}
    if(state.toastTimer>0){state.toastTimer-=dt;if(state.toastTimer<=0)document.getElementById('toast').classList.remove('show');}
    const near=findTarget();const hint=document.getElementById('interactionHint');
    if(near){hint.classList.add('visible');hint.querySelector('span').textContent=near.label;}else hint.classList.remove('visible');
  }
  function findTarget(){
    const p=state.player,candidates=[];
    const add=(kind,label,x,y,range=30)=>{let d=Math.hypot(p.x-x,p.y-y);if(d<range)candidates.push({kind,label,x,y,d});};
    if(!state.met)add('npc','Talk to Mira',obj.npc.x,obj.npc.y,34);else add('npc','Chat with Mira',obj.npc.x,obj.npc.y,34);
    if(!state.creature)add('creature','Meet the wildling',obj.creature.x,obj.creature.y,34);
    if(state.dew>0)add('dew','Gather morning dew',obj.dew.x,obj.dew.y,27);
    if(state.berries>0)add('berry','Pick a wild berry',obj.berry.x,obj.berry.y,28);
    for(const [x,y]of plotTiles){let planted=crops[keyOf(x,y)],cx=x*T+8,cy=y*T+8;add('plot',planted?(planted.stage>=2?'Harvest turnip':planted.watered?'Check your turnip':'Water your turnip'):'Plant turnip seeds',cx,cy,21);}
    if(p.x>440&&p.y>294&&p.y<365)add('farm','Look over your garden',520,315,74);
    candidates.sort((a,b)=>a.d-b.d);return candidates[0]||null;
  }
  function interact(){
    let t=findTarget();if(!t){notify('The valley is full of little wonders. Take a look around.');return;}
    if(t.kind==='npc'){
      if(!state.met){state.met=true;state.friend=true;state.berries=Math.max(state.berries,2);complete('questMeet');complete('questFriend');document.getElementById('friendStatus').textContent='A new friend, and a berry for the road.';notify('Mira: “Welcome home! I’m so glad you found us.”');}
      else{state.friend=true;document.getElementById('friendStatus').textContent='Mira says the valley feels brighter already.';notify('Mira: “The old beds are good soil. Plant something lovely!”');}
    } else if(t.kind==='creature'){
      state.creature=true;complete('questFriend');state.berries=Math.max(0,state.berries-1);notify('A little Mossling chose you! Your first wildling joins the journal.');
    } else if(t.kind==='dew'){
      state.dew=0;notify('Morning dew gathered. It catches the light like a tiny star.');
    } else if(t.kind==='berry'){
      state.berries=Math.max(0,state.berries-1);notify('A ripe wildberry for your satchel. The birds saved you one.');
    } else if(t.kind==='plot'){
      const k=keyOf(...tileAt(t.x,t.y));let crop=crops[k];
      if(!crop){if(state.seeds<=0){notify('You’re out of seeds. Mira might have a few more.');return;}state.seeds--;crops[k]={stage:0,watered:false};state.planted[k]=crops[k];complete('questGarden');notify('A tiny seed tucked into the earth. Give it a drink!');}
      else if(crop.stage===0&&!crop.watered){crop.watered=true;crop.stage=1;notify('A gentle drink for your little turnip.');}
      else if(crop.stage===1){crop.stage=2;notify('A bright green sprout! A little more patience…');}
      else{delete crops[k];delete state.planted[k];state.seeds++;state.berries=Math.min(9,state.berries+1);notify('Turnip harvested! A little food for you, with a berry to share.');}
    } else if(t.kind==='farm')notify('Your little farm is just getting started. Plant a seed in one of the garden beds.');
    updateJournal();save();
  }
  function complete(id){const el=document.getElementById(id);if(el)el.classList.add('done');}
  function notify(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');state.toastTimer=3.8;}
  function updateJournal(){
    document.getElementById('seedCount').textContent=`× ${state.seeds}`;
    document.getElementById('berryCount').textContent=`× ${state.berries}`;
    document.getElementById('dewCount').textContent=`× ${state.dew}`;
    document.getElementById('bagCount').textContent=`${state.seeds+state.berries+state.dew} things`;
    if(state.met){complete('questMeet');complete('questFriend');document.getElementById('friendStatus').textContent='A new friend, and a berry for the road.'}
    if(state.creature)complete('questFriend');
    if(Object.keys(crops).length)complete('questGarden');
  }
  let saveTimer;
  function save(){try{localStorage.setItem('wildroot-save',JSON.stringify({player:{x:state.player.x,y:state.player.y},seeds:state.seeds,berries:state.berries,dew:state.dew,met:state.met,friend:state.friend,planted:state.planted,creature:state.creature}));document.getElementById('saveLabel').textContent='All progress saved';}catch{document.getElementById('saveLabel').textContent='Playing this visit';}}
  function render(){ctx.clearRect(0,0,W*T,H*T);drawWorld();drawWorldActors();}
  let last=performance.now();function frame(now){let dt=Math.min((now-last)/1000,.05);last=now;update(dt);render();requestAnimationFrame(frame)}
  document.getElementById('resetBtn').addEventListener('click',()=>{if(confirm('Begin a new adventure in Fernhollow? This clears your saved valley.')){localStorage.removeItem('wildroot-save');location.reload();}});
  updateJournal();save();requestAnimationFrame(frame);
})();
