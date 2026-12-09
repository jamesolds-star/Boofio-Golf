import * as T from 'three';

// A ground-following lattice in aim coordinates, from the ball through the cup.
// Signed height differences set the direction and speed of each line's moving beads.
export function readingGrid(ground,surface,ball,cup,{aim,putt,lineTexture,flowTexture}){
  const group=new T.Group(),positions=[],coords=[],slopes=[],centres=[],directions=[];
  const f=[Math.sin(aim),Math.cos(aim)],r=[f[1],-f[0]];
  const pinDistance=Math.hypot(cup.x-ball.x,cup.z-ball.z);
  const spacing=putt?Math.max(.606,Math.min(1.1,pinDistance/34)):.85,half=putt?7.5:7;
  const depth=Math.min(putt?42:18,Math.max(putt?15:9,Math.ceil(pinDistance/spacing)+4));
  const near=putt?0:-4;
  function point(u,v){return [ball.x+(u*r[0]+(v-(putt?.19:0))*f[0])*spacing,ball.z+(u*r[1]+(v-(putt?.19:0))*f[1])*spacing];}
  const onGreen=putt && surface(ball.x,ball.z)<=4;
  function line(u,v,du,dv){
    const start=point(u,v),end=point(u+du,v+dv);
    if(onGreen && [start,end].some(([x,z])=>surface(x,z)>4))return;
    const a=ground(...start),b=ground(...end);
    if(!Number.isFinite(a+b))return;
    const length=spacing*Math.hypot(du,dv),sx=-(end[1]-start[1])/length,sz=(end[0]-start[0])/length;
    const width=putt?.027:.015;
    for(const [t,across] of [[0,-1],[0,1],[1,-1],[1,-1],[0,1],[1,1]]){
      const x=T.MathUtils.lerp(start[0],end[0],t)+sx*width*across;
      const z=T.MathUtils.lerp(start[1],end[1],t)+sz*width*across;
      const y=ground(x,z);
      positions.push(x,(Number.isFinite(y)?y:T.MathUtils.lerp(a,b,t))+.022,z);
      coords.push(du?u+du*t:v+dv*t,across,v+dv*t);
      slopes.push((a-b)/length);
      if(putt){
        centres.push(T.MathUtils.lerp(start[0],end[0],t),T.MathUtils.lerp(a,b,t)+.022,T.MathUtils.lerp(start[1],end[1],t));
        directions.push(end[0]-start[0],b-a,end[1]-start[1]);
      }
    }
  }
  for(let v=near;v<=depth;v++)for(let u=-half;u<=half;u++){
    for(let i=0;i<2;i++){
      if(u<half)line(u+i/2,v,.5,0);
      if(v<depth)line(u,v+i/2,0,.5);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('grid',new T.Float32BufferAttribute(coords,3));
  g.setAttribute('slope',new T.Float32BufferAttribute(slopes,1));
  if(putt){
    g.setAttribute('lineCentre',new T.Float32BufferAttribute(centres,3));
    g.setAttribute('lineDirection',new T.Float32BufferAttribute(directions,3));
  }
  // The filmed transverse lines remain about two pixels wide near the far edge.
  // Preserve their physical width in the foreground and bound foreshortening
  // perpendicular to the projected line. Depth stays on the original green.
  const footprint=putt?`
    vec4 centre=projectionMatrix*modelViewMatrix*vec4(lineCentre,1.);
    vec4 end=projectionMatrix*modelViewMatrix*vec4(lineCentre+lineDirection,1.);
    vec2 axis=(end.xy/end.w-centre.xy/centre.w)*viewport;
    vec2 perpendicular=vec2(-axis.y,axis.x)/max(.00001,length(axis));
    vec2 offset=(gl_Position.xy/gl_Position.w-centre.xy/centre.w)*viewport*.5;
    float width=dot(offset,perpendicular);
    gl_Position.xy+=perpendicular*sign(width)*max(0.,1.3*viewport.y/720.-abs(width))*2./viewport*gl_Position.w;
  `:'';
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{viewport:{value:new T.Vector2(1280,720)},readHeight:{value:ground(ball.x,ball.z)},clock:{value:0},reveal:{value:0},lineMap:{value:lineTexture},flowMap:{value:flowTexture}},
    vertexShader:`${putt?'attribute vec3 lineCentre,lineDirection;uniform vec2 viewport;':''}
      uniform float readHeight;attribute vec3 grid;attribute float slope;varying vec3 cell;varying float grade,level;
      void main(){cell=grid;grade=slope;level=position.y-.022-readHeight;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${footprint}}`,
    fragmentShader:`uniform float clock,reveal;uniform sampler2D lineMap,flowMap;varying vec3 cell;varying float grade,level;
      void main(){float appear=smoothstep(-.5,.5,reveal-cell.z);if(appear<=0.)discard;
      // meshline_pt has two opaque texel rows at the bottom of its 64x32
      // image. mesharrow carries the graduated alpha of each travelling dash.
      float across=abs(cell.y);
      float coverage=${putt?'textureLod(lineMap,vec2(.5,(.5+2.*across)/32.),0.)':'texture2D(lineMap,vec2(.5,(.5+2.*across)/32.))'}.a;
      float rate=min(2.,abs(grade)*14.);
      float phase=fract(cell.x*sign(grade)-clock*rate);
      float ramp=texture2D(flowMap,vec2(.5,1.-phase)).a;
      float move=smoothstep(.001,.012,abs(grade));
      float dash=mix(1.,smoothstep(.06,.35,ramp),move);
      float steep=smoothstep(.035,.12,abs(grade));
      // Registered native elevations predict the filmed orange line field, including
      // perpendicular edges on the same slope. Grade controls the moving texture.
      ${putt?`float lower=smoothstep(.022,.122,-level),higher=smoothstep(.012,.12,level);
      vec3 ink=mix(mix(vec3(1.),vec3(1.,.46,.018),lower),vec3(.38,.88,1.),higher);`:
      'vec3 ink=mix(vec3(1.),vec3(1.,.24,.035),steep);'}
      gl_FragColor=vec4(ink,appear*coverage*dash);}`});
  const mesh=new T.Mesh(g,material);mesh.renderOrder=5;group.add(mesh);
  if(putt)mesh.onBeforeRender=renderer=>renderer.getDrawingBufferSize(material.uniforms.viewport.value);
  let start=null;
  group.userData.animate=t=>{
    start??=t;material.uniforms.clock.value=t-start;
    material.uniforms.reveal.value=near+(depth-near)*Math.min(1,(t-start)/.9);
  };
  return group;
}
