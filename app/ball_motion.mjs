import {puttLaunchScale} from './putting.mjs';
// ADAT coverage variants share the physical lie. Keep raw IDs for rendering.
// Only the volcano ADAT extends past layer 36. Its last eight named
// variants keep the parent lie while the renderer samples their own pixels.
const volcanoLies=[5,0,4,8,1,5,11,5];
export function lieCode(id){
  if(id>=37 && id<=44)return volcanoLies[id-37];
  if(id>=1 && id<=3)return 1;
  if(id>=5 && id<=7 || id===9 || id===10)return 5;
  if(id>=11 && id<=13)return 11;
  if(id>=14 && id<=16)return 14;
  if(id===18)return 17;
  if(id===20 || id===21)return 19;
  if(id===22 || id===23)return 24;
  return id;
}
const noCup={x:1e10,z:1e10};
const cupRadius=.054,ballRadius=.022;
export function ballMotion(base){
  function launch(ball,club,power,aim,options={}){
    const b=base.launch(ball,club,power,aim,options);
    if(club==='putter' && options.puttRange){
      const scale=puttLaunchScale(options.puttRange);
      b.vx*=scale;b.vz*=scale;
    }
    if(club==='driver' && options.driverScale && options.driverScale!==1){
      const scale=Math.sqrt(options.driverScale);
      b.vx*=scale;b.vy*=scale;b.vz*=scale;
    }
    b.propHits=0;delete b.treeContact;delete b.recovery;
    b.sections=options.sections??null;
    b.specialEffect=options.specialEffect??null;
    b.statusEffect=ball.nextEffect??null;delete b.nextEffect;
    b.partnerHit=false;b.specialLanded=false;
    b.shapeDuration=Math.max(.25,2*b.vy/9.81);
    if(b.specialEffect==='strike' || b.specialEffect==='lightning'){
      const speed=Math.hypot(b.vx,b.vy,b.vz);
      b.vx=Math.sin(aim)*speed*.90;b.vz=Math.cos(aim)*speed*.90;b.vy=speed*.55;
    }
    if(b.specialEffect==='stinger'){
      const flat=Math.hypot(b.vx,b.vz),speed=Math.hypot(flat,b.vy);
      const angle=Math.min(Math.atan2(b.vy,flat),.21);
      b.vx=Math.sin(aim)*speed*Math.cos(angle);b.vz=Math.cos(aim)*speed*Math.cos(angle);b.vy=speed*Math.sin(angle);
    }
    if(club!=='putter' && options.loft){
      const flat=Math.hypot(b.vx,b.vz),v=Math.hypot(flat,b.vy);
      const theta=Math.atan2(b.vy,flat)+Math.max(-1,Math.min(1,options.loft))*8*Math.PI/180;
      b.vx=Math.sin(aim)*v*Math.cos(theta);b.vz=Math.cos(aim)*v*Math.cos(theta);b.vy=v*Math.sin(theta);
    }
    if(options.shocked){b.vx*=.48;b.vy*=.48;b.vz*=.48;b.shocked=true;}else delete b.shocked;
    return b;
  }
  function step(b,ground,cup,dt=base.DT,surface=()=>-1,solids,frozen){
    if(b.mode!=='roll' && b.mode!=='air')return;
    const x=b.x,y=b.y,z=b.z,rolling=b.mode==='roll',vx=b.vx,vy=b.vy,vz=b.vz;
    const priorBounces=b.bounces;
    const priorCarry=b.carry,priorRollout=b.rollout,priorBounceTravel=b.bounceTravel;
    if(b.sections && !rolling && !b.bounces){
      const section=Math.min(b.sections.length-1,Math.floor(b.airTime/b.shapeDuration*b.sections.length));
      const [lateral,vertical]=b.sections[section];
      b.curve=lateral*5;
      b.vy+=vertical*2.2*dt;
    }
    if(!rolling && !b.bounces){
      if(b.statusEffect==='haunt')b.curve=(b.sections?b.curve:0)+2;
      if(b.statusEffect==='egg')b.curve=(b.sections?b.curve:0)+3*Math.sin(b.time*7);
      if((b.specialEffect==='strike'||b.specialEffect==='lightning') && vy<0){
        const brake=Math.exp(-2.4*dt);
        b.vx*=brake;b.vz*=brake;b.vy-=11*dt;
      }
    }
    base.step(b,ground,noCup,dt,(px,pz)=>lieCode(surface(px,pz)));
    if(frozen && frozen(b.x,b.z) && b.mode!=='penalty'){
      if(!rolling && b.bounces>priorBounces && vy<-.8){
        b.mode='air';b.vy=Math.max(b.vy,-vy*.55);
      }else if(rolling && b.mode==='roll'){
        const speed=Math.hypot(b.vx,b.vz);
        if(speed>.02){
          const recover=.68*base.lieFor(lieCode(surface(b.x,b.z))).roll*dt/speed;
          b.vx+=b.vx*recover;b.vz+=b.vz*recover;
        }
      }
    }
    if(b.statusEffect==='star' && b.bounces>priorBounces && b.bounces<=2 && b.mode!=='penalty'){
      b.vx+=(b.bounces===1?1:-1)*Math.min(3,Math.hypot(vx,vz)*.15);b.vy=Math.max(b.vy,1.8);b.mode='air';
    }
    if(b.specialEffect==='skipper' && b.bounces>priorBounces && b.bounces<3 && b.mode!=='penalty'){
      b.mode='air';b.vy=Math.max(1.4,Math.abs(vy)*.55);
    }
    if(b.time>60){b.recovery={reason:'simulation-timeout',time:b.time};return;} // Preserve the terminal timeout even when touching a prop.
    const hit=solids?.({x,y,z},b,ballRadius);
    if(hit){
      const n=hit.normal,tree=hit.key?.includes('/tree/');
      // Gravity can start a downward sweep from zero velocity. Use the
      // actual incident motion for that contact, even at the shot apex.
      let ix=vx,iy=vy,iz=vz;
      if(tree && !rolling && b.bounces===priorBounces){ix=b.vx;iy=b.vy;iz=b.vz;}
      const dot=ix*n.x+iy*n.y+iz*n.z;
      if(dot<0){
        b.x=hit.point.x;b.y=hit.point.y;b.z=hit.point.z;
        b.vx=.64*ix-.94*dot*n.x;b.vz=.64*iz-.94*dot*n.z;
        b.vy=rolling?0:.64*iy-.94*dot*n.y;
        b.mode=rolling?'roll':'air';b.propHits++;b.penalty=false;
        b.rollout=priorRollout+(rolling?Math.hypot(b.x-x,b.z-z):0);
        if(b.bounces!==priorBounces){
          b.bounces=priorBounces;b.bounceTravel=priorBounceTravel;b.carry=priorCarry;
          if(priorCarry===null)b.firstContactX=b.firstContactZ=null;
          b.rollStartX=b.rollStartZ=null;
        }
        if(tree && !rolling){
          const floor=ground(b.x,b.z);
          if((!Number.isFinite(floor)||b.y>floor+2*ballRadius) && Math.hypot(b.vx,b.vy,b.vz)<.3){
            const last=b.treeContact;
            // A normal graze leaves this small contact neighbourhood. Multiple
            // overlapping branches can alternate IDs while the ball is trapped.
            if(!last || b.time-last.seen>.10 || Math.hypot(b.x-last.x,b.y-last.y,b.z-last.z)>4*ballRadius){
              b.treeContact={x:b.x,y:b.y,z:b.z,start:b.time,seen:b.time,count:1};
            }else{
              last.count++;last.seen=b.time;
              if(last.count>=3 && b.time-last.start>=1){
                b.recovery={reason:'unplayable-tree',collider:hit.key,instance:hit.instance,triangle:hit.triangle,
                  normal:[n.x,n.y,n.z],position:[b.x,b.y,b.z],velocity:[b.vx,b.vy,b.vz],
                  support:Number.isFinite(floor)?floor:null,time:b.time,contacts:last.count};
                b.mode='penalty';b.penalty=true;b.vx=b.vy=b.vz=0;
              }
            }
          }else delete b.treeContact;
        }
        return;
      }
    }
    if(b.mode==='rest' && [17,18].includes(surface(b.x,b.z))){b.mode='penalty';b.penalty=true;}
    if(!rolling || b.mode==='penalty')return;
    const dx=b.x-x,dz=b.z-z,length=Math.hypot(dx,dz);
    const fromCup=Math.hypot(x-cup.x,z-cup.z);
    if(fromCup>length+cupRadius || !length)return;
    const ux=dx/length,uz=dz/length,along=(cup.x-x)*ux+(cup.z-z)*uz;
    const side=Math.abs((cup.x-x)*uz-(cup.z-z)*ux);
    if(side>=cupRadius)return;
    const half=Math.sqrt(cupRadius**2-side**2);
    if(along-half>length || along+half<0)return;
    // A centred ball spends longer unsupported than a grazing ball. Estimate
    // whether it drops a radius before reaching the opposite side of the mouth.
    if(2*half>=Math.hypot(vx,vz)*Math.sqrt(2*ballRadius/9.81)){
      b.x=cup.x;b.z=cup.z;b.y=ground(cup.x,cup.z)+ballRadius;b.mode='holed';b.vx=b.vy=b.vz=0;
    }
  }
  function deflectPartner(ball,other,landed,heading){
    const kind=ball.specialEffect,along=kind==='stinger';
    if(!along && !(landed && ['strike','egg','star','haunt','fruit','skipper'].includes(kind)))return null;
    if(ball.partnerHit || !other.strokes || other.mode!=='rest')return null;
    const dx=other.x-ball.x,dz=other.z-ball.z,radius=along?2.5:12;
    const distance=Math.hypot(dx,dz);
    if(distance>=radius || Math.abs(ball.y-other.y)>radius)return null;
    const angle=distance>.02?Math.atan2(dx,dz):heading;
    const moving=launch(other,'wedge',.2,angle);
    moving.statusEffect=null;moving.nextEffect=other.nextEffect;
    const kick=5+7*(1-distance/radius);
    moving.vx=kick*Math.sin(angle);moving.vz=kick*Math.cos(angle);moving.vy=2+kick*.36;
    if(['egg','star','haunt'].includes(kind))moving.nextEffect=kind;
    return moving;
  }
  return {launch,step,deflectPartner,lieFor:id=>base.lieFor(lieCode(id)),shotDeviation:(power,id,...args)=>base.shotDeviation(power,lieCode(id),...args)};
}

export function waterSurface(water,size,x,z,gridHeight){
 if(!water)return NaN;
 const {h,n}=water;
 return gridHeight(x,z,size,n,(i,j)=>{
  const y=h[Math.min(j,n-1)*n+Math.min(i,n-1)];
  return Number.isFinite(y) && y>-8 ? y : NaN;
 });
}

export function waterPenalty(ball,waterY,floor){
 return Number.isFinite(waterY) && ball.y<=waterY+.022 && waterY>floor+.025;
}
