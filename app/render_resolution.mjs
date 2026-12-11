export const MAX_RENDER_WIDTH=1280;
export const MAX_RENDER_HEIGHT=720;

export function renderPixelRatio(width=gameFrame.width,height=gameFrame.height,dpr=globalThis.devicePixelRatio||1){
 const w=Math.max(1,Number(width)||1),h=Math.max(1,Number(height)||1);
 return Math.min(dpr>0?dpr:1,MAX_RENDER_WIDTH/w,MAX_RENDER_HEIGHT/h);
}

export function renderSize(width,height,dpr=globalThis.devicePixelRatio||1){
 const ratio=renderPixelRatio(width,height,dpr);
 return {width:Math.max(1,Math.min(MAX_RENDER_WIDTH,Math.floor(width*ratio))),
  height:Math.max(1,Math.min(MAX_RENDER_HEIGHT,Math.floor(height*ratio))),ratio};
}

// Read the CSS containing block once per change. Gameplay, menus, HUD strips
// and their touch targets all refer to this same coordinate system.
export const gameFrame={width:1280,height:720,bufferWidth:1280,bufferHeight:720,ratio:1,revision:0};
const listeners=new Set();
export function onGameResize(notify){listeners.add(notify);}

export function attachCourseView(renderer,camera){
 const size=({width,height,ratio})=>{
  renderer.setDrawingBufferSize(width,height,ratio);
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
 };
 renderer.domElement.id='courseView';
 document.body.append(renderer.domElement);
 size(gameFrame);onGameResize(size);
}

if(globalThis.document?.body&&typeof ResizeObserver!=='undefined'){
 const frame=document.body;
 function measure(){
  const {width,height}=frame.getBoundingClientRect();
  if(width<=0||height<=0)return;
  const size=renderSize(width,height);
  if(gameFrame.width===width&&gameFrame.height===height&&gameFrame.ratio===size.ratio)return;
  Object.assign(gameFrame,{width,height,bufferWidth:size.width,bufferHeight:size.height,ratio:size.ratio});
  gameFrame.revision++;
  for(const notify of listeners)notify(gameFrame);
 }
 function watchDensity(){
  matchMedia('(resolution: '+devicePixelRatio+'dppx)').addEventListener('change',()=>{measure();watchDensity();},{once:true});
 }
 measure();watchDensity();
 new ResizeObserver(measure).observe(frame);
 window.addEventListener('resize',measure);
 document.addEventListener('fullscreenchange',measure);
 window.visualViewport?.addEventListener('resize',measure);
}
