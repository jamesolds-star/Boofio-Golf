import {acceptsShot,assetVersion,schemaVersion} from './app/round_state.mjs';
import {ballRadius} from './app/ball_motion.mjs';
import {CLUBS} from './app/physics.mjs';
import {currentRatings} from './app/standard_ratings.mjs';
import hole from './hole.json' with {type:'json'};
export const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
export async function digest(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');}
export function initialRound(golfers){
 const [x,y,z]=hole.tee;
 return {version:schemaVersion,assetVersion,ratingVersion:currentRatings,course:'course01',hole:0,tee:0,pin:0,cup:{x:hole.cup[0],z:hole.cup[2]},active:0,sequence:0,seed:1010,phase:'ready',specialRules:false,players:golfers.map((golfer,seat)=>({seat,golfer,equipment:golfer,ball:{x,y:y+ballRadius,z,holed:false},strokes:0})),penalties:[0,0]};
}
export function commandAllowed(round,c,seat){
 return c && Object.keys(c).every(k=>['version','assetVersion','course','hole','tee','pin','sequence','player','equipment','seed','club','aim','power','spin','shape','loft','rated','ratingVersion','sections','puttRange'].includes(k)) && acceptsShot(round,c,seat,CLUBS);
}
export function validResult(r,c,obs){
 const start=r.players[c.player].ball;
 return obs && ['rest','holed','penalty'].includes(obs.mode) && [obs.x,obs.y,obs.z].every(Number.isFinite) && Math.hypot(obs.x-start.x,obs.z-start.z)<=650 && Math.abs(obs.y-start.y)<250 && (obs.mode!=='holed'||Math.hypot(obs.x-r.cup.x,obs.z-r.cup.z)<.09);
}
export function finishShot(r,c,a,b){
 if(!validResult(r,c,a)||!validResult(r,c,b)||a.mode!==b.mode||Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.035)return false;
 const actor=r.players[c.player],other=r.players[1-c.player];
 actor.strokes++;if(a.mode==='penalty'){actor.strokes++;r.penalties[c.player]++;}else actor.ball={x:a.x,y:a.y,z:a.z,holed:a.mode==='holed'};
 const distance=p=>Math.hypot(p.ball.x-r.cup.x,p.ball.z-r.cup.z);
 if(actor.ball.holed&&other.ball.holed)r.phase='complete';
 else if(!other.ball.holed&&(!other.strokes||actor.ball.holed||distance(other)>=distance(actor)))r.active=other.seat;
 if(c.club!=='putter')r.seed=(Math.imul(1664525,r.seed)+1013904223)>>>0;
 r.sequence++;return true;
}
