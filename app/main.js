import {online,sendRoom} from './online.mjs';
import {releaseFruit,bombletsAt,touchBomblet,bombImpulse,inField,thunderPower} from './special_fields.mjs';
import {makeSpecialField} from './special_visuals.mjs';
import {formatGolfDistance,holeHeader} from './hole_distance.mjs';
import {specialShots,shapeSections,controlScale,standardRatings,driverRangeRatio,currentRatings} from './standard_ratings.mjs';
import {shotHaptics} from './pad_profiles.mjs';
import {assetVersion,snapshot,shotCommand,acceptsShot} from './round_state.mjs';
import {nativeTurf} from './turf.mjs';
import {nativeFoliage} from './foliage.mjs';
import {golferPreview} from './selection_preview.mjs';
import {bindGolferMaterials,applyEyeMotion} from './golfer_materials.mjs';
import {production,roster,shell,setup,shotCallout} from './shell.mjs';
import {courseAmbience,scoreTheme,eventSound,prepareContact,shotCue,specialVoice,stopSpecialVoice} from './golf_audio.mjs';
import {assembleCourseObjects,visibleCourseObjects} from './course_objects.mjs';
import {planCamera,drawPlan,resetPlan,zoomPlan,finderCamera,readFinder,tiltFinder,resetFinder} from './shot_plan.mjs';
import {latticeCentre,sphereCentre} from './ball_support.mjs';
import {drawTravel,drawPinGuide,drawNativeHeader,drawNativeClubs,prepareClubMasks,renderFinder,playLayoutEvent} from './native_layout.mjs';
import {prepareDriverLabels} from './shot_gauge.mjs';
import {gaugeReach,gaugeBend,greenBands,shapeHoldMs,shapeScaleMs,shapingDuration,shapingFraction} from './gauge_lie.mjs';
import {puttSetting,puttRange,nextPuttRange,puttPower,puttFraction} from './putting.mjs';
import {retainSkinPalette,setPuttPosture,prepareGrasp,updateGrasp,clubRig,compensateGripScale,fitPutterHands,containGrip,contactRotation,applyContactRotation} from './rig_fit.mjs';
import {terrainFiltering,courseMaterial,terrainTiles,courseResponse,courseAlbedo,markUniformSurface,waterTriangles} from './terrain_material.mjs';
import {pinCloth,addressCamera,courseSun,placeSun} from './presentation.mjs';
import {matchStanding, personalBest, windPresets, windText} from './round.mjs';
import {buildingLoader,bindNpcPose,registerNpcStep,advanceNpcPoses,loadBonnyGallery,batchScenery,cameraObstacles,loadCoursePlants} from './scenery.mjs';
import {indexPlatform} from './platform.mjs';
import {controllerInput} from './controller.mjs';
import * as T from 'three';
import * as baseMotion from './physics.mjs';
import {ballMotion,ballRadius,cupRadius,cupModelScale,cupFloorDepth,pinRadius,pinScaleXZ,pinScaleY,pinBaseOffset,cupEntryPose,cupFallDuration,lieCode} from './ball_motion.mjs';
import {propCollision} from './prop_collision.mjs';
const {CLUBS}=baseMotion;
const motion=ballMotion(baseMotion),{launch,lieFor,shotDeviation}=motion;
function formatDistance(metres,precision=0){return formatGolfDistance(metres,setup.headerUnit==='m'?'m':'yd',precision);}
function driverDistance(yards){return setup.headerUnit==='m'?formatDistance(yards*.9144):yards+' yd';}
function frozenGround(x,z){return specialAreas.some(area=>area.kind==='ice' && (x-area.x)**2+(z-area.z)**2<12**2);}
function step(b,floor,cup,dt,surface){
 const previous=b.mode;
 if(previous!=='air'&&previous!=='roll')return;
 const support=previous==='air'?(x,z)=>{
  const h=floor(x,z,b.y);
  return b.y-h<.55+Math.abs(b.vy)*dt?contactCentre(x,z,ballRadius,h,floor)-ballRadius:h;
 }:floor;
 motion.step(b,support,cup,dt,surface,terrain?.solids,specialAreas.length?frozenGround:undefined);
 if(b.mode==='roll'||b.mode==='rest'){
  const h=floor(b.x,b.z,b.y);
  if(Number.isFinite(h))b.y=contactCentre(b.x,b.z,ballRadius,h,floor);
 }
}
import {waterPenalty,waterSurface} from './ball_motion.mjs';
import {gridHeight,validHeight} from './terrain.mjs';
import {nativeHeight,displayRadius,terrainSlope} from './stable_terrain.mjs';
import {supportShoes,prepareShoeSamples} from './shoe_support.mjs';
import {addressGuide,BallTrail,cupFlash,contactBurst,sandSpray} from './shot_effects.mjs';
import {readingGrid} from './reading_grid.mjs';
import {makeSky} from './visuals.mjs';
import {selectCostume,soleSupport,slopeQuaternion,orientClub,gripOnShaft,nativeFaceNormal,makeRoughPatch} from './fidelity.mjs';
import {bindNativeHUD,bindPortrait,bindClubIcon,setupClubList,updateGauge,hudText} from './hud09.mjs';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const excluded=p=>/\/(coin|energyheart|victorystand|coin_?pattern[^/]*)\//i.test(p);
const $=id=>document.getElementById(id), url=p=>'/assets/'+p.split('/').map(encodeURIComponent).join('/')+'?v=3262608e3844327f56a13a506fbefb29453251b55f4b5ae53153e7afbd070639';
const scene=new T.Scene();
scene.matrixAutoUpdate=false;
scene.background=new T.Color(0xa9cde8);
scene.fog=new T.Fog(0xb8d4e7,500,1400);
const ambientSky=new T.HemisphereLight(0xdceaff,0x839b69,.82);scene.add(ambientSky);
const sun=new T.DirectionalLight(0xfff2dc,2.6);
let sunDirection=new T.Vector3(1,1.2,-.24).normalize();
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:220});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias=-.00008;
sun.shadow.normalBias=.012;
scene.add(sun);
scene.add(sun.target);
const camera=new T.PerspectiveCamera(55,innerWidth/innerHeight,.1,15000);camera.position.set(100,90,100);const renderer=new T.WebGLRenderer({antialias:true,alpha:production});renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
// Opaque coverage before alpha-tested leaf cards lets the tiled GPU reject
// hidden fragments. Preserve group priorities, terrain layers and effect order.
function opaqueLayer(item){
 if(item.renderOrder>=5)return 3;
 if(item.material.alphaTest>0)return 2;
 return item.renderOrder===1?1:0;
}
function courseOpaqueOrder(a,b){
 return a.groupOrder-b.groupOrder || opaqueLayer(a)-opaqueLayer(b) ||
  a.renderOrder-b.renderOrder || a.z-b.z || a.material.id-b.material.id || a.id-b.id;
}
renderer.setOpaqueSort(courseOpaqueOrder);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.setSize(innerWidth,innerHeight);document.body.append(renderer.domElement);
// Outdoor environment approximation: avoids black metallic clubs without inventing native texture data.
try{const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const ctx=canvas.getContext('2d'),g=ctx.createLinearGradient(0,0,0,512);g.addColorStop(0,'#78b8f4');g.addColorStop(.43,'#d4e7f4');g.addColorStop(.50,'#e3e8df');g.addColorStop(.54,'#7d9768');g.addColorStop(1,'#303b24');ctx.fillStyle=g;ctx.fillRect(0,0,1024,512);const glare=ctx.createRadialGradient(730,150,2,730,150,150);glare.addColorStop(0,'#ffffff');glare.addColorStop(.09,'#fff7d4');glare.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=glare;ctx.fillRect(580,0,300,300);const tex=new T.CanvasTexture(canvas);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(tex).texture;scene.environmentIntensity=.60;tex.dispose();pmrem.dispose();}catch(e){console.warn('Environment reflection fallback',e);}
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;const loader=new GLTFLoader();
if(document.documentElement.classList.contains('hosted'))loader.setMeshoptDecoder((await import('three/addons/libs/meshopt_decoder.module.js')).MeshoptDecoder);
let world=new T.Group();world.matrixAutoUpdate=false;scene.add(world);let generation=0,placements=[]; let terrain=null;const sky=makeSky();scene.add(sky);let nativeAssets=[],nativeManifest={textures:[],sprites:[]},grassBlade=null,gridDot=null,gridLine=null,waterNormal=null,targetTexture=null,trailTexture=null;const textureLoader=new T.TextureLoader();
try{nativeManifest=await(await fetchOK(url("runtime_native_09/manifest.json"))).json();}catch(e){try{nativeManifest=await(await fetchOK(url("runtime_native_08/manifest.json"))).json();}catch(e){console.info("Optional native textures not prepared",e.message);}}nativeAssets=nativeManifest.textures||[];
const holeLengths=(await (await fetchOK('/terrain/hole-lengths.json')).json()).tables;
function currentHeader(){
 const slot=playingHole*5+(production?setup.tee:0),pin=production?setup.pin:0;
 if(terrain.c.id==='course01' && slot===1 && setup.headerUnit==='yd'){
  if(pin===0)return '366 yd';
  if(pin===1)return '379 yd';
 }
 return holeHeader(holeLengths[terrain.c.id]?.[slot]?.[pin],setup.headerUnit);
}
const pinSprite=nativeManifest.sprites?.find(p=>p.source==='layout/glf_flag_mark.bin' && p.pane==='p_flag');
let pinShotElevation=0;
const pillarData=await (await fetchOK('/effects/cup-pillar.json')).json();
const pillarTexture=await new T.TextureLoader().loadAsync('/effects/cup-pillar.png');
function cupPillar(){
 const group=new T.Group();
 // The native colour records distinguish the white centre from the blue
 // outer emitter. World sizes approximate the span in the 366-yard drive.
 for(const [role,width,height] of [['outer_boke',4.2,63],['inner',.95,56]]){
  const mat=new T.MeshBasicMaterial({map:pillarTexture,color:new T.Color().fromArray(pillarData.colours[role]),
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  const strip=new T.Mesh(new T.PlaneGeometry(width,height),mat);
  strip.position.y=height/2;group.add(strip);
 }
 return group;
}
const pinProjection=new T.Vector3();
const nativeEntry=(source,name)=>nativeAssets.find(x=>x.source===source&&(!name||x.name.toLowerCase().includes(name)));
const minimapPanes={};
await Promise.all([['ball','ball^q'],['flag','map_col_flag^q'],['arrow','player_arrow^t']].map(async ([role,name])=>{
 const entry=nativeAssets.find(x=>x.source==='layout/glf_minimap.bin' && x.name===name);
 if(!entry)return;
 const image=new Image();image.src=url(entry.file);await image.decode();
 if(role==='arrow'){
  const mask=document.createElement('canvas');mask.width=image.width;mask.height=image.height;
  const ctx=mask.getContext('2d');ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,mask.width,mask.height);
  for(let i=0;i<pixels.data.length;i+=4){pixels.data[i+3]=pixels.data[i];pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=255;}
  ctx.putImageData(pixels,0,0);minimapPanes.arrow=mask;
 }else minimapPanes[role]=image;
}));
async function nativeTexture(source,name){const e=nativeEntry(source,name);if(!e)return null;try{return await textureLoader.loadAsync(url(e.file));}catch(e){console.warn(e);return null;}}
 let assetBindings={},aimLineTexture=null,aimDashTexture=null,teeGuide=null;try{assetBindings=await(await fetchOK(url('runtime_native_09/bindings10.json'))).json();}catch(e){}
 const mappedTexture=async(role)=>{const entry=assetBindings[role];if(!entry?.file)return null;try{let t=await textureLoader.loadAsync(url(entry.file));if(entry.uv&&!['grass','sand'].includes(role)){const [u,v,U,V]=entry.uv,im=t.image,c=document.createElement('canvas');c.width=Math.max(1,Math.round((U-u)*im.width));c.height=Math.max(1,Math.round((V-v)*im.height));c.getContext('2d').drawImage(im,u*im.width,v*im.height,(U-u)*im.width,(V-v)*im.height,0,0,c.width,c.height);t.dispose();t=new T.CanvasTexture(c);}t.anisotropy=8;if(role!=='waterNormal')t.colorSpace=T.SRGBColorSpace;return t;}catch(e){console.warn('Mapped texture',role,e);return null;}};
 grassBlade=await mappedTexture('blade');
 const nativeHUDMatches=await bindNativeHUD(nativeManifest,url,assetBindings);console.info('Native HUD bindings',nativeHUDMatches);window.boofioNativeStatus={textures:nativeAssets.length,sprites:nativeManifest.sprites?.length||0,layoutFrames:nativeHUDMatches,errors:nativeManifest.errors?.length||0};
 gridDot=await mappedTexture("gridArrow")||await nativeTexture("texture/mesh/mesharrow_8x64.bin");gridLine=await mappedTexture("gridLine")||await nativeTexture("texture/mesh/meshline_pt.bin");waterNormal=await mappedTexture("waterNormal")||await nativeTexture("texture/terrain_water/water_normal0.bin");if(waterNormal){waterNormal.wrapS=waterNormal.wrapT=T.RepeatWrapping;waterNormal.repeat.set(8,8);}
[aimLineTexture,targetTexture,aimDashTexture]=await Promise.all(['arrow','target','straight'].map(name=>textureLoader.loadAsync('/shotui/'+name+'.png')));
const sandMaskRow=nativeAssets.find(r=>r.name==='bunker_sand_difuse');
const sandMask=sandMaskRow?await textureLoader.loadAsync(url(sandMaskRow.file)):null;
const bunkerPrint=await nativeTexture('texture/divot.bin','divot_bunker');
const [specialSmoke,frostSpark]=await Promise.all(['smoke_03','splash_quater'].map(name=>textureLoader.loadAsync('/effects/'+name+'.png')));
const ballDisc=await nativeTexture('effect/clb/bll.bin','dummyball');
const [trailEffect,flightSeats]=await Promise.all(['/effects/ball.json','/effects/flight-seats.json'].map(async path=>(await fetchOK(path)).json()));
const [seatStreak,seatGlow]=await Promise.all([flightSeats[0].ribbon,flightSeats[0].glow].map(name=>nativeTexture('effect/clb/bll.bin',name)));
trailTexture=await nativeTexture('effect/clb/bll.bin',trailEffect.texture);
const [impactMask,bounceGlare]=await Promise.all(['shock_vertical','glare_64'].map(name=>textureLoader.loadAsync('/effects/'+name+'.png')));
const cupGradient=await textureLoader.loadAsync('/shotui/grad32_64.png');
const leafFrames=(await (await fetchOK('/foliage/vertex-frames.json')).json()).models;
const leafDescriptors=(await (await fetchOK('/foliage/descriptors.json')).json()).models;
const npcPoses=await (await fetchOK('/terrain/npc-visibility.json')).json();
const foliageDefinitions=await (await fetchOK('/foliage/materials.json')).json();
const [terrainAlbedo,terrainData,cloudDensity]=await Promise.all([
 courseAlbedo(renderer,textureLoader,'course01',36),courseResponse('course01',36),textureLoader.loadAsync('/terrain/cloud.png')
]);
cloudDensity.wrapS=cloudDensity.wrapT=T.RepeatWrapping;
sky.material.uniforms.cloudDensity={value:cloudDensity};
// Display-space colours sampled from clear sky in each native selection movie
// at two seconds. The sky shader writes display RGB directly.
const skySamples={
 course01:[0xc0f5fd,0x67a7f1],course02:[0x88bbfa,0xa8d8fe],
 course03:[0xaafbfc,0xa4f2fe],course04:[0xa1d9fc,0x6c95c3],
 course05:[0x6a3928,0x323024],course08:[0x12194f,0x0f1138]
};
const skyHorizon={value:new T.Color()},skyUpper={value:new T.Color()},cloudColour={value:new T.Color()},cloudCover={value:1};
const airMap={value:null},useScattering={value:false},cloudVolume={value:null},useVolume={value:false};
Object.assign(sky.material.uniforms,{skyHorizon,skyUpper,cloudColour,cloudCover,airMap,useScattering,cloudVolume,useVolume});
sky.material.fragmentShader=`uniform vec3 skyHorizon,skyUpper,cloudColour;uniform float cloudCover;uniform sampler2D cloudDensity,airMap,cloudVolume;uniform bool useScattering,useVolume; varying vec3 dir;
void main(){
 vec3 ray=normalize(dir);float h=max(0.,ray.y);
 vec3 air=mix(skyHorizon,skyUpper,pow(h,.43));
 if(useScattering){
   vec2 lookup=vec2(fract(atan(ray.x,ray.z)/6.2831853),asin(h)/1.5707963);
   air=texture2D(airMap,lookup).rgb;
 }
 vec2 layer=ray.xz/max(.065,h+.12)*.18;
 float density=texture2D(cloudDensity,layer).r;
 float cover=smoothstep(.18,.68,density)*.84*smoothstep(.005,.11,h);
 vec3 skyColour=mix(air,cloudColour,cover*cloudCover);
 if(useVolume){
   vec2 cloud=texture2D(cloudVolume,vec2(fract(atan(ray.x,ray.z)/6.2831853),asin(h)/1.5707963)).rg;
   skyColour=mix(skyColour,cloudColour*mix(.73,1.,cloud.g),cloud.r);
 }
 gl_FragColor=vec4(skyColour,1.);
}`;
sky.material.needsUpdate=true;sky.renderOrder=100;
async function fetchOK(p){const r=await fetch(p);if(!r.ok)throw Error(`${r.status}: ${p}`);return r;}
let batchRotations=[],updatePlants=null;
addEventListener('golf-terrain-filter',()=>{
 for(const map of new Set([terrainAlbedo,terrain?.albedo].filter(Boolean))){
  map.anisotropy=terrainFiltering(renderer);map.needsUpdate=true;
 }
});
function rotation(){if(terrain?.indexSolids){terrain.solids=terrain.indexSolids();if(puttGrid)refreshPuttGrid();}for(const rebuild of batchRotations)rebuild($('order').value,$('radians').checked);for(const [o,v] of placements){const k=$('radians').checked?1:Math.PI/180;o.rotation.set(...v.rotation_degrees.map(x=>x*k),$('order').value);o.updateMatrix();o.updateMatrixWorld(true);}}
$('order').onchange=rotation;$('radians').onchange=rotation;
function bakeLandscapeShadow(tee,pin){
 const lamp=terrain.landscapeLight??=new T.DirectionalLight();
 const centre=tee.clone().lerp(new T.Vector3().fromArray(pin),.5);
 const radius=tee.distanceTo(centre)+115;
 lamp.castShadow=true;lamp.shadow.mapSize.set(2048,2048);
 Object.assign(lamp.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:radius*4});
 lamp.shadow.camera.updateProjectionMatrix();lamp.target.position.copy(centre);
 lamp.position.copy(centre).addScaledVector(sunDirection,radius*2);
 lamp.updateMatrixWorld();lamp.target.updateMatrixWorld();scene.updateMatrixWorld(true);
 // One offscreen render lets Three establish its render state and build the
 // native alpha-tested shadow casters. The survey camera sees no course colour.
 const survey=new T.OrthographicCamera(-1,1,1,-1,.1,1);
 survey.position.y=12000;survey.lookAt(0,13000,0);
 const previous=renderer.getRenderTarget(),scratch=new T.WebGLRenderTarget(1,1);
 scene.add(lamp);sun.castShadow=false;
 try{renderer.setRenderTarget(scratch);renderer.render(scene,survey);}
 finally{renderer.setRenderTarget(previous);sun.castShadow=true;scene.remove(lamp);scratch.dispose();}
 terrain.landscapeMap.value=lamp.shadow.map.texture;terrain.landscapeProjection.value.copy(lamp.shadow.matrix);
}
function disposeWorld(w){const geometries=new Set(),materials=new Set(),textures=new Set(),skeletons=new Set();w.traverse(o=>{if(o.userData.fieldAssets)o.dispatchEvent({type:'releaseFieldAssets'});if(o.isInstancedMesh)o.dispose();if(o.isSkinnedMesh)skeletons.add(o.skeleton);if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});for(const x of [...skeletons,...textures,...materials,...geometries])if(![pillarTexture,grassBlade,gridDot,gridLine,waterNormal,targetTexture,trailTexture,aimLineTexture,aimDashTexture,cupGradient,sandMask,ballDisc,seatStreak,seatGlow,impactMask,bounceGlare,specialSmoke,frostSpark].includes(x))x.dispose();}
let holeObjects=new T.Group(),cupObjects=null;
let loadedConfig=null,coveredTees=[];
function prepareOpeningGreen(){
 if(terrain.c.id!=='course01' || playingHole!==0 || terrain.preparedOpeningPin===setup.pin)return;
 // The holed-putt portrait looks back along the player's approach. Prepare
 // the green surroundings during loading, using the live framebuffer format.
 const view=camera.clone();
 view.fov=90;view.aspect=1;view.updateProjectionMatrix();
 view.position.set(cup.x,cup.y+1.7,cup.z);
 const scissor=renderer.getScissor(new T.Vector4()),enabled=renderer.getScissorTest();
 renderer.setScissor(0,0,1,1);renderer.setScissorTest(true);
 try{
  for(let side=0;side<4;side++){
   const yaw=side*Math.PI/2;
   view.lookAt(cup.x+Math.sin(yaw),view.position.y,cup.z+Math.cos(yaw));
   renderer.render(scene,view);
  }
  terrain.preparedOpeningPin=setup.pin;
 }finally{renderer.setScissor(scissor);renderer.setScissorTest(enabled);}
}
async function load(){
 const id=$('scenes').value, warm=terrain?.c.id===id && !!loadedConfig;
 const beginning=performance.now(),g=++generation;
 sun.shadow.autoUpdate=true;
 if(terrain?.teePatch && terrain.teePatch.geometry!==terrain.patch?.mesh.geometry)terrain.teePatch.geometry.dispose();
 if(!warm && terrain?.rollingPatch && terrain.rollingPatch!==terrain.patch?.mesh.geometry)terrain.rollingPatch.dispose();
 if(terrain)terrain.teePatch=null;
 resetPlay(warm);
 if(warm){
  world.remove(holeObjects);disposeWorld(holeObjects);
 }else{
  terrain?.puttProgramMaterial?.dispose();
  updatePlants=null;terrain?.skyTexture?.dispose();terrain?.volumeTexture?.dispose();terrain?.capMask?.dispose();terrain?.mowingAxes?.dispose();terrain?.landscapeLight?.shadow.dispose();terrain?.turf?.dispose();terrain?.surfaceTex?.dispose();for(const array of terrain?.privateArrays||[])array.dispose();terrain=null;coveredTees=[];loadedConfig=null;
  scene.remove(world);disposeWorld(world);world=new T.Group();world.matrixAutoUpdate=false;scene.add(world);placements=[];batchRotations=[];
 }
 holeObjects=new T.Group();world.add(holeObjects);
 $('load').disabled=true;$('load').textContent='Loading course…';
 let loaded=0,failed=0,skipped=0;
 try{
 shell.loadingProgress('Preparing course terrain');
 let config=loadedConfig??await (await fetchOK(url(`runtime_scenes/${id}.json`))).json();
 const devOptions=production?null:new URLSearchParams(location.search);
 const lightingFile=id==='course04' && ['1','2'].includes(devOptions?.get('woodsLight'))?
   'environment'+devOptions.get('woodsLight'):'environment';
 if(!warm && ['course04','course05'].includes(id)){
   const states=id==='course04'?['sunny','rainy']:['volcano','snow'];
   const selected=states.includes(devOptions?.get('objects'))?devOptions.get('objects'):states[0];
   const membership=await fetchOK('/terrain/'+id+'/visibility.json').then(r=>r.json());
   config=visibleCourseObjects(config,membership,selected);
   config.courseConditions=selected;
 }
 if(!warm && ['course03','course08'].includes(id)){
   const objects=await (await fetchOK('/terrain/'+id+'/objects.json')).json();
   config=assembleCourseObjects(id,config,objects,$('order').value,$('radians').checked);
 }
 const env=await fetch(url(`new_game_world/courses/${id}/metadata/${lightingFile}.cbin.bin`));
 const lighting=env.ok?courseSun(await env.arrayBuffer()):null;
 const centre=new T.Vector3();let terrainMessage='No reconstructed heightfield';if(warm){centre.fromArray(terrain.c.tee[Number($('hole').value)*5+(production?setup.tee:0)].position);terrainMessage='Retained native terrain';}else if(config.terrain_config){try{const c=await (await fetchOK(url(config.terrain_config))).json();const base=config.terrain_config.replace(/course\.json$/,'');const h=new Float32Array(await(await fetchOK(url(base+'height.f32'))).arrayBuffer());if(h.length!==c.resolution**2)throw Error('heightfield size mismatch');const n=512,geo=new T.PlaneGeometry(c.world_size,c.world_size,n,n);geo.rotateX(-Math.PI/2);const a=geo.attributes.position,coarse=new Float32Array(a.count),isVoid=c.id==='course08';for(let i=0;i<a.count;i++){const x=i%(n+1),z=Math.floor(i/(n+1));const v=h[Math.min(c.resolution-1,Math.floor(z*c.resolution/n))*c.resolution+Math.min(c.resolution-1,Math.floor(x*c.resolution/n))];coarse[i]=validHeight(v,isVoid)?v:NaN;a.setY(i,Number.isFinite(coarse[i])?v:0);}if(isVoid){const ix=geo.index.array,keep=[];for(let i=0;i<ix.length;i+=3)if([ix[i],ix[i+1],ix[i+2]].every(j=>Number.isFinite(coarse[j])))keep.push(ix[i],ix[i+1],ix[i+2]);geo.setIndex(keep);}geo.computeVertexNormals();
const rawSurface = new Uint8Array(
    await (
        await fetchOK(url(base+'surface.rgba8'))
    ).arrayBuffer()
);

if(rawSurface.length !== c.resolution**2*4)
    throw Error('Surface map size mismatch');

terrain={groundSun:id==='course01' && lighting?lighting.sourceIntensity/lighting.intensity:null,scenery:new Map(),bunkerPrint,divot:{value:new T.Vector4(1e10,1e10,0,1)},landscapeMap:{value:null},landscapeProjection:{value:new T.Matrix4()},nearShadowCentre:{value:sun.target.position},obstacles:cameraObstacles(),c,h,rawSurface,n,coarse,patch:null,material:null,bounds:{value:new T.Vector4(1e10,1e10,1e10,1e10)},holeCut:{value:new T.Vector3(1e10,1e10,0)}};
markUniformSurface(rawSurface,c.resolution);
const surfaceTex=new T.DataTexture(rawSurface,c.resolution,c.resolution,T.RGBAFormat);
surfaceTex.flipY=true;surfaceTex.magFilter=surfaceTex.minFilter=T.NearestFilter;surfaceTex.needsUpdate=true;terrain.surfaceTex=surfaceTex;
let arrays=[terrainAlbedo,terrainData];
if(c.id!=='course01'){
 const prefix='/terrain/'+c.id+'/';
 const info=await fetchOK(prefix+'layers.json').then(r=>r.json());
 arrays=await Promise.all([courseAlbedo(renderer,textureLoader,c.id,info.names.length),courseResponse(c.id,info.names.length)]);terrain.privateArrays=arrays;
}
const [solidMeta,solidBytes]=await Promise.all([fetchOK('/solids/'+id+'.json').then(r=>r.json()),fetchOK('/solids/'+id+'.f32').then(r=>r.arrayBuffer())]);
const solidData=new Float32Array(solidBytes);
terrain.indexSolids=()=>propCollision(solidMeta.models,solidData,config.groups,$('order').value,$('radians').checked);
const indexStart=performance.now();terrain.solids=terrain.indexSolids();performance.measure('course-collision-index',{start:indexStart});
terrain.albedo=arrays[0];
const membershipImage=new Image();membershipImage.src='/terrain/'+id+'/map-membership.png';await membershipImage.decode();
const membershipCanvas=document.createElement('canvas');membershipCanvas.width=membershipCanvas.height=membershipImage.width;
const membershipCtx=membershipCanvas.getContext('2d');membershipCtx.drawImage(membershipImage,0,0);
terrain.mapMembership=membershipCtx.getImageData(0,0,membershipCanvas.width,membershipCanvas.height);
if(['course01','course02','course04'].includes(id)){
 const axes=await textureLoader.loadAsync('/terrain/'+id+'/mowing.png');
 axes.flipY=false;axes.magFilter=axes.minFilter=T.NearestFilter;axes.generateMipmaps=false;
 terrain.mowingAxes=axes;
}
if(id==='course08'){
 const [mask,registration]=await Promise.all([textureLoader.loadAsync('/terrain/course08/opening-caps.png'),fetchOK('/terrain/course08/opening-registration.json').then(r=>r.json())]);
 mask.flipY=false;mask.minFilter=mask.magFilter=T.NearestFilter;mask.generateMipmaps=false;
 terrain.capMask=mask;terrain.capBounds=new T.Vector4(...registration.maskBounds);
}
const lawn=await loader.loadAsync(url('textured_library/04/model/environment/system/systemgrass/billboardgrass009.bin/0001_billboardgrass009.cbfmd.glb'));
terrain.turf=nativeTurf(lawn.scene,terrain,world);
terrain.coarseNormal=geo.attributes.normal;
const ground=terrainTiles(geo,courseMaterial(terrain,...arrays,false),n);
terrain.material=courseMaterial(terrain,...arrays,true);
ground.receiveShadow=true;
world.add(ground);
const tee=c.tee[Number($('hole').value)*5+(production?setup.tee:0)];if(tee)centre.fromArray(tee.position);await loadWater(c.id);terrainMessage='Stable native collision · exact near-terrain lattice';}catch(e){terrain=null;throw e;}}else{const first=config.groups.flatMap(x=>x.instances)[0];if(first)centre.fromArray(first.position);}
if(lighting){
 if(!warm)for(const point of lighting.points){
  // The native emitter RGB and centres are explicit. Its falloff curve is provisional.
  const lamp=new T.PointLight(point.color,point.intensity,point.radius,2);
  lamp.position.copy(point.position);world.add(lamp);
 }
 if(lighting){sun.intensity=lighting.intensity;sun.color.copy(lighting.color);sunDirection.copy(lighting.direction);if(lighting.ambient)ambientSky.color.copy(lighting.ambient);else ambientSky.color.setHex(0xdceaff);}
}
const [horizon,upper]=skySamples[id];
skyHorizon.value.setHex(horizon,T.LinearSRGBColorSpace);skyUpper.value.setHex(upper,T.LinearSRGBColorSpace);
cloudColour.value.setHex(id==='course05'?0x6a3928:0xf7faff,T.LinearSRGBColorSpace);
cloudCover.value=id==='course08'?0:1;
if(!warm){
 const prefix='/terrain/'+id+'/';
 const [skyTexture,air]=await Promise.all([textureLoader.loadAsync(prefix+'sky.png'),fetchOK(prefix+'atmosphere.json').then(r=>r.json())]);
 skyTexture.wrapS=T.RepeatWrapping;terrain.skyTexture=skyTexture;airMap.value=skyTexture;
 useVolume.value=id==='course01';cloudVolume.value=null;
 if(useVolume.value){
  terrain.volumeTexture=await textureLoader.loadAsync(prefix+'cloud-volume.png');
  terrain.volumeTexture.wrapS=T.RepeatWrapping;cloudVolume.value=terrain.volumeTexture;
 }
 // Keep the recovered space and volcanic backdrops. The daytime lookup describes clear air.
 useScattering.value=['course01','course02','course03','course04'].includes(id);
 scene.fog.near=air.distanceInterval[0];scene.fog.far=air.distanceInterval[1];
 scene.fog.color.setRGB(...air.airColour);
}
placeSun(sun,centre,sunDirection);
controls.target.copy(centre);camera.position.copy(centre).add(new T.Vector3(35,22,45));controls.update();const coverage=[centre];
 const next=terrain?.c.tee[(Number($('hole').value)+1)*5+(production?setup.tee:0)];
 if(next && !next.possible_placeholder)coverage.push(new T.Vector3().fromArray(next.position));
 const inside=(p,c)=>Math.hypot(p[0]-c.x,p[2]-c.z)<650;
 const groups=config.groups.filter(x=>!excluded(x.resource)).map(group=>{
  if(group.key.includes('/distantview/') || group.key.includes('/course08/mountain/') || group.key.includes('/c08_cliff001_g'))return {...group,instances:warm?[]:group.instances};
  return {...group,instances:group.instances.filter(v=>coverage.some(c=>inside(v.position,c)) && !coveredTees.some(c=>inside(v.position,c)))};
 }).filter(x=>x.instances.length);let completeGroups=0;const sceneryStart=performance.now();let cursor=0;async function worker(){while(cursor<groups.length){const group=groups[cursor++];if(group.models.length!==1){skipped+=group.instances.length;continue;}try{
 const key=group.models[0],cache=terrain.scenery;
 if(!cache.has(key)){
  const source=group.key.endsWith('/c08_cliff001_g1')?'/terrain/course08/opening-platforms.glb':url(key);
  const shareImages=/\/(building|facility)\//.test(group.key) && !foliageDefinitions[key] && !leafDescriptors[key] && !config.objects?.materials[group.key.split('/').at(-1)];
  const modelLoader=shareImages?(terrain.buildingLoader??=buildingLoader()):loader;
  const pending=modelLoader.loadAsync(source).then(async asset=>{
const nativeMaps=config.objects?.materials[group.key.split('/').at(-1)];
if(nativeMaps){
 const jobs=[],owner=terrain,cache=owner.objectMaps??=new Map();
 asset.scene.traverse(mesh=>{
  if(!mesh.isMesh)return;
  for(const m of [mesh.material].flat()){
   if(m.name.startsWith('COLL_')){mesh.visible=false;continue;}
   const name=nativeMaps[m.name];if(!name)continue;
   if(!cache.has(name))cache.set(name,textureLoader.loadAsync('/terrain/'+id+'/'+name+'.png').then(t=>{
     t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
   }));
   jobs.push(cache.get(name).then(t=>{m.map=t;m.color.setRGB(1,1,1);m.needsUpdate=true;}));
  }
 });
 await Promise.all(jobs);
}
if(group.key.includes('/distantview/') && id!=='course08'){
 // These distant models carry their own diffuse colour, roughness and fog shader option.
 // Applying the foreground fog to the horizon collapsed their albedo into a single colour.
 asset.scene.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [o.material].flat()){
   if(m.userData.RI_alpha_test_enable && Number.isFinite(m.userData.RI_alpha_test_value)){
     m.alphaTest=m.userData.RI_alpha_test_value;
   }
   if(m.userData.SO_fog_mode==='0' && !group.key.includes('/forest00')){
     // The sharp foreground fog reached full opacity before these meshes.
     // Use the course horizon and a finite transmittance at each vertex's distance.
     m.onBeforeCompile=shader=>{
       Object.assign(shader.uniforms,{airMap,useScattering,skyHorizon});
       shader.fragmentShader='uniform sampler2D airMap; uniform bool useScattering; uniform vec3 skyHorizon;\n'+shader.fragmentShader.replace('#include <fog_fragment>', `
         #ifdef USE_FOG
         vec3 ray=inverseTransformDirection(-vViewPosition,viewMatrix);
         float horizonU=fract(atan(ray.x,ray.z)/6.2831853);
         vec3 air=useScattering?texture2D(airMap,vec2(horizonU,asin(clamp(ray.y,0.,1.))/1.5707963)).rgb:skyHorizon;
         float depth=max(0.,vFogDepth-fogNear);
         gl_FragColor.rgb=mix(gl_FragColor.rgb,air,depth/(depth+fogFar));
         #endif`);
     };
     m.customProgramCacheKey=()=>'native-backdrop-air-v1';
   }
   if(Array.isArray(m.userData.MP_diffuse))m.color.fromArray(m.userData.MP_diffuse);
   if(Number.isFinite(m.userData.MP_roughness))m.roughness=m.userData.MP_roughness;
   m.vertexColors=!!m.userData.RI_mult_vertex_color_to_diffuse && o.geometry.hasAttribute('color');
  }
 });
}
if(id==='course08' && group.key.includes('/mountain/')){
 const owner=terrain;
 owner.mountainBindings??=fetchOK('/terrain/course08/mountains.json').then(r=>r.json());
 const bindings=await owner.mountainBindings,textures=owner.mountainTextures??=new Map(),jobs=[];
 asset.scene.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   const name=bindings[m.name];if(!name || m.map)continue;
   if(!textures.has(name))textures.set(name,textureLoader.loadAsync('/terrain/course08/'+name+'.png').then(t=>{
    t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
   }));
   jobs.push(textures.get(name).then(t=>{m.map=t;m.color.setRGB(1,1,1);m.vertexColors=Boolean(m.userData.RI_mult_vertex_color_to_diffuse);m.needsUpdate=true;}));
  }
 });
 await Promise.all(jobs);
}
if(id==='course02' && /\/c02_(?:coursecliff00[1-8]|rock00[1-5]|rockfallgroup00[12])$/.test(group.key)){
 const owner=terrain;
 owner.cliffMaps??=Promise.all(['alb','nml','rgh','rgh-alt'].map(async kind=>{
  const tile=await textureLoader.loadAsync('/terrain/course02/cliff-'+kind+'.png');
  tile.colorSpace=kind==='alb'?T.SRGBColorSpace:T.NoColorSpace;
  tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.flipY=false;tile.anisotropy=8;
  return tile;
 }));
 const [map,normalMap,roughness,alternateRoughness]=await owner.cliffMaps;
 const roughnessMap=/rock00[34]$/.test(group.key)?alternateRoughness:roughness;
 asset.scene.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!['cliff_mt','rock','rock_c','rock_mt'].includes(m.name) || m.map)continue;
   m.map=map;m.normalMap=normalMap;m.normalScale.y=o.geometry.hasAttribute('tangent')?1:-1;m.roughnessMap=roughnessMap;
   m.color.setRGB(1,1,1);m.roughness=1;m.vertexColors=Boolean(m.userData.RI_mult_vertex_color_to_diffuse);
   if(m.name==='cliff_mt'){
    // The terrain wall and the distant mountain model have independent materials.
    // Apply the native directional sky lookup over the recovered cliff fog range.
    const airTint=scene.fog.color.clone();
    m.onBeforeCompile=shader=>{
     Object.assign(shader.uniforms,{cliffSky:airMap,cliffAir:{value:airTint}});
     shader.fragmentShader='uniform sampler2D cliffSky; uniform vec3 cliffAir;\n'+shader.fragmentShader.replace('#include <fog_fragment>', `
       #ifdef USE_FOG
       if(vFogDepth>fogNear){
         vec3 ray=inverseTransformDirection(-vViewPosition,viewMatrix);
         vec2 uv=vec2(fract(atan(ray.x,ray.z)/6.2831853),asin(clamp(ray.y,0.,1.))/1.5707963);
         vec3 inscatter=sRGBTransferEOTF(texture2D(cliffSky,uv)).rgb*cliffAir;
         vec3 surface=sRGBTransferEOTF(gl_FragColor).rgb;
         float amount=smoothstep(fogNear,fogFar,vFogDepth);
         gl_FragColor.rgb=sRGBTransferOETF(vec4(mix(surface,inscatter,amount),1.)).rgb;
       }
       #endif`);
    };
    m.customProgramCacheKey=()=>'ridge-cliff-directional-air';
   }
   m.needsUpdate=true;
  }
 });
}
// The NPC packages export named COLL draw meshes alongside textured bodies.
 // CBCOL already supplies gameplay collision independently of these render meshes.
 if(group.key.endsWith('_npc')){
  bindNpcPose(asset.scene,npcPoses[group.key.split('/').at(-1)]);
  asset.scene.traverse(mesh=>{
   if(mesh.isMesh)for(const mat of [mesh.material].flat()){
    if(mat.name.startsWith('COLL_'))mat.visible=false;
   }
  });
 }
