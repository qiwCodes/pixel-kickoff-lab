import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG, createMatch, stepMatch, observe, randomPolicy, playMatch, fitness } from './engine.mjs';
import { champion, rival, initial, initialRival, generation, demoSeed, checkpoints } from './model.mjs';

const data=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'));
const evaluation=data('./evaluation.json');
const training=data('./training.json');
const idle={weights:Array(CONFIG.weights).fill(0)};
const arena=(seconds=2)=>createMatch({left:idle,right:idle,seconds});
function state(m){return JSON.stringify([m.tick,m.players,m.ball,m.score,m.touches,m.kicks,m.goals]);}

test('Identical kickoff for different controllers; seeded replay is deterministic',()=>{
  const opts={seed:demoSeed,left:champion,right:rival};
  assert.equal(state(createMatch(opts)),state(createMatch({seed:demoSeed,left:initial,right:initialRival})));
  assert.notEqual(state(createMatch(opts)),state(createMatch({...opts,seed:demoSeed+1})));
  assert.equal(state(playMatch(opts)),state(playMatch(opts)));
});

test('Random initialization and offline snapshots have 155 finite MLP parameters',()=>{
  assert.equal(CONFIG.weights,(15+1)*8+(8+1)*3);
  assert.deepEqual(initial,randomPolicy(101));assert.deepEqual(initialRival,randomPolicy(202));
  assert.notDeepEqual(champion,initial);assert.notDeepEqual(champion,rival);
  assert.equal(training.generations,generation);
  assert.equal(training.trainingMatches,generation*training.population*training.matchesPerCandidate);
  for (const p of [champion,rival,...checkpoints.map(x=>x.policy)]){
    assert.equal(p.weights.length,155);assert(p.weights.every(Number.isFinite));
  }
  assert.throws(()=>createMatch({left:{weights:[1]}}),TypeError);
  assert.throws(()=>createMatch({seconds:0}),RangeError);
});

test('Policies see numeric observations only; labels, match scores and touches do not feed back',()=>{
  const m=arena();
  const x=observe(m,0);
  assert.equal(x.length,15);assert(x.every(Number.isFinite));assert.equal(x[14],1);
  m.score=Object.freeze([12,2]);m.touches[0]=999;m.ball.lastTouch=3;
  assert.deepEqual(observe(m,0),x);
  stepMatch(m);assert.equal(observe(m,0)[14],59/60);
});

test('Zero policy stands still with a stationary disc: no scripted chase, kick or goal',()=>{
  const m=arena(60); const start=m.players.map(p=>[p.x,p.y]);
  while(!m.finished)stepMatch(m);
  assert.deepEqual(m.players.map(p=>[p.x,p.y]),start);
  assert.deepEqual(m.score,[0,0]);assert.deepEqual(m.touches,[0,0]);assert.deepEqual(m.kicks,[0,0]);
});

test('Only full crossings inside either goal count, including own goals',()=>{
  for (const side of [0,1]){
    const m=arena();
    const f=side?-1:1;
    Object.assign(m.ball,{x:side?-8:CONFIG.width+8,y:270,vx:f*60,lastTouch:side?0:2});
    stepMatch(m);assert.deepEqual(m.score,[0,0]);
    stepMatch(m);assert.equal(m.score[side],1);assert.equal(m.goals.length,1);
    assert.equal(m.goals[0].team,side);
    assert.equal(m.goals[0].tick,2);
    assert.throws(()=>{m.score[side]++;},TypeError);
    for(let i=0;i<CONFIG.goalPause;i++)stepMatch(m);
    assert.equal(m.pause,0);assert.equal(m.goals.length,1);assert.equal(m.ball.lastTouch,-1);
    assert.equal(m.ball.vx,0);assert.equal(m.ball.vy,0);
  }
});

test('Post overlap and non-goal end boards rebound without a point',()=>{
  for (const y of [40,CONFIG.goalTop+CONFIG.ballRadius-1,CONFIG.goalBottom-CONFIG.ballRadius+1,480]){
    const m=arena();Object.assign(m.ball,{x:948,y,vx:510});
    stepMatch(m);assert(m.ball.vx<0);assert.deepEqual(m.score,[0,0]);
  }
});

test('Final live tick can score, buzzer freezes play even during a goal pause',()=>{
  const m=arena(1/CONFIG.hz);Object.assign(m.ball,{x:958,y:270,vx:510});
  stepMatch(m);assert.equal(m.finished,true);assert.equal(m.remaining,0);assert.equal(m.score[0],1);
  const end=state(m);for(let i=0;i<100;i++)stepMatch(m);assert.equal(state(m),end);
});

test('60-second demo resolves at exactly 1,800 ticks and matches the published replay audit',()=>{
  for (const [left,right,reference] of [[initial,initialRival,evaluation.demo.before],[champion,rival,evaluation.demo.after]]){
    const m=createMatch({left,right,seed:demoSeed});
    for(let i=0;i<1800;i++){assert(!m.finished);stepMatch(m);}
    assert(m.finished);assert.equal(m.remaining,0);
    assert.deepEqual({score:m.score,touches:m.touches,kicks:m.kicks,goals:m.goals.map(({team,tick})=>({team,tick}))},reference);
  }
});

test('Across both sides, score equals counted physical crossings and training bonus never awards goals',()=>{
  const raw=JSON.stringify([champion,rival]);
  for(let i=0;i<32;i++){
    const m=playMatch({left:i%2?champion:rival,right:i%2?rival:champion,seed:4100000+i});
    const score=[0,0];
    for(const g of m.goals){
      assert(g.y>=CONFIG.goalTop+CONFIG.ballRadius&&g.y<=CONFIG.goalBottom-CONFIG.ballRadius);
      assert(g.team===0?g.x>=CONFIG.width+CONFIG.ballRadius:g.x<=-CONFIG.ballRadius);
      score[g.team]++;assert.deepEqual(g.score,score);
    }
    assert.deepEqual(score,m.score);
    assert(Math.abs(fitness(m,0)+fitness(m,1))<1e-12);
    assert(Math.abs(fitness(m,0)-(m.score[0]-m.score[1]))<.44);
  }
  assert.equal(JSON.stringify([champion,rival]),raw);
});

test('Replay every held-out game against the 24 frozen random opponents on both sides',()=>{
  assert.equal(evaluation.generation,generation);
  assert.equal(new Set(evaluation.seeds).size,24);
  for(const [name,policy] of [['initial',initial],['champion',champion]]){
    const row=evaluation.comparisons.find(x=>x.focal===name&&x.opponent==='randomBank');
    for (const team of [0,1]){
      const stats={matches:0,wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,contacts:0,kicks:0,scoreless:0};
      for(const [i,seed] of evaluation.seeds.entries()){
        const f=randomPolicy(8100001+i);
        const m=playMatch({left:team?f:policy,right:team?policy:f,seed});
        const a=m.score[team],b=m.score[1-team];
        stats.matches++;stats[a===b?'draws':a>b?'wins':'losses']++;
        stats.contacts+=m.touches[team];stats.kicks+=m.kicks[team];
        stats.goalsFor+=a;stats.goalsAgainst+=b;if(!a&&!b)stats.scoreless++;
      }
      assert.deepEqual(stats,team?row.asRight:row.asLeft);
    }
  }
});
