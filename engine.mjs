// Same deterministic 30 Hz simulator in training, evaluation, tests and the browser.
// Positions in pitch units, velocities in units/second. Left (0) attacks +x.
export const CONFIG = Object.freeze({
  width:960,height:540,hz:30,playerRadius:20,ballRadius:11,
  goalWidth:180,goalTop:180,goalBottom:360,decisionEvery:3,goalPause:20,
  inputs:15,hidden:8,outputs:3,weights:155,seconds:60,
});
const {width:W,height:H,hz:HZ,playerRadius:R,ballRadius:B,goalTop:TOP,goalBottom:BOTTOM}=CONFIG;
const DT=1/HZ, GAP=R+B, SPEED=265;
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const squash=x=>x/Math.sqrt(1+x*x);
export function rng(seed) {
  let a=seed>>>0;
  return function next(){
    a=(a+0x6D2B79F5)>>>0;
    let x=Math.imul(a^(a>>>15),1|a);
    x^=x+Math.imul(x^(x>>>7),61|x);
    return ((x^(x>>>14))>>>0)/4294967296;
  };
}
export function randomPolicy(seed=1){
  const rand=rng(seed);
  return {weights:Array.from({length:CONFIG.weights},(_,i)=>
    (rand()*2-1)*Math.sqrt(6/(i<128?23:11)))};
}
function verify(policy){
  if(policy?.weights?.length!==CONFIG.weights || !policy.weights.every(Number.isFinite))
    throw new TypeError('Expected a 15×8×3 policy with 155 finite parameters.');
  return policy;
}
function kickoff(m){
  const rand=m._rand;
  // Spawn geometry only; draws do not depend on which side has scored.
  const b=m.ball;
  b.x=480+(rand()-.5)*80; b.y=270+(rand()-.5)*170;
  b.vx=b.vy=0; b.lastTouch=-1;
  for(const p of m.players){
    const depth=240+rand()*124;
    p.x=p.team===0?depth:W-depth;
    p.y=270+(p.id%2===0?-1:1)*(65+rand()*115);
    p.vx=p.vy=p.ux=p.uy=p.strike=p.kick=p.cool=0;
    p.touching=false;
  }
  m._decision=0;
}
export function createMatch({seed=1,seconds=CONFIG.seconds,left=randomPolicy(101),
    right=randomPolicy(202)}={}){
  const totalTicks=Math.round(seconds*HZ);
  if(!Number.isFinite(seconds)||!Number.isSafeInteger(totalTicks)||totalTicks<1)
    throw new RangeError('Match duration must be a positive number of ticks.');
  const m={seed:seed>>>0,totalTicks,tick:0,remaining:totalTicks/HZ,finished:false,
    score:Object.freeze([0,0]),goals:[],lastGoal:null,pause:0,
    players:Array.from({length:4},(_,id)=>({id,team:id>>1,r:R})),ball:{r:B},
    touches:[0,0],kicks:[0,0],territory:0,pressure:0,live:0,
    _policies:[verify(left),verify(right)],_rand:rng(seed),
    _in:new Float64Array(15),_hid:new Float64Array(8)};
  kickoff(m);
  return m;
}
// Orientation is reflected at the team boundary; no IDs, intent labels, score,
// distance to goal, instructions, route or terminal flag are fed to the MLP.
// Fixed slots are an inductive bias: same two teammates use the same weights.
function relative(v,k,p,target,sx){
  const x=target.x-p.x,y=target.y-p.y;
  // Identical bounded radial scaling for all four bodies (no target flag).
  const r=Math.sqrt(10000+x*x+y*y);
  v[k]=sx*x/r;v[k+1]=y/r;
}
export function observe(m,id,v=new Float64Array(15)){
  const p=m.players[id], a=m.players[id^1], k=(1-p.team)*2;
  const c=m.players[k], d=m.players[k+1], b=m.ball, sx=p.team?-1:1;
  v[0]=sx*(p.x-480)/480; v[1]=(p.y-270)/270;
  v[2]=sx*p.vx/SPEED; v[3]=p.vy/SPEED;
  relative(v,4,p,a,sx);relative(v,6,p,c,sx);
  relative(v,8,p,d,sx);relative(v,10,p,b,sx);
  v[12]=sx*b.vx/560; v[13]=b.vy/560;
  v[14]=(m.totalTicks-m.tick)/m.totalTicks;
  return v;
}
function think(m,p){
  const x=observe(m,p.id,m._in),h=m._hid,w=m._policies[p.team].weights;
  let index=0;
  for(let i=0;i<8;i++){
    let sum=w[index++];
    for(let j=0;j<15;j++)sum+=x[j]*w[index++];
    h[i]=squash(sum);
  }
  let a=0,b=0,c=0;
  for(let i=0;i<3;i++){
    let sum=w[index++];
    for(let j=0;j<8;j++)sum+=h[j]*w[index++];
    if(i===0)a=squash(sum);else if(i===1)b=squash(sum);else c=squash(sum);
  }
  const scale=SPEED/Math.sqrt(Math.max(1,a*a+b*b));
  p.ux=(p.team?-1:1)*a*scale; p.uy=b*scale; p.strike=c;
}
function confine(p) {
  p.x=clamp(p.x,R,W-R); p.y=clamp(p.y,R,H-R);
}
function collidePlayers(p,q){
  const x=q.x-p.x,y=q.y-p.y,r2=x*x+y*y;
  if(r2>=4*R*R)return;
  const r=Math.sqrt(r2),nx=r?x/r:1,ny=r?y/r:0,k=(2*R-r)*.5;
  p.x-=nx*k; p.y-=ny*k; q.x+=nx*k; q.y+=ny*k;
  const rel=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;
  if(rel>0){
    p.vx-=nx*rel*.5; p.vy-=ny*rel*.5; q.vx+=nx*rel*.5; q.vy+=ny*rel*.5;
  }
  confine(p);confine(q);
}
function contact(m,p){
  const b=m.ball,dx=b.x-p.x,dy=b.y-p.y,r2=dx*dx+dy*dy;
  if(r2>GAP*GAP){
    if(r2>(GAP+3)*(GAP+3))p.touching=false;
    return;
  }
  const r=Math.sqrt(r2),nx=r?dx/r:0,ny=r?dy/r:1;
  b.x=p.x+nx*GAP; b.y=p.y+ny*GAP;
  let impulse=1.25*Math.max(0,(p.vx-b.vx)*nx+(p.vy-b.vy)*ny);
  if(!p.touching){m.touches[p.team]++;p.touching=true;}
  if(p.strike>0 && p.cool===0){
    impulse+=190+175*p.strike;
    p.kick=1;p.cool=10;m.kicks[p.team]++;
  }
  if(impulse>0){
    b.lastTouch=p.id;
    b.vx+=nx*impulse;b.vy+=ny*impulse;
    p.vx-=nx*impulse*.12;p.vy-=ny*impulse*.12;
  }
}
// Only this path awards a point. The ENTIRE disc must cross the line
// between the posts. Neither touch counts nor last-touch IDs grant goals.
function boundaries(m){
  const b=m.ball;
  if(b.y<B){b.y=B;b.vy=Math.abs(b.vy)*.81;}
  if(b.y>H-B){b.y=H-B;b.vy=-Math.abs(b.vy)*.81;}
  if(b.y>=TOP+B && b.y<=BOTTOM-B){
    if(b.x<=-B || b.x>=W+B){
      const team=b.x>=W+B?0:1;
      const score=m.score.slice();score[team]++;
      m.score=Object.freeze(score);
      m.lastGoal=Object.freeze({team,tick:m.tick,score:m.score,x:b.x,y:b.y,lastTouch:b.lastTouch});
      m.goals.push(m.lastGoal);
      m.pause=CONFIG.goalPause;
      b.vx=b.vy=0;
    }
  }else{
    if(b.x<B){b.x=B;b.vx=Math.abs(b.vx)*.81;}
    if(b.x>W-B){b.x=W-B;b.vx=-Math.abs(b.vx)*.81;}
  }
}
function dist2(p,b){
  const x=p.x-b.x,y=p.y-b.y;
  return x*x+y*y;
}
function liveTick(m){
  const p=m.players,b=m.ball;
  if(m._decision===0)for(let i=0;i<4;i++)think(m,p[i]);
  m._decision=(m._decision+1)%CONFIG.decisionEvery;
  for(let i=0;i<4;i++){
    const a=p[i];
    a.kick=Math.max(0,a.kick-.125);if(a.cool>0)a.cool--;
    a.vx+=(a.ux-a.vx)*.32; a.vy+=(a.uy-a.vy)*.32;
    a.x+=a.vx*DT;a.y+=a.vy*DT;confine(a);
  }
  for(let i=0;i<3;i++)for(let j=i+1;j<4;j++)collidePlayers(p[i],p[j]);
  b.x+=b.vx*DT;b.y+=b.vy*DT;
  b.vx*=.993;b.vy*=.993;
  // Alternating processing order avoids permanently giving one side last contact.
  for(let i=0;i<4;i++)contact(m,p[(m.tick&1)?i:3-i]);
  const speed2=b.vx*b.vx+b.vy*b.vy;
  if(speed2>560*560){const k=560/Math.sqrt(speed2);b.vx*=k;b.vy*=k;}
  boundaries(m);
  m.territory+=clamp((b.x-480)/480,-1,1);
  // Present only in selection feedback, not policy input. Smooth bounded closeness.
  const d0=Math.min(dist2(p[0],b),dist2(p[1],b));
  const d1=Math.min(dist2(p[2],b),dist2(p[3],b));
  m.pressure+=22500/(22500+d0)-22500/(22500+d1);m.live++;
}
export function stepMatch(m){
  if(m.finished)return m;
  m.tick++;
  if(m.pause>0){if(--m.pause===0)kickoff(m);}
  else liveTick(m);
  m.remaining=(m.totalTicks-m.tick)/HZ;
  if(m.tick===m.totalTicks){m.finished=true;Object.freeze(m.goals);}
  return m;
}
export function playMatch(options){
  const m=createMatch(options);
  while(!m.finished)stepMatch(m);
  return m;
}
// Training only, anti-symmetric: the total bonus per game is strictly < 0.45.
// Intermediate positions/contacts do not appear on the scoreboard.
export function fitness(m,team=0){
  const progress=m.territory/Math.max(1,m.live);
  const touches=(m.touches[0]-m.touches[1])/(3+m.touches[0]+m.touches[1]);
  const value=m.score[0]-m.score[1]+.16*progress+.12*touches+.16*m.pressure/Math.max(1,m.live);
  return team?-value:value;
}
