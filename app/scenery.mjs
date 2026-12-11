import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Course-scoped decoded image sources. GLTFLoader still applies the sampler,
// UV channel, colour space and transforms to each material's own texture.
export function buildingLoader(){
  const images=new Map();
  return new GLTFLoader().register(parser=>({
    name:'SharedBuildingImages',
    loadTexture(index){
      const imageIndex=parser.json.textures[index].source;
      const image=parser.json.images?.[imageIndex];
      if(image?.bufferView===undefined || !crypto.subtle)return null;
      return share();
      async function share(){
        if(!parser.sourceCache[imageIndex]){
          const bytes=await parser.getDependency('bufferView',image.bufferView);
          const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
          const key=image.mimeType+':'+hash.join('.')+':'+JSON.stringify(image.extras??{});
          if(!images.has(key)){
            const decoded=parser.loadImageSource(imageIndex,parser.textureLoader);
            images.set(key,decoded);
            decoded.catch(()=>images.delete(key));
          }
          parser.sourceCache[imageIndex]=images.get(key);
        }
        return parser.loadTexture(index);
      }
    }
  }));
}


// FBVS names bind to native mesh palette bones. Hidden collision meshes retain
// their separate CBCOL owner. Keep step-animated variants available for batching.
const poseClocks=new WeakMap();
export function bindNpcPose(source,pose){
  if(!pose)return;
  source.traverse(node=>{
    if(!node.isMesh)return;
    const track=pose.shapes[node.name];if(!track)return;
    if(track.keys)node.userData.npcStep={frames:pose.frames,keys:track.keys};
    else node.visible=track.initial;
  });
}
export function registerNpcStep(world,node,track){
  if(!track)return;
  let clock=poseClocks.get(world);
  if(!clock)poseClocks.set(world,clock={seconds:0,tracks:new Map()});
  const key=JSON.stringify(track);
  let group=clock.tracks.get(key);
  if(!group)clock.tracks.set(key,group={...track,nodes:[],value:track.keys[0][1]});
  group.nodes.push(node);node.visible=group.value;
}
export function advanceNpcPoses(world,delta){
  const clock=poseClocks.get(world);if(!clock)return;
  clock.seconds+=delta;
  for(const group of clock.tracks.values()){
    const frame=Math.floor(clock.seconds*60)%group.frames;
    let visible=group.keys[0][1];
    for(const [at,value] of group.keys){if(at>frame)break;visible=value;}
    if(visible!==group.value){
      group.value=visible;
      for(const node of group.nodes)node.visible=visible;
    }
  }
}

