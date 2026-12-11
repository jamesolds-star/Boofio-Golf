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

const wristX=new T.Vector3(),wristY=new T.Vector3(),wristZ=new T.Vector3(),wristBasis=new T.Matrix4();
// Animated, nonuniform parent scales can shear the wrist's world matrix. Build
// an orthonormal grip frame so turning the golfer also turns the rigid club.
export function wristOrientation(grip,out){
 grip.updateWorldMatrix(true,false);
 const matrix=grip.matrixWorld;
 wristX.setFromMatrixColumn(matrix,0).normalize();
 wristY.setFromMatrixColumn(matrix,1);
 wristZ.crossVectors(wristX,wristY);
 if(wristZ.lengthSq()<1e-12)return out.identity();
 wristZ.normalize();
 if(wristZ.dot(wristY.setFromMatrixColumn(matrix,2))<0){wristX.negate();wristZ.negate();}
 wristY.crossVectors(wristZ,wristX);
 return out.setFromRotationMatrix(wristBasis.makeBasis(wristX,wristY,wristZ));
}
export function orientClubFromGrip(binding,twist){
 const {model,grip,rightGrip,head,gripEnd,shaftRoot,fixedAnchor,referenceGrip,referenceModel}=binding;
 const left=grip.getWorldPosition(new T.Vector3()),right=rightGrip?.getWorldPosition(new T.Vector3())??left;
 const direction=fitShaftAxis(left.toArray(),right.toArray(),head.getWorldPosition(new T.Vector3()).toArray());
 if(!direction)return;
 const target=new T.Vector3(...direction),axis=shaftRoot.clone().sub(gripEnd).normalize();
 const wrist=wristOrientation(grip,new T.Quaternion());
 wrist.multiply(referenceGrip.clone().invert()).multiply(referenceModel);
 model.quaternion.setFromUnitVectors(axis.applyQuaternion(wrist).normalize(),target).multiply(wrist);
 model.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(target,(twist-binding.referenceTwist)*Math.PI/180)).normalize();
 model.position.copy(left).lerp(right,.5).sub(fixedAnchor.clone().applyQuaternion(model.quaternion));
 model.updateMatrixWorld(true);
 measureGripContact(binding,left,right);
}


// The 124-joint conversion calls the native player model's jntRoot jntRoot1.
// The ordinary kinopico FSKAs author a fixed -90° yaw plus a per-clip offset
// on that joint. Restore those tracks before creating either display or fit actions.
const toadetteGolfOrigins={
 driver:[1.06884706,-.035,-.131012633],
 iron:[.994859815,-.035,-.107783101],
 ironSwing:[.994874835,-.035,-.107783101],
 wedge:[.864999533,-.035,-.090332076],
 putter:[.289595097,-.035,-.107649252]
};
const toadetteGolfRotation=[0,-Math.SQRT1_2,0,Math.SQRT1_2];
export function restoreToadetteGolfRoot(clips){
 for(const clip of clips){
  const motion=/^(driver|iron|wedge|putter)_(swing_all|wait_loop|waggle)$/.exec(clip.name);
  if(!motion)continue;
  const origin=toadetteGolfOrigins[clip.name==='iron_swing_all'?'ironSwing':motion[1]];
  for(const track of clip.tracks){
   const value=track.name==='jntRoot1.position'?origin:track.name==='jntRoot1.quaternion'?toadetteGolfRotation:null;
   if(!value)continue;
   // GLTFLoader may share an accessor between tracks. Give this one its own values.
   const samples=new Float32Array(track.times.length*value.length);
   for(let i=0;i<track.times.length;i++)samples.set(value,i*value.length);
   track.values=samples;
  }
 }
}

// The grip below club_center is the equipment branch. The opposite wrist
// carries a separate marker, which can leave the shaft during a one-hand swing.
const clubRigs=new WeakMap();
export function clubRig(actor){
 if(clubRigs.has(actor))return clubRigs.get(actor);
 const center=actor.getObjectByName('club_center');
 const primary=center?.children.find(b=>/^club_grip_[LR]$/.test(b.name));
 if(!primary)throw Error('Missing native club_center grip');
 const side=primary.name.slice(-1),other=side==='L'?'R':'L';
 const rig={grip:primary,head:actor.getObjectByName('club_head_'+side),rightGrip:actor.getObjectByName('club_grip_'+other),spine:actor.getObjectByName('spine1')};
 clubRigs.set(actor,rig);return rig;
}