if(id==='course08' && group.key.includes('/course08/rock/')){
 const owner=terrain;
 owner.platformMaps??=fetchOK('/terrain/course08/platform-materials.json').then(async response=>{
  const bindings=await response.json(),maps={};
  await Promise.all(Object.entries(bindings).map(async ([name,slots])=>{
   const textures={};
   await Promise.all(Object.entries(slots).map(async ([slot,file])=>{
    const t=await textureLoader.loadAsync('/terrain/course08/'+file+'.png');
    t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
    t.colorSpace=slot==='_a0'?T.SRGBColorSpace:T.NoColorSpace;textures[slot]=t;
   }));
   maps[name]=textures;
  }));return maps;
 });
 const maps=await owner.platformMaps;
 asset.scene.traverse(o=>{
  if(!o.isMesh)return;
  for(const mat of Array.isArray(o.material)?o.material:[o.material]){
   const slots=maps[mat.name];if(!slots)continue;
   mat.map=slots._a0;mat.normalMap=slots._n0;mat.roughnessMap=slots._s0;mat.roughness=1;
   mat.normalScale.y=o.geometry.hasAttribute('tangent')?1:-1;mat.color.setRGB(1,1,1);mat.needsUpdate=true;
  }
 });
}
if (leafDescriptors[group.models[0]] || foliageDefinitions[group.models[0]] || /tree|grass|foliage|flower|bush/i.test(group.resource)) {
 await nativeFoliage(asset.scene,foliageDefinitions[group.models[0]],leafDescriptors[group.models[0]],leafFrames[group.models[0]]);
}
   // Keep renderable geometry, materials and their image sources across holes.
   // The glTF parser also owns the source binary and resolved buffer-view cache.
   return {scene:asset.scene};
  });
  cache.set(key,pending);pending.catch(()=>{if(cache.get(key)===pending)cache.delete(key);});
 }
 const asset=await cache.get(key);
 if(g===generation && /\/(tree|facility|building)\//i.test(group.resource))terrain.obstacles.add(asset.scene,group.instances,$('order').value,$('radians').checked);
if(g!==generation)return;
if(group.instances.length>=3 && group.instances.every(v=>v.scale.every(n=>n>0))){
 const cellSize=group.key.endsWith('/sheep_npc')?32:160;
 batchRotations.push(batchScenery(asset.scene,group.instances,world,$('order').value,$('radians').checked,cellSize));
 loaded+=group.instances.length;
}else for(const v of group.instances){const o=new T.Group();o.add(clone(asset.scene));
o.traverse(m=>{
    if(m.isMesh){
        registerNpcStep(world,m,m.userData.npcStep);
        m.castShadow=true;
        m.receiveShadow=true;
        for(const mat of Array.isArray(m.material)?m.material:[m.material])if(mat?.map)mat.map.anisotropy=8;
    }
});o.position.fromArray(v.position);o.scale.fromArray(v.scale);world.add(o);o.rotation.set(...v.rotation_degrees.map(a=>a*($('radians').checked?1:Math.PI/180)),$('order').value);o.updateMatrixWorld(true);o.traverse(node=>{node.matrixAutoUpdate=false;});placements.push([o,v]);loaded++;}}catch(e){failed+=group.instances.length;console.warn(group.resource,e);} shell.loadingProgress('Loading scenery · '+(++completeGroups)+' / '+groups.length);$('status').textContent=`${id}\n${terrainMessage}\nLoaded nearby instances: ${loaded}\nFailed: ${failed} · Unmapped: ${skipped}\n650-unit scenery radius around staged tees\nNative PNG catalogue: ${nativeAssets.length} entries · explicit bindings: ${Object.keys(assetBindings).length}\nGround: ${terrain?.albedo?.image.depth??0} native material layers · bunker: ADAT layer 19 · grid: ${gridDot&&gridLine?"native textures":"fallback"} · HUD frames: ${nativeHUDMatches.length}`;}}const prepareModels=async()=>{
 const start=performance.now();await prepareRoundModels();performance.measure('round-models',{start});
};
const clubMasks=prepareClubMasks(Object.entries(assetBindings)
 .filter(([key,entry])=>key.startsWith('club:') && entry.file).map(([,entry])=>url(entry.file)));
const jobs=Array.from({length:4},worker);
const sceneryReady=Promise.all(jobs).then(()=>performance.measure('course-scenery',{start:sceneryStart}));
const overlapModels=Boolean(online.id&&terrain);
await Promise.all([sceneryReady,overlapModels?prepareModels():null,clubMasks]); if(terrain){loadedConfig=config;coveredTees.push(...coverage);bakeLandscapeShadow(centre,terrain.c.cup[Number($('hole').value)*4+(production?setup.pin:0)].position);terrain.divot.value.x=1e10;if(!warm && config.procedural_placement.length)updatePlants=await loadCoursePlants(loader,url,world,id);shell.loadingProgress('Preparing golfers and clubs');if(!overlapModels)await prepareModels();await startPlay();}else $('developer').open=true;}catch(e){$('status').textContent=String(e);$('developer').open=true;}finally{
 if(production && shell.state==='loading'){
  if(players.length && $('panel').hidden){
   // Keep a reference to the putt program across range changes and holes.
   // Its first link previously blocked the first green handover on this Mac.
   let puttWarmup;
   if(!warm){
    puttWarmup=readingGrid(ground,surface,players[active],cup,{aim,putt:true,lineTexture:gridLine,flowTexture:gridDot}).children[0];
    puttWarmup.geometry.setDrawRange(0,6);
    puttWarmup.frustumCulled=false;
    puttWarmup.material.uniforms.reveal.value=-1;
    terrain.puttProgramMaterial=puttWarmup.material;
    world.add(puttWarmup);
   }
   try{
    shell.loadingProgress('Preparing the opening tee');
    const compileStart=performance.now();await renderer.compileAsync(scene,camera);performance.measure('course-programs',{start:compileStart});
    const uploadStart=performance.now();
    if(!warm){
     // Submit real draws during loading so first flight does not discover the
     // transparent ribbon, sprite and dynamic-line programs at impact.
     const b=players[active],origin=new T.Vector3(b.x,b.y,b.z);
     const lift=origin.clone().add(new T.Vector3(0,.4,1));
     trail.update([{p:origin,t:0},{p:lift,t:1/60}],camera,1/60);
     impactBurst.userData.emit(origin,0xffdd60,.34,0,.8);impactBurst.userData.advance(50);
     flightMarker.visible=true;flightMarker.position.copy(lift);
     if(sandEffect){sandEffect.userData.emit(origin,0);sandEffect.userData.advance(50);}
     const staged=[];
     const actors=(await Promise.all([...actorCache.values()])).map(item=>item.actor);
     const props=actors.flatMap(actor=>(actor.userData.specialProps??[]).map(item=>item.prop));
     const roots=[...await Promise.all([...equipmentCache.values()]),...actors,...props];
     for(const model of roots){
      if(model.visible)continue;
      staged.push([model,model.position.clone()]);model.position.copy(origin);model.visible=true;
     }
     renderer.render(scene,camera);
     puttWarmup.visible=false;
     const forward=new T.Vector3(cup.x-b.x,0,cup.z-b.z).normalize();
     const flightView=camera.clone();
     flightView.position.copy(origin).addScaledVector(forward,26);flightView.position.y+=12;
     flightView.lookAt(origin.clone().addScaledVector(forward,80));
     terrain.turf.prewarm(()=>renderer.render(scene,flightView));
     // Upload the second buffer during loading. The tee stays resident while the
     // moving patch changes, and either player's return to the tee is a swap.
     if(terrain.teePatch && !terrain.rollingPatch){
      const mesh=terrain.patch.mesh,teeGeometry=mesh.geometry;
      terrain.rollingPatch=teeGeometry.clone();
      for(const a of Object.values(terrain.rollingPatch.attributes))a.setUsage(T.DynamicDrawUsage);
      mesh.geometry=terrain.rollingPatch;
      try{renderer.render(scene,camera);}finally{mesh.geometry=teeGeometry;}
     }
     for(const [model,position] of staged){model.visible=false;model.position.copy(position);}
     trail.clear();flightMarker.visible=false;impactBurst.userData.advance(1000);sandEffect?.userData.advance(1000);
    }
    performance.measure('course-warmup-draws',{start:uploadStart});
   }finally{
    if(puttWarmup){world.remove(puttWarmup);puttWarmup.geometry.dispose();}
   }
   const teeStart=performance.now();prepareOpeningGreen();
   await prepareIncomingTee();performance.measure('incoming-tee',{start:teeStart});
   flyoverStart=performance.now();const b=players[active];
   performance.measure(warm?'hole-warm':'hole-cold',{start:beginning,end:performance.now()});
   shell.intro({elevation:Math.round(cup.y-b.y),wind:setup.wind,hole:playingHole+1,par:terrain.c.pars[playingHole],distance:currentHeader()});
  }else shell.error($('status').textContent.split('\n').at(-1));
 }
 $('load').disabled=false;$('load').textContent='Start new round';}}