// Legacy scenery is displayed at its imported pose. Bake that pose once per mesh,
// retaining each material and the local-to-package transform for every placement.
export function batchScenery(source, placements, world, order, radians, cellSize=160) {
  source.updateMatrixWorld(true);
  // A single species batch can span both the tee and the green. Give each
  // shadow and camera frustum local bounds while sharing vertex buffers.
  const cells=new Map();
  for(const [index,p] of placements.entries()){
    const key=placements.length>=8?Math.floor(p.position[0]/cellSize)+','+Math.floor(p.position[2]/cellSize):'all';
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(index);
  }
  const batches=[];
  source.traverseVisible(mesh=>{
    if(!mesh.isMesh || [mesh.material].flat().every(m=>!m.visible))return;
    let geometry=mesh.geometry;
    if(mesh.isSkinnedMesh){
      geometry=geometry.clone();
      const point=new T.Vector3();
      const positions=geometry.attributes.position;
      let changed=false;
      for(let i=0;i<positions.count;i++){
        mesh.getVertexPosition(i,point);
        if(Math.abs(point.x-positions.getX(i))+Math.abs(point.y-positions.getY(i))+Math.abs(point.z-positions.getZ(i))>1e-5)changed=true;
        positions.setXYZ(i,point.x,point.y,point.z);
      }
      if(changed)geometry.computeVertexNormals();
      geometry.deleteAttribute('skinWeight');
      geometry.deleteAttribute('skinIndex');
      geometry.computeBoundingSphere();
    }
    for(const material of [mesh.material].flat())if(material.map)material.map.anisotropy=8;
    for(const indices of cells.values()){
      const batch=new T.InstancedMesh(geometry,mesh.material,indices.length);
      if(mesh.morphTargetInfluences)batch.morphTargetInfluences=mesh.morphTargetInfluences;
      batch.castShadow=batch.receiveShadow=true;world.add(batch);
      registerNpcStep(world,batch,mesh.userData.npcStep);
      batches.push({batch,local:mesh.matrixWorld.clone(),indices});
    }
  });
  const transform=new T.Object3D(),matrix=new T.Matrix4();
  function rotate(axisOrder,useRadians){
    const factor=useRadians?1:Math.PI/180;
    const matrices=placements.map(p=>{
      transform.position.fromArray(p.position);transform.scale.fromArray(p.scale);
      transform.rotation.set(...p.rotation_degrees.map(a=>a*factor),axisOrder);transform.updateMatrix();
      return transform.matrix.clone();
    });
    for(const {batch,local,indices} of batches){
      for(const [slot,index] of indices.entries())batch.setMatrixAt(slot,matrix.multiplyMatrices(matrices[index],local));
      batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();
    }
  }
  rotate(order,radians);
  return rotate;
}

