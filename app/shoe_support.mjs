import * as T from 'three';
import {supportShoes as generalSupport} from './grounding.mjs';

const byActor=new WeakMap();
const point=new T.Vector3(),weighted=new T.Vector3(),term=new T.Vector3();
const visible=object=>!object || (object.visible && visible(object.parent));

function sampleShoe(mesh){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
  const indices=new Set();
  const stride=Math.max(1,Math.floor(position.count/120));
  let low=Infinity;
  for(let i=0;i<position.count;i++)low=Math.min(low,position.getY(i));
  for(let i=0;i<position.count;i++)if(i%stride===0 || position.getY(i)<low+.04)indices.add(i);

  const samples=new Map(),bones=new Map();
  for(const i of indices){
    const local=new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.bindMatrix);
    const influences=[];
    for(let slot=0;slot<4;slot++){
      const weight=skinWeight.getComponent(i,slot);
      if(!weight)continue;
      const id=skinIndex.getComponent(i,slot);
      if(!bones.has(id))bones.set(id,new T.Matrix4());
      influences.push({id,weight,matrix:bones.get(id)});
    }
    // Texture seams duplicate positions. Only identical positions AND skin
    // influences are interchangeable for support on arbitrary terrain.
    const key=[...local.toArray(),...influences.flatMap(({id,weight})=>[id,weight])].join(',');
    const prior=samples.get(key);
    if(prior)prior.count++;
    else samples.set(key,{local,influences,count:1});
  }
  return {mesh,bones,samples:[...samples.values()]};
}

// The same sole samples and support rule as the archived implementation.
// Factor the shared bone transformations out of the per-vertex inner loop.
export function prepareShoeSamples(actor){
  let shoes=byActor.get(actor);
  if(shoes===undefined){
    const meshes=[];
    actor.traverse(o=>{if(o.isMesh && /shoe|feet|foot/i.test(o.name) && visible(o))meshes.push(o);});
    shoes=meshes.every(o=>o.isSkinnedMesh && !o.geometry.morphAttributes.position?.length)?meshes.map(sampleShoe):null;
    byActor.set(actor,shoes);
  }
  return shoes;
}

export function supportShoes(actor,ground,baseY){
  const shoes=prepareShoeSamples(actor);
  if(shoes===null)return generalSupport(actor,ground,baseY);
  actor.updateMatrixWorld(true);
  let highest=-Infinity,count=0;
  for(const {mesh,bones,samples} of shoes){
    if(!visible(mesh))continue;
    for(const [id,matrix] of bones)matrix.multiplyMatrices(mesh.skeleton.bones[id].matrixWorld,mesh.skeleton.boneInverses[id]);
    for(const {local,influences,count:multiplicity} of samples){
      weighted.set(0,0,0);
      for(const {matrix,weight} of influences)weighted.addScaledVector(term.copy(local).applyMatrix4(matrix),weight);
      point.copy(weighted).applyMatrix4(mesh.bindMatrixInverse).applyMatrix4(mesh.matrixWorld);
      const h=ground(point.x,point.z);
      if(Number.isFinite(h)){highest=Math.max(highest,h-point.y);count+=multiplicity;}
    }
  }
  if(!count)return null;
  const correction=T.MathUtils.clamp(highest+.006,-2,2);
  actor.position.y+=correction;actor.updateMatrixWorld(true);
  return {method:'animated shoe vertices',count,correction,maxResidual:highest-correction};
}