$('load').onclick=()=>{turnSequence=0;lastCommand=null;const loadEnergy=requestedReplayEnergy;requestedReplayEnergy=null;playback=requestedReplay;replayingRound=Boolean(playback);requestedReplay=null;playbackIndex=0;roundMode=$('mode').value;roundScores.clear();roundCourse='';roundPlayers=[$('p1').value,$('p2').value].filter(Boolean);round=roundPlayers.map(()=>0);energy=loadEnergy??roundPlayers.map(()=>75);load();};try{const ids=await(await fetchOK('/scenes')).json();for(const id of ids.filter(x=>/^course0[1-5]$|^course08$/.test(x)))$('scenes').add(new Option(id==='course01'?'Bonny Greens':id.replace('course0','Course '),id));$('scenes').value=ids.includes('course01')?'course01':ids[0];$('status').textContent=`${ids.length} scene manifests available. Native PNGs: ${nativeAssets.length}.`;const m=nativeEntry('texture/shotui.bin','target');if(m)document.documentElement.style.setProperty('--target-native',`url(${url(m.file)})`);const t=nativeEntry('texture/shotui.bin','arrow');if(t)document.documentElement.style.setProperty('--arrow-native',`url(${url(t.file)})`);}catch(e){$('status').textContent=String(e);}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
// Shared-screen, two-player calibration gameplay.
for(let i=0;i<18;i++)$('hole').add(new Option(`Hole ${i+1}`,i));
let clubToken=0,clubBinding=null,impactTime=1.15,shotTelemetry=null;
let avatar=null,mixer=null,action=null,clubModel=null,avatarGeneration=0,shotPower=0,shotAim=0,swingStart=0;
const clubMarkers=await (await fetchOK("./club_markers.json")).json();
const manifest=await (await fetchOK('./runtime_game_manifest.json')).json();
for(const id of ['p1','p2'])for(const c of manifest.characters)$(id).add(new Option(c.id,c.id));$('p1').value='luigi';$('p2').value='mario';
let shape=0,loft=0, spin=0, trail=null, trailPoints=[], shotOrigin=null, flightStart=0, resultHold=0, shotRecords=[], avatarOrigin=null;
let energy=[75,75],openingEnergy=[75,75],requestedReplayEnergy=null;
let specialArmed=null,specialGroundY=null,specialAreas=[],displaced=null,partnerMesh=null;
let ratedShot=false,ratingVersion=currentRatings,sections=null,shapeKeyboard=new Set();
let randomState=1, playback=null, playbackIndex=0, recorded=[],replayReadyAt=null,queuedReplay=null;
function seededDraw(){randomState=(Math.imul(1664525,randomState)+1013904223)>>>0;return randomState/4294967296;}
const replayKey='boofio.benchmark.replay.v1';
function roundRecord(){
 return {course:roundCourse,hole:playingHole,openingPlayer,openingEnergy:[...openingEnergy],specialRules:setup.specialShots,tee:production?setup.tee:0,pin:production?setup.pin:0,bags:production?[...setup.bags]:[...roundPlayers],players:[...roundPlayers],mode:roundMode,commands:structuredClone(recorded),snapshot:structuredClone(boundaryState),lastShot:structuredClone(lastCommand)};
}
function savedReplay(){
 try {
   const data=JSON.parse(localStorage.getItem(replayKey));
   if(!data || !manifest.courses.some(c=>c.id===data.course) || !Number.isInteger(data.hole) || data.hole<0 || data.hole>=18)return null;
   if(!Array.isArray(data.players) || ![1,2].includes(data.players.length) || !data.players.every(id=>manifest.characters.some(c=>c.id===id)))return null;
   if(!Array.isArray(data.commands)||!data.commands.length || !data.commands.every(cmd=>Object.hasOwn(CLUBS,cmd.club) && Number.isFinite(cmd.aim) && Number.isFinite(cmd.loft??0) && Math.abs(cmd.loft??0)<=1 && cmd.power>=.02 && cmd.power<=1 && [-2,-1,0,1].includes(cmd.spin) && Math.abs(cmd.shape)<=1 && (['0','2','-2','5'].includes(cmd.wind) || Object.hasOwn(windPresets,cmd.wind)) && (cmd.fruitSpread===undefined || cmd.fruitSpread===true && cmd.special==='hanachan')))return null;
   if(!data.players.some((_,i)=>i===(data.openingPlayer??0)) || (data.players.length===1 && data.mode==='match'))return null;
   if(!Number.isInteger(data.pin??0) || (data.pin??0)<0 || (data.pin??0)>3)return null;
   if(!Number.isInteger(data.tee??0) || (data.tee??0)<0 || (data.tee??0)>(data.course==='course01'?4:3))return null;
   if(data.bags && (data.bags.length!==data.players.length || !Array.isArray(data.bags) || !data.bags.every(id=>manifest.characters.some(c=>c.id===id))))return null;
   if(data.openingEnergy && (!Array.isArray(data.openingEnergy) || data.openingEnergy.length!==data.players.length || !data.openingEnergy.every(n=>Number.isInteger(n)&&n>=0&&n<=100)))return null;
   if(data.specialRules!==undefined && typeof data.specialRules!=='boolean')return null;
   if(data.commands.some(cmd=>(cmd.rated!==undefined && cmd.rated!==true) || cmd.special && (!data.specialRules || !Object.hasOwn(specialShots,cmd.special)) || cmd.sections && (!Array.isArray(cmd.sections)||cmd.sections.length>3||!cmd.sections.every(v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=1)))))return null;
   return data;
 }catch{return null;}
}
let pausedAt=null, requestedReplay=null,roundMode='stroke',replayingRound=false;
function replayRound(){
 const data=recorded.length?roundRecord():savedReplay();
 if(!data)return;
 requestedReplayEnergy=data.openingEnergy;setup.specialShots=data.specialRules??false;requestedReplay=data.commands;honor=data.openingPlayer??0;
 setup.players=[...data.players];setup.tee=data.tee??0;setup.pin=data.pin??0;setup.bags=[...(data.bags??data.players)];
 $('scenes').value=data.course;$('hole').value=data.hole;
 $('p1').value=data.players[0];$('p2').value=data.players[1]??'';$('mode').value=data.mode;
 $('load').click();
}
$('advanceHole').onclick=()=>$('next').click();
$('replay').onclick=replayRound;
$('replay').disabled=!savedReplay();
let frameDelta=1/60, playingHole=0, shotSamples=[], nextSample=0, shotAccuracy=null;
const readingGridCache=new Map();
let stanceLocal=null,puttGrid=null,roughPatch=null,gridManual=false,loadBusy=false,shotClub='driver',gamepadPrev=[],gamepadAimAt=0,gamepadIndex=-1,roundScores=new Map(),roundPlayers=['luigi','mario'];
let sandEffect=null,landingPlan=null,impactBurst=null,lastBounce=0;
let cupBeacon=null,cupLight=null,cupEnteredAt=-Infinity,ballShadow=null,flightMarker=null,aimMarker=null,aimBeam=null;
const actorCache=new Map(),equipmentCache=new Map();
const measuredFaces=(await (await fetchOK('/equipment/faces.json')).json()).faces;
const familyFor=c=>/^(wood|driver)/.test(c)?'driver':/^(hybrid|utility)/.test(c)?'utility':/^(iron)/.test(c)?'iron':c==='putter'?'putter':'wedge';
const clubRange={driver:225,wood3:210,wood5:195,hybrid3:180,hybrid4:170,hybrid5:160,iron6:155,iron:145,iron8:130,iron9:115,pitch:95,approach:80,wedge:60,putter:40};
function estimatedRange(club){
 const nominal=clubRange[club]??0;
 return club==='driver'?nominal*driverRangeRatio(roundPlayers[active]):nominal;
}

let lastClubIcon='';let flightHeading=new T.Vector3(0,0,1),lastMinimapDraw=0,activePortraitKey='',minGroundClearance=Infinity;
let players=[],active=0,ballMesh=null,flag=null,guide=null,cup=null,aim=0,phase='idle',meterStart=0,acc=0,last=performance.now(),round=[0,0],roundCourse='',advanceAt=0;
function resetPlay(retain=false){clearReadingGrids();teeGuide=null;clearFruitFlight();discardPreparedTee();renderer.domElement.classList.remove('smokeFlight');specialArmed=null;specialGroundY=null;for(const area of specialAreas)area.dispose?.();specialAreas=[];displaced=null;partnerMesh=null;setPlanning(false);if(avatar)avatar.visible=false;if(clubBinding)clubBinding.model.visible=false;swingFit=null;replayReadyAt=null;queuedReplay=null;cupLight=null;cupEnteredAt=-Infinity;lastHudState='';pausedAt=null;$('advanceHole').hidden=true;$('progress').textContent='';if(!retain){actorCache.clear();equipmentCache.clear();}$('fatal').hidden=true;controls.enabled=true;stanceLocal=null;puttGrid=null;roughPatch=null;gridManual=false;loadBusy=false;$('panel').hidden=false;$('resume').hidden=true;trail=null;trailPoints=[];shotOrigin=null;avatarOrigin=null;clubToken++;clubBinding=null;avatarGeneration++;avatar=null;mixer=null;action=null;players=[];phase='idle';$('play').style.display='none';ballMesh=null;ballShadow=null;flightMarker=null;aimMarker=null;aimBeam=null;guide=null;flag=null;}
function surface(x,z){const {c,rawSurface}=terrain,n=c.resolution;const i=Math.max(0,Math.min(n-1,Math.floor((x/c.world_size+.5)*n))),j=Math.max(0,Math.min(n-1,Math.floor((z/c.world_size+.5)*n)));return rawSurface[(j*n+i)*4];}
function coarseGround(x,z){const {c,n,coarse}=terrain;return gridHeight(x,z,c.world_size,n,(i,j)=>coarse[j*(n+1)+i]);}
function nativeGround(x,z){return nativeHeight(terrain.c,terrain.h,x,z);}
function ground(x,z,referenceY=players[active]?.y??terrain.teeY){
 const native=nativeGround(x,z),ceiling=referenceY+.05;
 const deck=terrain.solids?.deckHeight(x,z,ceiling);
 const base=Number.isFinite(deck) && (!Number.isFinite(native)||deck>native)?deck:native;
 if(!terrain.support)return base;
 const platform=terrain.support(x,z,referenceY+.55);
 return Number.isFinite(platform) && (!Number.isFinite(base)||platform>base) ? platform : base;
}
function contactCentre(x,z,r,h,floor=ground,draw=false){
 if(!Number.isFinite(h))return h;
 const t=terrain,c=t.c,size=c.world_size,n=c.resolution;
 const native=t.contactGrid??={x0:-size/2,z0:-size/2,step:size/n,cols:n,rows:n};
 const vertex=t.contactVertex??=((i,j)=>{
  const v=t.h[Math.min(n-1,j)*n+Math.min(n-1,i)];return validHeight(v,c.id==='course08')?v:NaN;
 });
 if(floor!==ground)return sphereCentre(floor,x,z,r,h);
 let centre=latticeCentre(x,z,r,native,vertex);
 if(h>nativeGround(x,z)+.0001||!Number.isFinite(centre))
  centre=Math.max(centre,sphereCentre(floor,x,z,r,h));
 if(draw){
  const patch=t.patch,b=t.bounds.value;
  if(patch&&x-r>=b.x&&z-r>=b.y&&x+r<=b.z&&z+r<=b.w){
   // Within the central, unblended lattice the render and collision vertices coincide.
   const border=5*native.step+r;
   if(x-b.x<border||b.z-x<border||z-b.y<border||b.w-z<border){
    const pos=patch.mesh.geometry.attributes.position,k=Math.round(Math.sqrt(pos.count))-1;
    centre=Math.max(centre,latticeCentre(x,z,r,{x0:b.x,z0:b.y,step:(b.z-b.x)/k,cols:k,rows:k},
     (i,j)=>pos.getY(j*(k+1)+i)));
   }
  }else centre=Math.max(centre,latticeCentre(x,z,r,{...native,step:size/t.n,cols:t.n,rows:t.n},
   (i,j)=>t.coarse[j*(t.n+1)+i]));
 }
 return centre;
}
function updateGroundPatch(x,z,force=false){
 if(!terrain || !Number.isFinite(x+z))return;
 const {c,n,h}=terrain,span=20,cell=c.world_size/n,stride=c.resolution/n,N=span*stride;
 const index=v=>Math.max(0,Math.min(n-span,Math.floor((v/c.world_size+.5)*n)-span/2));
 const ix=index(x),iz=index(z),old=terrain.patch;
 if(!force && old && Math.abs(ix-old.ix)<5 && Math.abs(iz-old.iz)<5)return;
 const size=span*cell,x0=ix*cell-c.world_size/2,z0=iz*cell-c.world_size/2;
 const isVoid=c.id==='course08';
 const cached=terrain.teePatch;
 if(old && cached && cached.ix===ix && cached.iz===iz){
  const mesh=old.mesh;
  if(mesh.geometry!==cached.geometry){
   mesh.geometry=cached.geometry;
   terrain.turf?.patch(mesh.geometry.attributes.position,N+1,true);
  }
  terrain.patch={mesh,ix,iz};terrain.bounds.value.set(x0,z0,x0+size,z0+size);return;
 }
 const create=()=>new T.PlaneGeometry(size,size,N,N);
 const newTee=!cached && force;
 let geo;
 if(newTee)geo=(old?.mesh.geometry!==terrain.rollingPatch && old?.mesh.geometry)||create();
 else geo=terrain.rollingPatch??=create();
 let low=Infinity,high=-Infinity;
 const pos=geo.attributes.position,uv=geo.attributes.uv,heights=isVoid?(terrain.voidPatchHeights??=new Float32Array(pos.count)):null;
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
  const k=j*(N+1)+i,X=x0+size*i/N,Z=z0+size*j/N;
  const v=h[Math.min(iz*stride+j,c.resolution-1)*c.resolution+Math.min(ix*stride+i,c.resolution-1)];
  let y=validHeight(v,isVoid)?v:NaN;
  const edge=Math.min(i,j,N-i,N-j);
  if(edge<5){
   const f=coarseGround(X,Z);
   if(edge===0)y=f;
   else if(Number.isFinite(y+f))y=T.MathUtils.lerp(f,y,edge/5);
  }
  if(heights)heights[k]=y;
  const elevation=Number.isFinite(y)?y:0;low=Math.min(low,elevation);high=Math.max(high,elevation);
  pos.setXYZ(k,X,elevation,Z);uv.setXY(k,X/c.world_size+.5,.5-Z/c.world_size);
 }
 if(isVoid){
  // Always filter from the full native lattice, including after a hole switch.
  // The two resident buffers have independent index counts and share no triangles.
  const index=geo.index;
  const full=terrain.voidLattice??=index.array.slice();
  let count=0;
  for(let k=0;k<full.length;k+=3){
   const a=full[k],b=full[k+1],d=full[k+2];
   if(Number.isFinite(heights[a]+heights[b]+heights[d])){
    index.array[count++]=a;index.array[count++]=b;index.array[count++]=d;
   }
  }
  index.count=count;index.clearUpdateRanges();
  if(count)index.addUpdateRange(0,count);
  index.needsUpdate=true;
 }
 pos.needsUpdate=uv.needsUpdate=true;
 if(isVoid)geo.computeVertexNormals();
 else{
  const normals=geo.attributes.normal,step=size/N,row=N+1;
  // The regular lattice has fixed spacing. Difference adjacent native samples
  // directly, retaining one-sided derivatives at patch boundaries.
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
   const k=j*row+i,l=k-(i>0),r=k+(i<N),u=k-row*(j>0),d=k+row*(j<N);
   const nx=(pos.getY(l)-pos.getY(r))/((r-l)*step),nz=(pos.getY(u)-pos.getY(d))/((d-u)/row*step);
   const length=1/Math.sqrt(1+nx*nx+nz*nz);
   const edge=Math.min(i,j,N-i,N-j),far=terrain.coarseNormal;
   if(edge>=5||!far){normals.setXYZ(k,nx*length,length,nz*length);continue;}
   const fu=i/stride,fv=j/stride,iu=Math.min(span-1,Math.floor(fu)),iv=Math.min(span-1,Math.floor(fv));
   const ax=fu-iu,az=fv-iv,base=(iz+iv)*(n+1)+ix+iu,upper=ax+az>1;
   const A=upper?base+n+2:base,B=base+1,C=base+n+1;
   const wA=Math.abs(1-ax-az),wB=upper?1-az:ax,wC=upper?1-ax:az;
   const t=edge/5,blend=(channel,fine)=>(far.array[A*3+channel]*wA+far.array[B*3+channel]*wB+far.array[C*3+channel]*wC)*(1-t)+t*fine;
   normals.setXYZ(k,blend(0,nx*length),blend(1,length),blend(2,nz*length));
  }
  normals.needsUpdate=true;
 }
 // Enclose the lattice using extrema already visited, avoiding two extra full scans.
 geo.boundingSphere??=new T.Sphere();
 geo.boundingSphere.center.set(x0+size/2,(low+high)/2,z0+size/2);
 geo.boundingSphere.radius=.5*Math.hypot(size,high-low,size);
 const mesh=old?.mesh || new T.Mesh(geo,terrain.material);
 if(old && mesh.geometry!==geo){if(mesh.geometry!==cached?.geometry && mesh.geometry!==terrain.rollingPatch)mesh.geometry.dispose();mesh.geometry=geo;}
 if(!old){mesh.receiveShadow=true;mesh.renderOrder=1;world.add(mesh);}
 if(newTee)terrain.teePatch={geometry:geo,ix,iz};
 terrain.turf?.patch(pos,N+1,terrain.teePatch?.geometry===geo);terrain.patch={mesh,ix,iz};terrain.bounds.value.set(x0,z0,x0+size,z0+size);
}
async function useNativeBall(holder){try{const asset=await loader.loadAsync(url(manifest.balls[0].file));if(holder!==ballMesh)return;let mesh;asset.scene.traverse(o=>{if(o.isMesh&&/mesh_ball__mt_ball$/i.test(o.name))mesh=o;});if(!mesh){asset.scene.traverse(o=>{if(o.isMesh&&!mesh&&/ball/i.test(o.name)&&!/gold|special|star/i.test(o.name))mesh=o;});}if(!mesh)throw Error('No standard ball mesh');asset.scene.updateMatrixWorld(true);const box=new T.Box3().setFromObject(mesh),centre=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),d=Math.max(size.x,size.y,size.z);if(!Number.isFinite(d)||d<1e-6)throw Error('Invalid ball size');const item=new T.Mesh(mesh.geometry.clone(),mesh.material);item.applyMatrix4(mesh.matrixWorld);const wrapper=new T.Group();wrapper.add(item);wrapper.position.copy(centre).multiplyScalar(-1);const scaled=new T.Group();scaled.add(wrapper);scaled.scale.setScalar(2*ballRadius/d);holder.children.forEach(x=>x.visible=false);holder.add(scaled);holder.userData.native=true;console.info('Native ball loaded',mesh.name);$('status').textContent+='\nBall: native mesh '+mesh.name;}catch(e){console.warn('Native ball fallback',e);}}
async function useNativeFlag(holder){
 try{
  const a=await loader.loadAsync(url('textured_library/01/model/environment/common/pin.bin/0001_pin.cbfmd.glb'));
  if(holder!==flag){disposeWorld(a.scene);return;}
  a.scene.updateMatrixWorld(true);
  const size=new T.Box3().setFromObject(a.scene).getSize(new T.Vector3());
  if(size.y<.1 || size.y>10)throw Error('Unexpected pin bounds');
  a.scene.scale.set(pinScaleXZ,pinScaleY,pinScaleXZ);
  a.scene.position.y=pinBaseOffset;
  holder.children.forEach(x=>x.visible=false);holder.add(a.scene);
  const joint=a.scene.getObjectByName('flag');
  if(!joint)throw Error('Missing pin cloth attachment');
  const maps=await Promise.all(['flag_alb','flag_nrm','flag_rgh'].map(id=>nativeTexture('texture/flag/'+id+'.bin',id)));
  if(holder!==flag || !maps.every(Boolean)){for(const map of maps)map?.dispose();return;}
  const cloth=pinCloth(...maps);joint.add(cloth);holder.userData.cloth=cloth;
 }catch(e){console.warn('Native pin resources',e);}
}
async function useNativeCup(gen,holder){
 try{
  const asset=await loader.loadAsync(url('textured_library/01/model/environment/common/cup2.bin/0001_cup2.cbfmd.glb'));
  if(gen!==generation || holder.parent!==cupObjects){disposeWorld(asset.scene);return;}
  // Align the authored inner mouth with the v4 cup radius at the pin.
  asset.scene.scale.setScalar(cupModelScale);
  holder.children.forEach(x=>x.visible=false);holder.add(asset.scene);
 }catch(e){console.warn('Native cup fallback',e);}
}
function waterHeight(x,z){return waterSurface(terrain.water,terrain.c.world_size,x,z,gridHeight);}
async function loadWater(id){try{const r=await fetch(url(`new_game_world/courses/${id}/terrain/water.chmap`));if(!r.ok)return;const h=new Float32Array(await r.arrayBuffer()),n=Math.sqrt(h.length);if(n!==1024)return;terrain.water={h,n};const {vertices:verts,uvs}=waterTriangles(h,n,terrain.c.world_size,nativeGround);
if(!verts.length)return;const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(verts,3)).setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.computeVertexNormals();const m=new T.MeshStandardMaterial({color:0x339ebf,roughness:.24,metalness:.1,normalMap:waterNormal,normalScale:new T.Vector2(.32,.32),transparent:true,opacity:.91,side:T.DoubleSide});const obj=new T.Mesh(g,m);obj.receiveShadow=true;world.add(obj);terrain.waterMesh=obj;}catch(e){console.warn('Water map unavailable',e);}}
async function loadTeeMarkers(hole){
 const variants=['ladies','regular','back','championship','gold'];
 await Promise.all(terrain.c.tee.slice(hole*5,hole*5+5).map(async(tee,index)=>{
   if(tee.possible_placeholder)return;
   const id='teemark'+variants[index],member=[8,8,4,4,8][index];
   const {scene:marker}=await loader.loadAsync(url('textured_library/01/model/environment/object/teemark/'+id+'.bin/000'+member+'_'+id+'.cbfmd.glb'));
   marker.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
   const m=tee.matrix,yaw=Math.atan2(m[2],m[0]);
   // Field width inferred from the foreground pair on the 366-yard Bonny tee.
   for(const sign of [-1,1]){
     const x=m[3]+sign*3.1*m[0],z=m[11]+sign*3.1*m[8];
     const floor=ground(x,z,m[7]);
     if(!Number.isFinite(floor))continue;
     const holder=sign===1?marker:marker.clone(true);
     holder.position.set(x,floor,z);holder.rotation.y=yaw;holeObjects.add(holder);
   }
 }));
}
async function startPlay(){courseAmbience();const {c}=terrain,i=Number($('hole').value),tee=c.tee[i*5+(production?setup.tee:0)],pin=c.cup[i*4+(production?setup.pin:0)];if(c.id==='course08' && tee){
 const owner=terrain;owner.teeY=tee.position[1];
 if(!owner.support){
  const meshes=loadedConfig.groups.filter(group=>group.key.includes('/c08_cliff001_g')).flatMap(group=>group.collision);
  const triangles=await Promise.all([...new Set(meshes)].map(async path=>(await fetchOK(path.includes('/c08_cliff001_g1.bin/')?'/terrain/course08/opening-platforms.obj':url(path))).text()));
  if(terrain!==owner)return;
  owner.support=indexPlatform(triangles);
 }
}
const teeError=terrain.support && tee?ground(tee.position[0],tee.position[2])-tee.position[1]:tee?.height_error;
const pinY=pin && ground(pin.position[0],pin.position[2],pin.position[1]);
if(!tee||!pin||!Number.isFinite(pinY)||tee.possible_placeholder||pin.possible_placeholder||!Number.isFinite(teeError)||Math.abs(teeError)>.5||Math.abs(pinY-pin.position[1])>.5){$('status').textContent+='\nUnsafe tee/cup height: gameplay disabled for this hole.';$('developer').open=true;return;}if(roundCourse!==c.id){roundScores.clear();round=roundPlayers.map(()=>0);roundCourse=c.id;}playingHole=i;openingEnergy=[...energy];randomState=1009*(i+1)+Number(c.id.slice(-2));recorded=[];$('replay').disabled=true;cup={x:pin.position[0],y:pinY,z:pin.position[2]};
const grade=terrainSlope((x,z)=>ground(x,z,pinY),cup.x,cup.z,.001);
cup.slopeX=grade?.dx??0;cup.slopeZ=grade?.dz??0;
updateGroundPatch(tee.position[0],tee.position[2],true);terrain.holeCut.value.set(cup.x,cup.z,cupRadius);await Promise.all([loadTeeMarkers(i),c.id==='course01' && loadBonnyGallery(loader,holeObjects,loadedConfig,tee.position,pin.position,ground,$('order').value,$('radians').checked)]);players=roundPlayers.map(()=>({x:tee.position[0],z:tee.position[2],y:ground(tee.position[0],tee.position[2])+ballRadius,mode:'rest',strokes:0}));openingPlayer=active=(production||replayingRound)?honor:0;ballMesh=new T.Group();ballMesh.add(new T.Mesh(new T.SphereGeometry(ballRadius,24,16),new T.MeshStandardMaterial({color:0xffffff,roughness:.4})));holeObjects.add(ballMesh);
if(players.length>1){partnerMesh=new T.Mesh(ballMesh.children[0].geometry,ballMesh.children[0].material);partnerMesh.visible=false;holeObjects.add(partnerMesh);}useNativeBall(ballMesh);ballShadow=new T.Mesh(new T.CircleGeometry(.14,24),new T.MeshBasicMaterial({color:0x182618,transparent:true,opacity:.5,depthWrite:false}));ballShadow.rotation.x=-Math.PI/2;holeObjects.add(ballShadow);flightMarker=new T.Sprite(new T.SpriteMaterial({map:ballDisc,color:0xffffff,transparent:true,opacity:1,depthWrite:false,toneMapped:false}));flightMarker.visible=false;flightMarker.renderOrder=6;holeObjects.add(flightMarker);if(seatGlow){
 const glowMaterial=new T.SpriteMaterial({map:seatGlow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 glowMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
   'diffuseColor *= texture2D(map,vec2(1.-abs(vMapUv.x*2.-1.),abs(vMapUv.y*2.-1.)));');};
 const halo=new T.Sprite(glowMaterial);halo.scale.setScalar(2.25);halo.renderOrder=5;
 flightMarker.add(halo);flightMarker.userData.halo=halo;
}
if(aimDashTexture){teeGuide=addressGuide(aimDashTexture);holeObjects.add(teeGuide);}
if(targetTexture){aimMarker=new T.Sprite(new T.SpriteMaterial({map:targetTexture,transparent:true,depthWrite:false}));holeObjects.add(aimMarker);}if(aimLineTexture){aimBeam=new T.Sprite(new T.SpriteMaterial({map:aimLineTexture,transparent:true,opacity:.8,depthWrite:false,color:0xffdf7b}));aimBeam.visible=false;holeObjects.add(aimBeam);}impactBurst=contactBurst(impactMask,bounceGlare);holeObjects.add(impactBurst);sandEffect=sandMask?sandSpray(sandMask):null;if(sandEffect)holeObjects.add(sandEffect);trail=new BallTrail(trailTexture,trailEffect.scale,flightSeats,seatStreak);holeObjects.add(trail);flag=new T.Group();const pole=new T.Mesh(new T.CylinderGeometry(pinRadius,pinRadius,2.5),new T.MeshStandardMaterial({color:0xffffff}));pole.position.y=1.25;flag.add(pole);const cloth=new T.Mesh(new T.PlaneGeometry(.65,.35),new T.MeshBasicMaterial({color:0xe75446,side:T.DoubleSide}));cloth.position.set(.325,2.25,0);flag.add(cloth);flag.position.set(cup.x,cup.y,cup.z);holeObjects.add(flag);useNativeFlag(flag);cupObjects=new T.Group();holeObjects.add(cupObjects);cupObjects.add(flag);cupBeacon=cupPillar();cupBeacon.position.set(cup.x,cup.y,cup.z);cupObjects.add(cupBeacon);const fallbackCup=new T.Group();cupObjects.add(fallbackCup);
// The native cup shears its rim to the receiving triangle while keeping
// the shaft upright. Apply the same transform to the loaded and fallback bowls.
fallbackCup.matrixAutoUpdate=false;
fallbackCup.matrix.set(1,0,0,cup.x,cup.slopeX,1,cup.slopeZ,cup.y,0,0,1,cup.z,0,0,0,1);
const cupMesh=new T.Mesh(new T.CylinderGeometry(cupRadius,cupRadius,.05685*cupModelScale,32,1,true),new T.MeshStandardMaterial({color:0x322b22,side:T.DoubleSide}));cupMesh.position.y=-.028425*cupModelScale;fallbackCup.add(cupMesh);const bottom=new T.Mesh(new T.CircleGeometry(cupRadius,32),new T.MeshBasicMaterial({color:0x181a13}));bottom.rotation.x=-Math.PI/2;bottom.position.y=-cupFloorDepth;fallbackCup.add(bottom);cupLight=cupFlash(cupGradient);cupLight.position.set(cup.x,cup.y+.015,cup.z);cupObjects.add(cupLight);useNativeCup(generation,fallbackCup);guide=new T.ArrowHelper(new T.Vector3(0,0,1),new T.Vector3(),10,0xffd45a);holeObjects.add(guide);$('play').style.display='block';$('panel').hidden=true;$('resume').hidden=false;$('next').disabled=true;controls.enabled=false;await address();}
let preparedTee=null,retiredTeeShadow=null;
function discardPreparedTee(){
 preparedTee?.shadow.dispose();preparedTee=null;
 retiredTeeShadow?.dispose();retiredTeeShadow=null;
}
async function prepareIncomingTee(){
 discardPreparedTee();
 if(players.length<2 || roundPlayers[0]===roundPlayers[1] || phase!=='ready' || players.some(p=>p.strokes))return;
 const first=active,liveShadow=sun.shadow;
 let entry=null;
 try{
  active=1-first;
  await address();
  if(!action?.paused || !clubBinding)return;
  const shadow=liveShadow.clone();
  sun.shadow=shadow;shadow.autoUpdate=true;shadow.needsUpdate=true;
  view(true);updatePlants?.retainTee(camera.position);renderer.render(scene,camera);
  const b=players[active];
  entry={seat:active,x:b.x,y:b.y,z:b.z,aim,club:$('club').value,actor:avatar,action,
   stance:stanceLocal?.clone(),binding:clubBinding,support:lastSupport,shadow};
 }finally{
  if(!entry && sun.shadow!==liveShadow)sun.shadow.dispose();
  sun.shadow=liveShadow;sun.shadow.needsUpdate=true;
  active=first;await address();preparedTee=entry;
 }
}
function restoreTeePose(){
 const e=preparedTee,b=players[active];
 if(!e || active!==e.seat)return false;
 if(b.strokes || b.x!==e.x || b.y!==e.y || b.z!==e.z || aim!==e.aim || avatar!==e.actor ||
    $('club').value!==e.club || specialAreas.length || !e.action.paused){
  discardPreparedTee();return false;
 }
 action=e.action;stanceLocal=e.stance;clubBinding=e.binding;lastSupport=e.support;
 positionAvatar();updateClub();
 retiredTeeShadow=sun.shadow;sun.shadow=e.shadow;preparedTee=null;
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=false;
 shadowActor=avatar;shadowClub=clubBinding;shadowAim=aim;shadowStance=stanceLocal;
 return true;
}
async function loadAvatar(){loadBusy=true;$('club').disabled=true;$('shot').disabled=true;stanceLocal=null;clubToken++;if(clubBinding)clubBinding.model.visible=false;clubBinding=null;const token=++avatarGeneration;if(avatar)avatar.visible=false;avatar=null;mixer=null;action=null;const id=roundPlayers[active];try{
 // An already prepared seat can complete the handover before the next draw.
 // Yielding twice here previously submitted an empty tee shadow and then a second shadow with the golfer.
 const cached=actorCache.get(id)?.ready??await prepareActor(id);if(token!==avatarGeneration)return;
 avatar=cached.actor;mixer=cached.mixer;avatar.visible=true;if(restoreTeePose())return;holdAddress();positionAvatar();const loading=loadClub();if(!clubBinding)await loading;
 }catch(e){console.warn('Golfer',e);$('status').textContent+='\nGolfer load failed: '+e.message;$('fatal').hidden=false;$('fatal').textContent='Golfer could not load: '+e.message;}finally{if(token===avatarGeneration){loadBusy=false;$('club').disabled=phase!=='ready';$('shot').disabled=phase!=='ready'||!clubBinding;}}}
