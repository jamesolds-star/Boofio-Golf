import * as T from 'three';
import {puttSetting} from './putting.mjs';
import {lieCode} from './ball_motion.mjs';

// A ground-following lattice in aim coordinates, from the ball through the cup.
// Signed height differences set the direction and speed of each line's moving beads.
export function readingGrid(ground,surface,ball,cup,{aim,putt,range=10,surfaceStep=.3,lineTexture,flowTexture}){
  const group=new T.Group(),positions=[],coords=[],slopes=[],centres=[],directions=[];
  const f=[Math.sin(aim),Math.cos(aim)],r=[f[1],-f[0]];
  const pinDistance=Math.hypot(cup.x-ball.x,cup.z-ball.z);
  const spacing=putt?(puttSetting(range)?.spacing ?? .606):.85,half=putt?7.5:7;
  const depth=putt?15:Math.min(18,Math.max(9,Math.ceil(pinDistance/spacing)+4));
  const near=putt?0:-4;
  function point(u,v){return [ball.x+(u*r[0]+(v-(putt?.115/spacing:0))*f[0])*spacing,ball.z+(u*r[1]+(v-(putt?.115/spacing:0))*f[1])*spacing];}
  const onGreen=putt && [1,4].includes(lieCode(surface(ball.x,ball.z)));
  function support(x,z){
    // On the registered Bonny green the longer lattice continues over the
    // fringe, fairway, first cut and rough. The ground sampler still owns voids.
    if(onGreen){
      const lie=lieCode(surface(x,z));
      if(lie!==1 && lie!==4 && lie!==5 && lie!==8 && lie!==11)return NaN;
    }
    return ground(x,z);
  }
  // Split at the terrain sample scale. A discontinuity in the supported
  // height or a missing centre/edge sample must not create a floating ribbon.
  const splits=putt?Math.max(2,Math.ceil(spacing/surfaceStep)):2;

  const corners=[0,1,2,2,1,3];
  function line(u,v,du,dv,refinements=2){
    const start=point(u,v),end=point(u+du,v+dv);
    const a=support(...start),b=support(...end);
    const length=spacing*Math.hypot(du,dv),sx=-(end[1]-start[1])/length,sz=(end[0]-start[0])/length;
    const width=putt?.027:.015;
    const mid=support((start[0]+end[0])/2,(start[1]+end[1])/2);
    const supported=Number.isFinite(a+b+mid);
    if(!supported || putt && Math.abs(mid-(a+b)/2)>.008){
      if(putt && refinements>0 && [a,mid,b].some(Number.isFinite)){
        line(u,v,du/2,dv/2,refinements-1);
        line(u+du/2,v+dv/2,du/2,dv/2,refinements-1);
      }
      return;
    }
    const leftX=sx*width,leftZ=sz*width;
    const firstLeft=support(start[0]-leftX,start[1]-leftZ);
    const firstRight=support(start[0]+leftX,start[1]+leftZ);
    const lastLeft=support(end[0]-leftX,end[1]-leftZ);
    const lastRight=support(end[0]+leftX,end[1]+leftZ);
    if(!Number.isFinite(firstLeft+firstRight+lastLeft+lastRight))return;
    const grade=(a-b)/length;
    for(const corner of corners){
      const last=corner>=2,right=corner%2===1,across=right?1:-1;
      const centre=last?end:start;
      const height=last?(right?lastRight:lastLeft):(right?firstRight:firstLeft);
      positions.push(centre[0]+leftX*across,height+.022,centre[1]+leftZ*across);
      coords.push(du?u+(last?du:0):v+(last?dv:0),across,v+(last?dv:0));
      slopes.push(grade);
      if(putt){
        centres.push(centre[0],(last?b:a)+.022,centre[1]);
        directions.push(end[0]-start[0],b-a,end[1]-start[1]);
      }
    }
  }
  for(let v=near;v<=depth;v++)for(let u=-half;u<=half;u++){
    for(let i=0;i<splits;i++){
      if(u<half)line(u+i/splits,v,1/splits,0);
      if(v<depth)line(u,v+i/splits,0,1/splits);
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
  // Fit to nine registered Bonny strips at 100 and 200 ft. The short grid
  // keeps the short-range phase, and the three ranges share a shader program.
  const markerHeightStep=putt && (range===30 || range===60) ? .0225 : 0;
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{viewport:{value:new T.Vector2(1280,720)},readHeight:{value:ground(ball.x,ball.z)},markerHeightStep:{value:markerHeightStep},clock:{value:0},reveal:{value:0},lineMap:{value:lineTexture},flowMap:{value:flowTexture}},
    vertexShader:`${putt?'attribute vec3 lineCentre,lineDirection;uniform vec2 viewport;':''}
      uniform float readHeight,markerHeightStep;attribute vec3 grid;attribute float slope;varying vec3 cell;varying float grade,level;
      void main(){cell=grid;grade=slope;level=position.y-.022-readHeight;
        cell.x*=sign(slope);
        ${putt?'if(markerHeightStep>0.)cell.x=(readHeight+.022-lineCentre.y)/markerHeightStep;':''}
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);${footprint}}`,
    fragmentShader:`uniform float clock,reveal,markerHeightStep;uniform sampler2D lineMap,flowMap;varying vec3 cell;varying float grade,level;
      void main(){float appear=smoothstep(-.5,.5,reveal-cell.z);if(appear<=0.)discard;
      // meshline_pt has two opaque texel rows at the bottom of its 64x32
      // image. mesharrow carries the graduated alpha of each travelling dash.
      float across=abs(cell.y);
      float coverage=${putt?'textureLod(lineMap,vec2(.5,(.5+2.*across)/32.),0.)':'texture2D(lineMap,vec2(.5,(.5+2.*across)/32.))'}.a;
      float rate=min(2.,abs(grade)*14.);
      float phase=fract(cell.x-clock*rate);
      vec2 flowUV=vec2(.5,1.-phase);
      float ramp=markerHeightStep>0.?textureLod(flowMap,flowUV,0.).a:smoothstep(.06,.35,texture2D(flowMap,flowUV).a);
      float move=smoothstep(.001,.012,abs(grade));
      float dash=mix(1.,ramp,move);
      float steep=smoothstep(.035,.12,abs(grade));
      // Registered native elevations predict the filmed orange line field, including
      // perpendicular edges on the same slope. Grade controls the moving texture.
      ${putt?`float lower=smoothstep(.022,.122,-level),higher=smoothstep(.012,.12,level);
      vec3 ink=mix(mix(vec3(1.),vec3(1.,.46,.018),lower),vec3(.38,.88,1.),higher);`:
      'vec3 ink=mix(vec3(1.),vec3(1.,.24,.035),steep);'}
      gl_FragColor=vec4(ink,appear*coverage*dash);}`});
  const mesh=new T.Mesh(g,material);mesh.renderOrder=5;group.add(mesh);
  if(putt)mesh.onBeforeRender=renderer=>renderer.getDrawingBufferSize(material.uniforms.viewport.value);
  Object.assign(group.userData,{aim,range,spacing});
  group.userData.animate=t=>{
    const start=group.userData.startedAt??=t;
    material.uniforms.clock.value=t-start;
    material.uniforms.reveal.value=putt?Math.min(depth+1,1+(t-start)*54):
      near+(depth-near)*Math.min(1,(t-start)/.9);
  };
  return group;
}
