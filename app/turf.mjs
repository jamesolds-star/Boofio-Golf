import * as T from 'three';

// Repeat the recovered system-grass mesh on a world-anchored lattice. The CPU
// supplies only the local height lattice already built for the terrain patch.
export function nativeTurf(source,terrain,world){
  let lawn;
  source.traverse(o=>{if(o.isMesh)lawn=o;});
  const side=13,tile=1.44;
  const blades=new T.InstancedMesh(lawn.geometry,lawn.material,side*side);
  blades.frustumCulled=false;blades.receiveShadow=true;
  const m=lawn.material,origin={value:new T.Vector2()},height={value:null};
  const matrix=new T.Matrix4();
  const {c,rawSurface}=terrain,res=c.resolution,scale=.18;
  lawn.geometry.computeBoundingBox();
  const {min,max}=lawn.geometry.boundingBox;
  const eligibility=new Map();
  const texel=x=>Math.max(0,Math.min(res-1,Math.floor((x/c.world_size+.5)*res)));
  function supportsGrass(ix,iz){
    const key=ix+','+iz;
    if(eligibility.has(key))return eligibility.get(key);
    const x0=texel(ix*tile+min.x*scale)-1,x1=texel(ix*tile+max.x*scale)+1;
    const z0=texel(iz*tile+min.z*scale)-1,z1=texel(iz*tile+max.z*scale)+1;
    let present=false;
    for(let z=Math.max(0,z0);!present && z<=Math.min(res-1,z1);z++)for(let x=Math.max(0,x0);x<=Math.min(res-1,x1);x++){
      const k=(z*res+x)*4,id=rawSurface[k+(rawSurface[k+2]>=128?1:0)];
      if(id===4 || id===8 || (id>=11 && id<=18) || id===39 || id===40 || id===43){present=true;break;}
    }
    eligibility.set(key,present);
    return present;
  }
  let lastX,lastZ;
  // The authored normals point up on both sides of every blade.
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{localHeight:height,patchRect:terrain.bounds,turfOrigin:origin,ids:{value:terrain.surfaceTex},palette:{value:terrain.albedo},courseSize:{value:terrain.c.world_size}});
    if(terrain.capMask)Object.assign(shader.uniforms,{capMask:{value:terrain.capMask},capBounds:{value:terrain.capBounds}});
    shader.vertexShader=(terrain.capMask?'uniform sampler2D capMask;uniform vec4 capBounds;':'')+'uniform sampler2D localHeight,ids;uniform vec4 patchRect;uniform vec2 turfOrigin;uniform float courseSize;uniform highp sampler2DArray palette;varying float turfCoverage;varying vec3 turfColor;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec2 base=turfOrigin+instanceMatrix[3].xz;
      // Half-turns about the native plot centre preserve its footprint and upright normals.
      vec2 local=transformed.xz;
      vec2 cell=floor(base/1.44+.5);
      if(mod(cell.x+cell.y,2.)>0.)local=vec2(${(min.x+max.x).toFixed(7)},${(min.z+max.z).toFixed(7)})-local;
      local*= ${scale};
      vec2 worldXZ=base+local;
      vec2 uv=worldXZ/courseSize*vec2(1.,-1.)+.5;
      vec3 record=textureLod(ids,uv,0.).rgb;
      float id=floor(mix(record.r,record.g,step(.5,record.b))*255.+.5);
      float blade=(id==4. || id==39.)? .031 : (id==8. || id==40.)?.05 : ((id>=11. && id<=13.) || id==43.)?.09 : id>=14. && id<=18.?.16:0.;
      ${terrain.capMask?'if(all(greaterThan(worldXZ,capBounds.xy)) && all(lessThan(worldXZ,capBounds.zw)) && textureLod(capMask,(worldXZ-capBounds.xy)/(capBounds.zw-capBounds.xy),0.).r>.5)blade=0.;':''}
      vec2 hg=(worldXZ-patchRect.xy)/(patchRect.zw-patchRect.xy);
      if(any(lessThan(hg,vec2(0.)))||any(greaterThan(hg,vec2(1.))))blade=0.;
      vec2 dims=vec2(textureSize(localHeight,0));
      float ground=textureLod(localHeight,(hg*(dims-1.)+.5)/dims,0.).r;
      float fade=1.-smoothstep(5.5,8.5,distance(cameraPosition.xz,worldXZ));
      turfCoverage=blade*fade;transformed.xz=turfOrigin+local;
      transformed.y=ground+(blade>0.?transformed.y*blade*fade-.009:-.015);
      turfColor=textureLod(palette,vec3(worldXZ*.85,id),3.).rgb*mix(.78,1.12,clamp(position.y,0.,1.));
    `);
    shader.fragmentShader='varying float turfCoverage;varying vec3 turfColor;\n'+shader.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '')).replace('#include <map_fragment>','#include <map_fragment>\nif(turfCoverage<.005)discard;diffuseColor.rgb*=turfColor;');
  };
  m.customProgramCacheKey=()=>terrain.capMask?'authored-system-grass-caps':'authored-system-grass';
  world.add(blades);
  let teeHeight,movingHeight,teeAttribute,teeVersion=-1;
  function heightTexture(n){
    const map=new T.DataTexture(new Float32Array(n*n),n,n,T.RedFormat,T.FloatType);
    map.magFilter=map.minFilter=T.LinearFilter;return map;
  }
  return {
    patch(positions,n,tee=false){
      const map=tee?(teeHeight??=heightTexture(n)):(movingHeight??=heightTexture(n));
      height.value=map;
      if(tee && teeAttribute===positions && teeVersion===positions.version)return;
      const data=map.image.data;
      for(let i=0;i<data.length;i++)data[i]=positions.getY(i);
      map.needsUpdate=true;
      if(tee){teeAttribute=positions;teeVersion=positions.version;}
    },
    view(camera,h){
      blades.visible=!!height.value && camera.y-h<10 && Number.isFinite(h);
      if(!blades.visible)return;
      const ix=Math.floor(camera.x/tile),iz=Math.floor(camera.z/tile);
      if(ix!==lastX || iz!==lastZ){
        origin.value.set(ix*tile,iz*tile);lastX=ix;lastZ=iz;
        let count=0;
        for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
          if(!supportsGrass(ix+i,iz+j))continue;
          matrix.makeTranslation(i*tile,0,j*tile);
          blades.setMatrixAt(count++,matrix);
        }
        blades.count=count;blades.instanceMatrix.needsUpdate=count>0;
      }
      blades.visible=blades.count>0;
    },
    prewarm(draw){
      const visible=blades.visible,count=blades.count,active=height.value;
      if(teeHeight && !movingHeight){
        movingHeight=heightTexture(teeHeight.image.width);
        movingHeight.image.data.set(teeHeight.image.data);movingHeight.needsUpdate=true;
        height.value=movingHeight;
      }
      blades.visible=true;blades.count=Math.max(1,count);
      try{draw();}finally{height.value=active;blades.visible=visible;blades.count=count;}
    },
    dispose(){teeHeight?.dispose();movingHeight?.dispose();}
  };
}