// Recover the native marker's closest point on the actual striking face. The
// same triangles provide sphere clearance at address and the first contact.
export function clubHeadSurface(bind){
 const saved=bind.model.userData.contactSurface;if(saved)return saved;
 const inverse=bind.model.matrixWorld.clone().invert(),point=new T.Vector3(),delta=new T.Vector3();
 const triangles=[],front=[],normal=new T.Vector3(),closest=new T.Vector3();
 let markerDistance=Infinity;
 bind.model.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.visible||!/head/i.test(mesh.name))return;
  const transform=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
  const positions=mesh.geometry.attributes.position,index=mesh.geometry.index;
  const count=index?.count??positions.count;
  for(let i=0;i<count;i+=3){
   const triangle=new T.Triangle();
   for(const [j,v] of [triangle.a,triangle.b,triangle.c].entries())
    v.fromBufferAttribute(positions,index?index.getX(i+j):i+j).applyMatrix4(transform);
   triangle.getNormal(normal);
   if(!normal.lengthSq())continue;
   triangle.bounds=new T.Box3().setFromPoints([triangle.a,triangle.b,triangle.c]);
   triangle.order=triangles.length;
   triangles.push(triangle);
   if(normal.dot(bind.normal)<.9)continue;
   front.push(triangle);
   triangle.closestPointToPoint(bind.face,point);
   const distance=delta.subVectors(point,bind.face).lengthSq();
   if(distance<markerDistance){markerDistance=distance;closest.copy(point);}
  }
 });
 function tree(list){
  const bounds=new T.Box3();for(const tri of list)bounds.union(tri.bounds);
  if(list.length<=10)return {bounds,triangles:list};
  const extent=bounds.getSize(new T.Vector3());
  const axis=extent.x>extent.y && extent.x>extent.z?'x':extent.y>extent.z?'y':'z';
  list.sort((a,b)=>(a.bounds.min[axis]+a.bounds.max[axis])-(b.bounds.min[axis]+b.bounds.max[axis]));
  const mid=Math.floor(list.length/2);
  return {bounds,left:tree(list.slice(0,mid)),right:tree(list.slice(mid))};
 }
 const surface={all:tree(triangles),front:tree(front),point:Number.isFinite(markerDistance)?closest:bind.face};
 bind.model.userData.contactSurface=surface;return surface;
}

function closestHeadPoint(bind,ball,frontOnly){
 const centre=bind.model.worldToLocal(new T.Vector3(ball.x,ball.y,ball.z));
 const p=new T.Vector3(),point=new T.Vector3(),surface=clubHeadSurface(bind);
 let closest=null;
 let nearest=Infinity;
 const boxDistance=box=>p.copy(centre).clamp(box.min,box.max).distanceToSquared(centre);
 function visit(node){
  if(node.triangles){
   for(const tri of node.triangles){
    if(boxDistance(tri.bounds)>nearest)continue;
    tri.closestPointToPoint(centre,p);
    const d=p.distanceToSquared(centre);
    if(d<nearest || (d===nearest && tri.order<closest.order)){nearest=d;closest=tri;point.copy(p);}
   }
   return;
  }
  const a=boxDistance(node.left.bounds),b=boxDistance(node.right.bounds);
  const first=a<=b?node.left:node.right,second=a<=b?node.right:node.left;
  if(Math.min(a,b)<=nearest)visit(first);
  if(Math.max(a,b)<=nearest)visit(second);
 }
 visit(frontOnly?surface.front:surface.all);
 return {point,triangle:closest,distance:Math.sqrt(nearest)};
}
export function closestFacePoint(bind,ball){
 const hit=closestHeadPoint(bind,ball,true);
 hit.normal=hit.triangle.getNormal(new T.Vector3());return hit;
}

export function headSphereClearance(bind,ball,radius){
 return closestHeadPoint(bind,ball,false).distance-radius;
}

