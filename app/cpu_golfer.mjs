import {currentRatings,shapeSections} from './standard_ratings.mjs';

const profiles={
 Amateur:{clubs:2,powers:[.48,.7,.92],aims:[0],powerError:.075,aimError:.035,shapeError:.32},
 Pro:{clubs:3,powers:[.38,.56,.74,.92],aims:[-.025,0,.025],powerError:.032,aimError:.014,shapeError:.13},
 Champ:{clubs:3,powers:[.32,.45,.58,.71,.84,.97],aims:[-.02,0,.02],powerError:.009,aimError:.004,shapeError:.035}
};

function randomSource(seed){
 let state=(Number(seed)>>>0)||1;
 return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
}

export function cpuProfile(skill='Champ'){
 return profiles[skill]??profiles.Champ;
}

export function cpuCandidates({skill='Champ',clubs,aim=0,puttRange=null,distance,golfer='mario',ratingVersion=currentRatings,wind='0',special=null}){
 const profile=cpuProfile(skill),available=[...new Set(clubs)].slice(0,profile.clubs);
 const candidates=[];
 for(const club of available){
  // The ordinary long-shot grid starts at 32–48%. Include the actual
  // meter fraction to the cup so even a tap-in is evaluated by real physics.
  const powers=club==='putter' && Number.isFinite(distance) && puttRange>0
   ? [...new Set([Math.max(.02,Math.min(1,distance/puttRange)),...profile.powers])]:profile.powers;
  for(let p=0;p<powers.length;p++)for(let a=0;a<profile.aims.length;a++){
   const power=powers[p],offset=profile.aims[a];
   const shape=skill==='Champ'?([-0.22,0,.22][(p+a)%3]):skill==='Pro'&&p===powers.length-1?(a-1)*.12:0;
   const spin=skill==='Champ'?[-1,0,1][a]:skill==='Pro'&&p===powers.length-1?-1:0;
   candidates.push({club,power,aim:aim+offset,spin:club==='putter'?0:spin,shape:club==='putter'?0:shape,loft:0,wind:String(wind),
    ...(club==='putter'?{puttRange}:{}),rated:true,ratingVersion,golfer});
   if(special&&skill!=='Amateur'&&club!=='putter'&&power>=.74&&offset===0)
    candidates.push({club,power,aim:aim+offset,spin,shape,loft:0,wind:String(wind),special,
     rated:true,ratingVersion,golfer});
  }
 }
 return candidates;
}

export function chooseCpuShot({skill='Champ',clubs,aim=0,puttRange=null,distance,golfer='mario',ratingVersion=currentRatings,wind='0',seed=1,evaluate,sectionCount=shapeSections,special=null}){
 if(typeof evaluate!=='function')throw new TypeError('CPU shot planning requires the live shot evaluator');
 const candidates=cpuCandidates({skill,clubs,aim,puttRange,distance,golfer,ratingVersion,wind,special});
 const rows=candidates.map((command,index)=>({command,index,score:evaluate(command)}))
  .filter(row=>Number.isFinite(row.score)).sort((a,b)=>a.score-b.score||a.index-b.index);
 if(!rows.length)throw new Error('No legal CPU shot candidate could be evaluated');
 const executed=executeCpuShot(rows[0].command,{skill,seed,golfer,ratingVersion,sectionCount});
 return {command:executed,score:rows[0].score,evaluated:rows.length,ranked:rows.slice(0,3).map(row=>({score:row.score,club:row.command.club,power:row.command.power,aim:row.command.aim,spin:row.command.spin,shape:row.command.shape}))};
}

export function executeCpuShot(command,{skill='Champ',seed=1,golfer='mario',ratingVersion=currentRatings,sectionCount=shapeSections}={}){
 const random=randomSource(seed),profile=cpuProfile(skill),putting=command.club==='putter';
 const powerError=profile.powerError*(putting?Math.min(1,command.power/profile.powers[0]):1);
 const executed={...command,
  power:Math.max(putting ? .02 : .08,Math.min(1,command.power+(random()*2-1)*powerError)),
  aim:command.aim+(random()*2-1)*profile.aimError,
  shape:command.club==='putter'?0:Math.max(-1,Math.min(1,command.shape+(random()*2-1)*profile.shapeError)),rated:true,ratingVersion};
 if(executed.club!=='putter'&&!executed.special){
  const count=sectionCount(golfer,executed.power,ratingVersion);
  executed.sections=Array.from({length:count},(_,i)=>[executed.shape*(i%2?-.8:1),ratingVersion<3&&i===count-1?executed.spin*.08:0]);
 }
 return executed;
}
