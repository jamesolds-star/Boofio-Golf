import * as T from 'three';

// Each source tile repeats and builds its mip chain independently. The coarse
// levels of a shared atlas otherwise average neighbouring, unrelated surfaces.
// Keep the source sRGB BC3 endpoints and artist-authored mip levels on devices
// that expose compressed array storage. The other path reconstructs the atlas.
export function terrainFiltering(renderer){
  const max=renderer.capabilities.getMaxAnisotropy();
  return localStorage.getItem('golf.terrain.filter')==='maximum'?max:Math.min(max,4);
}
export async function courseAlbedo(renderer,loader,id,depth){
  const gl=renderer.getContext(),extension=gl.getExtension('WEBGL_compressed_texture_s3tc_srgb');
  if(extension){
    const format=extension.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT;
    const old=gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY),probe=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,probe);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,format,4,4,1);
    const supported=gl.getError()===gl.NO_ERROR;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,old);gl.deleteTexture(probe);
    if(supported){
      const response=await fetch('/terrain/'+id+'/albedo.bc3');
      if(!response.ok)throw Error('Native terrain mip array unavailable for '+id);
      const bytes=await response.arrayBuffer(),header=new DataView(bytes);
      const size=header.getUint32(4,true),levels=header.getUint32(12,true);
      if(header.getUint32(0)!==0x42433341 || header.getUint32(8,true)!==depth || size!==512 || levels!==10)throw Error('Invalid BC3 array for '+id);
      let offset=16;const mips=[];
      for(let i=0;i<levels;i++){
        const width=size>>i,length=Math.ceil(width/4)**2*16*depth;
        mips.push({width,height:width,data:new Uint8Array(bytes,offset,length)});offset+=length;
      }
      if(offset!==bytes.byteLength)throw Error('Invalid BC3 array length for '+id);
      const array=new T.CompressedArrayTexture(mips,size,size,depth,T.RGBA_S3TC_DXT5_Format,T.UnsignedByteType);
      array.colorSpace=T.SRGBColorSpace;array.wrapS=array.wrapT=T.RepeatWrapping;
      array.minFilter=T.LinearMipmapLinearFilter;array.magFilter=T.LinearFilter;
      array.anisotropy=terrainFiltering(renderer);array.needsUpdate=true;
      return array;
    }
  }
  const tile=await loader.loadAsync(id==='course01'?'/terrain-tiles.png':'/terrain/'+id+'/albedo.png');
  tile.colorSpace=T.SRGBColorSpace;tile.anisotropy=terrainFiltering(renderer);
  return terrainArray(tile,depth);
}

export function terrainArray(source,depth=36){
  const image=source.image,size=image.width/6;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const bytes=new Uint8Array(size*size*4*depth);
  for(let layer=0;layer<depth;layer++){
    ctx.drawImage(image,layer%6*size,Math.floor(layer/6)*size,size,size,0,0,size,size);
    const data=ctx.getImageData(0,0,size,size).data;
    for(let y=0;y<size;y++){
      bytes.set(data.subarray(y*size*4,(y+1)*size*4),(layer*size+size-1-y)*size*4);
    }
  }
  const array=new T.DataArrayTexture(bytes,size,size,depth);
  array.colorSpace=source.colorSpace;array.wrapS=array.wrapT=T.RepeatWrapping;
  array.minFilter=T.LinearMipmapLinearFilter;array.magFilter=T.LinearFilter;
  array.generateMipmaps=true;array.anisotropy=source.anisotropy;array.needsUpdate=true;
  return array;
}

