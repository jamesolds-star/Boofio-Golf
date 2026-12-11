import * as T from 'three';

// Follow the simulated 60 Hz samples through the first bounce and fade the tail
// as it approaches rest. Width is expressed relative to the height of the image.
export class BallTrail extends T.Mesh {
  constructor(texture,scale,seatData=null,streak=null){
    const n=96,geometry=new T.BufferGeometry();
    for(const [name,size] of [['position',3],['uv',2]]){
      geometry.setAttribute(name,new T.BufferAttribute(new Float32Array(n*2*size),size).setUsage(T.DynamicDrawUsage));
    }
    const indices=[];
    for(let i=0;i<n-1;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
    geometry.setIndex(indices);geometry.setDrawRange(0,0);
    super(geometry,new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{smokeball:{value:false},image:{value:texture},hasTexture:{value:!!texture},seatStreak:{value:streak},hasSeat:{value:!!(seatData&&streak)},headColour:{value:new T.Color()},tailColour:{value:new T.Color()},edgeColour:{value:new T.Color()}},
      vertexShader:'varying vec2 band; void main(){band=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 band;uniform sampler2D image,seatStreak;uniform bool hasTexture,smokeball,hasSeat;uniform vec3 headColour,tailColour,edgeColour;
        void main(){float edge=1.-smoothstep(.18,1.,abs(band.x*2.-1.));
        float crossSection=1.-abs(2.*band.x-1.);
        float mask=hasTexture?texture2D(image,vec2(.5+.469*crossSection,.03125)).r:edge;
        vec3 color=mix(vec3(.035,.59,1.),vec3(.83,.96,1.),crossSection*pow(band.y,3.));
        if(smokeball)color=mix(vec3(.88,.89,.91),vec3(1.),crossSection);
        if(hasSeat && !smokeball){
          float profile=texture2D(seatStreak,vec2(band.y,mix(.01,.52,crossSection))).r;
          vec3 linear=mix(tailColour,headColour,pow(band.y,3.));
          linear=mix(edgeColour,linear,crossSection);
          gl_FragColor=vec4(linear,profile*edge*smoothstep(0.,.05,band.y));
          #include <colorspace_fragment>
        }else gl_FragColor=vec4(color,mask*smoothstep(0.,.13,band.y)*(.68+.32*band.y));}`
    }));
    this.seatData=seatData;this.setSeat(0);this.scaleKeys=scale;
    this.frustumCulled=false;this.renderOrder=5;this.visible=false;
    this.screenHead=new T.Vector3();this.screenTail=new T.Vector3();
    this.tangent=new T.Vector3();this.side=new T.Vector3();this.vertex=new T.Vector3();
  }
  setSeat(seat){
    const data=this.seatData?.[seat]??this.seatData?.[0];
    if(data && this.seat!==seat){
      this.seat=seat;
      const u=this.material.uniforms;
      u.headColour.value.fromArray(data.colourKeys[0]);
      u.tailColour.value.fromArray(data.colourKeys.at(-1));
      u.edgeColour.value.fromArray(data.boke);
    }
    return data;
  }
  clear(){this.visible=false;this.geometry.setDrawRange(0,0);}
  update(points,camera,now,firstFlight=false,rolling=false){
    // The original Bonny drive retains a continuous streak into the chase cut.
    // Ground contact and short hops retain the compact, quickly fading ribbon.
    const lifetime=firstFlight?1.55:rolling?.32:.42;
    let start=Math.max(0,points.length-96);
    while(start<points.length && now-points[start].t>=lifetime)start++;
    if(!firstFlight){
      let length=0;
      for(let i=points.length-1;i>start;i--){
        length+=points[i].p.distanceTo(points[i-1].p);
        if(length>13){start=i;break;}
      }
    }
    // A camera tracking from behind can pass through older flight samples.
    // Clip the trail in projection before a past sample crosses the lens.
    let visibleAge=lifetime;
    const nativeFlight=this.material.uniforms.hasSeat.value && !this.material.uniforms.smokeball.value;
    if(firstFlight && points.length>1){
      const head=points.at(-1);
      this.screenHead.copy(head.p).project(camera);
      // Retain the taller ascent streak. The original tail collapses toward the
      // head during descent, before ground-contact effects take over.
      const previous=points.at(-2),vertical=(head.p.y-previous.p.y)/Math.max(1/240,head.t-previous.t);
      const reach=this.seatData?T.MathUtils.lerp(2.15,.85,T.MathUtils.smoothstep(-vertical,12,24)):T.MathUtils.lerp(1.10,.62,T.MathUtils.smoothstep(-vertical,2,17)); // about 55% of the frame height in the HD chase
      for(let i=points.length-2;i>=start;i--){
        this.screenTail.copy(points[i].p).project(camera);
        const dx=(this.screenTail.x-this.screenHead.x)*camera.aspect;
        if(this.screenTail.z>1 || this.screenTail.z< -1 || Math.hypot(dx,this.screenTail.y-this.screenHead.y)>reach){
          start=nativeFlight?i:i+1;
          if(!nativeFlight)visibleAge=Math.max(1/60,head.t-points[start].t);
          break;
        }
      }
    }
    const count=points.length-start;
    if(count<2){this.clear();return;}
    const pos=this.geometry.attributes.position,uv=this.geometry.attributes.uv;
    for(let i=start;i<points.length;i++){
      const {p,t}=points[i],fade=Math.max(0,1-(now-t)/visibleAge);
      this.tangent.subVectors(points[Math.min(i+1,points.length-1)].p,points[Math.max(i-1,start)].p);
      this.side.subVectors(camera.position,p).cross(this.tangent).normalize();
      // Rescale the native equal-axis EASL curve over the visible history.
      const [head,middle,tail]=this.scaleKeys,age=(1-fade)*tail[0];
      const [a,b]=age<middle[0]?[head,middle]:[middle,tail];
      const radius=T.MathUtils.lerp(a[1],b[1],(age-a[0])/(b[0]-a[0]))/head[1];
      const width=nativeFlight?.5*head[1]*radius:Math.max(.018,camera.position.distanceTo(p)*Math.tan(camera.fov*Math.PI/360)*.017)*radius;
      for(let j=0;j<2;j++){
        const k=2*(i-start)+j;
        this.vertex.copy(p).addScaledVector(this.side,(j?1:-1)*width);
        pos.setXYZ(k,this.vertex.x,this.vertex.y,this.vertex.z);uv.setXY(k,j,fade);
      }
    }
    pos.needsUpdate=uv.needsUpdate=true;
    this.geometry.setDrawRange(0,6*(count-1));this.visible=true;
  }
}

export function cupFlash(texture){
  const flash=new T.Sprite(new T.SpriteMaterial({map:texture,color:0xfff1a1,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
  flash.center.set(.5,0);flash.visible=false;
  flash.userData.animate=(elapsed)=>{
    flash.visible=elapsed>=0 && elapsed<.42;
    if(!flash.visible)return;
    const t=elapsed/.42;
    flash.scale.set(.13+.19*Math.sin(Math.PI*t),1.2+1.4*Math.sin(Math.PI*t),1);
    flash.material.opacity=Math.sin(Math.PI*Math.sqrt(t));
  };
  return flash;
}

export function contactBurst(impactMask,bounceMask){
  const geo=new T.BufferGeometry(),n=14,coords=new Float32Array(n*6);
  geo.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage));
  const rays=new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,depthWrite:false}));
  rays.frustumCulled=false;rays.visible=false;
  const flash=new T.Sprite(new T.SpriteMaterial({map:impactMask,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  const core=new T.Sprite(new T.SpriteMaterial({map:impactMask,color:0xffe9a0,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  const bounce=new T.Sprite(new T.SpriteMaterial({map:bounceMask,color:0x97d9ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  rays.add(flash,core,bounce);
  let start=-Infinity,size=0,strength=0;
  rays.userData.emit=(point,color,scale,now,power=0,spun=false)=>{
    strength=power;bounce.visible=spun;flash.material.color.setHex(color);
    start=now;size=scale;rays.position.copy(point);rays.material.color.setHex(color);
  };
  rays.userData.advance=now=>{
    const t=(now-start)/250;
    rays.visible=t>=0 && t<1;
    if(!rays.visible)return;
    rays.material.opacity=1-t;
    if(bounce.visible){
      const width=.42+.62*t;bounce.scale.setScalar(width);bounce.material.opacity=.85*(1-t);
    }
    flash.visible=core.visible=strength>0 && t<.72;
    if(flash.visible){
      const w=(.55+strength*1.1)*(.8+t);
      flash.scale.set(w,.8*w,1);flash.material.opacity=.68*(1-t/.72);
      core.scale.set(w*.63,w*.9,1);core.material.rotation=1.4;core.material.opacity=flash.material.opacity;
    }
    for(let i=0;i<n;i++){
      const angle=i*2.4,up=.24+(i%5)*.22;
      for(let j=0;j<2;j++){
        const r=size*(.1+t*2+j*.65)*(1+i%3*.19),k=(i*2+j)*3;
        coords[k]=Math.sin(angle)*r;coords[k+1]=Math.max(.01,up*r-size*t*t);coords[k+2]=Math.cos(angle)*r;
      }
    }
    geo.attributes.position.needsUpdate=true;
  };
  return rays;
}

export function sandSpray(mask){
  const puff=new T.Sprite(new T.SpriteMaterial({color:0xd3d4a2,alphaMap:mask,transparent:true,depthWrite:false}));
  puff.visible=false;puff.center.set(.5,.18);let start=-Infinity;
  puff.userData.emit=(point,now)=>{start=now;puff.position.copy(point);};
  puff.userData.advance=now=>{
    const t=(now-start)/470;puff.visible=t>=0&&t<1;if(!puff.visible)return;
    puff.scale.set(1.2+2*t,.65+1.55*t,1);puff.material.opacity=.95*(1-t);
  };
  return puff;
}

// Terrain-following address dashes. Rebuild the strip only when the player aims
// or moves. The stagger and alpha come from the original shotui/straight image.
export function addressGuide(image){
 const segments=48,geometry=new T.BufferGeometry();
 const coordinates=new Float32Array((segments+1)*6),uv=new Float32Array((segments+1)*4),indices=[];
 for(let i=0;i<=segments;i++){
  const distance=i*.75;
  uv.set([0,distance/2.5,1,distance/2.5],4*i);
  if(i<segments){const a=i*2;indices.push(a,a+1,a+2,a+2,a+1,a+3);}
 }
 image.wrapT=T.RepeatWrapping;image.needsUpdate=true;
 const position=new T.BufferAttribute(coordinates,3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',position);geometry.setAttribute('uv',new T.BufferAttribute(uv,2));geometry.setIndex(indices);
 const material=new T.MeshBasicMaterial({map:image,color:0xfff3a4,transparent:true,opacity:.77,
  depthWrite:false,side:T.DoubleSide,toneMapped:false});
 const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;
 let lastX,lastZ,lastAngle;
 mesh.userData.place=(ball,aim,ground)=>{
  if(ball.x===lastX && ball.z===lastZ && aim===lastAngle)return;
  lastX=ball.x;lastZ=ball.z;lastAngle=aim;
  const dx=Math.sin(aim),dz=Math.cos(aim);
  let count=0;
  for(let i=0;i<=segments;i++){
   const distance=.10+i*.75,x=ball.x+dx*distance,z=ball.z+dz*distance,y=ground(x,z,ball.y);
   if(!Number.isFinite(y))break;
   position.setXYZ(2*i,x-.075*dz,y+.025,z+.075*dx);
   position.setXYZ(2*i+1,x+.075*dz,y+.025,z-.075*dx);
   count=i;
  }
  position.needsUpdate=true;geometry.setDrawRange(0,count*6);
 };
 return mesh;
}
