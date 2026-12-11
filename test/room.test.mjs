import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultRules,initialRound,commandAllowed,validResult,resultPayload,finishShot,sameResult} from '../room.mjs';
import {shotCommand} from '../app/round_state.mjs';
import {parseRange} from '../worker.mjs';
test('two seats, seed, penalties, turn away, hole and duplicate protection',()=>{
 const r=initialRound(['mario','luigi']);
 function shot(club='driver'){return shotCommand(r,{club,power:.8,aim:0,loft:0,spin:0,shape:0});}
 const c=shot();assert.ok(commandAllowed(r,c,0));assert.ok(!commandAllowed(r,c,1));
 const pos={x:r.cup.x,y:18,z:r.cup.z,mode:'holed'};
 assert.ok(!validResult(r,c,{...pos,x:pos.x+2}));
 const penalty={...r.players[0].ball,mode:'penalty'};
 assert.ok(!finishShot(r,c,penalty,pos));assert.ok(finishShot(r,c,penalty,penalty));assert.equal(r.players[0].strokes,2);assert.equal(r.active,1);assert.ok(!commandAllowed(r,c,0));
 assert.ok(finishShot(r,shot(),pos,pos));assert.equal(r.active,0);assert.ok(finishShot(r,shot('putter'),pos,pos));assert.equal(r.phase,'complete');assert.deepEqual(r.players.map(x=>x.strokes),[3,1]);
});
test('media ranges and validators',()=>{assert.deepEqual(parseRange('bytes=-2',9),{offset:7,length:2});assert.deepEqual(parseRange('bytes=1-99',9),{offset:1,length:8});assert.equal(parseRange('bytes=9-',9),false);assert.equal(parseRange('bytes=-0',9),false);assert.equal(parseRange('bytes=0-1,4-5',9),false);});
test('rooms accept the active golfer’s own bag and preserve existing room rules',()=>{
 const round=initialRound(['luigi','mario']);
 const input={club:'wood7',power:.81,aim:0,loft:0,spin:0,shape:0};
 const allowed=(r,values)=>commandAllowed(r,shotCommand(r,{...input,...values}),r.active);
 assert.ok(allowed(round,{}));
 assert.ok(!allowed(round,{club:'hybrid3'}));
 assert.ok(allowed(round,{club:'pitch',halfShot:true}));
 assert.ok(!allowed(round,{halfShot:true}));
 const previous={...round,assetVersion:'super-rush-4.0.0/green-putt-v8'};
 assert.ok(allowed(previous,{club:'hybrid3'}));
 assert.ok(!allowed(previous,{club:'wood7'}));
 assert.ok(!allowed(previous,{club:'pitch',halfShot:true}));
});
test('four-seat scores, honour and wind survive a course transition',()=>{
 const positions=[{tee:[10,2,30],cup:[20,2,40],par:3},{tee:[50,4,80],cup:[90,6,100],par:4}];
 const round=initialRound(['mario','luigi','peach','yoshi'],{...defaultRules,holes:2},positions,812);
 const stroke=(mode)=>{
  const c=shotCommand(round,{club:'putter',aim:0,power:.2,spin:0,shape:0});
  const b=round.players[c.player].ball,o=mode==='holed'?{mode,x:round.cup.x,y:3,z:round.cup.z}:{mode,x:b.x,y:b.y,z:b.z};
  assert.equal(finishShot(round,c,o,o,positions),true);
 };
 stroke('penalty');for(let i=0;i<4;i++)stroke('holed');
 assert.deepEqual(round.scores,[{hole:0,strokes:[3,1,1,1]}]);assert.equal(round.hole,1);
 assert.equal(round.honour,1);assert.equal(round.active,1);assert.equal(round.windSeed,812);assert.equal(round.sequence,5);
 assert.deepEqual(round.players.map(p=>[p.strokes,p.ball.x,p.ball.z]),Array(4).fill([0,50,80]));
 for(let i=0;i<4;i++)stroke('holed');
 assert.equal(round.phase,'complete');assert.equal(round.scores.length,2);
});
test('earned specials can move three settled opponents without assigning strokes',()=>{
 const r=initialRound(['yoshi','mario','luigi','peach'],{...defaultRules,specialShots:true});
 for(const p of r.players){p.energy=100;p.strokes=1;}
 const c=shotCommand(r,{club:'driver',aim:0,power:.8,spin:0,shape:0,special:'yoshi'});
 const partners=r.players.slice(1).map(p=>({seat:p.seat,x:p.ball.x+2,y:p.ball.y,z:p.ball.z-5,nextEffect:'egg'}));
 const result={...r.players[0].ball,mode:'rest',partners};
 assert.equal(commandAllowed(r,c,0),true);assert.equal(validResult(r,c,result),true);
 assert.equal(validResult(r,{...c,special:undefined},result),false);
 assert.equal(validResult(r,c,{...result,partners:[partners[0],partners[0]]}),false);
 const normalized=resultPayload(result),reversed=resultPayload({...result,partners:[...partners].reverse()});
 assert.ok(sameResult(normalized,reversed));assert.ok(finishShot(r,c,normalized,reversed));
 assert.equal(r.players[0].energy,0);assert.deepEqual(r.players.map(p=>p.strokes),[2,1,1,1]);
 assert.deepEqual(r.players.slice(1).map(p=>p.ball.nextEffect),['egg','egg','egg']);
});
