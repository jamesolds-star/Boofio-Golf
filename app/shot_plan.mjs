// The overhead planning view uses the live course and the active player's heading.
// Draw the range scale in world coordinates so it follows zoom, camera and aim.
import * as T from 'three';
import {formatGolfDistance} from './hole_distance.mjs';
import {gameFrame} from './render_resolution.mjs';

const canvas=document.getElementById('planOverlay');
const ctx=canvas.getContext('2d');
const point=new T.Vector3();
const finderDirection=new T.Vector3(),finderUp=new T.Vector3(0,1,0);
const viewScale={zoom:1};
let lastPlan='';
export function zoomPlan(direction){
  viewScale.zoom=T.MathUtils.clamp(viewScale.zoom*1.12**direction,.65,1.8);
}
export function resetPlan(){viewScale.zoom=1;lastPlan='';}
export function planCamera(ball,forward,range){
  const span=Math.max(range,8)/viewScale.zoom;
  const target=ball.clone().addScaledVector(forward,span*.52);
  const position=target.clone().addScaledVector(forward,-span*.025);
  position.y+=span*1.55;
  return {position,target,fov:40};
}
export function drawPlan(camera,ball,forward,cup,range,ground,portrait,unit='yd'){
  const {width:w,height:h,ratio:dpr,bufferWidth,bufferHeight}=gameFrame;
  const key=[w,h,dpr,range,ball.x,ball.y,ball.z,cup.x,cup.y,cup.z,forward.x,forward.z,
    portrait.hidden,portrait.complete,portrait.currentSrc,camera.fov,unit,...camera.matrixWorldInverse.elements].join(',');
  if(key===lastPlan)return;
  lastPlan=key;
  if(canvas.width!==bufferWidth||canvas.height!==bufferHeight){
    canvas.width=bufferWidth;canvas.height=bufferHeight;
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const project=(x,y,z)=>{
    point.set(x,y,z).project(camera);
    return [(point.x+1)*w/2,(1-point.y)*h/2];
  };
  const centre=project(ball.x,ball.y,ball.z);
  const x=ball.x+range*forward.x,z=ball.z+range*forward.z;
  const floor=ground(x,z,Infinity);
  const end=project(x,Number.isFinite(floor)?floor:ball.y,z);
  ctx.strokeStyle='rgba(255,255,255,.33)';ctx.lineWidth=h/720;
  const rings=10;
  for(let i=1;i<=rings;i++){
    const radius=range*i/rings;
    ctx.beginPath();
    for(let j=0;j<=96;j++){
      const angle=j*Math.PI/48;
      const xy=project(ball.x+radius*Math.sin(angle),ball.y,ball.z+radius*Math.cos(angle));
      if(!j)ctx.moveTo(...xy);else ctx.lineTo(...xy);
    }
    if(i===rings){ctx.strokeStyle='#fff';ctx.lineWidth=h/145;}
    ctx.stroke();
  }
  ctx.beginPath();ctx.moveTo(...centre);ctx.lineTo(...end);ctx.lineWidth=h/360;ctx.stroke();
  const flag=project(cup.x,cup.y+.2,cup.z);
  function label(text,xy,size,colour){
    ctx.font='bold '+Math.round(h*size)+'px Logona, sans-serif';ctx.textAlign='center';
    ctx.lineWidth=Math.max(2,h/220);ctx.strokeStyle='#20232a';ctx.strokeText(text,...xy);
    ctx.fillStyle=colour;ctx.fillText(text,...xy);
  }
  label(formatGolfDistance(Math.hypot(cup.x-ball.x,cup.z-ball.z),unit), [flag[0],flag[1]-h*.025],.025,'#76e77f');
  const rise=floor-ball.y;
  const labelX=T.MathUtils.clamp(end[0]+w*.045,w*.1,w*.85),labelY=T.MathUtils.clamp(end[1],h*.1,h*.90);
  label(formatGolfDistance(range,unit),[labelX,labelY],.046,'white');
  label(Number.isFinite(rise)?(Math.abs(rise)<.5?'Level':rise>0?'Uphill':'Downhill'):'No ground',
    [labelX,labelY+h*.033],.023,'white');
  ctx.beginPath();ctx.arc(...centre,h*.023,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
  if(!portrait.hidden && portrait.complete && portrait.naturalWidth)
    ctx.drawImage(portrait,centre[0]-h*.023,centre[1]-h*.023,h*.046,h*.046);
}

// The range finder observes the terrain from the player's lie. Its reading follows
// the sight line, including deck support and gaps between the Summit platforms.
let pitch=-.025,yaw=0,lastFinderStickAt=null;
export function tiltFinder(direction){pitch=T.MathUtils.clamp(pitch+direction*.012,-.55,.28);}
export function steerFinder(x,y,now=performance.now()){
 const dt=lastFinderStickAt===null?0:Math.max(0,Math.min(.05,(now-lastFinderStickAt)/1000));
 lastFinderStickAt=now;
 yaw=T.MathUtils.clamp(yaw-x*.72*dt,-.65,.65);
 pitch=T.MathUtils.clamp(pitch-y*.72*dt,-.55,.28);
}
export function panFinder(direction){yaw=T.MathUtils.clamp(yaw-direction*.012,-.65,.65);}
export function resetFinder(){pitch=-.025;yaw=0;lastFinderStickAt=null;}
export function finderCamera(ball,forward){
  const position=ball.clone();position.y+=1.55;
 finderDirection.copy(forward).applyAxisAngle(finderUp,yaw);
 const target=position.clone().addScaledVector(finderDirection,60);target.y+=60*pitch;
  return {position,target,fov:29};
}
export function readFinder(camera,ball,ground,limit,solids,unit='yd'){
  const from=camera.position,ray=camera.getWorldDirection(point);
  const cross=t=>{
    const y=from.y+ray.y*t;
    return ground(from.x+ray.x*t,from.z+ray.z*t,y+1)-y;
  };
  let hi=1,lo=0;
  for(;hi<=limit;hi+=1.5){
    if(cross(hi)>=0)break;
    lo=hi;
  }
  const terrainHit=hi<=limit;
  for(let i=0;terrainHit && i<8;i++){
    const mid=(lo+hi)/2;
    if(cross(mid)>=0)hi=mid;else lo=mid;
  }
  const hit=solids?.sightDistance(from,ray,terrainHit?hi:limit);
  if(hit!=null)hi=hit;else if(!terrainHit)return '—';
  const rise=from.y+ray.y*hi-ball.y;
  const vertical=unit==='yd'?'ft':'m';
  return formatGolfDistance(hi*Math.hypot(ray.x,ray.z),unit)+'   '+(rise>=0?'↑ ':'↓ ')+formatGolfDistance(Math.abs(rise),vertical,1);
}