const clubSets={luigi:'lug',mario:'mar',daisy:'dsy',donkey:'dnk',hakkun:'hak',hanachan:'han',heyho:'hey',kinopico:'knp',kinopio:'knc',koopa:'kop',koopa_jr:'kjr',nokonoko:'nok',pauline:'pln',peach:'pch',rosetta:'ros',soba:'sob',teresa:'trs',udon:'udn',waluigi:'wlg',wario:'war',yoshi:'ysh',mii:'mii'};
const nativeVector=v=>new T.Vector3(v[0],v[2],-v[1]);
function equipmentEntry(id,type){
 const key=Object.keys(clubSets).sort((a,b)=>b.length-a.length).find(k=>id===k || id.startsWith(k+'_'));
 return clubMarkers.find(e=>e.set==='club_'+clubSets[key] && e.type===type) || clubMarkers.find(e=>e.set==='club_lug' && e.type===type);
}
// Course-owned inventory stays reachable for disposal and explicit pose fitting.
// During frame traversal only the equipped club and visible golfer need world matrices.
class RoundModels extends T.Group {
 updateMatrixWorld(force){
  this.updateWorldMatrix(false,false);
  for(const child of this.children)if(child.visible)child.updateMatrixWorld(force);
 }
}
function roundModels(owner){
 if(!owner.roundModels){
  const group=new RoundModels();
  owner.add(group);owner.roundModels=group;
 }
 return owner.roundModels;
}
async function prepareModel(file,configure,previewId){
 const owner=world;
 const selected=previewId && await preview?.take(previewId);
 const asset=selected || await loader.loadAsync(url(file));
 const root=asset.scene;
 if(owner!==world){disposeWorld(root);throw Error('Course changed during asset loading');}
 configure(asset);
 root.traverse(o=>{
  if(!o.isMesh)return;
  o.castShadow=o.receiveShadow=true;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m.userData.greenReading){
    const reading=m.userData.greenReading={value:0};
    const previous=m.onBeforeCompile,priorKey=m.customProgramCacheKey();
    m.onBeforeCompile=function(shader,renderer){
     previous.call(this,shader,renderer);
     shader.uniforms.greenReading=reading;
     shader.fragmentShader='uniform float greenReading;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',
       `#include <alphatest_fragment>
       if(greenReading>.5){
        vec2 cell=mod(floor(gl_FragCoord.xy),vec2(4.));
        if(cell.x!=mod(cell.y*3.,4.) || mod(cell.y,3.)!=0.)discard;
       }`);
    };
    m.customProgramCacheKey=()=>priorKey+'-green-reading-v1';
   }
   if(m.map)m.map.colorSpace=T.SRGBColorSpace;
   for(const t of [m.normalMap,m.roughnessMap,m.metalnessMap,m.aoMap])if(t)t.colorSpace=T.NoColorSpace;
   for(const v of Object.values(m))if(v?.isTexture)renderer.initTexture(v);
  }
 });
 roundModels(owner).add(root);
 await renderer.compileAsync(root,camera,scene);
 root.visible=false;
 return root;
}
function greenVisibility(object,reading){
 if(object.userData.reading===reading)return;
 object.userData.reading=reading;
 object.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(m.userData.greenReading)m.userData.greenReading.value=Number(reading);
  }
 });
}
const specialMotions=await (await fetchOK('/effects/special-motions.json')).json();
specialMotions.hanachan={props:['wiggler_fruit0','wiggler_fruit1','wiggler_fruit2']};
const specialHandProps=new Set(['koopa_jr','soba','udon','waluigi','heyho','peach']);
function presentSpecialBall(mesh){
 const keys=specialMotions[specialArmed]?.ball;
 if(!keys || (phase!=='swing' && phase!=='moving'))return;
 const weight=phase==='moving'?1-T.MathUtils.smoothstep(players[active].time,0,.24):1;
 if(weight<=0)return;
 const frame=Math.min(keys.length-1,60*(phase==='moving'?impactTime:action.time));
 const i=Math.floor(frame),a=keys[i],b=keys[Math.min(i+1,keys.length-1)],t=frame-i;
 const offset=new T.Vector3().fromArray(a).lerp(new T.Vector3().fromArray(b),t);
 mesh.position.addScaledVector(offset.applyQuaternion(avatar.quaternion),weight);
}
// Sample the deformed golfer and visible props during the cut-in. A head-only
// target can put the camera inside King Bob-omb's cannon as its barrel rises.
const specialBounds=new T.Box3(),specialPoint=new T.Vector3(),specialSize=new T.Vector3();
function specialFraming(origin,forward,pose,target,eye){
 const box=specialBounds.makeEmpty().expandByPoint(ballMesh.position);
 for(const root of [avatar,...avatar.userData.specialProps.map(item=>item.prop)]){
  // Attached skinned meshes refresh bindMatrixInverse in updateMatrixWorld.
  // updateWorldMatrix leaves the previous scene transform on their first pose.
  root.updateMatrixWorld(true);
  root.traverseVisible(mesh=>{
   if(!mesh.isMesh)return;
   const n=mesh.geometry.attributes.position.count,step=Math.max(1,Math.floor(n/32));
   for(let i=0;i<n;i+=step){
    mesh.getVertexPosition(i,specialPoint);specialPoint.applyMatrix4(mesh.matrixWorld);
    if(specialPoint.y>=origin.y-.15)box.expandByPoint(specialPoint);
   }
  });
 }
 box.getCenter(target);box.getSize(specialSize);
 const yaw=(specialArmed==='soba'?-1:1)*(1.25+.35*Math.sin(Math.PI*pose));
 const radius=specialSize.length()*.5;
 const distance=Math.max(3.4,radius/Math.sin(T.MathUtils.degToRad(48)*.5)*1.10);
 eye.copy(forward).applyAxisAngle(new T.Vector3(0,1,0),yaw).multiplyScalar(-.99);
 eye.y=.16;eye.normalize().multiplyScalar(distance).add(target);
}
function prepareActor(id){
 if(!actorCache.has(id)){
  const file=manifest.characters.find(c=>c.id===id).file,ownerWorld=world;
  const pending=prepareModel(file,({scene:actor,animations})=>{
   const skeletons=new Set();actor.traverse(mesh=>{if(mesh.isSkinnedMesh)skeletons.add(mesh.skeleton);});
   for(const skeleton of skeletons)retainSkinPalette(skeleton);
   actor.userData.cameraHead=actor.getObjectByName('face')??actor.getObjectByName('neck');
   actor.userData.cameraTop=actor.getObjectByName('crown')??actor.userData.cameraHead;actor.userData.clips=animations;actor.userData.hiddenVariants=selectCostume(actor,id);bindGolferMaterials(actor,id,assetBindings.golferMaterials);prepareShoeSamples(actor);
  },id).then(async actor=>{
   if(!actor.userData.clips.some(c=>c.name==='re_happy')){
    const {animations}=await loader.loadAsync(url('animated_roster/'+id+'/re_happy.glb'));
    if(animations[0]){animations[0].name='re_happy';actor.userData.clips.push(animations[0]);}
   }
   if(id==='yoshi'){
     const {animations}=await loader.loadAsync('/effects/yoshi_putter.glb');
     const putter=animations[0];actor.userData.clips=actor.userData.clips.map(c=>c.name===putter.name?putter:c);
   }
   if(id==='soba' || id==='wario'){
     const assets={};
     const names=id==='soba'?['shock3']:['test_reduce_a','lightning_04'];
     await Promise.all(names.map(async name=>{assets[name]=await textureLoader.loadAsync('/effects/'+name+'.png');}));
     if(id==='soba'){
       assets.model=await loader.loadAsync('/effects/bomb_parachute.glb');
       assets.model.scene.visible=false;roundModels(ownerWorld).add(assets.model.scene);
     }else{
       // Four columns, two rows in the original spark atlas. Change cells in the effect.
       assets.lightning_04.repeat.set(.25,.5);
     }
     if(ownerWorld!==world){
       assets.model?.scene.removeFromParent();if(assets.model)disposeWorld(assets.model.scene);
       for(const name of names)assets[name].dispose();throw Error('Course changed during field preparation');
     }
     actor.userData.fieldAssets=assets;
     actor.addEventListener('releaseFieldAssets',()=>{for(const name of names)assets[name].dispose();});
   }
   if(specialMotions[id]){
     actor.userData.specialProps=await Promise.all(specialMotions[id].props.map(async name=>{
       const resource=await loader.loadAsync('/effects/'+name+'.glb');
       const prop=resource.scene,animator=new T.AnimationMixer(prop);
       prop.traverse(node=>{
         if(!node.isMesh)return;
         if(/^kjc(?:Eyes[23]|EyesDesign|Mouth[23]|Body[23])/.test(node.name))node.visible=false;
         node.castShadow=node.receiveShadow=true;
       });
       prop.userData.clip=resource.animations[0];const clip=animator.clipAction(prop.userData.clip);clip.setLoop(T.LoopOnce,1);clip.clampWhenFinished=true;clip.play();
       if(ownerWorld!==world){disposeWorld(prop);throw Error('Course changed during prop loading');}
       // These meshes first appear on a close, rotating camera. Submit their
       // original material maps while the course loading screen is still up.
       prop.traverse(node=>{
        if(!node.isMesh)return;
        for(const material of Array.isArray(node.material)?node.material:[node.material]){
         for(const value of Object.values(material))if(value?.isTexture)renderer.initTexture(value);
        }
       });
       prop.visible=false;roundModels(ownerWorld).add(prop);
       return {prop,animator};
     }));
   }
   return {actor,mixer:new T.AnimationMixer(actor)};
  });
  actorCache.set(id,pending);pending.then(entry=>{pending.ready=entry;},()=>{if(actorCache.get(id)===pending)actorCache.delete(id);});
 }
 return actorCache.get(id);
}
function prepareEquipment(entry){
 if(!equipmentCache.has(entry.file)){
  const pending=prepareModel(entry.file,()=>{});
  equipmentCache.set(entry.file,pending);
  pending.then(model=>{pending.ready=model;},()=>{if(equipmentCache.get(entry.file)===pending)equipmentCache.delete(entry.file);});
 }
 return equipmentCache.get(entry.file);
}
async function prepareRoundModels(){
 preview?.retain(roundPlayers);
 // Decode both players' native portraits before the first turn handover.
 await Promise.all(roundPlayers.map(async id=>{
  prepareDriverLabels(standardRatings[id]?.yards);
  const image=new Image();
  if(await bindPortrait(id,image,nativeManifest,url,()=>true,assetBindings))await image.decode();
 }));
 for(const [seat,id] of roundPlayers.entries()){
  const {actor,mixer}=await prepareActor(id),bag=production?setup.bags[seat]:id;
  const fits=actor.userData.gripFits??=new Map();
  for(const type of ['driver','utility','iron','wedge','putter']){
   const entry=equipmentEntry(bag,type);await prepareEquipment(entry);
   if(fits.has(entry.file))continue;
   const clip=actor.userData.clips.find(c=>c.name===type+'_swing_all')??(type==='utility' && actor.userData.clips.find(c=>c.name==='iron_swing_all'));
   const {grip,rightGrip:right,head}=clubRig(actor);
   if(!clip||!grip||!head)continue;
   const act=mixer.clipAction(clip);act.reset().play();act.time=Math.min(1/60,clip.duration);mixer.update(0);
   prepareGrasp(actor,id);updateGrasp(actor);
   const lead=(actor.userData.grasp?.marker??grip).getWorldPosition(new T.Vector3()),support=(right||grip).getWorldPosition(new T.Vector3());
   const gripEnd=nativeVector(entry.gripEnd||entry.grip),shaftRoot=nativeVector(entry.shaftRoot||entry.grip);
   const separated=!canShareGrip(lead.distanceTo(support),gripEnd.distanceTo(shaftRoot));
   const anchor=separated?lead:lead.lerp(support,.5);
   const fixedAnchor=gripOnShaft(nativeVector(entry.face),gripEnd,shaftRoot,anchor.distanceTo(head.getWorldPosition(new T.Vector3())));
   containGrip({grip,rightGrip:separated?null:right,shaftRoot,gripEnd,fixedAnchor});fits.set(entry.file,{fixedAnchor,separated});
   act.stop();mixer.update(0);
  }
 }
}
async function loadClub(){
 const token=++clubToken;if(clubBinding){clubBinding.model.visible=false;clubBinding=null;}
 if(!avatar)return;const owner=avatar,id=roundPlayers[active],type=familyFor($('club').value);$('shot').disabled=true;
 const entry=equipmentEntry(production?setup.bags[active]:id,type);
 try{const model=equipmentCache.get(entry.file)?.ready??await prepareEquipment(entry);if(token!==clubToken||owner!==avatar)return;model.visible=true;greenVisibility(model,type==='putter');greenVisibility(owner,type==='putter');
 const {grip,rightGrip,head}=clubRig(avatar);if(!grip||!head)throw Error('club bones missing');
 const fit=avatar.userData.gripFits?.get(entry.file);
 clubBinding={puttSpine:type==='putter' && ['donkey','soba','koopa_jr','udon'].includes(id)?avatar.getObjectByName('spine1'):null,authoredWedgeAddress:id==='mario' && type==='wedge',fixedAnchor:fit?.fixedAnchor.clone(),secondaryMarker:rightGrip,primaryOnly:fit?.separated,fitHands:type==='putter' && id==='mario',model,grip:fit?.separated && avatar.userData.grasp?avatar.userData.grasp.marker:grip,head,rightGrip:fit?.separated?null:rightGrip,face:nativeVector(entry.face),gripEnd:nativeVector(entry.gripEnd||entry.grip),shaftRoot:nativeVector(entry.shaftRoot||entry.grip),normal:measuredFaces[entry.file]?new T.Vector3(...measuredFaces[entry.file].normal):nativeFaceNormal(entry),referenceGrip:null,referenceModel:null};updateClub();containGrip(clubBinding);calibrateAddress();clubBinding.referenceGrip=grip.getWorldQuaternion(new T.Quaternion());clubBinding.referenceModel=model.quaternion.clone();clubBinding.referenceTwist=Number($('twist').value);fitHeldAddress();
 }catch(e){$('status').textContent+='\nClub load: '+e.message;$('fatal').hidden=false;$('fatal').textContent='Club could not load: '+e.message;}finally{if(token===clubToken&&owner===avatar)$('shot').disabled=phase!=='ready'||!clubBinding;}
}
// Fit the held address separately from the sampled impact pose. Both fits
// rotate the same rigid shaft about the midpoint of the grounded golfer's hands.
function fitHeldAddress(){
 const b=players[active],bind=clubBinding;
 if(!stanceLocal)return;
 const sand=surface(b.x,b.z)===19;
 const missAtRest=bind.model.localToWorld(bind.face.clone()).distanceTo(contactTarget(b,aim));
 // A one-handed putter already within a ball diameter of contact can pivot
 // about its own grasp. Preserve the visibly raised waits on other clubs.
 const closePutt=$('club').value==='putter' && missAtRest<=2*ballRadius;
 if(!sand && (missAtRest<=.03 || (bind.primaryOnly && !closePutt)))return;
 const neutral=stanceLocal.clone(),target=contactTarget(b,aim);
 const initialGrip=bind.lastGripError;
 let best=bind.model.localToWorld(bind.face.clone()).distanceTo(target);
 let offset=new T.Vector3(),rotation=null;
 for(let i=0;i<5;i++){
  positionAvatar();bind.addressRotation=null;updateClub();
  const q=contactRotation(bind,target,.30);
  applyContactRotation(bind,q);
  const delta=target.clone().sub(bind.model.localToWorld(bind.face.clone()));delta.y=0;
  stanceLocal.add(delta.applyAxisAngle(new T.Vector3(0,1,0),-aim));
  positionAvatar();updateClub();applyContactRotation(bind,q);
  const miss=bind.model.localToWorld(bind.face.clone()).distanceTo(target);
  if(miss<best && bind.lastGripError<=Math.max(.025,initialGrip+.001) && stanceLocal.distanceTo(neutral)<.23){
   best=miss;offset=stanceLocal.clone().sub(neutral);rotation=q;
  }
 }
 stanceLocal=neutral;bind.addressOffset=offset;bind.addressRotation=rotation;
 positionAvatar();updateClub();
}
function addressFitWeight(){
 if(fittingImpact)return 0;
 if(['ready','shape','meter'].includes(phase))return 1;
 return phase==='swing' && action?1-T.MathUtils.smoothstep(action.time,.02,.36):0;
}
let fittingImpact=false,lastReactionCut=-Infinity;
function updateClub(){if(!clubBinding||!avatar)return;
 // During distant flight the hidden golfer and club cannot contribute a shadow.
 if(!avatar.visible && !fittingImpact){clubBinding.model.visible=false;return;}
 if(clubBinding.puttSpine){
  const correction=clubBinding.puttPosture;
  let weight=fittingImpact?1:0;
  if(!weight && correction && action && ['swing','moving'].includes(phase)){
   const t=action.time;
   weight=T.MathUtils.smoothstep(t,0,.85*impactTime)*(1-T.MathUtils.smoothstep(t,impactTime+.08,impactTime+.65));
  }
  if(correction || clubBinding.hadPosture){
   setPuttPosture(clubBinding.puttSpine,correction?.axis,weight*(correction?.angle??0));
   clubBinding.hadPosture=!!(correction && weight);
  }
 }
 avatar.updateMatrixWorld(true);if(clubBinding.primaryOnly)updateGrasp(avatar);const twist=Number($('twist').value);orientClub(clubBinding,aim,twist);compensateGripScale(clubBinding,twist);if(clubBinding.fitHands || clubBinding.lastGripError>.025){
  // Mario's two wedge markers straddle the handle in his opening pose.
  // Aligning the shaft through both centres turns its face up toward his hands.
  const limit=clubBinding.fitHands ? .52 : Math.PI/2;
  const gripTurn=clubBinding.authoredWedgeAddress ? limit*(1-addressFitWeight()) : limit;
  if(gripTurn>0)fitPutterHands(clubBinding,gripTurn);
 }
 applyContactRotation(clubBinding);
 const weight=!specialArmed && clubBinding.addressRotation?addressFitWeight():0;
 if(weight)applyContactRotation(clubBinding,new T.Quaternion().slerp(clubBinding.addressRotation,weight));clubBinding.model.visible=avatar.visible && !(specialHandProps.has(specialArmed) && ['swing','moving'].includes(phase)) && !(phase==='result' && players[active]?.mode==='holed');}
