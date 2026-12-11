import * as T from 'three';

// The daytime v1 environment record puts the directional light first.
// Confirm its label and the range of every value used before accepting the record.
export function courseSun(buffer) {
  const data = new DataView(buffer);
  if(data.byteLength<68)return null;
  const count=data.getUint32(0,true),ambientStart=count*68;
  if(count<1 || ambientStart+20>data.byteLength)return null;
  const strings = data.getUint32(4,true) + 4;
  if (strings+12 > data.byteLength || data.getUint32(8,true) !== 0) return null;
  const label = new TextDecoder().decode(new Uint8Array(buffer,strings,12));
  if(label !== 'directional\0') return null;
  const [r,g,b,pitch,yaw] = [12,16,20,44,48].map(i=>data.getFloat32(i,true));
  if(![r,g,b].every(v=>v>0 && v<16) || !(pitch < 0 && pitch > -90 && Math.abs(yaw)<=360)) return null;
  const az=T.MathUtils.degToRad(yaw), el=T.MathUtils.degToRad(-pitch);
  // Six daytime records share this named ambient block and RGB field.
  // Its chromaticity is useful independently of native exposure or probe weighting.
  const labels=new TextDecoder().decode(new Uint8Array(buffer,strings)).split('\0');
  let ambient=null;
  if(strings>=ambientStart+20 && labels[count]==='ambientLight' && data.getUint32(ambientStart+4,true)===4){
    const rgb=[8,12,16].map(i=>data.getFloat32(ambientStart+i,true));
    if(rgb.every(x=>x>0 && x<=1))ambient=new T.Color(...rgb).multiplyScalar(1/Math.max(...rgb));
  }
  const points=[];
  for(let i=1;i<count;i++){
    const start=i*68, labelAt=start+4+data.getUint32(start+4,true);
    const end=labelAt+14;
    if(end>data.byteLength || data.getUint32(start+8,true)!==1)continue;
    const name=new TextDecoder().decode(new Uint8Array(buffer,labelAt,14));
    if(!/^point_added_[0-3]\0$/.test(name))continue;
    const [r,g,b,x,y,z,radius]=[12,16,20,32,36,40,52].map(n=>data.getFloat32(start+n,true));
    const intensity=Math.max(r,g,b);
    if(intensity>0 && radius>0 && [r,g,b,x,y,z,radius].every(Number.isFinite)){
      points.push({name:name.slice(0,-1),color:new T.Color(r,g,b).multiplyScalar(1/intensity),intensity,
        position:new T.Vector3(x,y,z),radius});
    }
  }
  return {ambient,points,sourceIntensity:Math.max(r,g,b),intensity:2.6*Math.max(r,g,b)/5.5,color:new T.Color(r,g,b).multiplyScalar(1/Math.max(r,g,b)),
    direction:new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))};
}

const fieldAddress = {back:5.12, height:2.05, ahead:3.1, sight:1.04, fov:48};
const greenAddress = {back:4.45, height:1.785, ahead:2.8, sight:1.067, fov:54.55};
// Registered to the Bonny 379 yd tee and checked against the separately filmed 366 yd tee.
const bonnyTeeAddress = {back:4.4, height:1.8, ahead:2.8, sight:1.10, fov:54};

export function addressCamera(anchor,forward,putting,onBonnyTee=false) {
  const view=putting?greenAddress:onBonnyTee?bonnyTeeAddress:fieldAddress;
  const position=anchor.clone().addScaledVector(forward,-view.back);
  const target=anchor.clone().addScaledVector(forward,view.ahead);
  position.y+=view.height;
  target.y+=view.sight;
  return {position,target,fov:view.fov};
}

// Snap the receiver window in light space to keep the shadow texels stationary.
export function placeSun(light,anchor,direction) {
  const right=new T.Vector3(direction.z,0,-direction.x).normalize();
  const up=new T.Vector3().crossVectors(direction,right);
  const texel=(light.shadow.camera.right-light.shadow.camera.left)/light.shadow.mapSize.x;
  light.target.position.copy(anchor);
  for (const axis of [right,up]){
    const v=anchor.dot(axis);
    light.target.position.addScaledVector(axis,Math.round(v/texel)*texel-v);
  }
  light.position.copy(light.target.position).addScaledVector(direction,100);
}

// The BFRES holds a bare pole and an attachment named flag. The separate
// flag_alb, flag_nrm and flag_rgh describe the cloth rendered at that joint.
export function pinCloth(map,normalMap,roughnessMap){
 map.colorSpace=T.SRGBColorSpace;
 const geometry=new T.PlaneGeometry(.68,.34,12,4);
 geometry.translate(.34,0,0);
 const positions=geometry.attributes.position;
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i);
  positions.setY(i,positions.getY(i)-.16*x);
  positions.setZ(i,.075*x*Math.sin(12*x));
 }
 geometry.computeVertexNormals();
 const material=new T.MeshStandardMaterial({map,normalMap,roughnessMap,side:T.DoubleSide,roughness:1});
 const clock={value:0};
 material.onBeforeCompile=shader=>{
  shader.uniforms.flagTime=clock;
  shader.vertexShader='uniform float flagTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.z+=.075*position.x*sin(11.*position.x-flagTime*4.);
    transformed.y+=.024*position.x*sin(9.*position.x-flagTime*3.);`);
 };
 const cloth=new T.Mesh(geometry,material);
 cloth.userData.clock=clock;cloth.castShadow=true;return cloth;
}
