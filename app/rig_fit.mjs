import * as T from 'three';
import {fitShaftAxis} from './equipment_math.mjs';

// Upload the same palette Three computes, once per actual Float32 pose change.
// Each skinned golfer can keep its address or held reaction pose for hundreds of frames.
export function retainSkinPalette(skeleton){
 const offset=new T.Matrix4(),identity=new T.Matrix4();
 let lastTexture=null;
 skeleton.update=function(){
  const {boneMatrices,boneTexture,bones,boneInverses}=this;
  let changed=boneTexture!==lastTexture;
  for(let i=0;i<bones.length;i++){
   const elements=offset.multiplyMatrices(bones[i]?.matrixWorld??identity,boneInverses[i]).elements;
   for(let j=0;j<16;j++){
    const index=16*i+j,value=Math.fround(elements[j]);
    if(value!==boneMatrices[index]){boneMatrices[index]=value;changed=true;}
   }
  }
  if(changed && boneTexture)boneTexture.needsUpdate=true;
  lastTexture=boneTexture;
 };
}

export function compensateGripScale(binding,twist){
 const {model,grip,rightGrip,head,gripEnd,shaftRoot,fixedAnchor,referenceGrip,referenceModel}=binding;
 // A matrix decomposed from animated, nonuniform parent scale can supply a
 // non-unit wrist quaternion. Passing it to Matrix4.compose stretches the club.
 if(Math.abs(model.quaternion.lengthSq()-1)<1e-9 || !referenceGrip || !referenceModel)return;
 const left=grip.getWorldPosition(new T.Vector3()),right=rightGrip?.getWorldPosition(new T.Vector3())??left;
 const direction=fitShaftAxis(left.toArray(),right.toArray(),head.getWorldPosition(new T.Vector3()).toArray());
 if(!direction)return;
 const target=new T.Vector3(...direction),axis=shaftRoot.clone().sub(gripEnd).normalize();
 const wrist=grip.getWorldQuaternion(new T.Quaternion()).normalize();
 wrist.multiply(referenceGrip.clone().normalize().invert()).multiply(referenceModel.clone().normalize());
 model.quaternion.setFromUnitVectors(axis.applyQuaternion(wrist).normalize(),target).multiply(wrist);
 model.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(target,(twist-binding.referenceTwist)*Math.PI/180)).normalize();
 model.position.copy(left).lerp(right,.5).sub(fixedAnchor.clone().applyQuaternion(model.quaternion));
 model.updateMatrixWorld(true);
 applyContactRotation(binding,new T.Quaternion());
}


// The grip below club_center is the equipment branch. The opposite wrist
// carries a separate marker, which can leave the shaft during a one-hand swing.
export function clubRig(actor){
 const center=actor.getObjectByName('club_center');
 const primary=center?.children.find(b=>/^club_grip_[LR]$/.test(b.name));
 if(!primary)throw Error('Missing native club_center grip');
 const side=primary.name.slice(-1),other=side==='L'?'R':'L';
 return {grip:primary,head:actor.getObjectByName('club_head_'+side),rightGrip:actor.getObjectByName('club_grip_'+other)};
}

export function containGrip(binding){
  const {grip,rightGrip,shaftRoot,gripEnd,fixedAnchor}=binding;
  if(!rightGrip || !fixedAnchor)return;
  const span=shaftRoot.distanceTo(gripEnd);
  const hands=grip.getWorldPosition(new T.Vector3()).distanceTo(rightGrip.getWorldPosition(new T.Vector3()));
  const margin=Math.min(span/2,hands/2+.006);
  const depth=T.MathUtils.clamp(fixedAnchor.distanceTo(gripEnd),margin,span-margin);
  fixedAnchor.copy(shaftRoot).sub(gripEnd).normalize().multiplyScalar(depth).add(gripEnd);
}

