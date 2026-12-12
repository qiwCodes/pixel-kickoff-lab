// Pixel Kickoff Lab • dusk stadium. Frames render only state produced by engine.mjs.
// No external art, audio, analytics, fonts or services.
import {CONFIG, createMatch, stepMatch} from './engine.mjs';
import {champion, rival, initial, initialRival, demoSeed, generation} from './model.mjs';

const $=id=>document.getElementById(id), field=$('field'), g=field.getContext('2d',{alpha:false});
g.imageSmoothingEnabled=false;
const W=field.width,H=field.height,X=48,Y=86,S=.5,R=X+480,B=Y+270,CX=X+240,CY=Y+135;
const TOP=Y+CONFIG.goalTop*S, BOT=Y+CONFIG.goalBottom*S, NIGHT='#181932',MILK='#fff2c8';
const jerseys=[['#ff704b','#ffbf62','#bd3d51'],['#42d5e9','#a7ffff','#2963aa']];
let c=g;
function rect(x,y,w,h,k){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function stepBox(x,y,w,h,k,r=2){rect(x+r,y,w-2*r,h,k);rect(x,y+r,w,h-2*r,k)}
function line(x,y,x1,y1,hue,size=1){const dx=x1-x,dy=y1-y,n=Math.max(Math.abs(dx),Math.abs(dy),1);for(let i=0;i<=n;i++)rect(x+i*dx/n,y+i*dy/n,size,size,hue)}
function oval(x,y,rx,ry,hue){for(let i=-ry;i<=ry;i++){const w=Math.round(rx*Math.sqrt(1-i*i/ry/ry));rect(x-w,y+i,2*w+1,1,hue)}}
function arc(x,y,r,color,a=0,b=2*Math.PI,w=1){for(let i=a;i<=b;i+=.61/r)rect(x+r*Math.cos(i),y+r*Math.sin(i),w,w,color)}
function edge(x,y,w,h,hue){rect(x,y,w,1,hue);rect(x,y+h,w+1,1,hue);rect(x,y,1,h,hue);rect(x+w,y,1,h,hue)}
function noise(seed){let s=seed>>>0;return n=>{s=Math.imul(s,1664525)+1013904223>>>0;return Math.floor(s/4294967296*n)}}
const glyph={
0:'75557',1:'26227',2:'71747',3:'71717',4:'55711',5:'74717',6:'74757',7:'71122',8:'75757',9:'75717',
A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34557',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'57555',O:'75557',P:'75744',Q:'75573',R:'65765',S:'74717',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247','!':'22202',':':'02020','-':'00700',' ':'00000','/':'11244'};
function letters(s,x,y,z,col,align='center'){
 s=String(s);const w=(s.length*4-1)*z;if(align==='center')x-=Math.round(w/2);if(align==='right')x-=w;
 for(const ch of s){const rows=glyph[ch]||glyph[' '];for(let i=0;i<5;i++)for(let j=0;j<3;j++)if(+rows[i]&(4>>j))rect(x+j*z,y+i*z,z,z,col);x+=4*z}
}
function stadium(){
 const bg=document.createElement('canvas');bg.width=W;bg.height=H;c=bg.getContext('2d');
 const rnd=noise(930127);
 for(const [y,col] of [[0,'#39376b'],[8,'#554581'],[17,'#77558e'],[26,'#ac6591'],[32,'#de7c91'],[40,'#fa9b81'],[47,'#ffcb84']])rect(0,y,W,H-y,col);
 for(let i=0;i<78;i++){let x=rnd(W),y=rnd(28);rect(x,y,1,1,i%5?'#c39bc5':'#fff2c8')}
 oval(106,42,20,20,'#ffbc73');oval(106,42,17,17,'#ffdf90');oval(106,42,15,15,'#fff0b0');
 for(let y=42;y<57;y+=4)rect(82,y,44,1,'#fbac7d');
 for(let k=0;k<18;k++){const x=rnd(W+28)-30,y=13+rnd(23);const col=y>26?'#faa28c':'#9c6c9f';rect(x,y,rnd(37)+17,1,col);rect(x+5,y-2,rnd(29)+9,2,col);rect(x+11,y-4,rnd(9)+3,2,col)}
 for(let i=0;i<3;i++){
  let y0=36+i*9;
  for(let x=0;x<W;){let w=3+rnd(15),y=y0+rnd(11)-rnd(10),col=['#ae6381','#724b7d','#41375f'][i];rect(x,y,w,74-y,col);
   if(rnd(4)===0){rect(x+2,y-3,w*.5,4,col);rect(x+4,y-7,1,7,col);rect(x+4,y-7,1,1,'#ffb785')}
   for(let a=x+2;a<x+w-1;a+=4)for(let b=y+3;b<65;b+=4)if(rnd(3)===0)rect(a,b,2,1,rnd(2)?'#ffbf80':'#ff937b');
   x+=w+1}
 }
 // Rooftop aerials and illuminated terrace lamps.
 for(let x of [30,142,434,546]){
  const y=x===30||x===546?14:29;rect(x-1,y+7,3,58-y,'#2d2a51');rect(x,y+7,1,58-y,'#795a83');
  line(x-4,59,x,y+10,NIGHT);line(x+4,59,x,y+10,NIGHT);
  c.globalAlpha=.18;oval(x,y+4,21,11,'#ffe79f');c.globalAlpha=1;
  rect(x-12,y-1,25,12,NIGHT);for(let i=-10;i<11;i+=4)for(let j=1;j<8;j+=4){rect(x+i,y+j,3,3,'#ffc679');rect(x+i,y+j,3,2,'#fffcd7')}
 }
 rect(0,60,W,19,'#30294d');rect(0,69,W,3,'#514061');
 for(let row=0;row<3;row++){for(let x=-2+row%2*3;x<W;x+=6){
  const y=58+row*5+rnd(3),team=+(x>CX);if(rnd(10)===1)continue;
  rect(x,y,4,5,NIGHT);rect(x+1,y+1,2,2,['#efa87a','#ffdb9e','#ca8171'][rnd(3)]);rect(x,y+3,4,2,jerseys[team][rnd(3)]);
  if(rnd(6)===1){rect(x-1,y+2,1,2,MILK);rect(x+4,y,1,4,MILK)}
 }}
 rect(0,74,W,3,NIGHT);rect(0,77,W,1,'#ffbe91');
 rect(0,78,W,H-78,'#22454b');rect(24,78,528,286,'#207062');rect(30,80,516,282,'#2a8a69');
 for(let b=0;b<12;b++)rect(X+40*b,Y,40,270,b%2?'#2f9d70':'#339f74');
 // Tonal blade clumps and warm side lights, kept quieter than the players.
 for(let i=0;i<4100;i++){let x=34+rnd(508),y=81+rnd(280);rect(x,y,1+rnd(3),1,rnd(4)?'#2a956c':'#48ad7b')}
 for(let i=0;i<24;i++){c.globalAlpha=.022;rect(X+i*5,Y,5,270,'#fffbb3');rect(R-i*5-5,Y,5,270,'#fffbb3')}c.globalAlpha=1;
 const white='#a6e7ad',bright='#d6f8b5';
 edge(X,Y,480,270,bright);rect(CX,Y,1,270,white);arc(CX,CY,39,white);oval(CX,CY,2,2,bright);
 for(let side of [0,1]){
  const x=side?R:X,d=side?-1:1,col=jerseys[side][0];
  for(const [ww,hh] of [[76,87],[30,57]])edge(side?x-ww:x,CY-hh,ww,hh,white);
  oval(x+d*55,CY,1,1,bright);arc(x+d*55,CY,32,white,side?Math.PI-.84:-.84,side?Math.PI+.84:.84);
  arc(x,Y,10,white,side?Math.PI/2:0,side?Math.PI:Math.PI/2);arc(x,B,10,white,side?Math.PI:Math.PI*1.5,side?Math.PI*1.5:Math.PI*2);
  // Deep socket and checked net. Paint goals BEHIND the ball and actors.
  const gx=side?x+1:x-21;rect(gx-1,TOP-3,23,BOT-TOP+7,NIGHT);rect(gx,TOP-1,21,BOT-TOP+3,'#485a71');
  for(let y=TOP;y<=BOT;y+=5)line(gx,y,gx+20,y,'#8da8ad');
  for(let a=0;a<21;a+=5)line(gx+a,TOP,gx+a,BOT,'#8da8ad');
  for(let y=TOP;y<BOT;y+=5){rect(gx+(side?18:0),y,3,5,(y-TOP)%10?NIGHT:'#fff2d1')}
  for(let z of [TOP-2,BOT])for(let i=0;i<6;i++)rect(gx+i*4,z,4,3,i%2?MILK:NIGHT);
  for(const z of [TOP-3,BOT])rect(x-1,z,3,4,MILK);
  for(const z of [Y,B]){rect(x-1,z-8,1,9,MILK);rect(x+(side?-7:0),z-8,7,3,col)}
  // Front and rear rails plus little stands on the sidelines.
  const h=side?551:0;
  for(let j=0;j<3;j++){rect(h+j*7,78,6,288,j%2?'#342d52':'#493d61');for(let y=84;y<356;y+=8){
   const px=h+2+j*7,py=y+rnd(3);if(rnd(4)===1)continue;
   rect(px-1,py-1,5,6,NIGHT);rect(px,py,3,3,['#fdb281','#f9d895','#9c6c65'][rnd(3)]);
   rect(px-1,py+3,5,2,rnd(3)?jerseys[side][rnd(3)]:'#ded3b1');
  }}
  rect(h+(side?0:23),78,2,284,'#82719b');
 }
 rect(0,364,W,14,'#24213d');rect(0,364,W,2,'#9e7383');
 for(let x=4;x<W;x+=44){rect(x,367,42,9,x<CX?'#62384a':'#26476b');for(let i=0;i<4;i++)line(x+12+i*5,373,x+16+i*5,369,x<CX?'#e47e61':'#71c1c9',2)}
 stepBox(CX-52,364,104,14,NIGHT);letters('PIXEL KICKOFF',CX,369,1,'#d7b984');
 c=g;return bg;
}
const bg=stadium();
function score(m,t){
 stepBox(CX-111,8,222,40,NIGHT,4);stepBox(CX-109,10,218,35,'#36304f',3);
 rect(CX-109,16,218,23,'#26223d');rect(CX-108,13,78,2,'#fa7850');rect(CX+30,13,78,2,'#5ee2e1');
 letters('EMBER',CX-82,22,2,'#ffad71');letters('TIDE',CX+82,22,2,'#7aeeee');
 for(let k=0;k<2;k++){const x=CX+(k?1:-1)*43;stepBox(x-14,17,28,22,NIGHT);letters(m.score[k],x,20,m.score[k]>9?2:3,MILK)}
 stepBox(CX-27,11,54,32,'#14162f',3);letters(time(Math.ceil(m.remaining)),CX,19,2,m.remaining<=10?'#ff997d':MILK);
 rect(CX-21,34,42,2,'#51435d');rect(CX-21,34,42*(1-m.tick/m.totalTicks),2,'#f5bf70');
 for(let i=0;i<8;i++){const x=42+i*70,y=62+Math.round(Math.sin(i*15+t*.09)*1.4);rect(x,y-6,1,11,'#e2c2a0');rect(x+1,y-6,7,4,jerseys[+(x>CX)][0]);rect(x+7,y-5+Math.round(Math.sin(i+t*.15)),4,3,jerseys[+(x>CX)][1])}
}
const heads=[['#64344b','#ac4c4d','#f1aa75'],['#392a43','#654057','#b86a50'],['#25203b','#4c3960','#edac76'],['#673e3a','#c57447','#ffca8c']];
function player(p,m){
 const x=Math.round(X+p.x*S),y=Math.round(Y+p.y*S),a=jerseys[p.team],h=heads[p.id];
 const moving=Math.hypot(p.vx,p.vy)>1.4,leg=moving?Math.round(Math.sin(m.tick*.61+p.id*1.4)*2):0;
 const d=m.ball.x>=p.x?1:-1,jump=!!leg?1:0,s=y-jump;
 oval(x,y+6,9,3,'#21715c');if(p.kick>0)arc(x,y,10+Math.round(5*(1-p.kick)),a[1],0,Math.PI*2);
 // Knees, banded socks and dark boots; shoulders remain over the true collision center.
 for(let k of [-1,1]){
  const foot=x+k*3+k*(p.kick>0?2:0),bottom=y+8+k*leg;
  rect(foot-2,s+3,4,bottom-s-2,NIGHT);rect(foot-1,s+4,2,3,a[1]);
  rect(foot-2+(d<0?-1:0),bottom-1,5,2,NIGHT);rect(foot-1,bottom-1,3,1,MILK)
 }
 rect(x-5,s,11,5,NIGHT);stepBox(x-7,s-4,15,7,NIGHT,1);rect(x-6,s-3,13,6,a[0]);rect(x-4,s+2,9,1,a[2]);
 rect(x-4,s-2,9,1,a[1]);rect(x-1,s-3,3,4,a[1]);
 for(let k of [-1,1]){rect(x+7*k-1,s-1+k*leg,3,4,NIGHT);rect(x+7*k,s+k*leg,1,2,h[2])}
 stepBox(x-6,s-12,13,10,NIGHT);rect(x-5,s-10,11,7,h[2]);rect(x+d*4,s-8,1,2,NIGHT);rect(x-d,s-8,1,2,NIGHT);
 stepBox(x-6,s-13,13,6,h[0],1);rect(x-4,s-13,7,1,h[1]);rect(x-5*d,s-9,2,3,h[0]);
 if(p.id%2){rect(x-4,s-15,5,3,h[0]);rect(x-3,s-15,3,1,h[1])}
 rect(x-6,s-10,13,1,a[1]);rect(x-2,s-5,4,1,'#aa5e56');
}
function ball(m){
 const b=m.ball,x=Math.round(X+b.x*S),y=Math.round(Y+b.y*S),sp=Math.hypot(b.vx,b.vy);
 if(sp>0.2){const length=Math.min(16,sp*.07);for(let i=3;i;i--){c.globalAlpha=.28/i;oval(x-i*b.vx*length/(3*sp),y-i*b.vy*length/(3*sp),5-i,5-i,'#fff4b8')}c.globalAlpha=1}
 oval(x+1,y+5,6,2,'#1f705b');oval(x,y,6,6,NIGHT);oval(x,y,5,5,'#fff6d9');rect(x-1,y-1,3,3,NIGHT);
 for(let i=0;i<5;i++){let a=(b.x+b.y)*.08+i*Math.PI*.4;rect(x-1+5*Math.cos(a),y-1+5*Math.sin(a),2,2,NIGHT)}
 rect(x-2,y-4,3,1,'#ffffff')
}
function display(m){
 g.drawImage(bg,0,0);score(m,m.tick);
 for(const p of [...m.players].sort((a,b)=>a.y-b.y))player(p,m);
 ball(m);
 if(m.finished){const tie=m.score[0]===m.score[1];const title=tie?'DRAW':m.score[0]>m.score[1]?'EMBER WINS':'TIDE WINS';
  stepBox(CX-96,CY-34,192,68,NIGHT,5);letters('FULL TIME',CX,CY-24,2,MILK);letters(title,CX,CY-5,4,tie?'#f6bd72':jerseys[+(m.score[1]>m.score[0])][1]);
 }else if(m.lastGoal&&m.pause>0){
  const team=m.lastGoal.team,age=m.tick-m.lastGoal.tick,rnd=noise(m.lastGoal.tick+70);
  for(let k=0;k<50;k++){const dx=(rnd(100)-50)*.065,dy=rnd(80)*.03;const y=CY-20-dy*age+.048*age**2;rect(CX+dx*age,y,2,3,k%2?MILK:jerseys[team][0])}
  stepBox(CX-81,CY-20,162,40,NIGHT,4);letters((team?'TIDE':'EMBER')+' GOAL!',CX,CY-10,3,jerseys[team][1])
 }
}

// The only simulated state is the pair of engine matches. Scrubbing backwards
// replays the same seed from zero instead of pretending positions are reversible.
const copy={
 en:{
  sub:'2v2 self-play',compare:'Compare policies',hint:'Same kickoff, same clock. Switch between the two matches at any time.',before:'Before training',random:'Random weights',after:'After self-play',seed:'Kickoff seed',load:'Load',stats:'On the pitch',touch:'Contacts',kick:'Kicks',how:'What do the players actually learn?',read:'15 numeric inputs',readBody:'Each player receives its position and velocity, offsets to four other objects, ball velocity and time left. The slots have a fixed order. Coordinates mirror for the other side. No object names, score or goal coordinates enter the network.',reward:'Learning by self-play',rewardBody:'The two players on a side share a small neural network. The engine sets the rules. Evolution selects weights by goal difference, with smaller bonuses for advancing the ball, contact and proximity. Only goals change the score.',compareGuide:'Replay, not live training',guideBody:'These are frozen snapshots of both teams. Both matches start from the same seed. Both networks change between snapshots, so a single match is not a test of one team’s improvement. Drag the timeline to compare a moment.',play:'Play',pause:'Pause',replay:'Replay',start:'Restart this kickoff',speed:'Change playback speed',shuffle:'New random kickoff',field:'Ember in orange attacks right. Tide in blue attacks left.',scrub:'Match timeline',gen:'Generation',pending:'Awaiting training'},
 th:{
  sub:'เรียนรู้ด้วยการแข่งกัน 2 ต่อ 2',compare:'เทียบสองช่วงการฝึก',hint:'เริ่มที่ตำแหน่งเดียวกัน สลับดูสองแมตช์ ณ เวลาเดียวกันได้เลย',before:'ก่อนฝึก',random:'สุ่มค่าน้ำหนัก',after:'หลังฝึกแข่งกัน',seed:'เลขเริ่มเกม',load:'เริ่ม',stats:'สถิติในสนาม',touch:'แตะบอล',kick:'เตะบอล',how:'นักเตะเห็นอะไร แล้วเรียนรู้ได้ยังไง?',read:'ตัวเลข 15 ค่า',readBody:'แต่ละคนเห็นตำแหน่งและความเร็วของตัวเอง ระยะตามแกนถึงวัตถุอีก 4 ชิ้น ความเร็วลูกบอล และเวลาที่เหลือ ข้อมูลเรียงลำดับตายตัวและกลับแกนให้แต่ละฝั่ง ไม่มีชื่อวัตถุ สกอร์ หรือพิกัดประตู',reward:'ฝึกแข่งกันเอง',rewardBody:'เพื่อนร่วมทีมใช้โครงข่ายเดียวกัน เราเขียนกติกาไว้แล้ว การฝึกคัดรุ่นจากผลต่างประตูเป็นหลัก เสริมด้วยการพาบอลไปข้างหน้า การสัมผัส และการเข้าใกล้บอล แต่สกอร์นับเฉพาะประตู',compareGuide:'ดูผลฝึก ไม่ได้ฝึกสด',guideBody:'สองแมตช์นี้ใช้โมเดลคนละช่วงการฝึก และเริ่มจากเลขเดียวกัน ทั้งสองทีมเปลี่ยนพร้อมกัน ผลนัดเดียวจึงยังบอกไม่ได้ว่าทีมไหนเก่งขึ้น ลากแถบเวลาเพื่อเทียบจังหวะเดิมได้',play:'เล่น',pause:'พัก',replay:'ดูซ้ำ',start:'เริ่มใหม่ด้วยเลขเดิม',speed:'เปลี่ยนความเร็ว',shuffle:'สุ่มเลขเริ่มเกมใหม่',field:'ทีมส้ม Ember บุกทางขวา ทีมฟ้า Tide บุกทางซ้าย',scrub:'เวลาแข่งขัน',gen:'รุ่นที่',pending:'รอผลการฝึก'}
};
const args=new URLSearchParams(location.search);
let lang=args.get('lang')==='th'||(!args.has('lang')&&navigator.language.startsWith('th'))?'th':'en';
let seed=+args.get('seed');if(!Number.isInteger(seed)||seed<1||seed>999999)seed=demoSeed;
let mode=args.get('mode')==='before'||!generation?'before':'after',speed=1,playing=args.get('paused')!=='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
let matches,credit=0,last=performance.now(),prevPlay='';
const modes=[...document.querySelectorAll('.mode')],track=$('seek');
function time(s){return [Math.floor(s/60),Math.floor(s%60)].map(t=>String(t).padStart(2,'0')).join(':')}
function info(id,s){const el=$(id);if(el.textContent!==String(s))el.textContent=s}
function scoreline(m){return m.score.join(' : ')}
function refresh(){
 const m=matches[mode];display(m);
 if(m.finished)playing=false;
 track.value=m.tick;track.max=m.totalTicks;const t=time(m.tick/CONFIG.hz);track.setAttribute('aria-valuetext',t);
 info('elapsed',t);info('startScore',scoreline(matches.before));info('endScore',generation?scoreline(matches.after):'–');
 info('ta',m.touches[0]);info('tb',m.touches[1]);info('ka',m.kicks[0]);info('kb',m.kicks[1]);
 const state=m.finished?'replay':playing?'pause':'play';
 if(prevPlay!==state+lang){
  const label=copy[lang][state];$('play').querySelector('span').textContent=label;$('play').setAttribute('aria-label',label);$('play').title=label+' (Space)';
  $('play-icon').setAttribute('d',playing?'M4 2h4v16H4zM12 2h4v16h-4z':'M4 2l14 8-14 8Z');prevPlay=state+lang
 }
}
function labels(){
 const q=copy[lang];document.documentElement.lang=lang;
 for(let el of document.querySelectorAll('[data-i]'))el.textContent=q[el.dataset.i];
 for(const [id,key] of [['again','start'],['shuffle','shuffle'],['speed','speed'],['seek','scrub'],['field','field']]){
  $(id).setAttribute('aria-label',q[key]);if(id!=='field')$(id).title=q[key]
 }
 info('gen',generation?q.gen+' '+generation:q.pending);info('lang',lang==='en'?'ไทย':'EN')
}
function kickoff(){
 matches={before:createMatch({seed,left:initial,right:initialRival}),after:createMatch({seed,left:champion,right:rival})};
 $('seed').value=seed;credit=0
}
function advance(n){
 while(n-->0&&!matches.before.finished){stepMatch(matches.before);stepMatch(matches.after)}
}
function seekTick(t){
 t=Math.max(0,Math.min(matches.before.totalTicks,Math.round(t)));if(!Number.isFinite(t))return;
 if(t<matches.before.tick)kickoff();advance(t-matches.before.tick);credit=0;refresh()
}
function switchTo(s){
 if(!(s==='before'||s==='after'&&generation))return;
 mode=s;for(let item of modes)item.setAttribute('aria-pressed',String(item.dataset.mode===mode));refresh()
}
function go(run){
 if(run&&matches[mode].finished)kickoff();playing=!!run;last=performance.now();credit=0;refresh()
}
function setSeed(value){
 if(!Number.isInteger(value)||value<1||value>999999)return false;
 seed=value;kickoff();go(playing);return true
}
function render(now){
 const dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;
 if(playing&&!document.hidden){
  credit+=dt*CONFIG.hz*speed;let steps=Math.floor(credit);
  if(steps){advance(steps);credit-=steps;refresh()}
 }
 requestAnimationFrame(render)
}
$('lang').onclick=()=>{lang=lang==='en'?'th':'en';labels();refresh()};
$('play').onclick=()=>go(!playing);$('again').onclick=()=>{kickoff();go(true)};
$('speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;info('speed',speed+'×')};
$('newgame').onsubmit=e=>{e.preventDefault();if(setSeed($('seed').valueAsNumber))go(true)};
$('shuffle').onclick=()=>{let n=1+Math.floor(Math.random()*999999);setSeed(n===seed?n%999999+1:n);go(true)};
for(let item of modes)item.onclick=()=>switchTo(item.dataset.mode);
modes[1].disabled=!generation;
track.oninput=()=>{playing=false;seekTick(+track.value)};
document.addEventListener('keydown',e=>{
 if(e.code!=='Space'&&e.code!=='KeyR'||e.target.matches('input,button,summary')||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
 e.preventDefault();if(e.code==='Space')go(!playing);else{kickoff();go(true)}
});
document.addEventListener('visibilitychange',()=>{last=performance.now()});
kickoff();labels();switchTo(mode);$('notice').hidden=true;
if(args.has('t'))seekTick(Number(args.get('t'))*CONFIG.hz);
window.kickoffLab=Object.freeze({
 setSeed,setMode:switchTo,play:()=>go(true),pause:()=>go(false),seek:s=>{playing=false;seekTick(s*CONFIG.hz)},
 seekTick:n=>{playing=false;seekTick(n)},
 snapshot:()=>{const m=matches[mode];return structuredClone({seed,mode,generation,playing,speed,tick:m.tick,remaining:m.remaining,finished:m.finished,score:m.score,goals:m.goals,touches:m.touches,kicks:m.kicks,players:m.players,ball:m.ball,before:matches.before.score,after:matches.after.score})}
});
requestAnimationFrame(render);