// The two hand pads and the authored club proxy are all descendants of
// spine1. Their spine-local transforms at a clip time do not change when the
// fitting pass rotates the upper body about that joint.
export function driverStrikeMarkers(bind,actor,clip,sampleClip){
 const spine=bind.swingSpine,names=['grip','rightGrip','head'],sources=names.map(name=>bind[name]);
 const carrier=new T.Object3D(),joint=new T.Object3D();
 carrier.matrixAutoUpdate=false;actor.add(carrier);carrier.add(joint);bind.swingSpine=joint;
 const markers=names.map(name=>{
  const marker=new T.Object3D();marker.matrixAutoUpdate=false;
  joint.add(marker);bind[name]=marker;return marker;
 });
 const banks=actor.userData.driverStrikeSamples??=new Map();
 let samples=banks.get(clip);
 if(!samples){samples=new Map();banks.set(clip,samples);}
 const rootInverse=new T.Matrix4(),spineInverse=new T.Matrix4();
 return {
  setTime(t){
   const key=Math.round(t*1e10);
   let pose=samples.get(key);
   if(!pose){
    sampleClip(t);
    setPuttPosture(spine,null,0);
    spine.updateWorldMatrix(true,false);
    rootInverse.copy(actor.matrixWorld).invert();spineInverse.copy(spine.matrixWorld).invert();
    for(const fit of bind.driverGrips)updateGraspFit(fit);
    pose={parent:new T.Matrix4().multiplyMatrices(rootInverse,spine.parent.matrixWorld),
     position:spine.position.clone(),orientation:spine.quaternion.clone(),scale:spine.scale.clone(),
     markers:sources.map(source=>{
      source.updateWorldMatrix(true,false);
      return new T.Matrix4().multiplyMatrices(spineInverse,source.matrixWorld);
     })
    };
    if(samples.size>=512)samples.delete(samples.keys().next().value);
    samples.set(key,pose);
   }
   carrier.matrix.copy(pose.parent);carrier.matrixWorldNeedsUpdate=true;
   setPuttPosture(joint,null,0);
   joint.position.copy(pose.position);joint.quaternion.copy(pose.orientation);joint.scale.copy(pose.scale);
   for(let i=0;i<markers.length;i++){
    markers[i].matrix.copy(pose.markers[i]);markers[i].matrixWorldNeedsUpdate=true;
   }
  },
  restore(){
   names.forEach((name,i)=>{bind[name]=sources[i];});bind.swingSpine=spine;carrier.removeFromParent();
  }
 };
}

// The strike scan holds the feet and root fixed. Only transforms upstream
// of a sampled marker can change its world position during the native clip.
export function strikeFitClip(actor,clip){
 const clips=actor.userData.strikeFitClips??=new Map();
 if(clips.has(clip))return clips.get(clip);
 const {grip,rightGrip,head}=clubRig(actor),grasp=actor.userData.grasp;
 const driverPads=clip.name==='driver_swing_all' && actor.userData.driverGrips?
  actor.userData.driverGrips.flatMap(fit=>fit.pads.map(p=>p.bone)):[];
 const markers=[grip,rightGrip,head,actor.getObjectByName('spine1'),...(grasp?.pads.map(p=>p.bone)??[]),...driverPads];
 const names=new Set();
 for(let node of markers){
  while(node){
   if(names.has(node.uuid))break;
   names.add(node.uuid);names.add(node.name);node=node.parent;
  }
 }
 const tracks=clip.tracks.filter(track=>{
  const path=T.PropertyBinding.parseTrackName(track.name);
  // The native GLTF clips address named nodes directly. Preserve other track
  // formats in full if encountered, including root- or object-bound tracks.
  return !path.nodeName||path.objectName||names.has(path.nodeName);
 });
 const sampled=new T.AnimationClip(clip.name+'-contact',clip.duration,tracks,clip.blendMode);
 clips.set(clip,sampled);return sampled;
}

