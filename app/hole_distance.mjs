// A standard tee's first native approach supplies the intervening waypoints.
// Its authored endpoint can differ from the chosen cup. Headers follow the
// horizontal polyline. The live pin readout and scoring use the actual ball.
export function nominalDistance(route,tee,pin){
 let x=tee[0],z=tee[2],total=0;
 for(let i=1;i<route.length;i++){
  const point=i===route.length-1?pin:route[i];
  total+=Math.hypot(point[0]-x,point[2]-z);x=point[0];z=point[2];
 }
 return total;
}
export function holeHeader(length,unit){
 if(!Number.isFinite(length) || length<=0)return '—';
 return '≈ '+Math.floor(unit==='m'?length:length/.9144)+' '+(unit==='m'?'m':'yd');
}
