(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', { alpha: false });
  const W = canvas.width, H = canvas.height, TS = 16;
  const MW = 56, MH = 42, WW = MW * TS, WH = MH * TS;
  const worldName = document.getElementById('worldName');
  const coordsLabel = document.getElementById('coords');
  const areaLabel = document.getElementById('areaName');

  const palette = {
    day: { grass:['#547e4c','#5a854d','#507849'], grassHi:'#78a35c', path:'#a98e62', pathHi:'#c2a576', water:'#477f91', waterHi:'#80b9b1', tree:'#285743', treeHi:'#498456', trunk:'#72503e', stone:'#879184', stoneDark:'#65766e', flower:'#f0d477', leaf:'#9dbb73', accent:'#e4c57c' },
    night: { grass:['#332f54','#383255','#302d4e'], grassHi:'#655982', path:'#625078', pathHi:'#86709b', water:'#283d69', waterHi:'#5274a0', tree:'#292f48', treeHi:'#53516f', trunk:'#53415f', stone:'#756c8a', stoneDark:'#514b6e', flower:'#d383ce', leaf:'#8977a7', accent:'#dda6dc' }
  };
  const keys = new Set();
  const player = { x: 27.5*TS, y: 22*TS, r: 5, face:'down', hearts:5, maxHearts:5, invuln:0, knockX:0, knockY:0, slash:0, spin:0, charge:0, charging:false, slashCooldown:0, dashState:'ready', dashTimer:0, dashDir:{x:0,y:1}, dashCooldown:0, dashBounces:0 };
  let world = 0, swap = null, warning = 0, message = 0, shake = 0, elapsed = 0, last = performance.now();
  let musicOn = false, audioCtx = null, musicTimer = null, musicStep = 0;
  const enemies = [
    {x:23*TS,y:19*TS,hp:3,maxHp:3,kind:'moss',phase:0,hit:0,knock:0},
    {x:33*TS,y:24*TS,hp:3,maxHp:3,kind:'moss',phase:2,hit:0,knock:0},
    {x:40*TS,y:17*TS,hp:4,maxHp:4,kind:'wisp',phase:4,hit:0,knock:0}
  ];
  const deco = [];
  let seed = 924761;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const grid = Array.from({length:MH},()=>Array(MW).fill(0)); // 0 grass, 1 path, 2 water, 3 tree, 4 stone
  const within=(x,y)=>x>=0&&y>=0&&x<MW&&y<MH;
  // Shared landmarks keep both realities aligned; each realm changes which passages are passable.
  for(let y=0;y<MH;y++) for(let x=0;x<MW;x++) {
    if(x===0||y===0||x===MW-1||y===MH-1) grid[y][x]=3;
    if(x>4&&x<12&&y>5&&y<11) grid[y][x]=2;
    if(x>42&&x<50&&y>29&&y<35) grid[y][x]=2;
  }
  // Meandering old trail through the test glen.
  for(let x=7;x<50;x++) { const y=Math.round(23+4*Math.sin(x*.17)); for(let dy=-1;dy<=1;dy++) if(within(x,y+dy))grid[y+dy][x]=1; }
  for(let y=5;y<37;y++) {const x=Math.round(29+3*Math.sin(y*.2)); for(let dx=-1;dx<=1;dx++)if(within(x+dx,y))grid[y][x+dx]=1;}
  // Fixed obstructions that trade places when the realm changes.
  const dayBoulders=[[18,15],[19,15],[18,16],[38,27],[39,27],[39,28],[12,29],[13,29],[13,30]];
  const nightBoulders=[[21,19],[22,19],[21,20],[35,22],[36,22],[36,23],[16,25],[17,25],[17,26]];
  for(const [x,y] of [...dayBoulders,...nightBoulders]) if(within(x,y)&&grid[y][x]!==2)grid[y][x]=4;
  // Groves and ruins are decorations; bespoke clearings retain readable walkways.
  for(let y=3;y<MH-3;y++)for(let x=3;x<MW-3;x++){
    const nearTrail=grid[y][x]===1;
    const clearing=Math.hypot(x-27.5,y-22)<7;
    if(!nearTrail&&!clearing&&grid[y][x]===0&&rand()<.115)grid[y][x]=3;
    if(grid[y][x]===0&&rand()<.045)deco.push({x,y,type:rand()<.72?'flower':'tuft',variant:Math.floor(rand()*3)});
  }
  const blocked=(wx,px,py)=>{
    const tx=Math.floor(px/TS),ty=Math.floor(py/TS);
    if(!within(tx,ty))return true;
    const t=grid[ty][tx];
    if(t===2||t===3)return true;
    if(t===4){const list=wx===0?dayBoulders:nightBoulders;return list.some(p=>p[0]===tx&&p[1]===ty);}
    return false;
  };
  const circleBlocked=(wx,x,y,r)=>blocked(wx,x-r,y-r)||blocked(wx,x+r,y-r)||blocked(wx,x-r,y+r)||blocked(wx,x+r,y+r);
  const moveEntity=(e,dx,dy,r,wx)=>{
    let moved=false;
    if(dx&&!circleBlocked(wx,e.x+dx,e.y,r)){e.x+=dx;moved=true;}
    if(dy&&!circleBlocked(wx,e.x,e.y+dy,r)){e.y+=dy;moved=true;}
    return moved;
  };
  function roundRect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
  function tileAt(tx,ty){return within(tx,ty)?grid[ty][tx]:3;}
  function drawTile(tx,ty,sx,sy,theme){
    const p=palette[theme], raw=tileAt(tx,ty), t=raw===4&&((world===0&&dayBoulders.some(q=>q[0]===tx&&q[1]===ty))||(world===1&&nightBoulders.some(q=>q[0]===tx&&q[1]===ty)))?4:(raw===4?0:raw), variation=(tx*13+ty*7)%3;
    ctx.fillStyle=t===1?p.path:p.grass[variation];ctx.fillRect(sx,sy,TS,TS);
    if(t===1){ctx.fillStyle=p.pathHi; if((tx+ty)%3===0){ctx.fillRect(sx+3,sy+5,3,1);ctx.fillRect(sx+10,sy+11,2,1);}}
    else if(t===2){ctx.fillStyle=p.waterHi; const ripple=(Math.floor(elapsed*3)+tx+ty)%7;ctx.fillRect(sx+3+ripple%5,sy+5,5,1);ctx.fillRect(sx+8,sy+12,4,1);}
    else if(t===3){ctx.fillStyle=p.trunk;ctx.fillRect(sx+6,sy+7,5,8);ctx.fillStyle=p.tree;ctx.fillRect(sx+2,sy+1,12,8);ctx.fillRect(sx+1,sy+4,14,6);ctx.fillStyle=p.treeHi;ctx.fillRect(sx+3,sy+2,5,3);ctx.fillRect(sx+10,sy+4,3,3);ctx.fillStyle='#13262055';ctx.fillRect(sx+2,sy+12,12,2);}
    else if(t===4){ctx.fillStyle=p.stoneDark;ctx.fillRect(sx+3,sy+7,10,7);ctx.fillStyle=p.stone;ctx.fillRect(sx+4,sy+5,8,7);ctx.fillRect(sx+6,sy+3,5,3);ctx.fillStyle=p.grassHi;ctx.fillRect(sx+2,sy+12,2,1);}
    else if((tx*7+ty*3)%11===0){ctx.fillStyle='#d5da9b30';ctx.fillRect(sx+3,sy+3,1,1);ctx.fillRect(sx+12,sy+10,1,1);}
  }
  function drawDecoration(d,cx,cy,theme){const p=palette[theme],x=d.x*TS-cx,y=d.y*TS-cy;if(d.type==='flower'){ctx.fillStyle=p.leaf;ctx.fillRect(x+6,y+9,1,4);ctx.fillStyle=p.flower;ctx.fillRect(x+5+(d.variant%2),y+7,2,2);ctx.fillRect(x+7,y+6,2,2);ctx.fillStyle='#fff4c4';ctx.fillRect(x+7,y+7,1,1);}else{ctx.fillStyle=p.grassHi;ctx.fillRect(x+4,y+11,1,3);ctx.fillRect(x+6,y+9,1,5);ctx.fillRect(x+8,y+12,1,2);}}
  function drawHero(x,y,face,frame,ghost=false){
    const step=frame?1:0; if(ghost)ctx.globalAlpha=.35;
    // shadow
    ctx.fillStyle='#10171966';ctx.fillRect(x-6,y+5,12,3);
    // hood/hair silhouette
    ctx.fillStyle='#342d38';ctx.fillRect(x-5,y-8,10,9);ctx.fillRect(x-6,y-5,12,6);
    ctx.fillStyle='#d49f6e';ctx.fillRect(x-4,y-6,8,7);ctx.fillStyle='#302c35';
    if(face==='down'){ctx.fillRect(x-5,y-8,10,3);ctx.fillRect(x-1,y-1,2,1);}
    else if(face==='up'){ctx.fillRect(x-5,y-8,10,8);ctx.fillStyle='#f0c77e';ctx.fillRect(x-2,y-3,4,2);}
    else {ctx.fillRect(x-5,y-8,10,3);ctx.fillStyle='#f0c77e';ctx.fillRect(x+(face==='left'?-4:2),y-3,2,2);}
    // tunic and belt
    ctx.fillStyle='#335c56';ctx.fillRect(x-5,y+1,10,6);ctx.fillRect(x-6,y+3,12,3);ctx.fillStyle='#79a47a';ctx.fillRect(x-3,y+1,6,4);ctx.fillStyle='#e2c47b';ctx.fillRect(x-2,y+5,4,1);
    ctx.fillStyle='#55423f';ctx.fillRect(x-4,y+7,3,3+step);ctx.fillRect(x+1,y+7,3,3-step);
    if(face==='left'||face==='right'){ctx.fillStyle='#d49f6e';ctx.fillRect(x+(face==='left'?-7:5),y+2,2,3);}
    if(player.slash>0){if(player.spin>0){ctx.save();ctx.translate(x,y+1);ctx.rotate(elapsed*24);ctx.strokeStyle='#fff0ac';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,15,.15,4.35);ctx.stroke();ctx.strokeStyle='#f0d58b';ctx.beginPath();ctx.arc(0,0,11,3.55,5.75);ctx.stroke();ctx.fillStyle='#fff6d5';ctx.fillRect(13,-2,3,3);ctx.fillRect(-14,4,2,2);ctx.restore();}else{const t=player.slash;ctx.strokeStyle=t>.32?'#fff0ac':'#f0d58b';ctx.lineWidth=2;ctx.beginPath();let a=face==='right'?-1.05:face==='left'?2.1:face==='up'?3.55:.4;ctx.arc(x,y+1,13,a,a+2.25);ctx.stroke();ctx.fillStyle='#fff6d5';ctx.fillRect(x+(face==='left'?-16:face==='right'?13:-1),y+(face==='up'?-15:face==='down'?12:-1),3,3);}}
    ctx.globalAlpha=1;
  }
  function drawEnemy(e,cx,cy,theme){const x=Math.round(e.x-cx),y=Math.round(e.y-cy),p=palette[theme],bob=Math.sin(elapsed*5+e.phase)*1.3;if(e.hp<=0)return;ctx.fillStyle='#131b2166';ctx.fillRect(x-7,y+5,14,3);if(e.kind==='wisp'){ctx.fillStyle=theme==='day'?'#f0d879':'#d896e2';ctx.fillRect(x-3,y-7+bob,6,11);ctx.fillRect(x-6,y-3+bob,12,5);ctx.fillStyle='#fff4c0';ctx.fillRect(x-2,y-4+bob,2,2);ctx.fillRect(x+2,y-4+bob,2,2);ctx.fillStyle=p.accent;ctx.fillRect(x-2,y+5+bob,4,2);}else{ctx.fillStyle='#263a2e';ctx.fillRect(x-6,y-5,12,10);ctx.fillStyle=theme==='day'?'#73925e':'#8c6ba0';ctx.fillRect(x-5,y-6,10,9);ctx.fillStyle='#c9d88a';ctx.fillRect(x-3,y-2,2,2);ctx.fillRect(x+2,y-2,2,2);ctx.fillStyle='#5e704c';ctx.fillRect(x-7,y+2,3,4);ctx.fillRect(x+4,y+2,3,4);}
    if(e.hit>0){ctx.globalAlpha=.6;ctx.fillStyle='#fff';ctx.fillRect(x-7,y-7,14,14);ctx.globalAlpha=1;}
    if(e.hp<e.maxHp){ctx.fillStyle='#18221f';ctx.fillRect(x-7,y-12,14,2);ctx.fillStyle='#e78270';ctx.fillRect(x-6,y-11,Math.max(1,12*e.hp/e.maxHp),1);}
  }
  function drawHUD(){
    ctx.fillStyle='#10211dbb';ctx.fillRect(8,8,105,24);ctx.fillStyle='#e9e2c7';ctx.font='8px monospace';ctx.fillText('VITALITY',14,17);
    for(let i=0;i<player.maxHearts;i++){const x=15+i*17,y=23;ctx.fillStyle=i<player.hearts?'#e6756e':'#58645f';ctx.fillRect(x+2,y,3,2);ctx.fillRect(x+7,y,3,2);ctx.fillRect(x+1,y+2,10,3);ctx.fillRect(x+3,y+5,6,2);ctx.fillRect(x+5,y+7,2,2);}
    const title=world===0?'SUNLIT REALM':'GLOAM REALM';ctx.fillStyle=world===0?'#142a20cc':'#211c36d9';ctx.fillRect(W-127,8,119,23);ctx.fillStyle=world===0?'#c5e0ae':'#d7b8e4';ctx.font='8px monospace';ctx.fillText('✦ '+title,W-119,22);
    if(player.charging){const n=Math.min(1,player.charge/.68);ctx.fillStyle='#17211f';ctx.fillRect(W/2-34,H-19,68,6);ctx.fillStyle=n>.8?'#fff0a0':'#e5bf74';ctx.fillRect(W/2-32,H-17,64*n,2);ctx.fillStyle='#f2e3b5';ctx.font='7px monospace';ctx.textAlign='center';ctx.fillText(n>.8?'RELEASE!':'CHARGING',W/2,H-23);ctx.textAlign='left';}
    if(message>0){ctx.globalAlpha=Math.min(1,message*2);roundRect(W/2-92,43,184,22,4,'#1b2432e8');ctx.fillStyle='#f3d9a1';ctx.font='8px monospace';ctx.textAlign='center';ctx.fillText('THE OTHER SIDE IS BLOCKED',W/2,57);ctx.textAlign='left';ctx.globalAlpha=1;}
    if(elapsed<12){ctx.fillStyle='#17231fbc';ctx.fillRect(W/2-105,H-37,210,22);ctx.fillStyle='#e0e9d8';ctx.font='8px monospace';ctx.textAlign='center';ctx.fillText('J SWORD   ·   HOLD TO CHARGE     E SHIFT',W/2,H-23);ctx.textAlign='left';}
  }
  function drawDashEffects(x,y){if(player.dashState==='windup'){ctx.globalAlpha=.6;ctx.strokeStyle='#f3d28b';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,10+Math.sin(elapsed*60)*2,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}if(player.dashState==='burst'){ctx.fillStyle=world===0?'#f7d789':'#dab0ef';for(let i=0;i<4;i++){const bx=x-player.dashDir.x*i*5-player.dashDir.y*3,by=y-player.dashDir.y*i*5+player.dashDir.x*3;ctx.fillRect(Math.round(bx),Math.round(by),2,2);}}}
  function render(){
    const maxX=Math.max(0,WW-W),maxY=Math.max(0,WH-H);const cx=Math.round(Math.max(0,Math.min(maxX,player.x-W/2))),cy=Math.round(Math.max(0,Math.min(maxY,player.y-H/2)));
    const theme=world===0?'day':'night';ctx.fillStyle=palette[theme].grass[0];ctx.fillRect(0,0,W,H);
    for(let ty=Math.floor(cy/TS);ty<=Math.ceil((cy+H)/TS);ty++)for(let tx=Math.floor(cx/TS);tx<=Math.ceil((cx+W)/TS);tx++)drawTile(tx,ty,tx*TS-cx,ty*TS-cy,theme);
    for(const d of deco)if(d.x*TS>cx-TS&&d.x*TS<cx+W+TS&&d.y*TS>cy-TS&&d.y*TS<cy+H+TS)drawDecoration(d,cx,cy,theme);
    // Cracked standing stones mark the mirrored waypoints.
    const runeX=27*TS-cx,runeY=21*TS-cy;ctx.fillStyle=world===0?'#d8c88b':'#bd8ecd';ctx.fillRect(runeX-3,runeY-10,6,12);ctx.fillRect(runeX-6,runeY-5,12,3);ctx.fillStyle='#fff0b0';ctx.fillRect(runeX-1,runeY-7,2,7);
    const order=enemies.filter(e=>e.hp>0).slice().sort((a,b)=>a.y-b.y);for(const e of order)drawEnemy(e,cx,cy,theme);
    const px=Math.round(player.x-cx),py=Math.round(player.y-cy);drawDashEffects(px,py);drawHero(px,py,player.face,Math.floor(elapsed*9)%2);
    drawHUD();
    if(swap){const p=Math.min(1,(performance.now()-swap.start)/swap.duration);ctx.fillStyle=`rgba(${world===0?'14,24,20':'20,16,34'},${Math.sin(p*Math.PI)*.52})`;ctx.fillRect(0,0,W,H);if(p>=1)swap=null;}
    if(warning>0){ctx.globalAlpha=Math.min(.35,warning*1.6);ctx.fillStyle='#ff5968';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}
    if(shake>0){shake*=.8;}
    worldName.textContent=world===0?'SUNLIT REALM':'GLOAM REALM';worldName.style.color=world===0?'#c6e0bd':'#d5b9e8';areaLabel.textContent='THE HOLLOW GLEN';coordsLabel.textContent=`X ${String(Math.floor(player.x/TS)).padStart(2,'0')} · Y ${String(Math.floor(player.y/TS)).padStart(2,'0')}`;
  }
  function updateFacing(){const up=keys.has('ArrowUp')||keys.has('KeyW'),down=keys.has('ArrowDown')||keys.has('KeyS'),left=keys.has('ArrowLeft')||keys.has('KeyA'),right=keys.has('ArrowRight')||keys.has('KeyD');if(up||down||left||right){if((left||right)&&(up||down)){if(left)player.face='left';else if(right)player.face='right';}else if(left)player.face='left';else if(right)player.face='right';else if(up)player.face='up';else player.face='down';}return{x:(right?1:0)-(left?1:0),y:(down?1:0)-(up?1:0)};}
  function beginDash(){if(player.dashState!=='ready'||player.dashCooldown>0)return;const d=updateFacing();player.dashDir=d.x||d.y?d:(player.face==='left'?{x:-1,y:0}:player.face==='right'?{x:1,y:0}:player.face==='up'?{x:0,y:-1}:{x:0,y:1});const len=Math.hypot(player.dashDir.x,player.dashDir.y)||1;player.dashDir.x/=len;player.dashDir.y/=len;player.dashState='windup';player.dashTimer=.12;player.dashBounces=0;}
  function startCharge(){if(player.slashCooldown<=0&&!player.charging){player.charging=true;player.charge=0;}}
  function fireSlash(charged){player.charging=false;player.slash=charged?.48:.23;player.spin=charged?player.slash:0;player.slashCooldown=charged?.46:.28;const facing={right:[1,0],left:[-1,0],up:[0,-1],down:[0,1]}[player.face];for(const e of enemies){if(e.hp<=0)continue;const dx=e.x-player.x,dy=e.y-player.y,dist=Math.hypot(dx,dy);const dot=(dx*facing[0]+dy*facing[1])/(dist||1);if(charged?dist<35:dist<27&&dot>.12){e.hp--;e.hit=.14;e.knock=.19;const strength=charged?152:105;e.kx=dx/(dist||1)*strength;e.ky=dy/(dist||1)*strength;shake=charged?4:2;}}}
  function attemptWorldSwap(){if(swap)return;const next=1-world;if(circleBlocked(next,player.x,player.y,player.r)){warning=.42;message=1.35;return;}world=next;swap={start:performance.now(),duration:280};}
  function updateEnemies(dt){for(const e of enemies){if(e.hp<=0)continue;e.hit=Math.max(0,e.hit-dt);if(e.knock>0){e.knock-=dt;moveEntity(e,(e.kx||0)*dt,(e.ky||0)*dt,5,world);e.kx*=Math.max(0,1-dt*7);e.ky*=Math.max(0,1-dt*7);continue;}e.phase+=dt;const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy);if(d>18&&d<155){const sp=e.kind==='wisp'?22:18;moveEntity(e,dx/d*sp*dt,dy/d*sp*dt,5,world);}if(d<12&&player.invuln<=0){player.hearts--;player.invuln=.9;const n=d||1;player.knockX=dx/n*112;player.knockY=dy/n*112;shake=5;if(player.hearts<=0){player.hearts=player.maxHearts;player.x=27.5*TS;player.y=22*TS;for(const foe of enemies){foe.hp=foe.maxHp;foe.x=foe.kind==='wisp'?40*TS:(foe.phase<3?23*TS:33*TS);foe.y=foe.kind==='wisp'?17*TS:(foe.phase<3?19*TS:24*TS);}}}}}
  function update(dt){elapsed+=dt;warning=Math.max(0,warning-dt);message=Math.max(0,message-dt);player.invuln=Math.max(0,player.invuln-dt);player.slash=Math.max(0,player.slash-dt);player.spin=player.spin>0?Math.max(0,Math.min(player.spin,player.slash)):0;player.slashCooldown=Math.max(0,player.slashCooldown-dt);player.dashCooldown=Math.max(0,player.dashCooldown-dt);
    if(player.charging)player.charge+=dt;
    const dir=updateFacing();
    if(player.dashState==='windup'){player.dashTimer-=dt;if(player.dashTimer<=0){player.dashState='burst';player.dashTimer=.23;}}
    else if(player.dashState==='burst'){player.dashTimer-=dt;const speed=205*dt,dx=player.dashDir.x*speed,dy=player.dashDir.y*speed;const canX=!circleBlocked(world,player.x+dx,player.y,player.r),canY=!circleBlocked(world,player.x,player.y+dy,player.r);if(canX)player.x+=dx;if(canY)player.y+=dy;if(!canX||!canY){player.dashBounces++;player.dashDir.x=canX?player.dashDir.x:-player.dashDir.x;player.dashDir.y=canY?player.dashDir.y:-player.dashDir.y;player.x+=player.dashDir.x*2;player.y+=player.dashDir.y*2;player.dashTimer=Math.min(player.dashTimer,.08);shake=3;}if(player.dashTimer<=0){player.dashState='ready';player.dashCooldown=.5;}}
    else if(player.dashState==='ready'&&player.knockX===0&&player.knockY===0){const n=Math.hypot(dir.x,dir.y)||1;if(dir.x||dir.y)moveEntity(player,dir.x/n*77*dt,dir.y/n*77*dt,player.r,world);}
    if(player.knockX||player.knockY){moveEntity(player,player.knockX*dt,player.knockY*dt,player.r,world);const damp=Math.max(0,1-dt*8);player.knockX*=damp;player.knockY*=damp;if(Math.abs(player.knockX)<2)player.knockX=0;if(Math.abs(player.knockY)<2)player.knockY=0;}
    updateEnemies(dt);
  }
  function playTone(freq,duration,volume=.018,type='sine'){if(!audioCtx)return;const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(volume,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+duration);osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration);}
  function startMusic(){if(musicOn)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx=new AC();audioCtx.resume();musicOn=true;document.getElementById('soundBtn').innerHTML='♫ <span> MUSIC ON</span>';const notes=[392,494,587,494,330,392,494,392,294,370,440,370,330,392,494,587];musicStep=0;musicTimer=window.setInterval(()=>{if(!musicOn)return;const f=notes[musicStep++%notes.length];playTone(f,.34,.012,'triangle');if(musicStep%4===0)playTone(f/2,.45,.009,'sine');},310);}
  function stopMusic(){musicOn=false;if(musicTimer)clearInterval(musicTimer);if(audioCtx){audioCtx.close();audioCtx=null;}document.getElementById('soundBtn').innerHTML='♫ <span> MUSIC</span>';}
  document.getElementById('soundBtn').addEventListener('click',()=>musicOn?stopMusic():startMusic());
  function keyDown(e){const code=e.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(code))e.preventDefault();if(keys.has(code))return;keys.add(code);if(code==='KeyJ'||code==='Space')startCharge();if(code==='KeyE'||code==='KeyQ')attemptWorldSwap();if(code==='KeyK'||code==='ShiftLeft'||code==='ShiftRight')beginDash();if(!musicOn&&(code==='KeyJ'||code==='Space'||code==='KeyE'))startMusic();}
  function keyUp(e){const code=e.code;keys.delete(code);if(code==='KeyJ'||code==='Space'){if(player.charging)fireSlash(player.charge>=.43);}}
  window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);window.addEventListener('blur',()=>{keys.clear();if(player.charging)fireSlash(false);});
  document.querySelectorAll('.mobile-controls [data-key]').forEach(btn=>{const code=btn.dataset.key;btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);keyDown({code,preventDefault(){}});});const release=e=>{e.preventDefault();keyUp({code});};btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);});
  function loop(now){const dt=Math.min(.04,(now-last)/1000);last=now;update(dt);render();requestAnimationFrame(loop);}
  requestAnimationFrame(loop);
})();