// Linear response preserves native normal and roughness bytes. The alpha plane
// carries the previously separate masked-height cavity term.
export async function courseResponse(id,depth){
  const res=await fetch('/terrain/'+id+'/response.rgba');
  if(!res.ok)throw Error('Missing terrain response for '+id);
  const bytes=new Uint8Array(await res.arrayBuffer());
  if(bytes.length!==depth*256*256*4)throw Error('Invalid terrain response size for '+id);
  const array=new T.DataArrayTexture(bytes,256,256,depth);
  array.wrapS=array.wrapT=T.RepeatWrapping;array.minFilter=T.LinearMipmapLinearFilter;
  array.magFilter=T.LinearFilter;array.anisotropy=4;array.generateMipmaps=true;array.needsUpdate=true;
  return array;
}

// Keep the original vertices, interpolated normals and Summit triangle holes.
// Local bounds let Three reject invisible parts of the 2048-unit heightfield.
export function terrainTiles(geometry,material,n){
  const tiles=new T.Group(),size=64,side=Math.ceil(n/size),stride=n+1;
  const buckets=Array.from({length:side*side},()=>[]);
  const indices=geometry.index.array,positions=geometry.attributes.position;
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    const x=Math.min(a%stride,b%stride,c%stride),z=Math.floor(Math.min(a,b,c)/stride);
    buckets[Math.floor(z/size)*side+Math.floor(x/size)].push(a,b,c);
  }
  for(const indices of buckets){
    if(!indices.length)continue;
    const part=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(geometry.attributes))part.setAttribute(name,attr);
    part.setIndex(indices);
    const box=new T.Box3(),v=new T.Vector3();
    for(const idx of indices)box.expandByPoint(v.fromBufferAttribute(positions,idx));
    part.boundingBox=box;part.boundingSphere=box.getBoundingSphere(new T.Sphere());
    const mesh=new T.Mesh(part,material);mesh.receiveShadow=true;mesh.renderOrder=1;tiles.add(mesh);
  }
  return tiles;
}

// Texture upload flips Y. The other three taps in a shader footprint are
// east, north and northeast in the native row-major grid. Tag their agreement
// once per course so interior fragments need just one descriptor lookup.
export function markUniformSurface(data,n){
  const ids=new Uint32Array(data.buffer,data.byteOffset,n*n);
  for(let y=0;y<n;y++){
    const row=y*n,north=Math.max(0,y-1)*n;
    for(let x=0;x<n;x++){
      const east=Math.min(n-1,x+1),i=row+x,id=ids[i];
      const different=(id^ids[row+east])|(id^ids[north+x])|(id^ids[north+east]);
      data[4*i+3]=(different&0xffffff)===0?255:0;
    }
  }
}

