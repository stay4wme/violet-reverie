'use strict';
const W=1200,H=800,CW=6,CH=10,TAU=Math.PI*2,art=document.querySelector('#art'),ctx=art.getContext('2d',{alpha:false});
const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const plants=make(W,H),p=plants.getContext('2d');
const reflected=make(W,175),ref=reflected.getContext('2d'),background=make(W,H),bg=background.getContext('2d');
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=x=>(x=clamp(x,0,1),x*x*(3-2*x));
const words=['lily()tiger{}bloom[]','leaf()vine{}stem[]'];

const sprites=[],petals=[],bursts=[];
let data,stone,garden,leafSheet,ready=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,t=paused?8:0,last=performance.now();
let pointer={x:600,y:400,active:false,force:0},px=600,py=400,wind=0,stageScale=1;
function image(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})}
function position(e){const r=art.getBoundingClientRect(),f=Math.min(r.width/W,r.height/H);return [(e.clientX-r.x-(r.width-W*f)/2)/f,(e.clientY-r.y-(r.height-H*f)/2)/f]}
function pointerMove(e){[pointer.x,pointer.y]=position(e);pointer.active=pointer.x>=0&&pointer.x<=W&&pointer.y>=0&&pointer.y<=H;pointer.force=pointer.active?1:0}
art.addEventListener('pointermove',pointerMove);
art.addEventListener('pointerleave',()=>{pointer.active=false;pointer.force=0});
art.addEventListener('pointerdown',e=>{
  pointerMove(e);if(!ready||!pointer.active)return;
  wind=1.4;if(paused)toggle(false);
  for(let i=0;i<32;i++){
    const a=Math.random()*TAU,r=30+Math.random()*115;
    bursts.push({x:pointer.x,y:pointer.y,dx:Math.cos(a)*r,dy:Math.sin(a)*r-35,angle:Math.random()*TAU,spin:(Math.random()-.5)*5,age:0,life:1.5+Math.random()*2,size:6+Math.random()*9,sprite:i%4});
  }
  if(bursts.length>150)bursts.splice(0,bursts.length-150);
});
function toggle(next){paused=next??!paused;$('pause').setAttribute('aria-pressed',String(paused));$('pause').setAttribute('aria-label',paused?'Resume animation':'Pause animation');$('pause').title=paused?'Resume (Space)':'Pause (Space)';$('pause').innerHTML=paused?'<svg viewBox="0 0 24 24"><path d="m9 5 11 7-11 7Z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>';}
function replay(){t=0;bursts.length=0;toggle(false)}
$('replay').addEventListener('click',replay);$('pause').addEventListener('click',()=>toggle());
if(!document.documentElement.requestFullscreen)$('full').hidden=true;
$('full').addEventListener('click',async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{}});
document.addEventListener('keydown',e=>{if(e.target.tagName==='BUTTON')return;if(e.code==='Space'){e.preventDefault();toggle()}else if(e.key.toLowerCase()==='r')replay()});
if(matchMedia('(pointer:coarse)').matches)$('hint').innerHTML='Touch to stir the lilies.<br>Tap to scatter petals.';
function move(x,y){
  const f=clamp(Math.hypot(x-875,y-423)/600,0,1.3),k=x*.012;
  let dx=f*(12*Math.sin(t*1.08+k)+6*Math.sin(t*1.9-k)),dy=f*(5*Math.sin(t*1.25+k)+3*Math.cos(t*2.1-k));
  const dist=Math.hypot(x-px,y-py),push=Math.exp(-dist*dist/70000)*pointer.force*28*f;
  dx+=(x-px)/(dist+25)*push+wind*f*10;
  dy+=(y-py)/(dist+25)*push*.5;
  return [x+dx,y+dy];
}
function line(c,arr){c.beginPath();arr.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))}
function flower(index,opening){
  const [x,y,size]=data.flowers[index],q=move(x,y),angle=.055*Math.sin(t*1.4+index*.8)+wind*.028;
  const s=size*(.48+.52*opening)*(1+.017*Math.sin(t*1.8+index)),f=opening*7,lo=Math.floor(f),hi=Math.min(7,lo+1),u=f-lo;
  p.save();p.translate(...q);p.rotate(angle);p.scale(s,s);
  p.globalAlpha=1-u;p.drawImage(sprites[index],lo*244,0,244,244,-122,-122,244,244);
  if(u>.005){p.globalAlpha=u;p.drawImage(sprites[index],hi*244,0,244,244,-122,-122,244,244)}
  p.restore();
}
function leaf(item){
  const [[x,y],angle,len,width,shade]=item,q=move(x,y),a=angle+.13*Math.sin(t*1.5+x*.018)+wind*.07,l=len*ease((t-.7)/1.6);
  const i=Math.min(2,Math.floor(shade*3));
  p.save();p.translate(...q);p.rotate(a);p.drawImage(leafSheet,i*102,0,102,60,0,-width*1.15,l,width*2.3);p.restore();
}
function ascii(){
  ctx.globalCompositeOperation='lighter';ctx.drawImage(plants,0,0);ctx.globalCompositeOperation='source-over';
}
function drawPetal(im,x,y,s,a,opacity){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha=opacity;ctx.drawImage(im,-s/2,-s/2,s,s);ctx.restore()}
function draw(dt){
  px+=(pointer.x-px)*.10;py+=(pointer.y-py)*.10;
  if(!pointer.active)pointer.force*=.9;wind*=Math.pow(.25,dt);
  ctx.drawImage(background,0,0);
  p.clearRect(0,0,W,H);
  const grown=ease(t/2.2);
  for(const [path,width] of data.branches){
    const arr=path.slice(0,Math.max(2,Math.floor(path.length*grown))).map(([x,y])=>move(x,y));
    line(p,arr);p.lineWidth=width;p.strokeStyle='#2e5148';p.lineCap='round';p.stroke();if(width>2){p.lineWidth=1;p.strokeStyle='#657f70';p.stroke()}
  }
  if(t>.7)for(const item of data.leaves)leaf(item);
  const order=[1,3,0,2,5,4];
  for(const i of order){const opening=ease((t-.85-i*.19)/3.1);if(opening>0)flower(i,opening)}
  ascii();
  ref.clearRect(0,0,W,175);ref.drawImage(art,0,525,W,175,0,0,W,175);
  ctx.save();ctx.beginPath();ctx.rect(0,700,W,100);ctx.clip();
  for(let j=0;j<100;j+=2){ctx.globalAlpha=.23*(1-j/100);let dx=4*Math.sin(j*.18+t*2)+2*Math.sin(j*.38-t);ctx.drawImage(reflected,0,175-(j+2)*1.75,W,3.5,dx,700+j,W,2)}
  ctx.restore();
  for(let k=0;k<13;k++){let y=708+k*6,x=840+Math.sin(t*.85+k*.72)*(65+k*4),len=34+k*5;ctx.strokeStyle='rgba(120,84,148,'+(.045+.035*Math.sin(t*1.6+k*.35))+')';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-len,y);ctx.lineTo(x+len,y);ctx.stroke()}
  for(const [x,y,v,phase] of data.dust){
    const xx=(x+30*Math.sin(t*.4+phase)+W)%W,yy=((y-t*(5+10*v))%700+700)%700,lum=(.18+.48*v)*(.45+.55*Math.sin(t*.8+phase)**2);
    ctx.fillStyle='rgba(218,163,234,'+lum+')';ctx.beginPath();ctx.arc(xx,yy,v>.94?1.6:.75,0,TAU);ctx.fill();
  }
  if(t>3.5)for(let i=0;i<12;i++){
    const [x,y]=data.flowers[i%6],v=(i*.123+(t-3.5)*(.055+i*.003))%1,a=i*1.92,xx=x+v*(75*Math.sin(a)+58*Math.sin(t*.7+a)),yy=y+v*(390+30*Math.sin(a));
    if(yy<700)drawPetal(petals[i%4],xx,yy,8+4*Math.abs(Math.sin(t*2.3+a)),v*TAU+a,Math.min(1,v*9,(1-v)*9)*.75)
  }
  for(let i=bursts.length-1;i>=0;i--){const b=bursts[i];if(!paused){b.age+=dt;b.x+=b.dx*dt;b.y+=b.dy*dt;b.dy+=42*dt;b.dx*=Math.pow(.83,dt);b.angle+=b.spin*dt}if(b.age>b.life){bursts.splice(i,1);continue}drawPetal(petals[b.sprite],b.x,b.y,b.size,b.angle,Math.min(1,(b.life-b.age)*2)*.88)}
}
function tick(now){if(now-last<25){requestAnimationFrame(tick);return}const dt=Math.min(.15,(now-last)/1000);last=now;if(!paused){t+=dt;draw(dt)}requestAnimationFrame(tick)}
async function start(){
  try{
    const [d,b,s,...imgs]=await Promise.all([fetch('assets/scene.json').then(r=>{if(!r.ok)throw Error('Scene');return r.json()}),image('assets/garden.png'),image('assets/stone.png'),...Array.from({length:6},(_,i)=>image('assets/lily-'+i+'.png')),...Array.from({length:4},(_,i)=>image('assets/petal-'+i+'.png')),image('assets/leaves.png')]);
    data=d;garden=b;stone=s;sprites.push(...imgs.slice(0,6));petals.push(...imgs.slice(6,10));leafSheet=imgs[10];bg.drawImage(garden,0,0);bg.globalCompositeOperation='lighter';bg.drawImage(stone,0,0);bg.globalCompositeOperation='source-over';
    ready=true;draw(0);$('loading').classList.add('ready');toggle(paused);last=performance.now();requestAnimationFrame(tick)
  }catch(e){$('loading').textContent='The garden could not load. Refresh to try again.';console.error(e)}
}
start();
