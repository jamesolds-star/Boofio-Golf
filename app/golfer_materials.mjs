import * as T from 'three';

const wrapping={WRAP:T.RepeatWrapping,MIRROR:T.MirroredRepeatWrapping,CLAMP:T.ClampToEdgeWrapping};
const eyeBindings=new WeakMap();

export function bindGolferMaterials(root,id,bindings){

  if(eyeBindings.has(root))return;
  const data=bindings?.[id],eyes=[],visited=new Set();
  eyeBindings.set(root,eyes);
  if(!data)return;
  root.traverse(mesh=>{
    if(!mesh.isMesh)return;
    for(const mat of [mesh.material].flat()){
      const settings=data.materials[mat.name];
      if(!settings || visited.has(mat))continue;
      visited.add(mat);
      if(settings.frontSide)mat.side=T.FrontSide;
      if(settings.alphaTest!==undefined)mat.alphaTest=settings.alphaTest;
      for(const [slot,channel] of [['map','texsrt0'],['normalMap','texsrt4']]){
        const source=mat[slot],wrap=settings[slot];
        if(!source || !wrap)continue;
        const animated=Object.values(data.animations).some(clip=>clip[mat.name]?.[channel]);
        // Luigi's left and right eyes can have different transforms while
        // sampling the same image. Give each binding its own UV matrix.
        const wrapS=wrapping[wrap[0]]??source.wrapS,wrapT=wrapping[wrap[1]]??source.wrapT;
        if(!animated && wrapS===source.wrapS && wrapT===source.wrapT)continue;
        const tex=source.clone();tex.wrapS=wrapS;tex.wrapT=wrapT;tex.needsUpdate=true;mat[slot]=tex;
        if(animated)eyes.push({tex,channel,material:mat.name,clips:data.animations});
      }
      mat.needsUpdate=true;
    }
  });
}

function translation(channel,frame){
  if(!Array.isArray(channel))return channel??0;
  const [frames,keys,scale,offset]=channel;
  let i=0;
  while(i+1<frames.length && frame>=frames[i+1])i++;
  const t=i+1===frames.length?0:Math.max(0,(frame-frames[i])/(frames[i+1]-frames[i]));
  const [a,b,c,d]=keys[i];
  return offset+scale*(a+t*(b+t*(c+t*d)));
}
export function applyEyeMotion(root,action){
  const eyes=eyeBindings.get(root);
  if(!eyes?.length)return;
  const clip=action?.getClip().name,frame=60*(action?.time??0);
  for(const {tex,channel,material,clips} of eyes){
    const values=clips[clip]?.[material]?.[channel];
    // Native Maya translation under the exported glTF UV convention.
    tex.offset.set(-translation(values?.[16],frame),translation(values?.[20],frame));
  }
}
