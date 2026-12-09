import * as T from 'three';

const cache=new Map();
function getImage(name){
  if(!cache.has(name))cache.set(name,new T.ImageLoader().loadAsync('/foliage/'+name));
  return cache.get(name);
}

const frameFiles=new Map();
async function leafAttributes(mesh,row){
  if(!frameFiles.has(row.file)){
    frameFiles.set(row.file,fetch('/foliage/'+row.file).then(response=>{
      if(!response.ok)throw Error('Missing native leaf attributes '+row.file);
      return response.arrayBuffer();
    }).then(buffer=>{
      if(buffer.byteLength!==row.vertices*5)throw Error('Unexpected leaf vertex count '+row.file);
      const signed=new Int8Array(buffer),tangent=new Int8Array(row.vertices*4),ao=new Uint8Array(row.vertices);
      for(let i=0;i<row.vertices;i++){
        tangent.set(signed.subarray(i*5,i*5+3),i*4);
        // Switch and Three form the bitangent with opposite cross-product orders.
        tangent[i*4+3]=signed[i*5+3]<0?127:-127;ao[i]=signed[i*5+4]&255;
      }
      return {tangent,ao};
    }).catch(error=>{frameFiles.delete(row.file);throw error;}));
  }
  const {tangent,ao}=await frameFiles.get(row.file);
  if(mesh.geometry.attributes.position.count!==row.vertices)throw Error('Mismatched leaf mesh '+mesh.name);
  mesh.geometry.setAttribute('tangent',new T.Int8BufferAttribute(tangent,4,true));
  if(row.ao)mesh.geometry.setAttribute('nativeLeafAO',new T.Uint8BufferAttribute(ao,1,true));
}

export async function nativeFoliage(scene,definitions={},descriptors={},frames={}){
  const materials=new Set(),withOcclusion=new Set(),tasks=[];
  scene.traverse(mesh=>{
    const row=frames?.[mesh.name];
    if(!mesh.isMesh||!row)return;
    tasks.push(leafAttributes(mesh,row));
    if(row.ao)for(const m of [mesh.material].flat())withOcclusion.add(m);
  });
  await Promise.all(tasks);
  scene.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())materials.add(m);});
  await Promise.all([...materials].map(async m=>{
    const native=m.userData;
    if(native.RI_mult_vertex_color_to_diffuse===0)m.vertexColors=false;
    if(!m.map || !native.RI_alpha_test_enable)return;
    m.alphaTest=native.RI_alpha_test_value??.5;
    m.transparent=false;m.depthWrite=true;
    const row=definitions[m.name];
    const descriptor=descriptors[m.name];
    if(descriptor?.model==='ssg_basic' && descriptor.maps){
      const response=new T.Texture(await getImage(descriptor.maps));
      response.flipY=false;response.wrapS=m.map.wrapS;response.wrapT=m.map.wrapT;response.needsUpdate=true;
      m.roughnessMap=response;m.roughness=descriptor.parameters.roughness??1;
      const transmission=descriptor.options.translucent_map_mode==='1';
      const reflection=descriptor.options.reflection_mode!=='0';
      const occlusion=withOcclusion.has(m);
      m.onBeforeCompile=shader=>{
        if(occlusion){
          shader.vertexShader='attribute float nativeLeafAO; varying float leafOcclusion;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nleafOcclusion=nativeLeafAO;');
          shader.fragmentShader='varying float leafOcclusion;\n'+shader.fragmentShader;
        }
        // The map's red channel is the FMAT transmission input, green is roughness.
        shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
          'vec4 leafResponse=texture2D(roughnessMap,vRoughnessMapUv);float roughnessFactor=roughness*leafResponse.g;');
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          ${occlusion?'reflectedLight.indirectDiffuse*=leafOcclusion;':''}
          ${reflection?'':'reflectedLight.indirectSpecular=vec3(0.);'}
          #if NUM_DIR_LIGHTS > 0
          ${transmission?'reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*(0.17*leafResponse.r*max(dot(-normal,directionalLights[0].direction),0.));':''}
          #endif`);
      };
      m.customProgramCacheKey=()=> 'ssg-leaf-'+transmission+'-'+reflection+'-'+occlusion;
      m.needsUpdate=true;
    }
    if(!row)return;
    const atlas=await getImage(row.mip);
    const levels=[m.map.image];let {width,height}=m.map.image,y=0;
    while(width>1 || height>1){
      width=Math.max(1,width>>1);height=Math.max(1,height>>1);
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      canvas.getContext('2d').drawImage(atlas,0,y,width,height,0,0,width,height);
      levels.push(canvas);y+=height;
    }
    m.map.mipmaps=levels;m.map.generateMipmaps=false;m.map.needsUpdate=true;
    if(row.normal && !m.normalMap){
      const tex=new T.Texture(await getImage(row.normal));tex.flipY=false;tex.wrapS=m.map.wrapS;tex.wrapT=m.map.wrapT;
      tex.needsUpdate=true;m.normalMap=tex;
    }
    m.needsUpdate=true;
  }));
}
