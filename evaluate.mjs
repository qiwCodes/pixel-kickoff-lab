// Fixed panel. Never called by the training loop; no checkpoint or kickoff selection.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CONFIG, playMatch, randomPolicy} from './engine.mjs';
import {initial, initialRival, champion, rival, generation, checkpoints, demoSeed} from './model.mjs';
const digest=name=>createHash('sha256').update(readFileSync(new URL(name, import.meta.url))).digest('hex');
const seeds=Array.from({length:24},(_,i)=>9000001+i);
const rnd=seeds.map((_,i)=>randomPolicy(8100001+i));
const opponents=[
  ['randomBank',i=>rnd[i]],
  ['initialRival',()=>initialRival],
  ...checkpoints.map(({policy,generation})=>['archive'+generation,()=>policy]),
  ['trainedRival',()=>rival],
];
function stats(){
  return {matches:0,wins:0,draws:0,losses:0,goalsFor:0,goalsAgainst:0,
      contacts:0,kicks:0,scoreless:0};
}
function add(row,m,side){
  const a=m.score[side],b=m.score[1-side];
  row.matches++;row[a>b?'wins':a===b?'draws':'losses']++;
  row.goalsFor+=a; row.goalsAgainst+=b;
  if(a+b===0)row.scoreless++;
  row.contacts+=m.touches[side]; row.kicks+=m.kicks[side];
}
const comparisons=[];
for(const [name,opp] of opponents){
  for(const [focal,f] of [['initial',initial],['champion',champion]]){
    const total=stats(),sides=[stats(),stats()];
    for(let i=0;i<seeds.length;i++)for(let side=0;side<=1;side++){
      const o=opp(i);
      const m=playMatch({left:side?o:f,right:side?f:o,seed:seeds[i],seconds:60});
      add(total,m,side);add(sides[side],m,side);
    }
    comparisons.push({focal,opponent:name,total,asLeft:sides[0],asRight:sides[1]});
  }
}
function replay(left,right){
  const m=playMatch({seed:demoSeed,seconds:60,left,right});
  return {score:m.score,touches:m.touches,kicks:m.kicks,goals:m.goals.map(g=>({tick:g.tick,team:g.team}))};
}
const result={generation,engineSHA256:digest('./engine.mjs'),modelSHA256:digest('./model.mjs'),
  seeds,randomBankWeightSeeds:[8100001,8100024],matchSeconds:60,hz:CONFIG.hz,
  interpretation:'Each row counts 24 matched kickoff seeds twice (left/right). Raw totals for the focal team; no shaping points. Only randomBank policies are new to both training and selection. Other opponents share training lineage. One fixed training run, not independent replication.',
  comparisons,demo:{seed:demoSeed,before:replay(initial,initialRival),after:replay(champion,rival)}};
writeFileSync(new URL('./evaluation.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
console.table(comparisons.map(({focal,opponent,total})=>({focal,opponent,...total})));
console.log(JSON.stringify(result.demo));
