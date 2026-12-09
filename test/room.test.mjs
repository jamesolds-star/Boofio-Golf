import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialRound,commandAllowed,validResult,finishShot} from '../room.mjs';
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