function playClip(name,loop){if(!mixer)return null;const fallback=name.replace(/^utility_/,'iron_');const clip=avatar.userData.clips.find(c=>c.name===name)||avatar.userData.clips.find(c=>c.name===fallback)||(loop?avatar.userData.clips.find(c=>c.name==='wait'):null);if(!clip)return null;mixer.stopAllAction();action=mixer.clipAction(clip);action.reset();action.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);action.clampWhenFinished=true;action.play();mixer.update(0);return action;}
function canShareGrip(distance,span){return distance<=Math.max(1.7*span,span+.05);}
function holdAddress(){
 const {grip,rightGrip}=clubRig(avatar);
 const family=familyFor($('club').value);
 const a=playClip(familyFor($('club').value)+'_swing_all',false);if(a){a.time=Math.min(1/60,a.getClip().duration);mixer.update(0);a.paused=true;
 const entry=equipmentEntry(production?setup.bags[active]:roundPlayers[active],family),span=nativeVector(entry.gripEnd).distanceTo(nativeVector(entry.shaftRoot));
 if(rightGrip && !canShareGrip(grip.getWorldPosition(new T.Vector3()).distanceTo(rightGrip.getWorldPosition(new T.Vector3())),span)){
  playClip(family+'_wait_loop',true);
 }
 }else playClip(familyFor($('club').value)+'_wait_loop',true);}
function contactTarget(b,angle){const radius=ballRadius;return new T.Vector3(b.x,b.y,b.z).addScaledVector(new T.Vector3(Math.sin(angle),0,Math.cos(angle)),-radius);}
function calibrateAddress(){if(!avatar||!clubBinding||!players.length)return;const b=players[active];
 if(clubBinding.primaryOnly){
  // The filmed driver waits carry the head behind DK and in front of King's face.
  if(['soba','donkey'].includes(roundPlayers[active]) && $('club').value==='driver')return;
  positionAvatar();updateClub();
  const face=clubBinding.model.localToWorld(clubBinding.face.clone());
  // One-handed waits can carry the club above the shoulder until downswing.
  if(face.y-b.y>clubBinding.face.distanceTo(clubBinding.gripEnd))return;
 }
for(let k=0;k<3;k++){positionAvatar();updateClub();const face=clubBinding.model.localToWorld(clubBinding.face.clone()),delta=contactTarget(b,aim).sub(face);delta.y=0;if(delta.length()>1.8)break;const off=avatar.position.clone().add(delta).sub(new T.Vector3(b.x,0,b.z));off.y=0;stanceLocal=off.applyAxisAngle(new T.Vector3(0,1,0),-aim);}positionAvatar();updateClub();}
let lastSupport=null,swingBlend=null,swingFit=null,greenRange=10,shotPuttRange=null,shortGreenPutt=false,puttGridHidden=false;
function positionAvatar(){if(!avatar||!players.length)return;const b=players[active],follow=['moving','result'].includes(phase);const local=stanceLocal?.clone()||new T.Vector3();
 if(swingBlend && action && phase==='swing')local.lerp(swingBlend.initial,1-T.MathUtils.smoothstep(action.time,swingBlend.start,.88*impactTime));
 if(clubBinding?.addressOffset)local.addScaledVector(clubBinding.addressOffset,addressFitWeight());
 const off=local.applyAxisAngle(new T.Vector3(0,1,0),aim);const x=follow&&avatarOrigin?avatarOrigin.x:b.x+off.x,z=follow&&avatarOrigin?avatarOrigin.z:b.z+off.z;const hy=ground(x,z),baseY=Number.isFinite(hy)?hy:b.y-ballRadius;avatar.visible=['ready','meter','shape','swing'].includes(phase)||(follow&&performance.now()-flightStart<2500);if(phase==='result' && b.mode==='holed')avatar.visible=performance.now()-cupEnteredAt>=460;
 if(!avatar.visible){for(const item of avatar.userData.specialProps??[])if(!item.flying)item.prop.visible=false;return;}avatar.position.set(x,baseY,z);avatar.quaternion.copy(slopeQuaternion(x,z,ground,aim));
 if(surface(b.x,b.z)===19){
  const dx=ground(x+.45,z)-ground(x-.45,z),dz=ground(x,z+.45)-ground(x,z-.45);
  if(Number.isFinite(dx+dz)){
   const up=new T.Vector3(0,1,0),normal=new T.Vector3(-dx,.9,-dz).normalize();
   const tilt=new T.Quaternion().setFromUnitVectors(up,normal),angle=tilt.angleTo(new T.Quaternion());
   if(angle>.7)tilt.slerp(new T.Quaternion(),1-.7/angle);
   avatar.quaternion.copy(tilt).multiply(new T.Quaternion().setFromAxisAngle(up,aim));
  }
 }
if(specialArmed && specialGroundY!==null && !fittingImpact){
 if(specialMotions[specialArmed] && action?.getClip().name==='spshot_swing_all'){
   const origin=shotOrigin && follow?shotOrigin:b;
   avatar.position.set(origin.x,ground(origin.x,origin.z,origin.y),origin.z);
 }else avatar.position.y=specialGroundY;
 for(const item of avatar.userData.specialProps??[]){
   if(item.flying)continue;
   const {prop,animator}=item;
   prop.visible=avatar.visible && (phase==='swing'||phase==='moving') && action?.getClip().name==='spshot_swing_all' && action.time<action.getClip().duration;
   if(prop.visible){prop.position.copy(avatar.position);prop.quaternion.copy(avatar.quaternion);animator.setTime(action.time);}
 }
 return;
}
if(lastSupport?.actor===avatar && lastSupport.action===action && lastSupport.time===action?.time && lastSupport.x===x && lastSupport.z===z && lastSupport.aim===aim){
 avatar.position.y=lastSupport.y;
 }else{
 avatar.userData.support=supportShoes(avatar,ground,baseY)||soleSupport(avatar,ground,baseY);
 lastSupport={actor:avatar,action,time:action?.time,x,z,aim,y:avatar.position.y};
 }}
function refreshRough(){if(roughPatch){holeObjects.remove(roughPatch);disposeWorld(roughPatch);roughPatch=null;}if(!players.length)return;if(terrain.turf || updatePlants || !grassBlade)return;roughPatch=makeRoughPatch(ground,surface,players[active],grassBlade);holeObjects.add(roughPatch);}
let planning=false,lastFinderRay='';
function setPlanning(value){
 planning=value;
 $('play').classList.toggle('planning',!!value);
 $('planToggle').setAttribute('aria-pressed',String(value==='overhead'));
 $('finderToggle').setAttribute('aria-pressed',String(value==='finder'));
 $('planOverlay').hidden=value!=='overhead';
 $('finderHud').hidden=value!=='finder';
 lastFinderRay='';resetPlan();resetFinder();
}
function togglePlan(mode='overhead'){
 if(phase!=='ready' || loadBusy)return;
 setPlanning(planning===mode?false:mode);eventSound('plan');view(true);
}
function restartCameraCut(){
 const cover=$('cameraCurtain');
 // Alternate names so consecutive cuts restart without flushing pending styles.
 cover.dataset.cut=cover.dataset.cut==='first'?'second':'first';
}
function address(){trail?.setSeat(active);flightMarker?.userData.halo?.material.color.fromArray(flightSeats[active].boke);clearFruitFlight();stopSpecialVoice();ratedShot=false;ratingVersion=currentRatings;shotAccuracy=null;if(avatar)for(const item of avatar.userData.specialProps??[])item.prop.visible=false;
 specialArmed=null;specialGroundY=null;sections=null;shapeKeyboard.clear();setPlanning(false);swingFit=null;replayReadyAt=null;queuedReplay=null;swingBlend=null;stanceLocal=null;avatarOrigin=null;shape=loft=spin=0;shotTelemetry=null;trailPoints=[];if(trail)trail.clear();$('spin').value='0';$('spin').disabled=false;$('wind').disabled=false;$('club').disabled=false;const b=players[active];updateGroundPatch(b.x,b.z);b.y=contactCentre(b.x,b.z,ballRadius,ground(b.x,b.z));aim=Math.atan2(cup.x-b.x,cup.z-b.z);phase='ready';captureBoundary();placeSun(sun,new T.Vector3(b.x,b.y,b.z),sunDirection);gridManual=false;flightHeading.set(Math.sin(aim),0,Math.cos(aim));$('shot').disabled=false;$('shot').textContent='Start power';const distance=Math.hypot(cup.x-b.x,cup.z-b.z);puttGridHidden=false;greenRange=puttRange(distance);$('club').value=lieCode(surface(b.x,b.z))===1?'putter':distance<45?'wedge':distance<150?'iron':'driver';$('power').value=0;const preparing=loadAvatar();const cut=camera.position.distanceTo(new T.Vector3(b.x,b.y,b.z))>35;if(cut)restartCameraCut();refreshPuttGrid();view(cut);updateHUD();refreshRough();return preparing;}
function disposeReadingGrid(grid){
 grid.removeFromParent();
 grid.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
}
function clearReadingGrids(){
 for(const {grid} of readingGridCache.values())disposeReadingGrid(grid);
 readingGridCache.clear();puttGrid=null;
}
function refreshPuttGrid(){
 const b=players[active],isPutt=$('club').value==='putter';
 const near=b && Math.hypot(cup.x-b.x,cup.z-b.z)<60;
 const show=b && (isPutt?!puttGridHidden:gridManual || near && surface(b.x,b.z)===19);
 if(!show){puttGrid?.removeFromParent();puttGrid=null;return;}
 // Geometry follows the native height and solid support. A developer rotation
 // rebuilds the solid index; a new hole disposes both retained meshes.
 const key=[b.x,b.y,b.z,cup.x,cup.z,aim,isPutt,greenRange].join('/');
 const cached=readingGridCache.get(key);
 let grid=cached?.grid;
 if(grid && cached.solids!==terrain.solids){
  readingGridCache.delete(key);disposeReadingGrid(grid);grid=null;
 }
 if(grid && grid===puttGrid)return;
 puttGrid?.removeFromParent();
 if(!grid){
  grid=readingGrid(ground,surface,b,cup,{aim,putt:isPutt,range:greenRange,
   surfaceStep:terrain.c.world_size/terrain.c.resolution,lineTexture:gridLine,flowTexture:gridDot});
 }
 readingGridCache.delete(key);readingGridCache.set(key,{grid,solids:terrain.solids});
 if(readingGridCache.size>2){
  const oldest=readingGridCache.keys().next().value;
  disposeReadingGrid(readingGridCache.get(oldest).grid);readingGridCache.delete(oldest);
 }
 delete grid.userData.startedAt;puttGrid=grid;holeObjects.add(grid);
}
function view(snap=false){const b=players[active];if(!b)return;const p=new T.Vector3(b.x,b.y,b.z),air=b.mode==='air',groundY=ground(b.x,b.z);const distance=camera.position.distanceTo(p),visualScale=(["ready","meter","shape","swing"].includes(phase)?ballRadius:Math.max(ballRadius,displayRadius(distance,camera.fov,innerHeight,8)))/ballRadius;ballMesh.scale.setScalar(visualScale);ballMesh.position.copy(p);const drawnRadius=ballRadius*visualScale;
if(Number.isFinite(groundY)&&p.y-groundY<drawnRadius*3){
 ballMesh.position.y=Math.max(p.y,contactCentre(b.x,b.z,drawnRadius,groundY,ground,true));
}
const entry=b.mode==='holed' && cupEntryPose(b.cupEntry,(performance.now()-cupEnteredAt)/1000);
if(entry){
 ballMesh.position.set(entry.x,entry.y,entry.z);ballMesh.scale.setScalar(1);
}
if(specialArmed)presentSpecialBall(ballMesh);
ballMesh.visible=(b.mode!=='holed'||!!entry) && !smokeCovers(b);
if(flightMarker){flightMarker.position.copy(p);const k=distance*Math.tan(camera.fov*Math.PI/360)*22/Math.max(1,innerHeight);const rolling=phase==='moving' && b.mode==='roll' && shotClub!=='putter' && Math.hypot(b.vx,b.vz)>1;
 flightMarker.scale.setScalar(Math.max(.09,k)*(rolling?.94:1));flightMarker.material.opacity=1;
 if(rolling)flightMarker.position.y=Math.max(flightMarker.position.y,ballMesh.position.y+.025);
 // Put the authored white core on the camera-facing side of the display ball.
 // The physical sphere, terrain occlusion and flight trajectory stay independent.
 if(air||rolling){
  const toward=camera.position.clone().sub(flightMarker.position).normalize();
  flightMarker.position.addScaledVector(toward,ballRadius*visualScale+.002);
 }
 flightMarker.visible=(air || rolling) && distance>8 && ballMesh.visible;}
if(flag.userData.cloth){
 const cloth=flag.userData.cloth;
 if(cloth.userData.wind!==$('wind').value){
  const {windX,windZ}=shotWind();
  const pole=terrain.c.tee[playingHole*5].position;
  const bearing=windX||windZ?Math.atan2(-windZ,windX):Math.atan2(cup.z-pole[2],pole[0]-cup.x);
  cloth.rotation.y=bearing;cloth.userData.wind=$('wind').value;
 }
 cloth.userData.clock.value=performance.now()*.001;
}
cupObjects.visible=!smokeCovers(cup);
terrain.holeCut.value.z=cupObjects.visible?cupRadius:0;
const ready=['ready','meter','shape'].includes(phase),f=new T.Vector3(Math.sin(aim),0,Math.cos(aim)),putt=$('club').value==='putter';
if(teeGuide){
 // The recovered dotted guide belongs to aiming. A settled traditional tee has a clear foreground.
 teeGuide.visible=phase==='ready' && !putt && !planning && Math.abs(Math.sin(aim-Math.atan2(cup.x-b.x,cup.z-b.z)))>.002;
 if(teeGuide.visible)teeGuide.userData.place(b,aim,ground);
}
if(aimMarker){const d=putt?Math.min(6,Math.hypot(cup.x-b.x,cup.z-b.z)):(estimatedRange($('club').value)||145),x=b.x+f.x*d,z=b.z+f.z*d,y=ground(x,z);aimMarker.visible=ready&&!planning&&!putt&&Number.isFinite(y);aimMarker.position.set(x,Number.isFinite(y)?y+.45:0,z);aimMarker.scale.setScalar(.7);}
if(aimBeam){const d=putt?Math.min(6,Math.hypot(cup.x-b.x,cup.z-b.z)):(estimatedRange($('club').value)||145),x=b.x+f.x*d,z=b.z+f.z*d,y=ground(x,z);aimBeam.visible=ready&&!planning&&!putt&&Number.isFinite(y);aimBeam.position.set(x,Number.isFinite(y)?y+18:0,z);aimBeam.scale.set(1.3,36,1);}
if(ballShadow){ballShadow.position.set(b.x,Number.isFinite(groundY)?groundY+.0015:-10000,b.z);ballShadow.visible=b.mode!=='holed'&&Number.isFinite(groundY);const altitude=Math.max(0,b.y-groundY);ballShadow.scale.setScalar(air?Math.min(2.2,.65+altitude*.07):.48);ballShadow.quaternion.copy(slopeQuaternion(b.x,b.z,ground,0)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2));ballShadow.material.opacity=air?.38/(1+altitude*.09):.4;}
if(b.bounces>lastBounce && phase==='moving'){
 lastBounce=b.bounces;
 impactBurst.userData.emit(new T.Vector3(b.x,Number.isFinite(groundY)?groundY:b.y,b.z),surface(b.x,b.z)===19?0xe5d098:0x93af52,.23,performance.now(),0,spin!==0 && shotClub!=='putter');
}
for(const area of specialAreas)area.advance?.(performance.now());
impactBurst?.userData.advance(performance.now());sandEffect?.userData.advance(performance.now());
cupLight?.userData.animate((performance.now()-cupEnteredAt)/1000-(b.cupEntry?cupFallDuration:0));
// Beyond the golfer the near shadow map contains static scenery. Its
// 76-unit window can follow the ball in small steps without moving a caster.
const distantFlight=(phase==='moving' || phase==='result' && b.mode!=='holed') && shotOrigin && Math.hypot(b.x-shotOrigin.x,b.z-shotOrigin.z)>58;
sun.shadow.autoUpdate=!distantFlight;
if(['moving','result'].includes(phase) && Number.isFinite(groundY) && performance.now()-flightStart>550){
 const centre=sun.target.position;
 if(!distantFlight || Math.hypot(centre.x-b.x,centre.y-groundY,centre.z-b.z)>3){
  placeSun(sun,new T.Vector3(b.x,groundY,b.z),sunDirection);
  sun.shadow.needsUpdate=true;
 }
}
positionAvatar();
if(partnerMesh){
 const other=players[1-active];partnerMesh.visible=!!other && other.strokes>0 && other.mode!=='holed' && !smokeCovers(other);
 if(other)partnerMesh.position.set(other.x,other.y,other.z);
}
guide.visible=ready&&!aimMarker;guide.position.copy(ballMesh.position);guide.setDirection(f);guide.setLength(putt?Math.min(5,Math.hypot(cup.x-b.x,cup.z-b.z)):10,.35,.22);
const inMotion=['moving','result'].includes(phase);
const selectedRange=putt?greenRange:estimatedRange($('club').value);
const setup=planning==='finder'?finderCamera(p,f):planning?planCamera(p,f,selectedRange):addressCamera(inMotion && shotOrigin ? shotOrigin : p,f,putt);
let target=setup.target,desired=setup.position,desiredFov=setup.fov;
 if(!planning && !inMotion && !putt && avatar?.userData.cameraHead){
  const top=avatar.userData.cameraTop.getWorldPosition(new T.Vector3());
  const height=top.y-avatar.position.y;
  if(height>1.65){
   top.y+=height*.18;
   const back=desired.clone().sub(target).normalize(),right=new T.Vector3(back.z,0,-back.x).normalize();
   const up=new T.Vector3().crossVectors(back,right);
   const tan=Math.tan(T.MathUtils.degToRad(desiredFov/2));
   let retreat=0;
   for(const point of [top,avatar.position,p]){
    const delta=point.clone().sub(desired),depth=-delta.dot(back);
    retreat=Math.max(retreat,Math.abs(delta.dot(up))/(tan*.76)-depth,Math.abs(delta.dot(right))/(tan*camera.aspect*.84)-depth);
   }
   desired.addScaledVector(back,retreat);
  }
 }
