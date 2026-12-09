import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

export function makeSpecialField(kind,position,points,assets,ground,now){
 const group=new T.Group(),items=[],materials=[],skeletons=[];
 const {x,y,z}=position;
 function sprite(texture,color,opacity,additive=false){
  const material=new T.SpriteMaterial({map:texture,color,opacity,transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending});
  materials.push(material);
  const object=new T.Sprite(material);group.add(object);return object;
 }
 if(kind==='bomb'){
  for(const point of points){
   const object=clone(assets.model.scene);object.visible=true;
   object.traverse(o=>{if(o.isSkinnedMesh)skeletons.push(o.skeleton);});
   group.add(object);
   const animator=new T.AnimationMixer(object);
   animator.clipAction(assets.model.animations[0]).play();
   const flash=sprite(assets.shock3,0xffcd62,1,true);flash.visible=false;
   items.push({object,point,animator,flash});
  }
 }else if(kind==='lightning'){
  for(let i=0;i<7;i++){
   const a=i*2.4,r=2*Math.sqrt(i),cloud=sprite(assets.test_reduce_a,0x514063,.87);
   cloud.position.set(x+Math.cos(a)*r,y+8+.5*Math.sin(a),z+Math.sin(a)*r);
   cloud.scale.set(8,4,1);items.push({cloud});
  }
  const bolt=sprite(assets.lightning_04,0xd9bbff,.95,true);
  bolt.position.set(x,y+4,z);bolt.scale.set(3.2,8,1);items.push({bolt});
 }else if(kind==='smoke'){
  for(let i=0;i<22;i++){
   const angle=i*2.39996,r=9*Math.sqrt(i/21),px=x+Math.cos(angle)*r,pz=z+Math.sin(angle)*r;
   const floor=ground(px,pz,y);if(!Number.isFinite(floor))continue;
   const cloud=sprite(assets.smoke,0xd6d2c9,.68);
   items.push({cloud,px,pz,floor,angle});
  }
 }
 const advance=time=>{
  const t=Math.max(0,(time-now)/1000);
  for(const [i,item] of items.entries()){
   if(item.object){
    const {object,point,animator,flash}=item;
    object.visible=!point.spent;
    if(point.spent){
     item.hitAt??=t;
     const age=t-item.hitAt;flash.visible=age<.34;
     flash.position.set(point.x,point.y+.7,point.z);flash.scale.setScalar(1+age*13);
     flash.material.opacity=Math.max(0,1-age/.34);continue;
    }
    const h=Math.max(0,3.6-t*3.8);
    object.position.set(point.x,point.y+h,point.z);animator.setTime(t);
    if(!h && !item.landed){
      object.traverse(n=>{if(n.isMesh && n.name.startsWith('parachute'))n.visible=false;});item.landed=true;
    }
   }else if(item.bolt){
    item.bolt.visible=t%1.1<.16;
    if(item.bolt.visible){const cell=Math.floor(t*32)%8;assets.lightning_04.offset.set((cell%4)/4,Math.floor(cell/4)/2);}
   }else if(kind==='smoke'){
    const {cloud,angle,px,pz,floor}=item,phase=t*.48+angle;
    cloud.position.set(px+.45*Math.sin(phase),floor+1.25+.55*Math.cos(phase),pz+.35*Math.cos(phase));
    cloud.scale.setScalar((4.2+(i%4)*.65)*(1+.1*Math.sin(phase))*Math.min(1,.3+t*2.5));
    cloud.material.rotation=.17*Math.sin(phase);cloud.material.opacity=.64+.12*Math.cos(phase);
   }
  }
 };
 advance(now);
 return {group,advance,dispose(){group.removeFromParent();for(const s of skeletons)s.dispose();for(const m of materials)m.dispose();}};
}
