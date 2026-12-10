import {ballRadius} from './ball_motion.mjs';
import * as T from 'three';

// Broad phase by transformed native bounds. Narrow phase uses the same swept
// world-space sphere for scaled and unscaled props, including triangle edges.
export function propCollision(rows,buffer,groups,order='XYZ',radians=false){
  const cells=new Map(),decks=new Map(),cell=16,rotation=new T.Object3D(),box=new T.Box3();
  const a=new T.Vector3(),b=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3(),move=new T.Vector3();
  const triangle=new T.Triangle(),normal=new T.Vector3(),localA=new T.Vector3(),localB=new T.Vector3();
  const localBounds=new T.Box3(),triBounds=new T.Box3(),visited=new Set();
  const crossing=new T.Ray();
  for(const group of groups){
    const row=rows[group.key.toLowerCase()];
    if(!row)continue;
    const vertices=buffer.subarray(row.start,row.start+row.length);
    box.makeEmpty();
    for(let i=0;i<vertices.length;i+=3)box.expandByPoint(p.fromArray(vertices,i));
    // Instances share a native mesh. Reject distant triangles before decoding
    // their vertices on every physics step.
    const limits=new Float32Array(vertices.length/9*6);
    let materials=null;
    if(row.faceMaterials){
      materials=new Uint8Array(vertices.length/9);
      let start=0;
      for(const [end,material] of row.faceMaterials){
        materials.fill(material,start,end);start=end;
      }
    }
    for(let i=0,j=0;i<vertices.length;i+=9,j+=6){
      for(let axis=0;axis<3;axis++){
        const x=vertices[i+axis],y=vertices[i+axis+3],z=vertices[i+axis+6];
        limits[j+axis]=Math.min(x,y,z);limits[j+3+axis]=Math.max(x,y,z);
      }
    }
    // The lake cliffs have up to 11,177 faces in one instance. A sweep that
    // fits one local XZ cell only needs that cell's faces, in original order.
    const divisions=16,originX=box.min.x,originZ=box.min.z;
    const sx=divisions/Math.max(.001,box.max.x-originX),sz=divisions/Math.max(.001,box.max.z-originZ);
    const cellX=x=>Math.max(0,Math.min(divisions-1,Math.floor((x-originX)*sx)));
    const cellZ=z=>Math.max(0,Math.min(divisions-1,Math.floor((z-originZ)*sz)));
    let buckets=null;
    if(vertices.length>=9*256){
      buckets=Array.from({length:divisions*divisions},()=>[]);
      for(let id=0;id<limits.length/6;id++){
        const j=id*6,x1=cellX(limits[j+3]),z1=cellZ(limits[j+5]);
        for(let z=cellZ(limits[j+2]);z<=z1;z++)for(let x=cellX(limits[j]);x<=x1;x++)buckets[z*divisions+x].push(id);
      }
    }
    const facesIn=buckets?(lo,hi)=>{
      const x=cellX(lo.x),z=cellZ(lo.z);
      return x===cellX(hi.x) && z===cellZ(hi.z)?buckets[z*divisions+x]:null;
    }:null;
    for(const inst of group.instances){
      rotation.position.fromArray(inst.position);rotation.scale.fromArray(inst.scale);
      rotation.rotation.set(...inst.rotation_degrees.map(v=>radians?v:v*Math.PI/180),order);rotation.updateMatrix();
      const matrix=rotation.matrix.clone(),bounds=box.clone().applyMatrix4(matrix);
      const inv=matrix.clone().invert(),entry={vertices,materials,limits,facesIn,bounds,matrix,inv,key:group.key,instance:inst.name,
        stretch:1/Math.max(.00001,Math.min(...inst.scale.map(Math.abs)))};
      if(/\/bridge[^/]*\//.test(group.key)){
        for(let i=0;i<vertices.length;i+=9){
          triangle.a.fromArray(vertices,i).applyMatrix4(matrix);triangle.b.fromArray(vertices,i+3).applyMatrix4(matrix);triangle.c.fromArray(vertices,i+6).applyMatrix4(matrix);
          triangle.getNormal(normal);if(Math.abs(normal.y)<.80)continue;
          triBounds.setFromPoints([triangle.a,triangle.b,triangle.c]);
          const tri=triangle.clone();
          for(let x=Math.floor(triBounds.min.x/4);x<=Math.floor(triBounds.max.x/4);x++)for(let z=Math.floor(triBounds.min.z/4);z<=Math.floor(triBounds.max.z/4);z++){
            const key=x+','+z;if(!decks.has(key))decks.set(key,[]);decks.get(key).push(tri);
          }
        }
      }
      for(let x=Math.floor(bounds.min.x/cell);x<=Math.floor(bounds.max.x/cell);x++)
        for(let z=Math.floor(bounds.min.z/cell);z<=Math.floor(bounds.max.z/cell);z++){
          const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(entry);
        }
    }
  }
  function sweep(from,to,radius=ballRadius,foliage){
    a.set(from.x,from.y,from.z);b.set(to.x,to.y,to.z);move.subVectors(b,a);
    const length=move.length();
    if(foliage && length){crossing.origin.copy(a);crossing.direction.copy(move).divideScalar(length);}
    box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByScalar(radius);
    let best=null;visited.clear();
    for(let x=Math.floor(box.min.x/cell);x<=Math.floor(box.max.x/cell);x++)
      for(let z=Math.floor(box.min.z/cell);z<=Math.floor(box.max.z/cell);z++){
        for(const entry of cells.get(x+','+z)||[]){
          if(visited.has(entry)||!box.intersectsBox(entry.bounds))continue;
          visited.add(entry);
          localA.copy(a).applyMatrix4(entry.inv);localB.copy(b).applyMatrix4(entry.inv);
          localBounds.makeEmpty().expandByPoint(localA).expandByPoint(localB).expandByScalar(radius*entry.stretch);
          const v=entry.vertices,limits=entry.limits,lo=localBounds.min,hi=localBounds.max;
          const subset=entry.facesIn?.(lo,hi),count=subset?.length??v.length/9;
          for(let n=0;n<count;n++){
            const id=subset?subset[n]:n,i=id*9,j=id*6;
            if(limits[j]>hi.x || limits[j+3]<lo.x || limits[j+1]>hi.y || limits[j+4]<lo.y || limits[j+2]>hi.z || limits[j+5]<lo.z)continue;
            const leaf=entry.materials?.[id]===0x18;
            if(leaf && (!foliage || !length))continue;
            triangle.a.fromArray(v,i);triangle.b.fromArray(v,i+3);triangle.c.fromArray(v,i+6);
            triangle.a.applyMatrix4(entry.matrix);triangle.b.applyMatrix4(entry.matrix);triangle.c.applyMatrix4(entry.matrix);
            if(leaf){
              // A CBCOL leaf face affects passage through the face. It cannot
              // support a resting sphere. Shared edges represent one crossing.
              if(!crossing.intersectTriangle(triangle.a,triangle.b,triangle.c,false,p))continue;
              const t=p.distanceTo(a)/length;
              if(t>0 && t<=1 && t<foliage.t){
                foliage.t=t;triangle.getNormal(normal);
                if(normal.dot(move)>0)normal.negate();
                foliage.nx=normal.x;foliage.ny=normal.y;foliage.nz=normal.z;
                foliage.key=entry.key;foliage.instance=entry.instance;foliage.triangle=id;
              }
              continue;
            }
            let t=0;
            for(let j=0;j<24 && t<=(best?.t??1);j++){
              p.copy(a).addScaledVector(move,t);triangle.closestPointToPoint(p,q);
              normal.subVectors(p,q);const d=normal.length();
              if(d<1e-8){
                triangle.getNormal(normal);
                if(normal.dot(move)>0)normal.negate();
              }else normal.divideScalar(d);const closing=-move.dot(normal);
              if(closing<=1e-8)break;
              if(d<=radius+1e-6){
                best={t,point:q.clone().addScaledVector(normal,radius+.0001),normal:normal.clone(),key:entry.key,
                  instance:entry.instance,triangle:id,material:entry.materials?.[id]};break;
              }
              t+=(d-radius)/closing;
            }
          }
        }
      }
    return best;
  }
  const sight=new T.Ray(),localSight=new T.Ray();
  sweep.sightDistance=(from,direction,limit)=>{
    sight.set(from,direction);
    visited.clear();
    let best=limit,found=false;
    // Walk the projected ray in cell order. At a corner both axes advance.
    let x=Math.floor(from.x/cell),z=Math.floor(from.z/cell),t=0;
    const dx=Math.sign(direction.x),dz=Math.sign(direction.z);
    const stepX=dx?cell/Math.abs(direction.x):Infinity,stepZ=dz?cell/Math.abs(direction.z):Infinity;
    let nextX=dx?((x+(dx>0?1:0))*cell-from.x)/direction.x:Infinity;
    let nextZ=dz?((z+(dz>0?1:0))*cell-from.z)/direction.z:Infinity;
    while(t<=best){
      for(const entry of cells.get(x+','+z)??[]){
        if(visited.has(entry))continue;
        visited.add(entry);
        if(!sight.intersectsBox(entry.bounds))continue;
        localSight.copy(sight).applyMatrix4(entry.inv);
        const v=entry.vertices;
        for(let i=0;i<v.length;i+=9){
          triangle.a.fromArray(v,i);triangle.b.fromArray(v,i+3);triangle.c.fromArray(v,i+6);
          if(!localSight.intersectTriangle(triangle.a,triangle.b,triangle.c,false,p))continue;
          const distance=p.applyMatrix4(entry.matrix).distanceTo(from);
          if(distance<best){found=true;best=distance;}
        }
      }
      t=Math.min(nextX,nextZ);
      if(nextX===t){x+=dx;nextX+=stepX;}
      if(nextZ===t){z+=dz;nextZ+=stepZ;}
    }
    return found?best:null;
  };
  // Animated shoe support samples many vertices in the same cell.
  const empty=[];
  let deckX,deckZ,localDecks=empty;
  sweep.deckHeight=(x,z,ceiling)=>{
    const ix=Math.floor(x/4),iz=Math.floor(z/4);
    if(ix!==deckX || iz!==deckZ){
      localDecks=decks.get(ix+','+iz)??empty;deckX=ix;deckZ=iz;
    }
    let top=-Infinity;
    for(const tri of localDecks){
      const a=tri.a,b=tri.b,c=tri.c,ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z;
      const det=ux*vz-uz*vx,u=((x-a.x)*vz-(z-a.z)*vx)/det,v=(ux*(z-a.z)-uz*(x-a.x))/det;
      if(u<0 || v<0 || u+v>1)continue;
      const h=a.y+u*(b.y-a.y)+v*(c.y-a.y);
      if(h<=ceiling)top=Math.max(top,h);
    }
    return top;
  };
  return sweep;
}
