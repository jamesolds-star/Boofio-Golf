import {lieCode} from './ball_motion.mjs';
import {puttSetting} from './putting.mjs';

// The original 16.1 ft Bonny lie has the same pin on each return to 30 ft.
// The 100 and 200 ft scales put it at 16% and 8%, even though the green
// ends at about 70 ft in that direction. Keep the two measurements separate.
export function gaugeReach(club,range,driverYards,displayUnit='yd'){
 if(club==='putter'){
  const setting=puttSetting(range);
  // The original short/middle/long tutorial triplet has 1:3:6 ranges;
  // the v4 imperial selector reads 30:100:200 ft. Each setting owns its scale.
  return displayUnit==='yd' && setting?setting.feet*.3048:range;
 }
 if(club==='driver' && driverYards>0)return driverYards*.9144;
 return range;
}

// A transverse grade is measured in screen-right coordinates at address.
// The two Bonny putter controls are straight. The stroke gain is an image
// fit on Ridgerock 7 and Dunes 10, bounded at the largest incline04 tutorial displacement.
// Its response on other grades/stance positions is still being calibrated.
export function gaugeBend(ground,x,z,aim,club){
 if(club==='putter')return 0;
 const sideX=-Math.cos(aim)*.45,sideZ=Math.sin(aim)*.45;
 const right=ground(x+sideX,z+sideZ),left=ground(x-sideX,z-sideZ);
 if(!Number.isFinite(right)||!Number.isFinite(left))return 0;
 const grade=(right-left)/.9;
 const nativePixels=Math.max(-58,Math.min(58,-grade*212));
 return Math.round(nativePixels*2)/2*162/192;
}

const greenSurfaceIds=Uint8Array.from({length:256},(_,id)=>lieCode(id)===1?1:0);

// Walk the actual surface lattice. A boundary is the first crossing of a
// texel edge, independent of frame rate or the length of the selected club.
export function greenBands(terrain,x,z,aim,range,targetHole){
 if(!Number.isFinite(range)||range<=0||!Number.isFinite(aim))return [];
 const {resolution:n,world_size:size}=terrain.c,cell=size/n;
 const membership=targetHole && terrain.mapMembership;
 const ux=x/cell+n/2,uz=z/cell+n/2,dx=Math.sin(aim),dz=Math.cos(aim);
 let ix=Math.floor(ux),iz=Math.floor(uz);
 const sx=Math.sign(dx),sz=Math.sign(dz);
 const stepX=Math.abs(dx)>1e-10?cell/Math.abs(dx):Infinity;
 const stepZ=Math.abs(dz)>1e-10?cell/Math.abs(dz):Infinity;
 let nextX=Number.isFinite(stepX)?Math.abs(ix+(sx>0?1:0)-ux)*stepX:Infinity;
 let nextZ=Number.isFinite(stepZ)?Math.abs(iz+(sz>0?1:0)-uz)*stepZ:Infinity;
 let position=0,start=null;
 const bands=[];
 while(position<range && ix>=0 && iz>=0 && ix<n && iz<n){
  let green=greenSurfaceIds[terrain.rawSurface[(iz*n+ix)*4]];
  if(green && membership){
   const m=membership.width;
   const index=Math.floor(iz*m/n)*m+Math.floor(ix*m/n);
   green=membership.data[index*4]===targetHole;
  }
  if(green && start===null)start=position;
  if(!green && start!==null){
   if(position>start)bands.push([start/range,position/range]);
   // The v4 gaugeGreen node receives a single pair of distance bounds.
   if(targetHole && bands.length)return bands;
   start=null;
  }
  position=Math.min(nextX,nextZ,range);
  if(position===nextX){ix+=sx;nextX+=stepX;}
  if(position===nextZ){iz+=sz;nextZ+=stepZ;}
 }
 if(start!==null && position>start)bands.push([start/range,position/range]);
 return bands;
}

// At native cadence, Mario's Rookie driver and wedge both pause 15 frames
// after lock. Their white sweep crossed a full scale in 1.548 / 1.554 s;
// a held-out Dunes 6I gave 1.549 s. Bonny's abbreviated drive skips it.
export const shapeHoldMs=500;
export const shapeScaleMs=1550;
export function shapingDuration(power,abbreviated){
 return abbreviated?270:shapeHoldMs+shapeScaleMs*Math.max(0,Math.min(1,power));
}
export function shapingFraction(elapsed,power,abbreviated){
 if(abbreviated)return Math.max(0,Math.min(1,elapsed/270));
 return Math.max(0,Math.min(1,(elapsed-shapeHoldMs)/(shapeScaleMs*Math.max(.02,power))));
}
