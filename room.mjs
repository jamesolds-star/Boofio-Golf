import {acceptsShot,assetVersion,schemaVersion} from './app/round_state.mjs';
import {ballRadius} from './app/ball_motion.mjs';
import {CLUBS as legacyClubs} from './app/physics.mjs';
import {currentRatings,additionalClubBases,standardRatings,specialShots} from './app/standard_ratings.mjs';
import hole from './hole.json' with {type:'json'};

const CLUBS={...legacyClubs,...additionalClubBases};
export const roster=Object.keys(standardRatings);
export const defaultRules={course:'course01',start:1,holes:1,tee:0,pin:0,wind:'normal',format:'stroke',specialShots:false};
export const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
export async function digest(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('');}
export function validRules(r,count){
 return r&&Object.keys(r).every(k=>Object.hasOwn(defaultRules,k))&&
  ['course01','course02','course03','course04','course05','course08'].includes(r.course)&&
  Number.isInteger(r.start)&&r.start>=1&&r.start<=18&&Number.isInteger(r.holes)&&r.holes>=1&&r.start+r.holes<=19&&
  Number.isInteger(r.tee)&&r.tee>=0&&r.tee<=(r.course==='course01'?4:3)&&
  Number.isInteger(r.pin)&&r.pin>=0&&r.pin<4&&[0,2,-2,5,'head4','breeze2','light','normal','strong','veryStrong'].includes(r.wind)&&
  (r.format==='stroke'||r.format==='match'&&count===2)&&typeof r.specialShots==='boolean';
}
export function freezeHoles(course,rules){
 const positions=[];
 for(let index=rules.start-1;index<rules.start-1+rules.holes;index++){
  const tee=course.tee[index*5+rules.tee],cup=course.cup[index*4+rules.pin];
  if(![tee,cup].every(p=>p&&!p.possible_placeholder&&Array.isArray(p.position)&&p.position.length===3&&p.position.every(Number.isFinite)))return null;
  positions.push({tee:tee.position,cup:cup.position,par:course.pars[index]});
 }
 return positions;
}
function beginHole(r,position,honour){
 r.cup={x:position.cup[0],z:position.cup[2]};r.par=position.par??4;r.active=r.honour=honour;
 r.seed=1009*(r.hole+1)+Number(r.course.slice(-2));r.penalties=r.players.map(()=>0);
 r.zones=[];
 const [x,y,z]=position.tee;
 for(const p of r.players){p.strokes=0;p.ball={x,y:y+ballRadius,z,holed:false};}
}
export function initialRound(golfers,rules=defaultRules,positions=[hole],windSeed=crypto.getRandomValues(new Uint32Array(1))[0]){
 const firstHole=rules.start-1;
 const r={version:schemaVersion,assetVersion,ratingVersion:currentRatings,course:rules.course,hole:firstHole,firstHole,
  lastHole:firstHole+rules.holes-1,tee:rules.tee,pin:rules.pin,wind:rules.wind,format:rules.format,
  sequence:0,phase:'ready',specialRules:rules.specialShots,windSeed:windSeed>>>0,scores:[],
  players:golfers.map((golfer,seat)=>({seat,golfer,equipment:golfer,energy:75,withdrawn:false}))};
 beginHole(r,positions[0],0);return r;
}
export function commandAllowed(r,c,seat){
 return !!c&&!r.players[seat]?.withdrawn&&Object.keys(c).every(k=>['version','assetVersion','course','hole','tee','pin','sequence','player','equipment','seed','club','aim','power','spin','shape','loft','rated','ratingVersion','sections','puttRange','halfShot','special'].includes(k))&&acceptsShot(r,c,seat,CLUBS);
}
export function validResult(r,c,obs){
 const start=r.players[c.player]?.ball;
 if(!start||!obs||!['rest','holed','penalty'].includes(obs.mode)||![obs.x,obs.y,obs.z].every(Number.isFinite)||
  Math.hypot(obs.x-start.x,obs.z-start.z)>650||Math.abs(obs.y-start.y)>=250||obs.mode==='holed'&&Math.hypot(obs.x-r.cup.x,obs.z-r.cup.z)>=.09)return false;
 const kind=c.special&&specialShots[c.special]?.[1],partners=obs.partners??[],z=obs.zone;
 if(!Array.isArray(partners)||partners.length>=r.players.length||new Set(partners.map(p=>p?.seat)).size!==partners.length)return false;
 for(const p of partners){
  const other=r.players[p?.seat];
  if(!r.specialRules||!['strike','egg','star','haunt','fruit','skipper','stinger','bomb'].includes(kind)||
   !Number.isInteger(p?.seat)||!other||p.seat===c.player||other.withdrawn||other.ball.holed||!other.strokes||
   ![p.x,p.y,p.z].every(Number.isFinite)||Math.hypot(p.x-other.ball.x,p.z-other.ball.z)>350||Math.abs(p.y-other.ball.y)>180)return false;
  if(p.nextEffect!=null&&p.nextEffect!==other.ball.nextEffect&&(!['egg','star','haunt'].includes(kind)||p.nextEffect!==kind))return false;
 }
 if(z!==undefined){
  if(!r.specialRules||!['smoke','ice','bomb','lightning'].includes(kind)||z?.kind!==kind||
   ![z.x,z.z].every(Number.isFinite)||z.y!=null&&!Number.isFinite(z.y)||Math.hypot(z.x-start.x,z.z-start.z)>650)return false;
  if(z.points!==undefined&&(!Array.isArray(z.points)||kind!=='bomb'&&z.points.length||z.points.length>5||
   !z.points.every(pt=>pt&&[pt.x,pt.y,pt.z].every(Number.isFinite)&&typeof pt.spent==='boolean'&&Math.hypot(pt.x-z.x,pt.z-z.z)<10)))return false;
 }
 return true;
}
export function resultPayload(obs){
 const point=o=>({x:o.x,...(o.y==null?{}:{y:o.y}),z:o.z});
 const partners=(obs.partners??[]).map(p=>({...point(p),seat:p.seat,...(p.nextEffect?{nextEffect:p.nextEffect}:{})})).sort((a,b)=>a.seat-b.seat);
 return {...point(obs),mode:obs.mode,...(partners.length?{partners}:{}),
  ...(obs.zone?{zone:{...point(obs.zone),kind:obs.zone.kind,...(obs.zone.points?.length?{points:obs.zone.points.map(p=>({...point(p),spent:p.spent}))}:{})}}:{})};
}
export function sameResult(a,b){
 const close=(u,v)=>Math.hypot(u.x-v.x,(u.y??0)-(v.y??0),u.z-v.z)<=.035;
 const ap=a.partners??[],bp=b.partners??[];
 if(a.mode!==b.mode||!close(a,b)||ap.length!==bp.length||!!a.zone!==!!b.zone)return false;
 if(!ap.every((p,i)=>p.seat===bp[i].seat&&p.nextEffect===bp[i].nextEffect&&close(p,bp[i])))return false;
 if(a.zone){
  const ap=a.zone.points??[],bp=b.zone.points??[];
  if(a.zone.kind!==b.zone.kind||!close(a.zone,b.zone)||ap.length!==bp.length||!ap.every((p,i)=>p.spent===bp[i].spent&&close(p,bp[i])))return false;
 }
 return true;
}
export function nextTurn(r,after=r.active){
 // Ties follow the existing order cyclically. Remaining tee shots precede all approaches.
 const n=r.players.length,remaining=Array.from({length:n},(_,i)=>r.players[(after+1+i)%n]).filter(p=>!p.withdrawn&&!p.ball.holed);
 const opening=remaining.find(p=>!p.strokes);
 if(opening)return opening.seat;
 const away=p=>Math.hypot(p.ball.x-r.cup.x,p.ball.z-r.cup.z);
 return remaining.reduce((best,p)=>!best||away(p)>away(best)?p:best,null)?.seat??null;
}
export function finishShot(r,c,a,b,positions=[hole]){
 if(!commandAllowed(r,c,c.player)||!validResult(r,c,a)||b&&(!validResult(r,c,b)||!sameResult(a,b)))return false;
 const actor=r.players[c.player];
 actor.strokes++;if(c.special)actor.energy=0;
 if(a.mode==='penalty'){actor.strokes++;r.penalties[c.player]++;}
 else{actor.ball={x:a.x,y:a.y,z:a.z,holed:a.mode==='holed'};if(actor.ball.holed&&r.specialRules)actor.energy=Math.min(100,actor.energy+25);}
 delete actor.ball.nextEffect;
 r.zones=(r.zones??[]).filter(z=>z.seat===c.player);
 if(a.zone)r.zones.push({...a.zone,seat:c.player});
 for(const {seat,x,y,z,nextEffect} of a.partners??[]){
  r.players[seat].ball={x,y,z,holed:false,...(nextEffect?{nextEffect}:{})};
 }
 if(c.club!=='putter')r.seed=(Math.imul(1664525,r.seed)+1013904223)>>>0;
 r.sequence++;
 advanceTurn(r,positions);return true;
}
export function advanceTurn(r,positions){
 const next=nextTurn(r);
 if(next!==null){r.active=next;return;}
 r.scores.push({hole:r.hole,strokes:r.players.map(p=>p.withdrawn&&!p.ball.holed?null:p.strokes)});
 const lead=r.format==='match'?Math.abs(r.scores.reduce((n,row)=>n+Math.sign(row.strokes[1]-row.strokes[0]),0)):0;
 if(r.hole===r.lastHole||lead>r.lastHole-r.hole){r.phase='complete';return;}
 const n=r.players.length;
 const honour=Array.from({length:n},(_,i)=>r.players[(i+r.honour)%n]).filter(p=>!p.withdrawn)
  .reduce((best,p)=>!best||p.strokes<best.strokes?p:best,null).seat;
 r.hole++;beginHole(r,positions[r.hole-r.firstHole],honour);
}