export function courseMaterial(terrain,albedo,materialData,patch){
  // Rough dielectric ground receives the course lamps, hemispherical fill and
  // shadow maps. The scene reflection probe is for polished scenery and clubs.
  const m=new T.MeshPhongMaterial({specular:new T.Color(.025,.025,.025),side:T.FrontSide});
  const bonny=terrain.c.id==='course01';
  // On Bonny, direct source radiance with a linear-to-display transfer is the
  // closest measured path on both held-out fairway and bunker interiors.
  if(terrain.groundSun)m.toneMapped=false;
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      mowingAxes:{value:terrain.mowingAxes},landscapeMap:terrain.landscapeMap,landscapeProjection:terrain.landscapeProjection,nearShadowCentre:terrain.nearShadowCentre,divot:terrain.divot,bunkerPrint:{value:terrain.bunkerPrint},surfaceMap:{value:terrain.surfaceTex},tiles:{value:albedo},materialTiles:{value:materialData},
      worldSize:{value:terrain.c.world_size},gridSize:{value:terrain.c.resolution},
      patchBounds:terrain.bounds,holeCut:terrain.holeCut
    });
    if(terrain.capMask)Object.assign(shader.uniforms,{capMask:{value:terrain.capMask},capBounds:{value:terrain.capBounds}});
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 groundPos;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ngroundPos=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 groundPos;
      ${terrain.capMask?'uniform sampler2D capMask;uniform vec4 capBounds;':''}
      uniform sampler2D surfaceMap,bunkerPrint,landscapeMap,mowingAxes;
      uniform mat4 landscapeProjection;
      uniform vec3 nearShadowCentre;
      uniform vec4 divot;
      uniform highp sampler2DArray tiles,materialTiles;
      uniform vec4 patchBounds;
      uniform vec3 holeCut;
      uniform float worldSize,gridSize;
      vec4 tileSample(highp sampler2DArray atlas,float id,vec2 uv,vec2 dx,vec2 dy){

        float width=id==19.?.28:1.;
        ${terrain.c.id==='course08'?'if((id>=25. && id<=27.) || (id>=34. && id<=36.))width=.0625;':''}
        return textureGrad(atlas,vec3(uv*width,id),dx*width,dy*width);
      }
      float sandWeight(vec3 cell){
        vec2 ids=floor(cell.rg*255.+.5);
        return mix(float(ids.x==19.),float(ids.y==19.),cell.b);
      }
      ${terrain.mowingAxes?`vec2 mownCoverage(vec3 cell){
        vec2 ids=floor(cell.rg*255.+.5);
        return mix(vec2(float(ids.x==5.),float(ids.x==1.)),vec2(float(ids.y==5.),float(ids.y==1.)),cell.b);
      }`:''}
      vec4 cellResponse(vec3 cell,vec2 uv,vec2 dx,vec2 dy){
        vec2 id=clamp(floor(cell.rg*255.+.5),0.,float(textureSize(materialTiles,0).z-1));
        if(cell.b==1.)return tileSample(materialTiles,id.y,uv,dx,dy);
        vec4 response=tileSample(materialTiles,id.x,uv,dx,dy);
        if(cell.b==0. || id.x==id.y)return response;
        return mix(response,tileSample(materialTiles,id.y,uv,dx,dy),cell.b);
      }
      vec3 cellColor(vec3 cell,vec2 uv,vec2 dx,vec2 dy){
        vec2 id=clamp(floor(cell.rg*255.+.5),0.,float(textureSize(tiles,0).z-1));
        if(cell.b==1.)return tileSample(tiles,id.y,uv,dx,dy).rgb;
        vec3 first=tileSample(tiles,id.x,uv,dx,dy).rgb;
        if(id.x==id.y || cell.b==0.)return first;
        return mix(first,tileSample(tiles,id.y,uv,dx,dy).rgb,cell.b);
      }
    `).replace('#include <map_fragment>',`
      vec2 gp=groundPos.xz;
      ${terrain.capMask?'if(all(greaterThan(gp,capBounds.xy)) && all(lessThan(gp,capBounds.zw)) && texture(capMask,(gp-capBounds.xy)/(capBounds.zw-capBounds.xy)).r>.5)discard;':''}
      ${patch?'':'if(all(greaterThan(gp,patchBounds.xy)) && all(lessThan(gp,patchBounds.zw)))discard;'}
      if(distance(gp,holeCut.xy)<holeCut.z)discard;
      vec2 mapUV=vec2(gp.x/worldSize+.5,.5-gp.y/worldSize);
      vec2 grid=mapUV*gridSize-.5, w=fract(grid), base=(floor(grid)+.5)/gridSize;
      vec2 texel=vec2(1./gridSize,0.);
      vec4 descriptor=texture2D(surfaceMap,base);
      vec3 c00=descriptor.rgb,c10=c00,c01=c00,c11=c00;
      if(descriptor.a<.5){
        c10=texture2D(surfaceMap,base+texel.xy).rgb;
        c01=texture2D(surfaceMap,base+texel.yx).rgb;
        c11=texture2D(surfaceMap,base+texel.xx).rgb;
      }
      vec2 uv=gp*.85, dx=dFdx(uv),dy=dFdy(uv);
      float mownWeight=0.,mownId=0.;
      ${terrain.mowingAxes?`vec2 mowing=mownCoverage(c00);
      if(descriptor.a<.5)mowing=mix(mix(mowing,mownCoverage(c10),w.x),mix(mownCoverage(c01),mownCoverage(c11),w.x),w.y);
      if(mowing.x+mowing.y>0.){
        vec3 cut=texture2D(mowingAxes,vec2(mapUV.x,1.-mapUV.y)).rgb;
        vec2 axis=cut.rg*2.-1.;
        bool fairway=mowing.x>mowing.y;
        ${terrain.c.id==='course01'?`// Register the first fairway against its three bunker outlines. The blue
        // channel selects only that native component and its one-cell fringe.
        vec2 transverse=vec2(-axis.y,axis.x);
        float opening=fairway?cut.b:0.;
        float along=dot(gp,axis)/(fairway?mix(6.,3.125,opening):3.8);
        float across=dot(gp,transverse)/6.;
        float edge=mix(.18,.48,opening);
        float band=smoothstep(-edge,edge,sin(along*3.14159));
        float second=smoothstep(-.18,.18,sin(across*3.14159));
        float pass=fairway?mix(band,second,mix(.37,.14,opening))*2.-1.:band*2.-1.;`:`
        float across=dot(gp,axis)/(fairway?7.5:3.8);
        float band=smoothstep(-.18,.18,sin(across*3.14159));
        float pass=band*2.-1.;`}
        mownId=fairway?(pass>0.?6.:7.):2.;
        mownWeight=fairway?mowing.x*abs(pass):mowing.y*band*.32;
        ${terrain.c.id==='course01'?'mownWeight*=mix(1.,.73,opening);':''}
      }`:''}
      vec3 groundColor=vec3(0.);
      float sand=0.;
      // At full coverage an authored fairway variant replaces the entire base
      // albedo. Partial bands and mixed lie cells retain their original weights.
      if(mownWeight<1.){
        groundColor=cellColor(c00,uv,dx,dy);
        sand=sandWeight(c00);
        if(descriptor.a<.5){
          vec3 b=all(equal(c10,c00))?groundColor:cellColor(c10,uv,dx,dy);
          vec3 c=all(equal(c01,c00))?groundColor:cellColor(c01,uv,dx,dy);
          vec3 d=all(equal(c11,c00))?groundColor:cellColor(c11,uv,dx,dy);
          groundColor=mix(mix(groundColor,b,w.x),mix(c,d,w.x),w.y);
          sand=mix(mix(sand,sandWeight(c10),w.x),mix(sandWeight(c01),sandWeight(c11),w.x),w.y);
        }
      }
      if(mownWeight>0.)groundColor=mix(groundColor,tileSample(tiles,mownId,uv,dx,dy).rgb,mownWeight);
      // Sunlit Bonny green100, fitted in linear light from registered near-ground samples.
      // Fairway, fringe and sand retain their original independent response.
      ${terrain.groundSun?'groundColor*=mix(vec3(1.),vec3(.8692,.6789,.0883),mowing.y);':''}
      float nearDetail=1.-smoothstep(6.,32.,length(cameraPosition-groundPos));
      vec4 surfaceData=cellResponse(c00,uv,dx,dy);
      if(descriptor.a<.5){
        vec4 b=all(equal(c10,c00))?surfaceData:cellResponse(c10,uv,dx,dy);
        vec4 c=all(equal(c01,c00))?surfaceData:cellResponse(c01,uv,dx,dy);
        vec4 d=all(equal(c11,c00))?surfaceData:cellResponse(c11,uv,dx,dy);
        surfaceData=mix(mix(surfaceData,b,w.x),mix(c,d,w.x),w.y);
      }
      vec2 sandGradient=vec2(dFdx(sand),dFdy(sand));
      if(sand>0. && sand<1.){
        // Orient the authored striated edge along the boundary of the sand mask.
        vec2 across=vec2(mix(sandWeight(c10)-sandWeight(c00),sandWeight(c11)-sandWeight(c01),w.y),
                      -mix(sandWeight(c01)-sandWeight(c00),sandWeight(c11)-sandWeight(c10),w.x));
        across/=max(.0001,length(across));
        vec2 along=vec2(-across.y,across.x);
        vec2 edgeUV=vec2(dot(gp,along)*.85,sand);
        vec2 ex=vec2(dot(dx,along),sandGradient.x),ey=vec2(dot(dy,along),sandGradient.y);
        // The atlas carries separate sand-side and striated soil-side lip layers.
        float lip=smoothstep(.48,.72,sand)*(1.-smoothstep(.84,1.,sand));
        groundColor=mix(groundColor,tileSample(tiles,20.,uv,dx,dy).rgb,lip);
        float rim=${terrain.c.id==='course01'?'smoothstep(.26,.46,sand)*(1.-smoothstep(.48,.72,sand))':'smoothstep(.05,.32,sand)*(1.-smoothstep(.55,.97,sand))'};
        groundColor=mix(groundColor,tileSample(tiles,21.,edgeUV,ex,ey).rgb,rim*.82);
        vec2 edgeNormal=tileSample(materialTiles,21.,edgeUV,ex,ey).rg*2.-1.;
        surfaceData.rg=mix(surfaceData.rg,.5+.5*(along*edgeNormal.x+across*edgeNormal.y),rim);
      }
      if(nearDetail>0. && sand>.5){
        vec2 grain=tileSample(materialTiles,19.,uv*2.7,dx*2.7,dy*2.7).rg-.5;
        surfaceData.rg+=grain*(.42*nearDetail*sand);
      }
      if(sand>.5 && all(lessThan(abs(gp-divot.xy),vec2(.58)))){
        vec2 offset=gp-divot.xy;
        vec2 uvMark=vec2(dot(offset,vec2(divot.w,-divot.z))/.45,dot(offset,divot.zw)/.76)+.5;
        if(all(lessThan(abs(uvMark-.5),vec2(.5)))){
          vec4 mark=texture2D(bunkerPrint,uvMark);
          vec2 slope=mark.rg*2.-1.;
          surfaceData.rg+=.5*(vec2(divot.w,-divot.z)*slope.x+divot.zw*slope.y);
          groundColor*=1.-.13*(1.-mark.a);
        }
      }
      // Native height sets small-scale occlusion. Keep the sunlit bed's mean
      // separate from its grain contrast (the mean sand height is 202/255).
      diffuseColor.rgb*=groundColor*(1.-nearDetail*surfaceData.a*.27);
    `).replace('#include <shadowmap_pars_fragment>',`#include <shadowmap_pars_fragment>
      float landscapeVisibility(vec3 point){
        vec2 texel=1./vec2(textureSize(landscapeMap,0));
        float visibility=0.;
        for(int i=0;i<4;i++){
          vec2 uv=point.xy+(vec2(i%2,i/2)-.5)*texel;
          visibility+=.25*step(point.z-.00045,unpackRGBAToDepth(texture2D(landscapeMap,uv)));
        }
        return visibility;
      }`)
      .replace('#include <lights_phong_fragment>',`#include <lights_phong_fragment>
        float rough=max(.18,surfaceData.b);
        material.specularShininess=max(1.,2./pow(rough,4.)-2.);
      `)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        ${terrain.groundSun?'reflectedLight.directDiffuse*='+terrain.groundSun.toFixed(8)+';':''}
        ${bonny?'':`vec3 shadowPoint=(landscapeProjection*vec4(groundPos,1.)).xyz;
        float distant=smoothstep(23.,35.,distance(groundPos.xz,nearShadowCentre.xz));
        if(distant>0. && all(greaterThan(shadowPoint,vec3(0.))) && all(lessThan(shadowPoint,vec3(1.)))){
          float visibility=landscapeVisibility(shadowPoint);
          reflectedLight.directDiffuse*=mix(1.,visibility,distant*.84);
        }`}`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 east=mat3(viewMatrix)*vec3(1.,0.,0.);
        vec3 tangent=normalize(east-normal*dot(east,normal));
        vec3 bitangent=cross(tangent,normal);
        vec2 ripple=(surfaceData.rg*2.-1.)*mix(.52,1.05,nearDetail)*(1.+.35*sand);
        normal=normalize(normal+tangent*ripple.x+bitangent*ripple.y);
      `);
    if(bonny){
      // Crossfade the two visibilities before lighting. On hills, distance in
      // the shadow camera's own projection keeps the overlap inside its map.
      shader.fragmentShader=shader.fragmentShader.replace('void main() {',`
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        float bonnySunShadow(sampler2D map, vec2 size, float strength, float bias, float radius, vec4 coord){
          vec3 nearPoint=coord.xyz/coord.w;
          vec2 edge=abs(nearPoint.xy*2.-1.);
          float distant=smoothstep(.62,.9,max(edge.x,edge.y));
          vec3 farPoint=(landscapeProjection*vec4(groundPos,1.)).xyz;
          if(distant==0. || any(lessThanEqual(farPoint,vec3(0.))) || any(greaterThanEqual(farPoint,vec3(1.))))
            return getShadow(map,size,strength,bias,radius,coord);
          float baked=mix(1.,landscapeVisibility(farPoint),.84);
          if(distant==1.)return baked;
          return mix(getShadow(map,size,strength,bias,radius,coord),baked,distant);
        }
        #endif
        void main() {`).replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace(
          'getShadow( directionalShadowMap[ i ],','bonnySunShadow( directionalShadowMap[ i ],'));
    }
  };
  m.customProgramCacheKey=()=>['native-ground',terrain.c.id,patch?'near':'far',terrain.capMask?'caps':'uncut',terrain.mowingAxes?'mown':'plain'].join('-');
  return m;
}

// Join only fully visible quads with exactly equal native corner heights.
// Half-cells on the shoreline and all nonplanar triangles keep their own normals.
export function waterTriangles(heights,n,size,floor){
 const cell=size/n,half=size/2,vertices=[],uvs=[];
 const good=y=>Number.isFinite(y) && y>-8;
 const point=(i,j,y)=>{
  const x=i*cell-half,z=j*cell-half;
  vertices.push(x,y,z);uvs.push(x*.025,z*.025);
 };
 const wet=new Uint8Array(n*n);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,y=heights[k];
  if(good(y) && y>floor(i*cell-half,j*cell-half)+.02)wet[k]=1;
 }
 const rect=(x,z,right,bottom,y)=>{
  point(x,z,y);point(x,bottom,y);point(right,z,y);
  point(x,bottom,y);point(right,bottom,y);point(right,z,y);
 };
 for(let j=0;j<n-1;j++){
  let start=-1,level=0;
  for(let i=0;i<n-1;i++){
   const k=j*n+i,a=heights[k],b=heights[k+n],d=heights[k+1],e=heights[k+n+1];
   const first=good(a)&&good(b)&&good(d)&&(wet[k]||wet[k+n]||wet[k+1]);
   const second=good(b)&&good(e)&&good(d)&&(wet[k+n]||wet[k+n+1]||wet[k+1]);
   const flat=first && second && a===b && a===d && a===e;
   if(start>=0 && (!flat || a!==level)){rect(start,j,i,j+1,level);start=-1;}
   if(flat){if(start<0){start=i;level=a;}continue;}
   if(first){point(i,j,a);point(i,j+1,b);point(i+1,j,d);}
   if(second){point(i,j+1,b);point(i+1,j+1,e);point(i+1,j,d);}
  }
  if(start>=0)rect(start,j,n-1,j+1,level);
 }
 return {vertices,uvs};
}