// Tilt the rigid club about the grip midpoint. Keep the correction in model
// coordinates so the same fitted grip follows the hands throughout this swing.
export function contactRotation(binding,target,limit=.14){
  const {model,fixedAnchor,face}=binding;
  const pivot=model.localToWorld(fixedAnchor.clone()),lever=model.localToWorld(face.clone()).sub(pivot);
  const radius=lever.length(),horizontal=Math.hypot(lever.x,lever.z);
  if(!horizontal || !radius)return null;
  const y=T.MathUtils.clamp(target.y-pivot.y,-radius,radius);
  const scale=Math.sqrt(Math.max(0,radius*radius-y*y))/horizontal;
  const wanted=new T.Vector3(lever.x*scale,y,lever.z*scale);
  const inv=model.quaternion.clone().invert();
  const turn=new T.Quaternion().setFromUnitVectors(lever.applyQuaternion(inv).normalize(),wanted.applyQuaternion(inv).normalize());
  const angle=turn.angleTo(new T.Quaternion());
  if(angle>limit)turn.slerp(new T.Quaternion(),1-limit/angle);
  return turn;
}
export function applyContactRotation(binding,q=binding.contactRotation){
  const {model,fixedAnchor,grip,rightGrip,head,face,gripEnd,shaftRoot}=binding;
  if(!q)return;
  const pivot=model.localToWorld(fixedAnchor.clone());
  model.quaternion.multiply(q);
  model.position.copy(pivot).sub(fixedAnchor.clone().applyQuaternion(model.quaternion));
  model.updateMatrixWorld(true);
  const end=model.localToWorld(gripEnd.clone()),root=model.localToWorld(shaftRoot.clone());
  const segment=new T.Line3(end,root);
  binding.lastGripError=Math.max(...[grip,rightGrip||grip].map(bone=>{
    const point=bone.getWorldPosition(new T.Vector3());
    return segment.closestPointToPoint(point,true,new T.Vector3()).distanceTo(point);
  }));
  binding.lastHeadError=model.localToWorld(face.clone()).distanceTo(head.getWorldPosition(new T.Vector3()));
}

// The putter grip markers are separated enough to constrain the shaft axis.
// Pivot about their midpoint, keeping the physical shaft and both segment ends rigid.
export function fitPutterHands(binding,limit=.52){
 const {model,fixedAnchor,grip,rightGrip,gripEnd,shaftRoot}=binding;
 if(!rightGrip || !fixedAnchor)return;
 const left=grip.getWorldPosition(new T.Vector3()),right=rightGrip.getWorldPosition(new T.Vector3());
 const wanted=left.clone().sub(right);
 if(wanted.lengthSq()<.0025)return;
 wanted.normalize();
 const axis=shaftRoot.clone().sub(gripEnd).normalize().applyQuaternion(model.quaternion);
 if(axis.dot(wanted)<0)wanted.negate();
 const turn=new T.Quaternion().setFromUnitVectors(axis,wanted);
 const angle=turn.angleTo(new T.Quaternion());
 if(angle>limit)turn.slerp(new T.Quaternion(),1-limit/angle);
 const pivot=model.localToWorld(fixedAnchor.clone());
 model.quaternion.premultiply(turn);
 model.position.copy(pivot).sub(fixedAnchor.clone().applyQuaternion(model.quaternion));
 model.updateMatrixWorld(true);
 const shaft=new T.Line3(model.localToWorld(gripEnd.clone()),model.localToWorld(shaftRoot.clone()));
 binding.lastGripError=Math.max(...[left,right].map(p=>shaft.closestPointToPoint(p,true,new T.Vector3()).distanceTo(p)));
}

