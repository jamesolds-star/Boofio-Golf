// The recovered message bank distinguishes a landing field from a radial strike.
// These footprints and power cutoffs are provisional until a measured traditional pair is available.
const lightningRadius=12;
export function inField(ball,area,radius){
 return (ball.x-area.x)**2+(ball.z-area.z)**2<radius**2 && Math.abs(ball.y-area.y)<radius;
}

export function thunderPower(ball,club,power,areas,seat){
 return club!=='putter' && power>.8 && areas.some(a=>a.kind==='lightning' && a.seat!==seat && inField(ball,a,lightningRadius));
}

export function bombletsAt(ball,heading,floor){
 const positions=[];
 for(const [lateral,forward] of [[0,0],[-5,3],[4,5],[6,-3],[-3,-6]]){
  const x=ball.x+lateral*Math.cos(heading)+forward*Math.sin(heading);
  const z=ball.z-lateral*Math.sin(heading)+forward*Math.cos(heading);
  const y=floor(x,z,ball.y);
  if(Number.isFinite(y))positions.push({x,y,z,spent:false});
 }
 return positions;
}

export function touchBomblet(ball,points){
 if(ball.mode==='holed'||ball.mode==='penalty')return null;
 const point=points.find(p=>!p.spent && inField(ball,p,2.4));
 if(point)point.spent=true;
 return point??null;
}

export function bombImpulse(ball,point,heading){
 const dx=ball.x-point.x,dz=ball.z-point.z;
 const angle=Math.hypot(dx,dz)>.02?Math.atan2(dx,dz):heading;
 ball.vx=7*Math.sin(angle);ball.vz=7*Math.cos(angle);ball.vy=5;ball.mode='air';
}

// Launch formation comes from the three animated fruit centres at impact.
// Fan angle and carry spread are provisional. The main shot supplies wind,
// curvature, lift and launch speed to all four projectiles.
export function releaseFruit(main,centres,heading){
 if(!centres.length)return [];
 const rightX=Math.cos(heading),rightZ=-Math.sin(heading);
 const offsets=centres.map(p=>({side:p.x*rightX+p.z*rightZ,depth:-p.x*rightZ+p.z*rightX}));
 const range=key=>offsets.reduce(([low,high],p)=>[Math.min(low,p[key]),Math.max(high,p[key])],[Infinity,-Infinity]);
 const [left,right]=range('side'),[back,front]=range('depth');
 const unit=(v,low,high)=>high-low>.001?2*(v-low)/(high-low)-1:0;
 return centres.map((p,i)=>{
  const angle=unit(offsets[i].side,left,right)*.13;
  const speed=.96+.06*unit(offsets[i].depth,back,front);
  const vx=(main.vx*Math.cos(angle)+main.vz*Math.sin(angle))*speed;
  const vz=(main.vz*Math.cos(angle)-main.vx*Math.sin(angle))*speed;
  return {...main,x:p.x,y:p.y,z:p.z,startX:p.x,startY:p.y,startZ:p.z,
   vx,vz,vy:main.vy*speed,specialEffect:'fruit',mode:'air',spent:false};
 });
}