// Spatially grouped native placements. Each species uploads one matrix buffer per
// mesh when the camera enters a new cell, including throughout a ball flight.
export async function loadCoursePlants(loader,url,world,id){
  const root=id==='course01'?'/plants/':'/plants/'+id+'/';
  const [metaResponse,matrixResponse]=await Promise.all([fetch(root+'placements.json'),fetch(root+'matrices.f32')]);
  if(!metaResponse.ok || !matrixResponse.ok)throw Error('Course plant cache is missing');
  const data=await metaResponse.json(),matrices=new Float32Array(await matrixResponse.arrayBuffer());
  if(matrices.length!==16*data.count)throw Error('Course plant matrix count mismatch');
  const distance=84, cell=12, groups=[];
  for(const {name,model,chunks} of data.groups){
    const source=(await loader.loadAsync(url(model))).scene;
    source.updateMatrixWorld(true);
    const rice=name==='ricegrass/ricegrass001'?await new T.TextureLoader().loadAsync('/plants/rice.png'):null;
    if(rice){rice.flipY=false;rice.colorSpace=T.SRGBColorSpace;}
    const meshes=[];
    const nearby=new Map();
    for(const [cx,cz,start,count] of chunks){
      // Preindex native chunks for each camera cell. Preserve every authored transform.
      const limit=distance+data.tile/2;
      for(let i=Math.floor((cx-limit)/cell);i<=Math.floor((cx+limit)/cell);i++)
        for(let j=Math.floor((cz-limit)/cell);j<=Math.floor((cz+limit)/cell);j++){
          const dx=Math.max(0,Math.abs((i+.5)*cell-cx)-data.tile/2);
          const dz=Math.max(0,Math.abs((j+.5)*cell-cz)-data.tile/2);
          if(dx*dx+dz*dz>distance*distance)continue;
          const key=i+','+j;if(!nearby.has(key))nearby.set(key,[]);
          nearby.get(key).push([start,count]);
        }
    }
    const first=Math.min(...chunks.map(c=>c[2]));
    const total=chunks.reduce((n,c)=>n+c[3],0);
    const capacity=Math.max(1,...Array.from(nearby.values(),list=>list.reduce((n,c)=>n+c[1],0)));
    const transform=new T.Matrix4();
    source.traverseVisible(mesh=>{
      if(!mesh.isMesh)return;
      for(const m of [mesh.material].flat()){
        if(!m.map && rice)m.map=rice;
        if(m.map)m.map.anisotropy=4;
        m.alphaTest=m.userData.RI_alpha_test_value??.5;
        m.side=T.DoubleSide;m.transparent=false;m.depthWrite=true;
        m.onBeforeCompile=shader=>{
          shader.vertexShader='varying float plantRange;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
            plantRange=length((modelMatrix*instanceMatrix*vec4(transformed,1.)).xz-cameraPosition.xz);`);
          shader.fragmentShader='varying float plantRange;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`diffuseColor.a*=1.-smoothstep(62.,82.,plantRange);
            #include <alphatest_fragment>`);
        };
        m.customProgramCacheKey=()=> 'native-plant-distance';
      }
      const baked=new Float32Array(16*total);
      for(const [,,start,count] of chunks)for(let i=start;i<start+count;i++){
        transform.fromArray(matrices,16*i).multiply(mesh.matrixWorld).toArray(baked,16*(i-first));
      }
      const batch=new T.InstancedMesh(mesh.geometry,mesh.material,capacity);
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      batch.count=0;batch.receiveShadow=true;batch.frustumCulled=false;world.add(batch);
      meshes.push({batch,baked});
    });
    groups.push({first,nearby,meshes});
  }
  const cellAt=p=>Math.floor(p.x/cell)+','+Math.floor(p.z/cell);
  let previous,teeKey;
  function view(position){
    const key=cellAt(position);
    if(key===previous)return;previous=key;
    for(const {first,nearby,meshes} of groups){
      const ranges=nearby.get(key)||[];
      for(const entry of meshes){
        const {batch,baked,tee}=entry;
        if(tee)tee.visible=key===teeKey && tee.count>0;
        if(key===teeKey){batch.visible=false;continue;}
        let n=0;
        for(const [start,count] of ranges){
          const offset=16*(start-first);
          batch.instanceMatrix.array.set(baked.subarray(offset,offset+16*count),16*n);n+=count;
        }
        batch.visible=n>0;batch.count=n;
        if(n){batch.instanceMatrix.clearUpdateRanges();batch.instanceMatrix.addUpdateRange(0,16*n);batch.instanceMatrix.needsUpdate=true;}
      }
    }
  }
  view.retainTee=position=>{
    const key=cellAt(position);
    if(teeKey===key)return;
    view(position);
    for(const {meshes} of groups)for(const entry of meshes){
      const {batch}=entry;
      if(!entry.tee){
        entry.tee=new T.InstancedMesh(batch.geometry,batch.material,batch.instanceMatrix.count);
        entry.tee.receiveShadow=batch.receiveShadow;entry.tee.frustumCulled=false;world.add(entry.tee);
      }
      const tee=entry.tee;
      tee.count=batch.count;tee.visible=batch.visible && batch.count>0;
      tee.instanceMatrix.array.set(batch.instanceMatrix.array.subarray(0,batch.count*16));
      tee.instanceMatrix.clearUpdateRanges();
      if(tee.count){tee.instanceMatrix.addUpdateRange(0,tee.count*16);tee.instanceMatrix.needsUpdate=true;}
      batch.visible=false;
    }
    teeKey=key;
  };
  return view;
}