// For a digitless mitten, intersect the rendered wrist/elbow surface with the
// native shaft plane through its grip-facing pad. The convex section bridges
// the seam between separately weighted hand and forearm triangles.
function mittenCentre(actor,bone,origin,axis){
 const u=new T.Vector3(1,0,0);
 if(Math.abs(u.dot(axis))>.8)u.set(0,1,0);
 u.addScaledVector(axis,-u.dot(axis)).normalize();
 const v=new T.Vector3().crossVectors(axis,u),cuts=[];
 actor.traverse(mesh=>{
  if(!mesh.visible || !mesh.isSkinnedMesh)return;
  const g=mesh.geometry,w=g.attributes.skinWeight,joints=g.attributes.skinIndex;
  const joint=mesh.skeleton.bones.indexOf(bone);if(joint<0)return;
  const points=new Array(w.count),sides=new Float64Array(w.count);
  for(let i=0;i<w.count;i++){
   let weight=0;
   for(let j=0;j<4;j++)if(joints.getComponent(i,j)===joint)weight+=w.getComponent(i,j);
   if(weight<.44)continue;
   points[i]=mesh.localToWorld(mesh.getVertexPosition(i,new T.Vector3())).sub(origin);
   sides[i]=points[i].dot(axis);
  }
  const n=g.index?.count??w.count;
  for(let k=0;k<n;k+=3){
   const ids=g.index?[g.index.getX(k),g.index.getX(k+1),g.index.getX(k+2)]:[k,k+1,k+2];
   for(let j=0;j<3;j++){
    const a=ids[j],b=ids[(j+1)%3];
    if(!points[a]||!points[b]||(sides[a]>0)===(sides[b]>0))continue;
    const p=points[a].clone().lerp(points[b],sides[a]/(sides[a]-sides[b]));
    cuts.push(new T.Vector2(p.dot(u),p.dot(v)));
   }
  }
 });
 if(cuts.length<4)return null;
 cuts.sort((a,b)=>a.x-b.x || a.y-b.y);
 const chain=points=>{
  const hull=[];
  for(const p of points){
   while(hull.length>=2){
    const a=hull.at(-2),b=hull.at(-1);
    if((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)>1e-10)break;
    hull.pop();
   }
   hull.push(p);
  }
  hull.pop();return hull;
 };
 const hull=chain(cuts).concat(chain(cuts.reverse()));
 const area=T.ShapeUtils.area(hull);if(Math.abs(area)<1e-8)return null;
 const centre=new T.Vector2();
 for(let i=0;i<hull.length;i++){
  const a=hull[i],b=hull[(i+1)%hull.length],cross=a.cross(b);
  centre.x+=(a.x+b.x)*cross;centre.y+=(a.y+b.y)*cross;
 }
 centre.multiplyScalar(1/(6*area));
 return origin.clone().addScaledVector(u,centre.x).addScaledVector(v,centre.y);
}