if(putt && inMotion && shotOrigin && Math.hypot(cup.x-shotOrigin.x,cup.z-shotOrigin.z)>5){
 const travel=Math.hypot(p.x-shotOrigin.x,p.z-shotOrigin.z);
 const track=T.MathUtils.smoothstep(travel,0,2);
 const sight=new T.Vector3(cup.x,cup.y+.16,cup.z);
 target.lerp(sight,track*.65);
 desired.addScaledVector(f,Math.min(2.5,travel*.45));desired.y+=.28*track;
}
const reaction=phase==='result' && b.mode==='holed' ? action?.getClip().name : null;
flag.visible=true;
if(avatar && (reaction==='re_happy' || reaction==='re_par')){
 const reveal=T.MathUtils.smoothstep((performance.now()-cupEnteredAt)/1000,.46,.67);
 // Both registered Luigi par portraits show the open cup with the pin removed.
 flag.visible=reaction!=='re_par' || reveal<1;
 const face=avatar.userData.cameraHead?.getWorldPosition(new T.Vector3())??avatar.position.clone().add(new T.Vector3(0,1.05,0));
 const portrait=face.clone().addScaledVector(f,Math.max(3.1,(face.y-avatar.position.y)*1.85));portrait.x+=.45*f.z;portrait.z-=.45*f.x;portrait.y+=.24;
 desired.lerp(portrait,reveal);target.lerp(face,reveal);
 if(reveal===1 && lastReactionCut!==cupEnteredAt){
  snap=true;lastReactionCut=cupEnteredAt;
 }
}
if(puttGrid && phase==='ready' && puttGrid.userData.aim!==aim){
 const startedAt=puttGrid.userData.startedAt;
 refreshPuttGrid();
 if(puttGrid)puttGrid.userData.startedAt=startedAt;
}else if(puttGrid && phase==='ready' && puttGrid.userData.range!==greenRange)refreshPuttGrid();
if(puttGrid){puttGrid.visible=!planning && (putt?phase==='ready':ready);if(puttGrid.visible)puttGrid.userData.animate(performance.now()/1000);}
if(inMotion && !putt && b.mode!=='holed'){
 const elapsed=(performance.now()-flightStart)/1000;
 const velocity=new T.Vector3(b.vx||0,0,b.vz||0);
 if(velocity.lengthSq()>1)flightHeading.lerp(velocity.normalize(),1-Math.exp(-5*frameDelta)).normalize();
 const remaining=Math.max(0,(landingPlan?.time??4)-b.time);
 const approach=1-T.MathUtils.smoothstep(remaining,.12,1.1);
 const roll=b.bounces>0?T.MathUtils.smoothstep(b.time-(landingPlan?.time??0),0,1.2):0;
 const lateral=new T.Vector3(flightHeading.z,0,-flightHeading.x);
 const descending=air && b.vy<0?T.MathUtils.smoothstep(-b.vy,0,16):0;
 // A long drive keeps the chase camera above the descending ball until the
 // first bounce. Otherwise the chase dives with the ball and hides the landing.
 const driveWeight=shotClub==='driver' && !specialArmed?T.MathUtils.smoothstep(shotPower,.72,.95):0;
 const descentDrop=Math.max(0,b.peak-p.y);
 const airborneHold=driveWeight*(1-T.MathUtils.smoothstep(b.rollTime??0,.30,1.90));
 const chaseDepth=20+driveWeight*(1-roll)*7;
 const followPos=p.clone().addScaledVector(flightHeading,-chaseDepth+roll*6).addScaledVector(lateral,roll*4);
 followPos.y+=2.8+descending*1.9+approach*1.8-roll*1.4+airborneHold*Math.min(20,descentDrop)*T.MathUtils.lerp(.44,1.12,approach);
 // The original long-drive chase keeps the landing zone in view through rest.
 // Preserve a downward sightline as the airborne camera gives way to rollout.
 const surveyHeight=(20-roll*6+2.8)*Math.tan(T.MathUtils.degToRad(23));
 followPos.y=Math.max(followPos.y,p.y+driveWeight*roll*surveyHeight);
 const followTarget=p.clone().addScaledVector(flightHeading,2.8+descending*3.0);
 if(landingPlan && remaining>0)followTarget.lerp(landingPlan.point,approach*.21);
 followTarget.y-=.7*(1-approach);
 // The uncut Bonny chase holds the luminous head above centre until late
 // descent. Time-to-impact varies with the lie. Register this composition
 // to distance along the predicted carry, independently of the shot clock.
 if(driveWeight && landingPlan && !b.bounces && air){
  const distance=flightHeading.dot(p.clone().sub(shotOrigin));
  const carry=flightHeading.dot(landingPlan.point.clone().sub(shotOrigin));
  const progress=T.MathUtils.clamp(distance/Math.max(1,carry),0,1);
  const landing=T.MathUtils.smoothstep(progress,.68,.94);
  const downward=T.MathUtils.lerp(6+10*progress,31,landing);
  const headNdc=T.MathUtils.lerp(.27,-.025,landing);
  const pitch=T.MathUtils.degToRad(downward);
  const elevation=pitch-Math.atan(headNdc*Math.tan(T.MathUtils.degToRad(51/2)));
  const offset=Math.hypot(followPos.x-p.x,followPos.z-p.z);
  followPos.y=T.MathUtils.lerp(followPos.y,p.y+offset*Math.tan(elevation),driveWeight);
  const sight=Math.hypot(followTarget.x-followPos.x,followTarget.z-followPos.z);
  followTarget.y=T.MathUtils.lerp(followTarget.y,followPos.y-sight*Math.tan(pitch),driveWeight);
 }
 // Lift the camera over intervening ridges while keeping the landing point in view.
 for(const t of [.25,.5,.75]){
   const ridge=ground(T.MathUtils.lerp(p.x,followPos.x,t),T.MathUtils.lerp(p.z,followPos.z,t));
   if(Number.isFinite(ridge))followPos.y=Math.max(followPos.y,p.y+(ridge+.18-p.y)/t);
 }
 let visibility=terrain.obstacles.clearance(p,followPos);
 if(visibility<1){
   for(const side of [-1,1]){
     const alternative=followPos.clone().addScaledVector(lateral,side*9);
     alternative.y+=3;
     const score=terrain.obstacles.clearance(p,alternative);
     if(score>visibility){followPos.copy(alternative);visibility=score;}
     if(score===1)break;
   }
   if(visibility<1)followPos.lerp(p,Math.min(.94,1-visibility+.06));
 }
 const blend=T.MathUtils.smoothstep(elapsed,.34+.33*driveWeight,1.02+.08*driveWeight);
 desired.lerp(followPos,blend);target.lerp(followTarget,blend);
 desiredFov=T.MathUtils.lerp(desiredFov,51,blend);
}
renderer.domElement.classList.toggle('smokeFlight',specialArmed==='koopa_jr' && phase==='moving' && !b.bounces);
if(specialArmed && phase==='swing' && action){
 const progress=action.time/impactTime;
 const head=avatar.userData.cameraHead?.getWorldPosition(new T.Vector3())??p.clone().add(new T.Vector3(0,1,0));
 const side=new T.Vector3(f.z,0,-f.x);
 const orbit=Math.sin(Math.PI*Math.min(1,progress));
 const focus=head.clone();
 if(avatar.userData.specialProps?.length){
   specialFraming(p,f,Math.min(1,progress),target,desired);desiredFov=48;
 }else{
   desired.lerp(focus.clone().addScaledVector(f,1.3).addScaledVector(side,-3.9).add(new T.Vector3(0,.65,0)),orbit);
   target.lerp(focus,orbit);
 }
}
const cameraGround=ground(desired.x,desired.z);if(Number.isFinite(cameraGround))desired.y=Math.max(desired.y,cameraGround+.9);const f1=snap?1:1-Math.exp(-5.0*frameDelta),f2=snap?1:1-Math.exp(-5.5*frameDelta);camera.position.lerp(desired,f1);controls.target.lerp(target,f2);const actualGround=ground(camera.position.x,camera.position.z);if(Number.isFinite(actualGround))camera.position.y=Math.max(camera.position.y,actualGround+.65);camera.fov=T.MathUtils.lerp(camera.fov,desiredFov,snap?1:1-Math.exp(-2.8*frameDelta));camera.updateProjectionMatrix();camera.lookAt(controls.target);updatePlants?.(camera.position);terrain.turf?.view(camera.position,ground(camera.position.x,camera.position.z));
 if(planning==='finder'){
  camera.updateMatrixWorld();
  const key=[camera.position.x,camera.position.y,camera.position.z,...camera.quaternion.toArray()].map(v=>v.toFixed(5)).join(',');
  if(key!==lastFinderRay){
   $('finderValue').textContent=readFinder(camera,p,ground,Math.min(850,terrain.c.world_size),terrain.solids,setup.headerUnit);
   renderFinder($('finderValue').textContent);
   lastFinderRay=key;
  }
 }else if(planning){
  camera.updateMatrixWorld();
  drawPlan(camera,p,f,cup,selectedRange,ground,$('activePortrait'),setup.headerUnit);
 }
 // On the filmed long drive the native flag and elevation arrow stay above
 // the course from address through descent. Height refers to the shot's lie.
 if(ready)pinShotElevation=cup.y-b.y;
 const guidePhase=ready || phase==='swing' || phase==='moving' || phase==='result';
 const showPin=cupObjects.visible && pinSprite && !planning && guidePhase && !putt && Math.hypot(cup.x-b.x,cup.z-b.z)>40;
 cupBeacon.visible=!!showPin;
 if(showPin)cupBeacon.rotation.y=Math.atan2(camera.position.x-cup.x,camera.position.z-cup.z);
 $('pinDirection').hidden=!showPin;
 if(showPin){
  camera.updateMatrixWorld();pinProjection.copy(flag.position).project(camera);
  drawPinGuide(T.MathUtils.clamp(.5+.5*pinProjection.x,.04,.96),pinShotElevation);
 }
}
let miniSource=null,miniTerrain=null,miniHole='',miniTransform=null,miniFrame='';
function drawMinimap(){if(!terrain||!players.length)return;const now=performance.now(),canvas=$('minimap'),ctx=canvas.getContext('2d'),b=players[active],c=terrain.c;const focus=[playingHole,production?setup.tee:0,cup.x,cup.z].join('/');if(miniTerrain!==terrain||miniHole!==focus){miniTerrain=terrain;miniHole=focus;const N=768;miniSource=document.createElement('canvas');miniSource.width=miniSource.height=N;canvas.width=canvas.height=N;const mc=miniSource.getContext('2d'),img=mc.createImageData(N,N),tee=c.tee[playingHole*5+(production?setup.tee:0)].position,tx=tee[0],tz=tee[2],dx=cup.x-tx,dz=cup.z-tz,len=Math.hypot(dx,dz)||1,fx=dx/len,fz=dz/len,sx=-fz,sz=fx,cx=(tx+cup.x)/2,cz=(tz+cup.z)/2;
const alternatives=[...c.tee.slice(playingHole*5,playingHole*5+5),...c.cup.slice(playingHole*4,playingHole*4+4)].filter(p=>!p.possible_placeholder);
const furthest=Math.max(...alternatives.map(({position:[x,,z]})=>Math.hypot(x-cx,z-cz)));
const span=Math.max(Math.min(c.world_size,Math.max(90,len*1.28+40)),2.13*furthest);miniTransform={span,cx,cz,fx,fz,sx,sz};const pal={0:[26,105,65],1:[33,117,73],4:[25,88,55],5:[20,98,59],8:[26,73,51],11:[25,25,25],14:[22,22,23],17:[23,23,24],19:[128,126,119],24:[41,41,41],28:[31,37,41],29:[33,33,32]};
const bonny=c.id==='course01';
if(bonny)Object.assign(pal,{5:[11,90,59],8:[22,57,40],11:[24,24,24],14:[24,24,24],17:[0,0,0],19:[25,25,26],24:[24,24,24]});
canvas.style.opacity=bonny?'1':'';
const colours=Array.from({length:256},(_,id)=>pal[lieCode(id)]??pal[id]??[24,24,24]);
const neutral=colours.map(([r,g,b],id)=>{
 const code=lieCode(id);
 const grey=bonny && code<8?57:bonny && code===8?50:Math.round(.28*r+.52*g+.20*b);
 return [grey,grey,grey];
});
const membership=terrain.mapMembership,ms=membership.width;
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 const u=(i/N-.5)*span,v=(.5-j/N)*span,X=cx+sx*u+fx*v,Z=cz+sz*u+fz*v,a=(j*N+i)*4;
 if(Math.abs(X)>=c.world_size/2 || Math.abs(Z)>=c.world_size/2){img.data.set([16,20,23,255],a);continue;}
 const ix=Math.floor((X/c.world_size+.5)*c.resolution),iz=Math.floor((Z/c.world_size+.5)*c.resolution),offset=(iz*c.resolution+ix)*4;
 const near=membership.data[(Math.floor(iz*ms/c.resolution)*ms+Math.floor(ix*ms/c.resolution))*4]===playingHole+1;
 const palette=near?colours:neutral,first=terrain.rawSurface[offset],second=terrain.rawSurface[offset+1],w=terrain.rawSurface[offset+2]/255;
 // Water in the original Bonny overlay transmits the moving scene through diagonal bands.
 const striped=bonny && (first===17 || second===17);
 const waterOpacity=striped && (i+j)%(N/16)<N/32?155:93;
 const ma=(1-w)*(bonny && first===17?waterOpacity:255),mb=w*(bonny && second===17?waterOpacity:255);
 for(let k=0;k<3;k++)img.data[a+k]=(palette[first][k]*ma+palette[second][k]*mb)/(ma+mb);
 img.data[a+3]=ma+mb;
}mc.putImageData(img,0,0);lastMinimapDraw=0;miniFrame='';}
if(now-lastMinimapDraw<70)return;lastMinimapDraw=now;
const tracking=shotOrigin && (phase==='moving' || phase==='result');
const markers=[active,aim,phase,...players.flatMap(p=>[p.x,p.z,p.mode])].join('/');
if(markers===miniFrame)return;miniFrame=markers;
const N=canvas.width,{span,cx,cz,fx,fz,sx,sz}=miniTransform;
const xy=(x,z)=>{const dx=x-cx,dz=z-cz;return [(dx*sx+dz*sz)/span*N+N/2,N/2-(dx*fx+dz*fz)/span*N];};
ctx.clearRect(0,0,N,N);ctx.save();ctx.beginPath();ctx.arc(N/2,N/2,N/2-2,0,Math.PI*2);ctx.clip();ctx.drawImage(miniSource,0,0);
const [tx,tz]=xy(cup.x,cup.z);
if(minimapPanes.flag)ctx.drawImage(minimapPanes.flag,tx-N*.025,tz-N*.156,N*.156,N*.197);
for(let i of [1-active,active]){
 const player=players[i];if(!player || player.mode==='holed')continue;
 const [x,z]=xy(player.x,player.z),size=N*(i===active?.072:.047);
 if(i===active && minimapPanes.arrow){
  const [ox,oz]=tracking?xy(shotOrigin.x,shotOrigin.z):[x,z];
  const bearing=tracking?shotAim:aim;
  const angle=Math.atan2(sx*Math.sin(bearing)+sz*Math.cos(bearing),fx*Math.sin(bearing)+fz*Math.cos(bearing));
  if(tracking){
   ctx.strokeStyle=ctx.fillStyle=active?'#ef431f':'#1464e8';ctx.lineWidth=N*.007;
   ctx.beginPath();ctx.moveTo(ox,oz);
   let px=ox,pz=oz;
   for(const sample of shotSamples){
    const [u,v]=xy(sample.x,sample.z);
    if(Math.abs(u-px)+Math.abs(v-pz)<N*.005)continue;
    ctx.lineTo(u,v);px=u;pz=v;
   }
   ctx.lineTo(x,z);ctx.stroke();ctx.beginPath();ctx.arc(x,z,N*.014,0,Math.PI*2);ctx.fill();
  }
  ctx.save();ctx.translate(ox,oz);ctx.rotate(angle);ctx.drawImage(minimapPanes.arrow,-N*.05,-N*.078,N*.10,N*.14);ctx.restore();continue;
 }
 if(minimapPanes.ball)ctx.drawImage(minimapPanes.ball,x-size/2,z-size/2,size,size);
}ctx.restore();}
let lastHudState='',gaugeSample=null;
const hudPortraits=new Map();
function hudPortrait(id){
 if(!hudPortraits.has(id))hudPortraits.set(id,nativeAssets.find(x=>x.source.includes('/face/icon_'+id+'.bin')) || nativeAssets.find(x=>x.name.toLowerCase()==='icon_'+id));
 return hudPortraits.get(id);
}
function updateHUD(){const b=players[active];if(!b)return;
 const travelKey=phase==='moving' && shotClub==='putter'?Math.round(Math.hypot(b.x-b.startX,b.z-b.startZ)*328):0;
 const windValue=$('wind').value;
 const windAim=windValue==='0'?0:Math.round(aim*180/Math.PI);
 const state=[travelKey,windAim,Math.round(aim*10000),specialArmed,energy[active],sections?.flat().join(),roundCourse,playingHole,active,roundPlayers.join(),phase,b.strokes,players[1-active]?.strokes,loadBusy,$('club').value,$('club').disabled,$('spin').value,windValue,shape,round.join(),greenRange,Math.round($('power').value*500),Math.round(Math.hypot(cup.x-b.x,cup.z-b.z)*2),puttGrid?.visible,phase==='shape'?Math.floor((performance.now()-meterStart)/18):0,innerWidth,innerHeight].join('|');
 if(state===lastHudState)return;
 lastHudState=state;$('p2card').hidden=players.length===1;const i=playingHole;hudText($('turn'),`HOLE ${i+1} · PAR ${terrain.c.pars[i]}`);hudText($('distance'),formatDistance(Math.hypot(cup.x-b.x,cup.z-b.z),1));hudText($('info'),'TO PIN · '+(setup.headerUnit==='m'?'m':'yd'));hudText($('range'),$('club').value==='driver'&&standardRatings[roundPlayers[active]]?driverDistance(standardRatings[roundPlayers[active]].yards)+' · Standard Club Set':'MAX '+formatDistance(estimatedRange($('club').value))+' (est.)');for(let j=0;j<players.length;j++){const name=roster[roundPlayers[j]]??roundPlayers[j].replace(/_/g,' ');hudText($('name'+(j+1)),name.charAt(0).toUpperCase()+name.slice(1));const portrait=$('portrait'+(j+1)),id=roundPlayers[j],src=hudPortrait(id);if(src&&portrait.dataset.file!==src.file){portrait.dataset.file=src.file;portrait.src=url(src.file);portrait.hidden=false;}else if(!src)portrait.hidden=true;hudText($('strokes'+(j+1)),players[j].mode==='holed'?`${players[j].strokes} strokes · holed`:`${players[j].strokes} strokes · total ${round[j]}`);$(j?'p2card':'p1card').classList.toggle('active',j===active);} hudText($('lie'),lieFor(surface(b.x,b.z)).name.toUpperCase()+' · STROKE '+(b.strokes+(phase==='moving'||phase==='result'||phase==='complete'?0:1)));hudText($('score'),'Round totals '+round.join(' / '));hudText($('percent'),Math.round(Number($('power').value)*100)+'%');hudText($('gaugeLabel'),phase==='shape'?'SHAPE':$('club').value==='putter'?'PUTT':'POWER');$('gaugeLabel').dataset.putt=$('club').value==='putter'?'1':'0';$('powerLock').style.display=['shape','swing','moving','result'].includes(phase)?'block':'none';$('powerLock').style.bottom=`${shotPower*100}%`;$('phaseFill').style.height=phase==='shape'?`${shapingFraction(performance.now()-meterStart,shotPower,bowserJrDrive())*shotPower*100}%`:'0';$('risk').style.display=$('club').value==='putter'?'none':'block';$('risk').style.height=surface(b.x,b.z)===19||surface(b.x,b.z)===11||surface(b.x,b.z)===14?'34%':'22%';hudText($('message'),loadBusy && !actorCache.has(roundPlayers[active])?'Preparing golfer…':phase==='complete'?round.length===1?'Hole complete · '+players[0].strokes+' strokes':playingHole===17?`Round complete · ${round[0]} / ${round[1]} · ${round[0]===round[1]?'Tie':round[0]<round[1]?'Player 1 wins':'Player 2 wins'}`:`Hole complete · ${players.map(p=>p.strokes).join(" / ")}`:phase==='result'?b.penalty?'Penalty · replay from previous lie':b.mode==='holed'?scoreName(b.strokes-terrain.c.pars[playingHole]):`${formatDistance(Math.hypot(b.x-b.startX,b.z-b.startZ),1)} · ${lieFor(surface(b.x,b.z)).name}`:'');$('message').classList.toggle('cupResult',phase==='result'&&b.mode==='holed');const activeId=roundPlayers[active],activeName=roster[activeId]??activeId.replace(/_/g,' ').replace(/^./,x=>x.toUpperCase()),stroke=b.strokes+(['ready','meter','shape','swing'].includes(phase)?1:0),range=$('club').value==='putter'?greenRange:estimatedRange($('club').value)||0,dist=Math.hypot(cup.x-b.x,cup.z-b.z),liePosition=shotOrigin && ['moving','result'].includes(phase)?shotOrigin:b,risk=$('club').value==='putter'?0:[19,11,14,17].includes(surface(liePosition.x,liePosition.z))?.37:.20;
hudText($('holeTitle'),'Hole '+(i+1));hudText($('holePar'),'Par '+terrain.c.pars[i]+' · '+currentHeader());const arrow=windValue==='head4'?'↙ ':Number(windValue)>0?'→ ':Number(windValue)<0?'← ':'';hudText($('windDisplay'),arrow+windText(windValue));hudText($('opponentHUD'),players.length===1?'':(roster[roundPlayers[1-active]]??roundPlayers[1-active].replace(/_/g,' '))+' · '+players[1-active].strokes+' strokes');const driverLabel=standardRatings[activeId]?.yards;const selectedFeet=setup.headerUnit==='yd'?puttSetting(greenRange)?.feet:null;const puttFeet=$('club').value==='putter'?selectedFeet:null;const driverLabelText=driverLabel?driverDistance(driverLabel):formatDistance(estimatedRange('driver'));const activeRangeText=$('club').value==='driver'&&driverLabel?driverLabelText:puttFeet?puttFeet+' ft':formatDistance(range)+($('club').value==='putter'?'':' max');hudText($('activeClubRange'),activeRangeText);$('clubList').querySelector('[data-club=driver]').dataset.range=driverLabel?driverLabelText:formatDistance(estimatedRange('driver'));$('clubList').querySelector('[data-club=putter]').dataset.range=selectedFeet?selectedFeet+' ft':formatDistance(greenRange);if(lastClubIcon!==$('club').value){lastClubIcon=$('club').value;bindClubIcon(lastClubIcon,$('activeClubIcon'),url,assetBindings,()=>lastClubIcon===$('club').value).catch(console.warn);}const charge=$('shotCharge');charge.hidden=!setup.specialShots;
 charge.disabled=phase!=='ready'||energy[active]<100||$('club').value==='putter';
 charge.setAttribute('aria-label',(specialArmed?'Cancel ':'Ready ')+(specialShots[roundPlayers[active]]?.[0]??'special shot')+' · '+energy[active]+'%');
 charge.setAttribute('aria-pressed',String(!!specialArmed));charge.classList.toggle('full',energy[active]===100);charge.classList.toggle('armed',!!specialArmed);
 charge.firstElementChild.style.width=energy[active]+'%';hudText($('spinToggle'),$('club').value==='putter'?'Change putt range':'Spin: '+$('spin').options[$('spin').selectedIndex].textContent.replace(' spin',''));$('gridToggle').classList.toggle('primary',!!puttGrid&&puttGrid.visible);
const priorPar=Array.from(roundScores.keys()).reduce((a,hole)=>a+(terrain.c.pars[hole]||0),0);
const vector=shotWind();
const bearing=(Math.atan2(vector.windX,vector.windZ)-aim)*180/Math.PI;
drawNativeHeader({hole:i+1,par:terrain.c.pars[i],distance:currentHeader(),
 wind:windText(windValue),
 angle:vector.windX||vector.windZ?bearing:null,specials:setup.specialShots,
 players:players.map((ball,seat)=>{
  const id=roundPlayers[seat];
  return {id,seat,name:roster[id]??id,energy:energy[seat],stroke:seat===active?stroke:Math.max(1,ball.strokes),
   score:round[seat]-priorPar+(phase==='result' && ball.mode==='holed'?ball.strokes-terrain.c.pars[i]:0)};
 })});
const chosen=$('club'),clubArt=assetBindings['club:'+chosen.value];
drawNativeClubs({items:Array.from(chosen.options,option=>option.textContent),selected:chosen.selectedIndex,
 yard:chosen.value==='driver'&&driverLabel?driverLabelText:puttFeet?puttFeet+' ft':formatDistance(range),
 icon:clubArt?.file?url(clubArt.file):undefined});
const shotMode=$('shotMode');
shotMode.hidden=!['ready','meter','shape','moving'].includes(phase);
if(phase==='shape' && spin && shotMode.dataset.spinFeedback!==String(spin)){
 const tag=spin>0?'topspin':spin===-2?'superbackspin':'backspin';
 playLayoutEvent('mt_'+tag,tag,{Text:{text:spin>0?'Topspin':spin===-2?'Super Backspin':'Backspin',outline:2}});
 shotMode.dataset.spinFeedback=String(spin);
}else if(phase==='ready')delete shotMode.dataset.spinFeedback;
hudText(shotMode,specialArmed?specialShots[specialArmed][0]:phase==='moving'?'Fast-Forward':phase==='shape' && spin!==0?(spin===1?'Topspin':spin===-2?'Super backspin':'Backspin'):$('club').value==='putter'?(puttSetting(greenRange)?.label??'Long putt'):phase==='shape'?(loft>.1?'High trajectory':loft<-.1?'Low trajectory':'Shape shot'):Number($('spin').value)>0?'Topspin':Number($('spin').value)===-2?'Super backspin':Number($('spin').value)<0?'Backspin':'Standard shot');

const travel=$('shotTravel');
travel.hidden=!['moving','result'].includes(phase);
if(!travel.hidden){
 const travelled=Math.hypot(b.x-b.startX,b.z-b.startZ);
 const fraction=Math.min(1,travelled/Math.max(1,shotClub==='putter'?greenRange:estimatedRange(shotClub)));
 const carried=b.carry!=null && shotClub!=='putter';
 const putt=shotClub==='putter',imperial=setup.headerUnit==='yd';
 const unit=putt&&imperial?'ft':imperial?'yd':'m';
 const format=value=>formatGolfDistance(value,unit,putt?2:0);
 hudText(travel.firstElementChild,format(carried?b.carry:travelled));
 const extra=travel.querySelector('b');extra.hidden=!carried;
 if(carried)hudText(extra,' + '+format(Math.max(0,travelled-b.carry)));
 drawTravel({putt,carry:format(carried?b.carry:travelled),run:carried?'+ '+format(Math.max(0,travelled-b.carry)):'',
  fraction:carried?b.carry/Math.max(1,estimatedRange(shotClub)):fraction,
  runFraction:carried?Math.max(0,travelled-b.carry)/Math.max(1,estimatedRange(shotClub)):0,landed:carried});
}
const meterShift=['shape','swing'].includes(phase)?impactDeviation(shotClub,shotPower,surface(b.x,b.z),()=>((Math.imul(1664525,randomState)+1013904223)>>>0)/4294967296).angle:shotAccuracy?.angle??0;
const gaugeClub=$('club').value,reach=gaugeReach(gaugeClub,range,driverLabel,setup.headerUnit);
const origin=shotOrigin&&['moving','result'].includes(phase)?shotOrigin:b;
const gaugeAim=origin===shotOrigin?shotAim:aim;
if(!gaugeSample||gaugeSample.course!==terrain.c.id||gaugeSample.hole!==playingHole||gaugeSample.x!==origin.x||gaugeSample.z!==origin.z||gaugeSample.aim!==gaugeAim||gaugeSample.reach!==reach||gaugeSample.club!==gaugeClub){
 gaugeSample={course:terrain.c.id,hole:playingHole,club:gaugeClub,x:origin.x,z:origin.z,aim:gaugeAim,reach,addressLie:lieCode(surface(origin.x,origin.z)),bend:gaugeBend((x,z)=>ground(x,z,origin.y),origin.x,origin.z,gaugeAim,gaugeClub),green:greenBands(terrain,origin.x,origin.z,gaugeAim,reach,playingHole+1)};
}
updateGauge({reach,abbreviatedShape:bowserJrDrive(),capacity:sections?shapeSections(roundPlayers[active],1,ratingVersion):1,addressLie:gaugeSample.addressLie,bend:gaugeSample.bend,green:gaugeSample.green,displayUnit:setup.headerUnit,puttFeet,shift:meterShift,sections,landed:b.bounces>0 || phase==='result',power:Number($('power').value),locked:$('club').value==='putter'?puttFraction(shotPower,greenRange):shotPower,phase,shape,risk,sweep:phase==='shape'?shapingFraction(performance.now()-meterStart,shotPower,bowserJrDrive()):1,putt:$('club').value==='putter',range,driverYards:$('club').value==='driver'?driverLabel:null,distance:Math.hypot(cup.x-origin.x,cup.z-origin.z),lie:lieFor(surface(b.x,b.z)).name,stroke,score:(phase==='result' && b.mode==='holed'?b.strokes-terrain.c.pars[i]:0)+round[active]-priorPar,name:activeName});
if(activePortraitKey!==activeId){activePortraitKey=activeId;$('activePortrait').hidden=true;bindPortrait(activeId,$('activePortrait'),nativeManifest,url,()=>activePortraitKey===activeId,assetBindings).catch(console.warn);}
}
function prepareSwingFit(a){
 const initial=stanceLocal?.clone()||new T.Vector3();
 impactTime=1.15;shotTelemetry=null;swingBlend=null;
 swingFit={action:a,steps:fitSwing(a),initial,stance:stanceLocal,rotation:clubBinding.contactRotation,done:false};
}
function contactSound(lie,club){
 if(lie===19)return 'sand';
 if(lie>=14 && lie<=16)return 'heavyrough';
 if(lie>=11 && lie<=13)return 'rough';
 if(club==='putter')return 'putt';
 if(club==='driver')return 'driver';
 return club.startsWith('wood')?'wood':'iron';
}
let forecast=null;
// The arrow in the 366 yd Bonny recording points about 13 degrees left
// of straight back on the address camera. Anchor it to the tee-to-pin axis,
// independent of subsequent aim changes. World units per metre remain provisional.
function shotWind(){
 const value=$('wind').value;
 if(value==='breeze2'){
  const {mph,bearing}=windPresets.breeze2,angle=bearing*Math.PI/180;
  return {windX:mph*.44704*Math.sin(angle),windZ:mph*.44704*Math.cos(angle)};
 }
 if(value!=='head4')return {windX:Number(value),windZ:0};
 const tee=terrain.c.tee[playingHole*5+(production?setup.tee:0)].position;
 const dx=cup.x-tee[0],dz=cup.z-tee[2],span=Math.hypot(dx,dz)||1;
 const speed=4*.44704,angle=13*Math.PI/180;
 return {windX:speed*(-Math.cos(angle)*dx+Math.sin(angle)*dz)/span,
  windZ:speed*(-Math.cos(angle)*dz-Math.sin(angle)*dx)/span};
}
function recordedWind(){
 const value=$('wind').value;
 return Object.hasOwn(windPresets,value)?{preset:value,...shotWind()}:Number(value);
}
function impactDeviation(club,power,code,draw){
 const value=shotDeviation(power,code,club,draw);
 if(ratedShot)value.angle*=controlScale(roundPlayers[active],ratingVersion);
 return value;
}
function prepareForecast(){
 const ball=players[active],code=surface(ball.x,ball.z);
 prepareContact(contactSound(code,shotClub));
 const next=(Math.imul(1664525,randomState)+1013904223)>>>0;
 const deviation=impactDeviation(shotClub,shotPower,code,()=>next/4294967296);
 forecast=launch(ball,shotClub,shotPower,shotAim+deviation.angle,{puttRange:shotPuttRange,shortGreenPutt,spin,curve:shape,loft,driverScale:ratedShot?driverRangeRatio(roundPlayers[active],ratingVersion):1,sections:activeSections(),shocked:thunderPower(players[active],shotClub,shotPower,specialAreas,active),specialEffect:specialShots[specialArmed]?.[1],...shotWind()});
 landingPlan=null;
}
function advanceForecast(){
 if(!forecast)return;
 const deadline=performance.now()+.9;
 do{
  step(forecast,ground,cup,1/120,surface);
  if(forecast.mode!=='air'||forecast.bounces||forecast.time>=8.33){
   landingPlan={point:new T.Vector3(forecast.x,forecast.y,forecast.z),time:forecast.time};forecast=null;return;
  }
 }while(performance.now()<deadline);
}
function bowserJrDrive(){
 return roundPlayers[active]==='koopa_jr' && shotClub==='driver' && shotPower>=.95;
}
function driveSwingSeconds(){
 if(shotClub!=='driver')return null;
 if(bowserJrDrive())return .45;
 return roundPlayers[active]==='mario'?.85:null;
}
// Every displacement uses the same fixed step as the active shot. The opponent
// keeps its stroke count and can take its next turn only after both balls settle.
function specialContact(ball,previousBounces){
 const kind=ball.specialEffect;
 if((ball.specialLanded && kind!=='skipper') || !kind || ball.mode==='penalty')return;
 const landed=ball.bounces>previousBounces || (!ball.specialLanded && ball.mode==='roll');
 if(landed)ball.specialLanded=true;
 if(landed && ['smoke','bomb','lightning'].includes(kind)){
   if(kind==='smoke')shotCue('smoke');
   const points=kind==='bomb'?bombletsAt(ball,shotAim,ground):[];
   const visual=makeSpecialField(kind,ball,points,{...avatar.userData.fieldAssets,smoke:specialSmoke},ground,performance.now());
   const area={kind,seat:active,x:ball.x,y:ball.y,z:ball.z,points,...visual};
   holeObjects.add(area.group);specialAreas.push(area);
   const seat=1-active,other=players[seat];
   if(kind==='bomb' && other?.strokes && other.mode==='rest' && !displaced){
     const point=touchBomblet(other,points);
     if(point){
       const moving=launch(other,'wedge',.2,shotAim);
       moving.nextEffect=other.nextEffect;bombImpulse(moving,point,shotAim);
       displaced={seat,origin:{...other},acc:0};players[seat]=moving;ball.partnerHit=true;
     }
   }
 }
 if(kind==='ice' && landed){
   shotCue('ice');
   // Conform the frozen surface to the current native support layer.
   const geo=new T.PlaneGeometry(24,24,30,30);geo.rotateX(-Math.PI/2);
   const vertices=geo.attributes.position;
   for(let i=0;i<vertices.count;i++){
     const x=ball.x+vertices.getX(i),z=ball.z+vertices.getZ(i),y=ground(x,z,ball.y);
     vertices.setXYZ(i,x,Number.isFinite(y)?y+.035:ball.y-100,z);
   }
   const material=new T.ShaderMaterial({
     transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
     uniforms:{spark:{value:frostSpark}},
     vertexShader:'varying vec2 uvIce;void main(){uvIce=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`varying vec2 uvIce;uniform sampler2D spark;
      void main(){float edge=1.-smoothstep(.40,.5,distance(uvIce,vec2(.5)));if(edge<=0.)discard;
       float gleam=texture2D(spark,fract(uvIce*9.)).a;
       gl_FragColor=vec4(mix(vec3(.53,.81,.95),vec3(.96,.99,1.),gleam),edge*(.42+.39*gleam));}`
   });
   const group=new T.Mesh(geo,material);holeObjects.add(group);
   specialAreas.push({kind,seat:active,x:ball.x,z:ball.z,group,material});
 }
 const other=players[1-active];
 if(displaced||!other)return;
 const moving=motion.deflectPartner(ball,other,landed,shotAim);
 if(!moving)return;
 displaced={seat:1-active,origin:{...other,nextEffect:moving.nextEffect},acc:0};players[1-active]=moving;ball.partnerHit=true;
}
const fruitCup={x:Infinity,z:Infinity};
let fruitFlight=[],useFruitSpread=true;
function clearFruitFlight(){
 for(const {visual} of fruitFlight){visual.flying=false;visual.prop.visible=false;}
 fruitFlight=[];
}
function startFruitFlight(main){
 const visuals=avatar.userData.specialProps;
 const centres=visuals.map(({prop})=>prop.getObjectByName('i_FR_fruits').getWorldPosition(new T.Vector3()));
 const bodies=releaseFruit(main,centres,shotAim);
 fruitFlight=bodies.map((body,index)=>{
  const visual=visuals[index];
  visual.flying=true;visual.prop.visible=true;
  const origin=visual.prop.position.clone().sub(centres[index]);
  return {body,origin,visual,impact:null};
 });
}
function stepFruitFlight(dt,main){
 for(const fruit of fruitFlight){
  const {body,visual}=fruit;
  if(body.spent)continue;
  step(body,ground,fruitCup,dt,surface);
  const water=waterPenalty(body,waterHeight(body.x,body.z),ground(body.x,body.z));
  if(!body.bounces && body.mode==='air' && !water)continue;
  body.spent=true;visual.prop.visible=false;
  const other=players[1-active];
  const struck=!water && body.mode!=='penalty' && !displaced && other && motion.deflectPartner(body,other,true,shotAim);
  if(struck){
   displaced={seat:1-active,origin:{...other},acc:0};players[1-active]=struck;main.partnerHit=true;
  }
  fruit.impact={x:body.x,y:body.y,z:body.z,time:body.time,water:!!water,hit:!!struck};
 }
}
function drawFruitFlight(){
 for(const {body,visual,origin} of fruitFlight){
  if(!body.spent)visual.prop.position.set(body.x,body.y,body.z).add(origin);
 }
}
function movePartner(dt){
 if(!displaced)return;
 const {seat,origin}=displaced,b=players[seat];
 const floor=(x,z)=>ground(x,z,b.y);
 displaced.acc+=dt;
 while(displaced.acc>=1/240 && (b.mode==='air'||b.mode==='roll')){
   step(b,floor,{x:Infinity,z:Infinity},1/240,surface);displaced.acc-=1/240;
   if(waterPenalty(b,waterHeight(b.x,b.z),floor(b.x,b.z)))b.mode='penalty';
 }
 if(b.mode==='air'||b.mode==='roll')return;
 if(b.mode==='penalty')players[seat]=origin;
 displaced=null;
}
function advanceBombContacts(ball){
 for(const area of specialAreas){
   if(area.kind!=='bomb' || area.seat===active)continue;
   const point=touchBomblet(ball,area.points);
   if(point)bombImpulse(ball,point,shotAim);
 }
}
function smokeCovers(ball){
 return specialAreas.some(a=>a.kind==='smoke' && inField(ball,a,10));
}
function clearOpponentAreas(){
 specialAreas=specialAreas.filter(area=>{
   if(area.seat===active)return true;
   if(area.dispose)area.dispose();
   else{holeObjects.remove(area.group);area.group.geometry?.dispose();area.material.dispose();}
   return false;
 });
}
function activeSections(){
 return sections?.some(pair=>pair[0]||pair[1])?sections:null;
}
function readySpecial(){
 if(phase!=='ready' || loadBusy || !avatar || !setup.specialShots || energy[active]!==100 || $('club').value==='putter')return;
 if(specialArmed){stopSpecialVoice();specialArmed=null;specialGroundY=null;holdAddress();}
 else{
   const id=roundPlayers[active];if(!specialShots[id])return;
   for(const {animator,prop} of avatar.userData.specialProps??[]){animator.stopAllAction();animator.clipAction(prop.userData.clip).reset().play();}
   specialGroundY=avatar.position.y;specialArmed=id;playClip('spshot_before',false);
   shotCue('special');specialVoice(id,'before');
 }
 updateHUD();
}
$('shotCharge').onclick=readySpecial;
let roomEpoch=null, roomPlayback=null, roomObservation=null, awaitingCommand=null;
function roomOwnsInput(){
 const m=online.state;
 return !online.id || !!(online.connected && m?.online.every(Boolean) && m.round?.phase==='ready' && !m.pending && m.round.active===m.seat && m.round.sequence===turnSequence && roomEpoch===m.epoch);
}
function updateRoom(){
 const m=online.state,r=m?.round;
 if(!online.id||!r||!players.length||loadBusy||!clubBinding)return;
 if(phase==='ready'&&(roomEpoch!==m.epoch || turnSequence!==r.sequence)&&!roomPlayback){
  for(const [i,p] of r.players.entries())Object.assign(players[i],p.ball,{mode:p.ball.holed?'holed':'rest',strokes:p.strokes});
  active=r.active;randomState=r.seed;turnSequence=r.sequence;roomEpoch=m.epoch;roomObservation=null;awaitingCommand=null;
  if(r.phase==='complete'){roundScores.set(playingHole,r.players.map(p=>p.strokes));round=r.players.map(p=>p.strokes);phase='complete';shell.result({hole:1,final:true});return;}
  address();return;
 }
 if(m.pending?.sequence===turnSequence && !roomPlayback){
  if(phase==='awaitingRoom'&&awaitingCommand){roomPlayback=m.pending;awaitingCommand=null;beginSwing();}
  else if(phase==='ready'){roomPlayback=m.pending;playback=[{...m.pending,wind:'0'}];playbackIndex=0;replayReadyAt=null;}
 }
 if(phase==='result'&&r.sequence===turnSequence){roomObservation=null;roomPlayback=null;}
}
online.addEventListener('change',()=>{
 if(online.connected&&roomObservation&&online.state?.pending?.sequence===roomObservation.sequence)sendRoom('settled',roomObservation);
});
online.addEventListener('rejected',()=>{if(phase==='awaitingRoom'){awaitingCommand=null;address();}});
function beginSwing(){

 const command=shotCommand(boundaryState,{puttRange:shotPuttRange,rated:ratedShot,club:shotClub,aim:shotAim,power:shotPower,spin,shape,loft,sections:activeSections(),special:specialArmed});
 if(!acceptsShot(boundaryState,command,active,CLUBS))throw Error('Invalid shot command');
 if(online.id&&!roomPlayback){
  if(!roomOwnsInput()||!sendRoom('shot',{command})){address();return;}
  awaitingCommand=command;phase='awaitingRoom';return;
 }
 lastCommand=command;turnSequence++;prepareForecast();
 useFruitSpread=!playback || !specialArmed || specialArmed!=='hanachan' || !!queuedFruitSpread;
 recorded.push({...(shortGreenPutt?{assetVersion}:{}),...(command.puttRange?{puttRange:command.puttRange}:{}),...(specialArmed==='hanachan' && useFruitSpread?{fruitSpread:true}:{}),...(ratedShot?{rated:true,ratingVersion}:{}),club:shotClub,power:shotPower,aim:shotAim,spin,shape,loft,wind:$('wind').value,...(command.sections?{sections:command.sections}:{}),...(specialArmed?{special:specialArmed}:{})});
 $('replay').disabled=false;
 if(avatar)positionAvatar();
 $('club').disabled=true;phase='swing';swingStart=performance.now();$('shot').disabled=true;
 if(specialArmed){
   energy[active]=0;const clip=playClip('spshot_swing_all',false);specialVoice(specialArmed,'swing');
   swingFit=null;swingBlend=null;shotTelemetry=null;
   // The Bowser Jr. special driver's face crosses the native ball locator at frame 194.
   impactTime=specialArmed==='koopa_jr'?194/60:specialArmed==='soba'?195/60:clip.getClip().duration*.81;
   avatarOrigin=avatar.position.clone();return;
 }
 const a=playClip(familyFor(shotClub)+'_swing_all',false);
 if(!a||!clubBinding){swingFit=null;impactTime=1.15;shotTelemetry=null;if(avatar)avatarOrigin=avatar.position.clone();return;}
 if(swingFit?.action!==a)prepareSwingFit(a);
 a.time=1/60;
 const seconds=driveSwingSeconds();
 a.timeScale=seconds?(swingFit.done?(impactTime-a.time)/seconds:1.5):1;
 a.paused=false;
}
function advanceSwingFit(budget=3){
 const fit=swingFit;
 if(!fit || (fit.done && phase!=='swing'))return;
 const liveTime=action.time,liveRotation=clubBinding.contactRotation,end=performance.now()+budget;
 stanceLocal=fit.stance;clubBinding.contactRotation=fit.rotation;
 fittingImpact=true;
 while(!fit.done){
  fit.done=fit.steps.next().done;
  if(performance.now()>=end)break;
 }
 fittingImpact=false;
 fit.stance=stanceLocal;fit.rotation=clubBinding.contactRotation;
 if(fit.done && phase==='swing'){
  swingFit=null;
  swingBlend={initial:fit.initial,start:Math.min(liveTime,.55*impactTime)};
 }else{
  stanceLocal=fit.initial;clubBinding.contactRotation=liveRotation;
 }
 // Present only the live pose while the solver samples the same clip privately.
 action.time=phase!=='swing'?liveTime:Math.min(liveTime,fit.done?impactTime:.42);
 mixer.update(0);positionAvatar();updateClub();
}
function* fitSwing(a){
 clubBinding.puttPosture=null;
 const ball=players[active],forward=new T.Vector3(Math.sin(shotAim),0,Math.cos(shotAim)),target=contactTarget(ball,shotAim);let best=Infinity,bestGap=null,bestFace=null,prev=null;
 const sample=t=>{a.time=t;mixer.update(0);positionAvatar();updateClub();return clubBinding.model.localToWorld(clubBinding.face.clone());};const limit=Math.min(a.getClip().duration,2.5);
 const reach=Math.max(.45,Math.min(.85,clubBinding.face.distanceTo(clubBinding.gripEnd)*.78));
 const scorePose=(t,interval)=>{
  const face=sample(t),delta=target.clone().sub(face);
  const velocity=prev?face.clone().sub(prev).multiplyScalar(1/interval):new T.Vector3();
  prev=face.clone();
  const horizontal=Math.hypot(delta.x,delta.z);
  const support=ground(avatar.position.x+delta.x,avatar.position.z+delta.z);
  const oldSupport=ground(avatar.position.x,avatar.position.z);
  const heightChange=Number.isFinite(support-oldSupport)?support-oldSupport:0;
  // Feet stay supported. Only horizontal correction is available for alignment.
  const miss=horizontal<=reach?Math.abs(delta.y-heightChange)+.008*horizontal:delta.length();
  // Favour the native contact interval where both authored grip markers can
  // occupy the physical handle. A released off-hand contributes no constraint.
  const gripMiss=clubBinding.rightGrip?Math.max(0,clubBinding.lastGripError-.025):0;
  const score=miss+gripMiss+(velocity.dot(forward)<0?.65:0)+(velocity.length()<(shotClub==='putter'?.25:2)?.35:0);
  if(t>.43 && score<best){best=score;impactTime=t;bestGap=delta.length();bestFace=face.clone();}
 };
 for(let t=.25;t<=limit;t+=1/30){scorePose(t,1/30);yield;}
 const coarseImpact=impactTime;prev=null;for(let t=Math.max(.25,coarseImpact-.05);t<=Math.min(limit,coarseImpact+.05);t+=1/120){scorePose(t,1/120);yield;}
 let correctedGap=bestGap,correction=0;
 if(bestFace){
  // Check the actual grounded pose after translating the stance on this lie.
  // A change in support or slope can move the club vertically as well.
  const initial=stanceLocal?.clone()||new T.Vector3(),up=new T.Vector3(0,1,0);
  sample(impactTime);const coarseGrip=clubBinding.lastGripError;
  let bestStance=initial,selected=impactTime;
  for(let i=-10;i<=10;i++){
   yield;
   const t=impactTime+i/400;
   if(t<=0 || t>=limit)continue;
   stanceLocal=initial;
   const offset=target.clone().sub(sample(t));offset.y=0;
   if(offset.length()>reach)continue;
   stanceLocal=initial.clone().add(offset.clone().applyAxisAngle(up,-aim));
   const gap=sample(t).distanceTo(target);
   if(gap<correctedGap && (!clubBinding.rightGrip || clubBinding.lastGripError<=Math.max(.025,coarseGrip))){
    correctedGap=gap;correction=offset.length();bestStance=stanceLocal;selected=t;
   }
  }
  impactTime=selected;stanceLocal=bestStance;
  sample(impactTime);
  if(correctedGap>.012){
   const oldGrip=clubBinding.lastGripError;
   clubBinding.contactRotation=contactRotation(clubBinding,target,shotClub==='putter'?.25:.32);
   const delta=target.clone().sub(sample(impactTime));delta.y=0;
   const adjusted=bestStance.clone().add(delta.applyAxisAngle(up,-aim));
   stanceLocal=adjusted;
   const miss=sample(impactTime).distanceTo(target);
   if(miss<correctedGap && clubBinding.lastGripError<=Math.max(.025,oldGrip+.001) && adjusted.distanceTo(initial)<=reach){
    correctedGap=miss;correction=adjusted.distanceTo(initial);
   }else{clubBinding.contactRotation=null;stanceLocal=bestStance;sample(impactTime);}
  }
  if(clubBinding.puttSpine && correctedGap>.035 && !specialArmed){
   // The failing putts have an elevated face after the grounded stance fit.
   // Moving the whole club independently of the hands would change the grasp.
   const bind=clubBinding,baseStance=stanceLocal.clone(),face=sample(impactTime);
   const hinge=bind.puttSpine.getWorldPosition(new T.Vector3()),lever=face.clone().sub(hinge);
   const horizontal=Math.hypot(lever.x,lever.z);
   if(horizontal>.02){
    const axis=new T.Vector3(lever.z,0,-lever.x).normalize();
    let angle=0,chosen=null,chosenStance=baseStance;
    for(let k=0;k<5;k++){
     yield;
     const point=sample(impactTime);
     const limit=['koopa_jr','udon'].includes(roundPlayers[active])?.20:.32;
     angle=T.MathUtils.clamp(angle+(point.y-target.y)/horizontal,-limit,limit);
     bind.puttPosture={axis,angle};
     const delta=target.clone().sub(sample(impactTime));delta.y=0;
     stanceLocal=stanceLocal.clone().add(delta.applyAxisAngle(up,-shotAim));
     const miss=sample(impactTime).distanceTo(target);
     if(miss<correctedGap && stanceLocal.distanceTo(initial)<=reach){
      correctedGap=miss;chosen=bind.puttPosture;chosenStance=stanceLocal.clone();
     }
    }
    bind.puttPosture=chosen;stanceLocal=chosenStance;sample(impactTime);
   }
  }
 }
 const seconds=driveSwingSeconds();
 if(seconds)a.timeScale=(impactTime-1/60)/seconds;
 shotTelemetry={impactTime,estimatedFaceMiss:correctedGap,beforeStanceCorrection:bestGap,horizontalCorrection:correction,provisional:true,footSupport:avatar.userData.support,headProxyError:clubBinding.lastHeadError};
}
let spinLock=null,queuedFruitSpread=null;
function lockButton(back=false){
 if(!roomOwnsInput())return;
 if(planning){setPlanning(false);view(true);return;}
 if(phase==='shape'){
  if(spinLock && spinLock.back===back && performance.now()-meterStart<=270){
   spin=back?-2:1;$('spin').value=String(spin);spinLock=null;shotCue(back?'backspin':'topspin');
  }
  return;
 }
 if(phase==='meter' && !loadBusy){
  spinLock={back};
  if(back && shotClub!=='putter')$('spin').value='-1';
 }else if(back)return;
 shoot();
}
function shoot(){if(!clubBinding)return;if(loadBusy||!players.length||!$('panel').hidden)return;if(phase==='ready'){if(planning){setPlanning(false);view(true);return;}ratedShot=!queuedReplay || !!queuedReplay.rated;ratingVersion=queuedReplay?queuedReplay.ratingVersion??1:currentRatings;spinLock=null;captureBoundary();eventSound('gauge');phase='meter';$('club').disabled=true;shotClub=$('club').value;shotPuttRange=shotClub==='putter'?(queuedReplay?queuedReplay.puttRange??null:greenRange):null;
 const puttVersion=online.id?boundaryState.assetVersion:queuedReplay?queuedReplay.assetVersion:assetVersion;
 shortGreenPutt=shotPuttRange===10 && puttVersion===assetVersion && lieCode(surface(players[active].x,players[active].z))===1 && !['rainy','snow'].includes(loadedConfig?.courseConditions);
 shotAim=aim;if(!specialArmed && action?.paused && clubBinding)prepareSwingFit(action);meterStart=performance.now();$('shot').textContent='Lock power';}else if(phase==='meter'){const fraction=Number($('power').value);shotPower=Math.max(.02,shotClub==='putter'?puttPower(fraction,greenRange):fraction);shotAim=aim;shape=loft=0;spin=Number($('spin').value);
 sections=shotClub==='putter'||specialArmed?null:Array.from({length:shapeSections(roundPlayers[active],shotPower,ratingVersion)},()=>[0,0]);
 if(queuedReplay){sections=queuedReplay.sections?.map(v=>[...v])??null;shotPower=queuedReplay.power;shape=queuedReplay.shape;loft=queuedReplay.loft??0;spin=queuedReplay.spin;queuedReplay=null;}$('spin').disabled=true;$('wind').disabled=true;phase='shape';meterStart=performance.now();$('shot').textContent='Shaping…';$('shot').disabled=true;if($('club').value==='putter')beginSwing();}}
$('club').onchange=async()=>{if(phase==='ready'&&!loadBusy){specialArmed=null;specialGroundY=null;eventSound('clubchange');loadBusy=true;$('club').disabled=true;$('shot').disabled=true;stanceLocal=null;holdAddress();positionAvatar();try{await loadClub();}finally{loadBusy=false;$('club').disabled=phase!=='ready';$('shot').disabled=phase!=='ready'||!clubBinding;}refreshPuttGrid();view(false);}};
$('shot').onclick=()=>lockButton();$('left').onclick=()=>{if(phase==='ready'&&!loadBusy)aim-=.035;else if(phase==='shape')steerShot(-1,0);view(false);};$('right').onclick=()=>{if(phase==='ready'&&!loadBusy)aim+=.035;else if(phase==='shape')steerShot(1,0);view(false);};$('next').onclick=()=>{const i=playingHole;if(i<17){$('scenes').value=roundCourse;$('hole').value=i+1;load();}};addEventListener('keydown',e=>{if(production && shell.state!=='play')return;if(e.key==='Escape'){toggleMenu();return;}if(!roomOwnsInput())return;if(e.target.matches('select,input')&&!['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;if(!$('panel').hidden)return;if(phase==='shape' && sections && e.code.startsWith('Arrow')){e.preventDefault();shapeKeyboard.add(e.code);steerShot(e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0,e.code==='ArrowUp'?1:e.code==='ArrowDown'?-1:0);return;}
if(e.code==='KeyL' && !e.repeat){readySpecial();return;}
if(e.code==='KeyR' && !e.repeat)togglePlan();
if(e.code==='KeyF' && !e.repeat)togglePlan('finder');
if(planning && ['ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();(planning==='finder'?tiltFinder:zoomPlan)(e.code==='ArrowUp'?1:-1);return;}
if(e.code==='KeyQ')cycleClub(-1);if(e.code==='KeyE')cycleClub(1);if(e.code==='KeyX')cycleSpin();if(e.code==='KeyV')$('gridToggle').click();if(['Space','KeyB'].includes(e.code)){e.preventDefault();if(e.code==='Space')keyForward=true;if(!e.repeat)lockButton(e.code==='KeyB');}if(e.key==='ArrowLeft'){e.preventDefault();$('left').click();}if(e.key==='ArrowRight'){e.preventDefault();$('right').click();}});
function scoreName(delta){return delta<-2?'Albatross':delta===-2?'Eagle':delta===-1?'Birdie':delta===0?'Par':delta===1?'Bogey':delta===2?'Double bogey':'+'+delta;}
function refreshScorecard(){const el=$('scoretable');el.replaceChildren();if(!terrain)return;const table=document.createElement('table');const add=(arr,header=false)=>{const row=table.insertRow();for(const value of arr){const c=document.createElement(header?'th':'td');c.textContent=value;row.append(c);}};add(['Hole','Par',...roundPlayers.map((_,i)=>'P'+(i+1))],true);for(let i=0;i<18;i++){const result=roundScores.get(i);add([i+1,terrain.c.pars[i],...roundPlayers.map((_,seat)=>result?.[seat]??'–')]);}add(['Total','',...round]);el.append(table);
 if(roundMode==='match'){
 const match=matchStanding(roundScores,playingHole);
 const line=document.createElement('strong');
 line.textContent=match.label;
 el.prepend(line);
 }}
function toggleMenu(){
 if(!players.length)return;
 if($('panel').hidden){
  pausedAt=performance.now();refreshScorecard();$('panel').hidden=false;
  if(production)shell.pause(active);else $('resume').focus();
 }else{
  if(pausedAt!==null){
   const elapsed=performance.now()-pausedAt;
   meterStart+=elapsed;swingStart+=elapsed;flightStart+=elapsed;advanceAt+=elapsed;cupEnteredAt+=elapsed;
   pausedAt=null;
  }
  $('panel').hidden=true;if(production){waitingForRelease=true;shell.play();}
 }
}

setupClubList();for(const button of $('clubList').children){button.dataset.range=formatDistance(clubRange[button.dataset.club]||0);const img=new Image();img.alt='';img.hidden=true;button.prepend(img);bindClubIcon(button.dataset.club,img,url,assetBindings);}$('planToggle').onclick=()=>togglePlan();$('finderToggle').onclick=()=>togglePlan('finder');$('gridToggle').onclick=()=>{if(phase!=='ready'||loadBusy)return;if($('club').value==='putter')puttGridHidden=!puttGridHidden;else gridManual=!gridManual;refreshPuttGrid();};$('spinToggle').onclick=()=>cycleSpin();$('menu').onclick=toggleMenu;$('resume').onclick=toggleMenu;$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(console.warn);};
function cycleClub(d){if(phase!=='ready'||loadBusy)return;const e=$('club');e.selectedIndex=(e.selectedIndex+d+e.options.length)%e.options.length;e.dispatchEvent(new Event('change'));}
function cycleSpin(){if(phase!=='ready'||loadBusy)return;
 if($('club').value==='putter'){greenRange=nextPuttRange(greenRange);puttGridHidden=false;refreshPuttGrid();updateHUD();view(false);return;}
 const e=$('spin');e.selectedIndex=(e.selectedIndex+1)%e.options.length;}
const pollPad=controllerInput();
function steerShot(x,y){
 if(phase!=='shape'||!sections)return false;
 const elapsed=performance.now()-meterStart,abbreviated=bowserJrDrive();
 if((!abbreviated && elapsed<shapeHoldMs) || elapsed>=shapingDuration(shotPower,abbreviated))return false;
 const position=shotPower*shapingFraction(elapsed,shotPower,abbreviated);
 const capacity=shapeSections(roundPlayers[active],1,ratingVersion);
 const pair=sections[Math.min(sections.length-1,Math.floor(position*capacity))];
 if(!pair[0] && !pair[1] && (x||y))shotCue('shape',.32);
 if(Math.abs(x)>Math.abs(pair[0]))pair[0]=T.MathUtils.clamp(x,-1,1);
 if(Math.abs(y)>Math.abs(pair[1]))pair[1]=T.MathUtils.clamp(y,-1,1);
 return true;
}
function pollGamepad(now){fastForwardHeld=false;if(online.id&&!roomOwnsInput()){pollPad(0,false,now,null);return;}pollPad(online.id?0:players.length?active:0,!$('panel').hidden,now,{
 special:readySpecial,steer:steerShot,held:down=>{fastForwardHeld=down;},plan:togglePlan,finder:()=>togglePlan('finder'),back:()=>lockButton(true),menu:toggleMenu, shot:()=>phase==='complete'?$('next').click():lockButton(), club:cycleClub, spin:cycleSpin,
 loft:value=>{if(planning)(planning==='finder'?tiltFinder:zoomPlan)(value);else if(phase==='shape')loft=T.MathUtils.clamp(loft+value*.2,-1,1);},grid:()=>$('gridToggle').click(), aim:direction=>$(direction<0?'left':'right').click()
});}
let fastForwardHeld=false,fastForwardArmed=false,keyForward=false;
addEventListener('keyup',e=>{shapeKeyboard.delete(e.code);if(e.code==='Space')keyForward=false;});
addEventListener('blur',()=>{shapeKeyboard.clear();keyForward=false;fastForwardHeld=false;});
function tick(){const now=performance.now();let dt=Math.min(.1,(now-last)/1000);last=now;frameDelta=dt;
 if(production && shell.state!=='play'){
  waitingForRelease=true;
  pollPad(players.length?active:0,false,now,null);
  if(shell.state==='intro')flyover(now);
  return;
 }
 if(production && waitingForRelease){
  pollPad(active,false,now,null);
  waitingForRelease=Array.from(navigator.getGamepads()||[]).some(p=>p?.buttons.some(b=>b.pressed));
 }else pollGamepad(now);
 if(pausedAt!==null)return;
 if(online.id)updateRoom();
 advanceNpcPoses(world,dt);
 if(phase==='moving'){
  if(!fastForwardHeld && !keyForward)fastForwardArmed=true;
  if(fastForwardArmed && (fastForwardHeld || keyForward)){
   flightStart-=dt*1000;dt*=2;frameDelta=dt;
  }
 }else fastForwardArmed=false;
 if(!fruitFlight.length || phase!=='moving')movePartner(dt);
 if(mixer){mixer.update(dt);applyEyeMotion(avatar,action);}
 if(specialArmed && action?.getClip().name==='spshot_before' && action.time>=action.getClip().duration)playClip('spshot_before_loop',true);
 if(phase==='shape' && shapeKeyboard.size)steerShot(Number(shapeKeyboard.has('ArrowRight'))-Number(shapeKeyboard.has('ArrowLeft')),Number(shapeKeyboard.has('ArrowUp'))-Number(shapeKeyboard.has('ArrowDown')));
 if(!players.length){sky.position.copy(camera.position);return;}if(playback && phase==='ready' && !loadBusy && clubBinding){
 const cmd=playback[playbackIndex];
 if(!cmd)playback=null;
 else if($('club').value!==cmd.club){$('club').value=cmd.club;$('club').dispatchEvent(new Event('change'));}
 else{
  if(cmd.special && !specialArmed){readySpecial();if(specialArmed!==cmd.special)throw Error('Special replay does not match the ready golfer or energy');}
  aim=cmd.aim;if(cmd.club==='putter' && puttSetting(cmd.puttRange))greenRange=cmd.puttRange;$('spin').value=String(cmd.spin);$('wind').value=cmd.wind;
  replayReadyAt??=now;
  if(now-replayReadyAt>=850){queuedReplay=cmd;queuedFruitSpread=!!cmd.fruitSpread;playbackIndex++;shoot();}
 }
}
if(queuedReplay && phase==='meter'){
 const fraction=shotClub==='putter'?puttFraction(queuedReplay.power,greenRange):queuedReplay.power;
 if(now-meterStart>=fraction*shapeScaleMs){$('power').value=fraction;shoot();}
}
if(phase==='shape'||phase==='meter')advanceSwingFit();
if(phase==='swing' || phase==='moving')advanceForecast();
if(phase==='shape'&&now-meterStart>=shapingDuration(shotPower,bowserJrDrive()))beginSwing();if(phase==='swing'){advanceSwingFit();updateClub();}if(phase==='swing'&&!swingFit&&(action?action.time>=Math.min(impactTime,action.getClip().duration):now-swingStart>=impactTime*1000)){const before=players[active];shotOrigin=new T.Vector3(before.x,before.y,before.z);flightStart=now;minGroundClearance=Infinity;flightHeading.set(Math.sin(shotAim),0,Math.cos(shotAim));trailPoints=[{p:shotOrigin.clone(),t:0}];shotSamples=[];nextSample=0;shotAccuracy=impactDeviation(shotClub,shotPower,surface(before.x,before.z),seededDraw);if(action){action.time=Math.min(impactTime,action.getClip().duration);mixer.update(0);positionAvatar();updateClub();avatarOrigin=avatar.position.clone();}if(clubBinding&&shotTelemetry){const f=new T.Vector3(Math.sin(shotAim),0,Math.cos(shotAim));shotTelemetry.actualLaunchFaceMiss=clubBinding.model.localToWorld(clubBinding.face.clone()).distanceTo(contactTarget(before,shotAim));shotTelemetry.contactWithinTolerance=shotTelemetry.actualLaunchFaceMiss<=.035;shotTelemetry.contactTargetRadius=ballRadius;shotTelemetry.contactTolerance=.035;shotTelemetry.headProxyError=clubBinding.lastHeadError;shotTelemetry.handShaftError=clubBinding.lastGripError;shotTelemetry.footSupport=avatar?.userData.support||null;shotTelemetry.hiddenVariants=avatar?.userData.hiddenVariants||[];}players[active]=launch(before,shotClub,shotPower,shotAim+shotAccuracy.angle,{puttRange:shotPuttRange,shortGreenPutt,spin,curve:shape,loft,driverScale:ratedShot?driverRangeRatio(roundPlayers[active],ratingVersion):1,sections:activeSections(),shocked:thunderPower(players[active],shotClub,shotPower,specialAreas,active),specialEffect:specialShots[specialArmed]?.[1],...shotWind()});if(specialArmed==='hanachan' && useFruitSpread)startFruitFlight(players[active]);players[active].strokes++;shotSamples.push({t:0,x:before.x,y:before.y,z:before.z,mode:players[active].mode,surface:surface(before.x,before.z),speed:Math.hypot(players[active].vx,players[active].vy,players[active].vz)});lastBounce=0;
if(production)shotHaptics(active);
const startLie=surface(shotOrigin.x,shotOrigin.z);
eventSound(contactSound(startLie,shotClub));
if(startLie===19 && sandEffect){
 terrain.divot.value.set(shotOrigin.x,shotOrigin.z,Math.sin(shotAim),Math.cos(shotAim));
 sandEffect.userData.emit(shotOrigin,now);
}
else if(shotClub!=='putter')impactBurst.userData.emit(shotOrigin,0xffdd60,.34,now,shotPower);
if(production && shotClub!=='putter' && shotPower>.8 && Math.abs(shotAccuracy?.angle??1)<.006){void shotCallout('nice');shotCue('nice');}
phase='moving';acc=0;}if(phase==='meter'){$('power').value=1-Math.abs(((now-meterStart)/shapeScaleMs)%2-1);}if(phase==='moving'){acc+=dt;const b=players[active];if(b.y-ground(b.x,b.z)<12)updateGroundPatch(b.x,b.z);while(acc>=1/240 && (['air','roll'].includes(b.mode)||fruitFlight.some(f=>!f.body.spent))){
 if(fruitFlight.length){movePartner(1/240);stepFruitFlight(1/240,b);}
 if(!['air','roll'].includes(b.mode)){acc-=1/240;continue;}
 const priorBounce=b.bounces;step(b,ground,cup,1/240,surface);if(b.specialEffect)specialContact(b,priorBounce);if(specialAreas.length)advanceBombContacts(b);if((b.mode==='air' || b.mode==='roll' && shotClub!=='putter' && Math.hypot(b.vx,b.vz)>1)&&(!trailPoints.length||b.time-trailPoints.at(-1).t>=1/60-1e-7)){trailPoints.push({p:new T.Vector3(b.x,b.y+(b.mode==='roll'?.035:0),b.z),t:b.time});}const gh=ground(b.x,b.z);if(Number.isFinite(gh)&&['air','roll'].includes(b.mode))minGroundClearance=Math.min(minGroundClearance,b.y-gh-ballRadius);const wh=waterHeight(b.x,b.z);if(waterPenalty(b,wh,gh)){b.mode="penalty";b.penalty=true;b.vx=b.vy=b.vz=0;}if(b.time>=nextSample){shotSamples.push({t:b.time,x:b.x,y:b.y,z:b.z,mode:b.mode,surface:surface(b.x,b.z),speed:Math.hypot(b.vx,b.vy,b.vz),groundClearance:Number.isFinite(gh)?b.y-gh-ballRadius:null});nextSample=b.time+1/30;}acc-=1/240;}if(fruitFlight.length)drawFruitFlight();if(trail){trail.material.uniforms.smokeball.value=b.specialEffect==='smoke';if(trailPoints.length>96)trailPoints.splice(0,trailPoints.length-96);trail.update(trailPoints,camera,b.time,b.mode==='air' && b.bounces===0,b.mode==='roll');}if(!['air','roll'].includes(b.mode) && !fruitFlight.some(f=>!f.body.spent)){trail?.clear();phase='result';
if(online.id&&roomPlayback){
 roomObservation={sequence:roomPlayback.sequence,result:{mode:b.mode,x:b.x,y:b.y,z:b.z}};
 sendRoom('settled',roomObservation);
}

if(production && b.mode==='rest' && shotOrigin && lieCode(surface(shotOrigin.x,shotOrigin.z))!==1 &&
   lieCode(surface(b.x,b.z))===1 && b.strokes<=terrain.c.pars[playingHole]-2)void shotCallout('greenResult');
if(b.mode==='holed'){if(setup.specialShots)energy[active]=Math.min(100,energy[active]+25);cupEnteredAt=now;eventSound('cup');scoreTheme(b.strokes-terrain.c.pars[playingHole]);
 if(b.strokes<=terrain.c.pars[playingHole] && avatar){
   const luigiPar=roundPlayers[active]==='luigi' && b.strokes===terrain.c.pars[playingHole] &&
     avatar.userData.clips.some(clip=>clip.name==='re_par');
   greenVisibility(avatar,false);
   playClip(luigiPar?'re_par':'re_happy',false);
 }}advanceAt=Math.max(now+(b.mode==='holed'?2700:1500),flightStart+1800);shotRecords.push({...(fruitFlight.length?{fruitImpacts:fruitFlight.map(f=>f.impact)}:{}),special:specialArmed,shocked:!!b.shocked,partnerHit:!!b.partnerHit,sections:activeSections(),course:terrain.c.id,hole:playingHole+1,player:active+1,club:shotClub,power:shotPower,spin,shape,loft,propHits:b.propHits,foliageHits:b.foliageHits,...(b.recovery?{recovery:b.recovery}:{}),carry:b.carry,distance:Math.hypot(b.x-b.startX,b.z-b.startZ),duration:b.time,bounces:b.bounces,peak:b.peak-b.startY,absolutePeak:b.peak,rollout:b.rollout,bounceTravel:b.bounceTravel,airTime:b.airTime,rollTime:b.rollTime,impact:shotTelemetry,accuracy:shotAccuracy,wind:recordedWind(),launchPosition:{x:b.startX,y:b.startY,z:b.startZ},endPosition:{x:b.x,y:b.y,z:b.z},surfaceStart:surface(b.startX,b.startZ),surfaceEnd:surface(b.x,b.z),samples:shotSamples.slice(),minGroundClearance:Number.isFinite(minGroundClearance)?minGroundClearance:null,penalty:b.penalty||false});if(b.mode==='penalty'){b.strokes++;b.x=b.startX;b.z=b.startZ;updateGroundPatch(b.x,b.z,true);b.y=ground(b.x,b.z)+ballRadius;b.mode='rest';}}}if(phase==='result'&&!displaced&&now>=advanceAt&&(!online.id||online.state?.round?.sequence===turnSequence)){clearOpponentAreas();if(players.every(p=>p.mode==='holed')){phase='complete';playback=null;roundScores.set(playingHole,players.map(p=>p.strokes));round=players.map(()=>0);for(const scores of roundScores.values())round=round.map((v,i)=>v+scores[i]);$('next').disabled=playingHole===17||(roundMode==='match'&&matchStanding(roundScores,playingHole).finished);
$('advanceHole').hidden=$('next').disabled;
if(!replayingRound)$('progress').textContent=personalBest(localStorage,roundCourse,playingHole,players.map(p=>p.strokes));
if(production){
 if(players.length===2 && players[0].strokes!==players[1].strokes)honor=players[0].strokes<players[1].strokes?0:1;
 const final=playingHole>=lastHole() || (roundMode==='match' && matchStanding(roundScores,playingHole,lastHole()).finished);
 $('next').disabled=final;shell.result({hole:playingHole+1,final});
}
captureBoundary();try{localStorage.setItem(replayKey,JSON.stringify(roundRecord()));}catch(e){console.warn('Replay storage unavailable',e);}refreshScorecard();$('scorecard').open=true;$('panel').hidden=false;$('resume').hidden=false;}else{const other=1-active;if(players[other] && players[other].mode!=='holed'&&(players[other].strokes===0||players[active].mode==='holed'||Math.hypot(players[other].x-cup.x,players[other].z-cup.z)>=Math.hypot(players[active].x-cup.x,players[active].z-cup.z)))active=other;address();}}$('shapeInfo').textContent=phase==='shape'?(shape<0?'← ':shape>0?'→ ':'STRAIGHT ')+Math.abs(shape*100).toFixed(0)+'%':'';view();updateClub();updateHUD();sky.position.copy(camera.position);if(waterNormal)waterNormal.offset.set(now*.000025,now*.000014);drawMinimap();}

$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(shotRecords,null,2)],{type:'application/json'}));a.download='boofio-shot-telemetry.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
let turnSequence=0,boundaryState=null,lastCommand=null;
function captureBoundary(){
 boundaryState=snapshot({ratingVersion,course:terrain.c.id,hole:playingHole,tee:production?setup.tee:0,pin:production?setup.pin:0,cup,honour:honor,active,sequence:turnSequence,seed:randomState,weather:recordedWind(),format:roundMode,firstHole:production?setup.start-1:playingHole,lastHole:production?lastHole():17,players,golfers:roundPlayers,bags:production?setup.bags:roundPlayers,scores:roundScores,phase,specialRules:setup.specialShots,energy,zones:specialAreas.map(({x,y,z,kind,seat,points})=>({x,y,z,kind,seat,...(points?.length?{points:points.map(p=>({...p}))}:{})}))});
 if(online.id&&online.state?.round)boundaryState.assetVersion=online.state.round.assetVersion;
}
let openingPlayer=0,honor=0,flyoverStart=0,waitingForRelease=true,firstRoundShot=0;
const lastHole=()=>Math.min(17,setup.start+setup.holes-2);
function skipFlyover(){
 if(!clubBinding || loadBusy){if(!$('fatal').hidden)shell.error($('fatal').textContent);return;}
 view(true);updateHUD();shell.play();
}
function flyover(now){
 const t=Math.min(1,(now-flyoverStart)/5000),b=players[active];
 const dx=cup.x-b.x,dz=cup.z-b.z,length=Math.hypot(dx,dz)||1,fx=dx/length,fz=dz/length;
 const ease=t*t*(3-2*t),along=length*(.03+.84*ease),side=18+18*Math.sin(t*Math.PI);
 const x=b.x+fx*(along-43)+fz*side,z=b.z+fz*(along-43)-fx*side;
 const tx=b.x+fx*Math.min(length,along+38),tz=b.z+fz*Math.min(length,along+38);
 const altitude=ground(x,z),target=ground(tx,tz);
 camera.position.set(x,Math.max(Number.isFinite(altitude)?altitude:b.y,b.y)+23+12*Math.sin(t*Math.PI),z);
 camera.lookAt(tx,Number.isFinite(target)?target+1:b.y,tz);updatePlants?.(camera.position);
 sky.position.copy(camera.position);
 if(t===1)skipFlyover();
}
if(production)shell.attach({
 start(next){
  if(next){$('next').click();return;}
  honor=0;roomEpoch=null;roomPlayback=null;roomObservation=null;awaitingCommand=null;firstRoundShot=shotRecords.length;
  for(const [id,v] of Object.entries({scenes:setup.course,hole:setup.start-1,mode:setup.format,p1:setup.players[0],p2:setup.players[1]??'',wind:setup.wind}))$(id).value=v;
  $('load').click();
 },
 safePause:()=>{if($('panel').hidden)toggleMenu();},resume:toggleMenu,skip:skipFlyover,leave:()=>resetPlay(true),
 scores(){
  const label=roundMode==='match'?matchStanding(roundScores,playingHole,lastHole()).label:
   round.map((score,i)=>'Player '+(i+1)+' · '+score).join('     ')+(round.length===2 && shell.state==='result'&&playingHole>=lastHole()?'     '+(round[0]===round[1]?'Tie':round[0]<round[1]?'Player 1 wins':'Player 2 wins'):'');
  const rows=new Map(roundScores);if(players.length && !rows.has(playingHole))rows.set(playingHole,players.map(p=>p.strokes));const putts=new Map();
  for(const shot of shotRecords.slice(firstRoundShot))if(shot.club==='putter'){
   const hole=shot.hole-1,pair=putts.get(hole)??[0,0];pair[shot.player-1]++;putts.set(hole,pair);
  }
  return {label,rows,putts,pars:terrain.c.pars};
 }
});
// Start only after every gameplay binding and manifest has been initialised.
$('load').disabled=false;
let reportedTickError=false;
let shadowActor=null,shadowClub=null,shadowAim=NaN,shadowStance=null;
function cacheAddressShadow(){
 // A paused address clip and a fixed aim leave all nearby casters still.
 // Rebuild on a turn, equipment change, stance change or new aim.
 const held=(phase==='ready' || phase==='meter' || phase==='shape') && action?.paused && !loadBusy && !controls.enabled;
 if(held){
  const changed=avatar!==shadowActor || clubBinding!==shadowClub || aim!==shadowAim || stanceLocal!==shadowStance;
  sun.shadow.autoUpdate=false;
  if(changed)sun.shadow.needsUpdate=true;
  shadowActor=avatar;shadowClub=clubBinding;shadowAim=aim;shadowStance=stanceLocal;
 }else shadowActor=null;
}
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('status').textContent+='\nWebGL context lost — reload this page.';});
const preview=production?golferPreview(loader,manifest,url,renderer,$('console'),assetBindings.golferMaterials):null;
renderer.setAnimationLoop(()=>{
    try { tick(); } catch(e) {
        if(!reportedTickError){reportedTickError=true;console.error('Gameplay update',e);$('status').textContent+='\nGameplay update error: '+e.message;$('fatal').hidden=false;$('fatal').textContent='Gameplay error: '+e.message;}
    }
    try {
      if(production){
        const id=shell.state==='characters'?$('console').dataset.preview:null;
        renderer.setOpaqueSort(id?null:courseOpaqueOrder);
        preview(id,frameDelta);
        if(id || !['play','intro','pause','controls','confirm','scorecard','result'].includes(shell.state))return;
      }
      if(controls.enabled)controls.update();
      cacheAddressShadow();renderer.render(scene,camera);
    }
    catch(e){console.error('Render error',e);$('status').textContent+='\nRender error: '+e.message;renderer.setAnimationLoop(null);}
});

$('scenes').addEventListener('change',()=>{$('coursePreview').src='/previews/'+$('scenes').value+'.jpg';});