export function canShareGrip(actor,lead,other,head,span){
 if(!other)return false;
 const marker=other.getWorldPosition(new T.Vector3());
 if(lead.distanceTo(marker)>Math.max(1.7*span,span+.05))return false;
 // Bowser Jr.'s secondary driver marker lies beside the lead grip while the
 // open hand is over a metre away. Check the actual wrist and finger reach.
 const side=other.name.slice(-1),wrist=actor.getObjectByName('wrist_'+side);
 if(!wrist)return true;
 const centre=wrist.getWorldPosition(new T.Vector3()),p=new T.Vector3(),base=new T.Vector3();
 let reach=0;
 for(const digit of ['thumb3','index3','middle3','ring3','little3']){
  const tip=actor.getObjectByName(digit+'_'+side);
  if(!tip)continue;
  tip.getWorldPosition(p);tip.parent.getWorldPosition(base);
  reach=Math.max(reach,centre.distanceTo(p)+p.distanceTo(base));
 }
 if(!reach || centre.distanceTo(marker)<=reach)return true;
 const axis=head.getWorldPosition(p).sub(lead).normalize();
 const along=T.MathUtils.clamp(base.copy(centre).sub(lead).dot(axis),-span,span);
 return centre.distanceTo(base.copy(lead).addScaledVector(axis,along))<=reach;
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

// Find the rigid head's lowest vertex against the local support plane. Only
// address fitting needs this scan. A near-surface face marker alone can leave
// the toe of a wide driver below the ground.
export function clubSoleClearance(model, ball, ground){
 const step=.08, y=ground(ball.x,ball.z,ball.y);
 const dx=(ground(ball.x+step,ball.z,ball.y)-ground(ball.x-step,ball.z,ball.y))/(2*step);
 const dz=(ground(ball.x,ball.z+step,ball.y)-ground(ball.x,ball.z-step,ball.y))/(2*step);
 if(!Number.isFinite(y+dx+dz))return Infinity;
 let lowest=Infinity;
 model.traverse(mesh=>{
  if(!mesh.visible || !mesh.isMesh || !/head/i.test(mesh.name))return;
  const positions=mesh.geometry.attributes.position,m=mesh.matrixWorld.elements;
  const bx=m[1]-dx*m[0]-dz*m[2],by=m[5]-dx*m[4]-dz*m[6],bz=m[9]-dx*m[8]-dz*m[10];
  const origin=m[13]-y-dx*(m[12]-ball.x)-dz*(m[14]-ball.z);
  for(let i=0;i<positions.count;i++){
   lowest=Math.min(lowest,origin+bx*positions.getX(i)+by*positions.getY(i)+bz*positions.getZ(i));
  }
 });
 return lowest;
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
  const {model,fixedAnchor,grip,rightGrip}=binding;
  if(!q)return;
  const pivot=model.localToWorld(fixedAnchor.clone());
  model.quaternion.multiply(q);
  model.position.copy(pivot).sub(fixedAnchor.clone().applyQuaternion(model.quaternion));
  model.updateMatrixWorld(true);
  const left=grip.getWorldPosition(new T.Vector3()),right=rightGrip?.getWorldPosition(new T.Vector3())??left;
  measureGripContact(binding,left,right);
}
function measureGripContact(binding,left,right){
  const {model,gripEnd,shaftRoot,face,head}=binding;
  const end=model.localToWorld(gripEnd.clone()),root=model.localToWorld(shaftRoot.clone());
  const segment=new T.Line3(end,root);
  binding.lastGripError=Math.max(...[left,right].map(point=>{
    return segment.closestPointToPoint(point,true,new T.Vector3()).distanceTo(point);
  }));
  binding.lastHeadError=model.localToWorld(face.clone()).distanceTo(head.getWorldPosition(new T.Vector3()));
}

// Pivot the rigid shaft about the two grip markers. A small hand clearance
// preserves the authored shaft direction when close markers straddle the grip.
export function fitPutterHands(binding,limit=.52,clearance=0){
 const {model,fixedAnchor,grip,rightGrip,gripEnd,shaftRoot}=binding;
 if(!rightGrip || !fixedAnchor)return;
 const left=grip.getWorldPosition(new T.Vector3()),right=rightGrip.getWorldPosition(new T.Vector3());
 const wanted=left.clone().sub(right),span=wanted.length();
 if(span<.05)return;
 wanted.divideScalar(span);
 const axis=shaftRoot.clone().sub(gripEnd).normalize().applyQuaternion(model.quaternion);
 const order=Math.sign(axis.dot(wanted))||1;
 if(binding.driverGrips)binding.addressHandOrder??=order;
 if((binding.addressHandOrder??order)<0)wanted.negate();
 const turn=new T.Quaternion().setFromUnitVectors(axis,wanted);
 const angle=turn.angleTo(new T.Quaternion());
 const allowance=Math.asin(Math.min(1,2*clearance/span));
 const correction=Math.min(limit,angle-allowance);
 if(correction<=0)return;
 if(correction<angle)turn.slerp(new T.Quaternion(),1-correction/angle);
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
 const native=clubRig(actor).grip;
 const names=id==='hakkun'?['elbow']:id==='heyho'?['wrist']:['thumb3','middle3'];
 actor.userData.grasp=makeGrasp(actor,native,names);
}

export function prepareDriverGrips(actor){
 if(actor.userData.driverGrips)return actor.userData.driverGrips;
 const {grip,rightGrip}=clubRig(actor);
 const pair=[];
 for(const native of [grip,rightGrip]){
  const side=native.name.slice(-1);
  const thumb=actor.getObjectByName('thumb3_'+side),finger=actor.getObjectByName('middle3_'+side);
  if(!thumb||!finger)return;
  const centre=thumb.getWorldPosition(new T.Vector3()).lerp(finger.getWorldPosition(new T.Vector3()),.5);
  const fit=makeGrasp(actor,native,['thumb3','middle3'],centre);if(!fit)return;
  pair.push(fit);updateGraspFit(fit);
 }
 actor.userData.driverGrips=pair;
 return pair;
}
function makeGrasp(actor,native,names,handCentre){
 const side=native.name.slice(-1);
 const pads=[];let section=false;
 actor.updateMatrixWorld(true);
 const reference=handCentre??native.getWorldPosition(new T.Vector3());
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
 return {native,pads,marker,padWeight:pads.reduce((sum,pad)=>sum+pad.weight,0),method:section?'weighted shaft-plane section':'linearly skinned digit surfaces'};
}
const graspCentre=new T.Vector3(),graspPoint=new T.Vector3();
export function updateGrasp(actor){
 const fit=actor.userData.grasp;if(!fit)return;
 updateGraspFit(fit);
}
export function updateGraspFit(fit){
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