// A single-handed club follows the digit pad surfaces. Keep local landmarks on
// their own animated joints so bending fingers and nonuniform parent scales survive.
export function prepareGrasp(actor,id){
 if(!['donkey','soba','hakkun','heyho'].includes(id) || actor.userData.grasp)return;
 const native=clubRig(actor).grip,side=native.name.slice(-1);
 const names=id==='hakkun'?['elbow']:id==='heyho'?['wrist']:['thumb3','middle3'];
 const pads=[];let section=false;
 actor.updateMatrixWorld(true);
 const reference=native.getWorldPosition(new T.Vector3());
 for(const name of names){
  const bone=actor.getObjectByName(name+'_'+side);if(!bone)return;
  const samples=[],p=new T.Vector3();
  actor.traverse(mesh=>{
   if(!mesh.visible || !mesh.isSkinnedMesh)return;
   const index=mesh.skeleton.bones.indexOf(bone);if(index<0)return;
   const {skinIndex,skinWeight}=mesh.geometry.attributes;
   for(let i=0;i<skinIndex.count;i++){
    let weighted=false;
    for(let j=0;j<4;j++)if(skinIndex.getComponent(i,j)===index && skinWeight.getComponent(i,j)>.44)weighted=true;
    if(weighted){
     mesh.localToWorld(mesh.getVertexPosition(i,p));
     samples.push({distance:p.distanceToSquared(reference),point:p.clone(),mesh,vertex:i});
    }
   }
  });
  if(!samples.length)return;
  samples.sort((a,b)=>a.distance-b.distance);
  // Select the surface facing the grip, rather than the centroid of an entire forearm.
  const count=Math.max(1,Math.ceil(samples.length/4)),centre=new T.Vector3();
  for(let i=0;i<count;i++)centre.add(samples[i].point);
  centre.multiplyScalar(1/count);
  if(names.length===1){
   const axis=clubRig(actor).head.getWorldPosition(new T.Vector3()).sub(reference).normalize();
   const inside=mittenCentre(actor,bone,centre,axis);
   if(inside){centre.copy(inside);section=true;}
  }
  if(names.length===1){pads.push({bone,point:bone.worldToLocal(centre),weight:1});continue;}
  // Skin the mean of the actual pad vertices with all their original weights.
  // Linearity lets us collapse thousands of vertex evaluations to one point per
  // contributing bone. The fingertips retain the wrist's secondary influence.
  const influences=new Map(),bindPoint=new T.Vector3();
  for(const sample of samples.slice(0,count)){
   const {mesh,vertex}=sample,attributes=mesh.geometry.attributes;
   for(let j=0;j<4;j++){
    const weight=attributes.skinWeight.getComponent(vertex,j)/count;
    if(!weight)continue;
    const idx=attributes.skinIndex.getComponent(vertex,j),joint=mesh.skeleton.bones[idx];
    const pad=influences.get(joint)??{bone:joint,point:new T.Vector3(),weight:0};
    bindPoint.fromBufferAttribute(attributes.position,vertex).applyMatrix4(mesh.bindMatrix).applyMatrix4(mesh.skeleton.boneInverses[idx]);
    pad.point.addScaledVector(bindPoint,weight);pad.weight+=weight;influences.set(joint,pad);
   }
  }
  for(const pad of influences.values()){pad.point.divideScalar(pad.weight);pads.push(pad);}
 }
 const marker=new T.Object3D();native.add(marker);
 actor.userData.grasp={native,pads,marker,padWeight:pads.reduce((sum,pad)=>sum+pad.weight,0),method:section?'weighted shaft-plane section':'linearly skinned digit surfaces'};
}
const graspCentre=new T.Vector3(),graspPoint=new T.Vector3();
export function updateGrasp(actor){
 const fit=actor.userData.grasp;if(!fit)return;
 graspCentre.set(0,0,0);
 for(const {point,bone,weight} of fit.pads)graspCentre.addScaledVector(bone.localToWorld(graspPoint.copy(point)),weight);
 fit.marker.position.copy(fit.native.worldToLocal(graspCentre.multiplyScalar(1/fit.padWeight)));
 fit.marker.updateMatrixWorld(true);
}

// Both wrist branches descend from spine1. Rotate the upper body about that
// joint while keeping the native arm, wrist, finger and leg transforms intact.
const worldParent=new T.Quaternion(),bendRotation=new T.Quaternion(),bendAxis=new T.Vector3();
const appliedPostures=new WeakMap();
export function setPuttPosture(joint,axis,angle){
 let pose=appliedPostures.get(joint);
 if(pose && joint.quaternion.equals(pose.applied))joint.quaternion.copy(pose.original);
 if(!angle){appliedPostures.delete(joint);return;}
 if(!pose){
  pose={original:new T.Quaternion(),applied:new T.Quaternion()};appliedPostures.set(joint,pose);
 }
 pose.original.copy(joint.quaternion);
 joint.parent.getWorldQuaternion(worldParent).normalize().invert();
 bendAxis.copy(axis).applyQuaternion(worldParent).normalize();
 joint.quaternion.premultiply(bendRotation.setFromAxisAngle(bendAxis,angle)).normalize();
 pose.applied.copy(joint.quaternion);
}