// Conservative prop bounds for the short segment between the tracked ball and camera.
export function cameraObstacles(){
  const buckets=new Map(),cell=32,tmp=new T.Vector3(),box=new T.Box3(),line=new T.Ray();
  function key(x,z){return Math.floor(x/cell)+','+Math.floor(z/cell);}
  function add(source,instances,order,radians){
    const local=new T.Box3().setFromObject(source),pivot=new T.Object3D();
    for(const instance of instances){
      pivot.position.fromArray(instance.position);pivot.scale.fromArray(instance.scale);
      pivot.rotation.set(...instance.rotation_degrees.map(n=>radians?n:n*Math.PI/180),order);
      pivot.updateMatrix();box.copy(local).applyMatrix4(pivot.matrix);
      const obstacle=box.clone();
      for(let x=Math.floor(box.min.x/cell);x<=Math.floor(box.max.x/cell);x++)
        for(let z=Math.floor(box.min.z/cell);z<=Math.floor(box.max.z/cell);z++){
          const id=x+','+z;if(!buckets.has(id))buckets.set(id,[]);buckets.get(id).push(obstacle);
        }
    }
  }
  function clearance(ball,eye){
    const length=eye.distanceTo(ball);if(!length)return 1;
    line.origin.copy(ball);line.direction.subVectors(eye,ball).normalize();
    let nearest=length;
    for(let d=0;d<=length+4;d+=4){
      line.at(Math.min(d,length),tmp);
      const entries=buckets.get(key(tmp.x,tmp.z));
      for(const bounds of entries||[]){
        if(bounds.containsPoint(ball))continue;
        if(line.intersectBox(bounds,tmp))nearest=Math.min(nearest,ball.distanceTo(tmp));
      }
    }
    return nearest/length;
  }
  return {add,clearance};
}

// Bonny uses gallery locators around the tents, including local offsets beneath
// the placed group. The native renderer advances one relaxed idle per character type.
export async function loadBonnyGallery(loader, world, config, tee, pin, ground, order, radians){
  const response=await fetch('/gallery/locators.json');
  if(!response.ok)throw Error('Missing audience locator table');
  const groups=await response.json(),points=[[],[],[]];
  const source=new T.Object3D(),point=new T.Vector3();
  const factor=radians?1:Math.PI/180;
  for(const group of config.groups){
    const offsets=groups[group.key.split('/').at(-1)];
    if(!offsets)continue;
    for(const [index,instance] of group.instances.entries()){
      const [x,,z]=instance.position;
      if([tee,pin].every(p=>Math.hypot(x-p[0],z-p[2])>58))continue;
      source.position.fromArray(instance.position);source.scale.fromArray(instance.scale);
      source.rotation.set(...instance.rotation_degrees.map(a=>a*factor),order);source.updateMatrix();
      for(const [j,local] of offsets.entries()){
        point.fromArray(local).applyMatrix4(source.matrix);
        const y=ground(point.x,point.z,point.y);
        if(!Number.isFinite(y))continue;
        points[(j+index)%3].push({position:[point.x,y,point.z],scale:instance.scale,rotation_degrees:[0,0,0]});
      }
    }
  }
  const spectators=points.flat();
  function faceGolfer(x,z){
    for(const spectator of spectators){
      const [sx,,sz]=spectator.position;
      spectator.rotation_degrees[1]=Math.atan2(x-sx,z-sz);
    }
  }
  let targetX=tee[0],targetZ=tee[2];
  faceGolfer(targetX,targetZ);
  const mixers=[];
  const batches=await Promise.all(['heyho-0','nokonoko-0','heyho-1'].map(async(name,i)=>{
    if(!points[i].length)return;
    const asset=await loader.loadAsync('/gallery/'+name+'.glb');
    const idle=asset.animations?.find(clip=>clip.name==='wait_relax');
    if(idle){
      const mixer=new T.AnimationMixer(asset.scene);
      mixer.clipAction(idle).play();
      // The original starts each loaded kind at a different phase.
      mixer.setTime(idle.duration*i/points.length);
      mixers.push(mixer);
    }
    // Bound each gallery around its adjoining tee tents. A single loose sphere
    // submitted both banks of spectators even when the camera faced away.
    return batchScenery(asset.scene,points[i],world,'XYZ',true,32);
  }));
  world.userData.advanceGallery=dt=>{for(const mixer of mixers)mixer.update(dt);};
  // v4 turns each spectator's local +Z towards the active golfer. The placed
  // group's rotation is already included in the locator's world position.
  world.userData.faceGallery=({x,z})=>{
    if(x===targetX && z===targetZ)return;
    targetX=x;targetZ=z;
    faceGolfer(x,z);
    for(const rotate of batches)rotate?.('XYZ',true);
  };
}
