import * as T from 'three';
import {gameFrame} from './render_resolution.mjs';
import {selectCostume} from './fidelity.mjs';

import {bindGolferMaterials,applyEyeMotion} from './golfer_materials.mjs';

// Keep a single preview scene and reuse the gameplay WebGL context.
export function golferPreview(loader,manifest,url,renderer,root,bindings){
  const cache=new Map(),scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.01,100);
  scene.add(new T.HemisphereLight(0xffffff,0xa6a59b,1.8));
  const key=new T.DirectionalLight(0xfff6e9,2.4);key.position.set(3,5,4);scene.add(key);
  let requested='',actors=[],pending;
  function trim(wanted,limit=4){
    for(const [id,promise] of cache){
      if(cache.size<=limit)break;
      if(wanted.includes(id))continue;
      cache.delete(id);
      promise.then(entry=>{
        if(!entry)return;
        const resources=new Set();
        entry.model.traverse(o=>{
          if(o.geometry)resources.add(o.geometry);
          if(o.isSkinnedMesh)resources.add(o.skeleton);
          for(const m of [o.material].flat().filter(Boolean)){
            resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
          }
        });
        entry.mixer.stopAllAction();entry.mixer.uncacheRoot(entry.model);
        for(const resource of resources)resource.dispose();
      });
    }
  }
  async function load(id){
    const file=manifest.characters.find(r=>r.id===id)?.file;
    if(!file)return null;
    const asset=await loader.loadAsync(url(file)),model=asset.scene;
    selectCostume(model,id);bindGolferMaterials(model,id,bindings);
    const mixer=new T.AnimationMixer(model);
    const wait=asset.animations.find(c=>c.name==='chara_sel_wait');
    const waitAction=wait?mixer.clipAction(wait).play():null;
    mixer.update(0);
    const box=new T.Box3().setFromObject(model,true),height=box.max.y-box.min.y;
    if(!(height>0))throw Error('Empty selection model '+id);
    return {id,model,animations:asset.animations,mixer,wait:waitAction,height,centre:box.getCenter(new T.Vector3())};
  }
  function render(selection,dt){
    const canvas=renderer.domElement;
    const {width:frameWidth,height:frameHeight}=gameFrame;
    if(!selection){
      clearTimeout(pending);requested='';actors=[];
      if(canvas.parentElement===root){
        document.body.append(canvas);canvas.classList.remove('selectionModel');
        renderer.setScissorTest(false);renderer.setViewport(0,0,frameWidth,frameHeight);renderer.setClearColor(0x000000,1);
      }
      return;
    }
    if(canvas.parentElement!==root){root.insertBefore(canvas,root.querySelector('#consolePage'));canvas.classList.add('selectionModel');}
    if(selection!==requested){
      requested=selection;delete root.dataset.renderedGolfer;
      const ids=selection.split(',');
      clearTimeout(pending);pending=setTimeout(async()=>{
        const next=await Promise.all(ids.map(id=>{
          if(!cache.has(id))cache.set(id,load(id).catch(e=>{console.warn('Selection preview',id,e);cache.delete(id);return null;}));
          return cache.get(id);
        }));
        if(requested===selection){actors=next;root.dataset.renderedGolfer=next.map((a,i)=>a?ids[i]:'').join(',');}
        trim([...requested.split(','),...actors.map(a=>a?.id)]);
      },100);
    }
    renderer.setClearColor(0,0);renderer.setScissorTest(false);renderer.clear();
    for(const entry of new Set(actors))if(entry){entry.mixer.update(dt);applyEyeMotion(entry.model,entry.wait);}
    renderer.setScissorTest(true);
    for(const [i,entry] of actors.entries()){
      if(!entry)continue;
      const width=1528/actors.length;
      const left=frameWidth*(392+width*i)/1920,right=frameWidth*(392+width*(i+1))/1920;
      renderer.setViewport(left,0,right-left,frameHeight);renderer.setScissor(left,0,right-left,frameHeight);
      camera.aspect=(right-left)/frameHeight;camera.position.copy(entry.centre);camera.position.z+=entry.height*2.8;
      camera.lookAt(entry.centre);camera.far=entry.height*12;camera.updateProjectionMatrix();
      scene.add(entry.model);renderer.render(scene,camera);scene.remove(entry.model);
    }
    renderer.setScissorTest(false);renderer.setViewport(0,0,frameWidth,frameHeight);
  }
  // Transfer ownership after leaving character selection. Unbinding the preview
  // mixer restores the model's authored pose before the gameplay mixer starts.
  render.take=async id=>{
    const pending=cache.get(id);
    if(!pending)return null;
    cache.delete(id);
    const entry=await pending;
    if(!entry)return null;
    entry.mixer.stopAllAction();
    entry.mixer.uncacheRoot(entry.model);
    return {scene:entry.model,animations:entry.animations};
  };
  render.retain=ids=>trim(ids,0);
  return render;
}
