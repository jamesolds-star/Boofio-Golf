// The native shot_ui plane and its foreground symbols share one visible canvas.
// Static mesh bakes and the charged painting are retained offscreen.
import * as distanceLabels from './hole_distance.mjs';
import {gameFrame,onGameResize} from './render_resolution.mjs';
const formatGolfDistance=distanceLabels.formatGolfDistance??((world,unit)=>Math.round(unit==='m'?world:world/(unit==='ft'?.3048:.9144))+' '+unit);
const canvas=document.querySelector('#shotGauge'),screen=canvas.getContext('2d');
const [checker,neutral,fill,riskZone,marker,symbols,frame]=await Promise.all(['body','neutral','fill','risk','marker','symbols','frame'].map(async name=>{
 const image=new Image();image.src='/gauge/'+name+'.png';await image.decode();return image;
}));
const surface=()=>document.createElement('canvas');
const back=surface(),charged=surface(),front=surface(),labels=new Map();
const base=back.getContext('2d'),colour=charged.getContext('2d'),overlay=front.getContext('2d');
const baseX=69,bottom=482,half=10;
let lastInputs,cssWidth=0,cssHeight=0,oldStatic='',oldGreen='',oldState='',lastSections,arrows=[];
new ResizeObserver(([entry])=>{
 cssWidth=entry.contentRect.width;cssHeight=entry.contentRect.height;
 if(lastInputs)drawShotGauge(lastInputs);
}).observe(canvas);
onGameResize(()=>{
 const bounds=canvas.getBoundingClientRect();
 cssWidth=bounds.width;cssHeight=bounds.height;
 if(lastInputs)drawShotGauge(lastInputs);
});
if(document.fonts && !document.fonts.check('15px Logona')){
 document.fonts.load('15px Logona').then(()=>{
  labels.clear();oldStatic=oldState='';
  if(lastInputs)drawShotGauge(lastInputs);
 }).catch(error=>console.warn('Shot meter font',error));
}

function labelTile(value){
 if(!labels.has(value)){
  const tile=surface();tile.width=164;tile.height=46;
  const pen=tile.getContext('2d');pen.scale(2,2);pen.font='15px Logona';pen.lineWidth=3.7;pen.lineJoin='round';
  const ink=pen.measureText(value);
  const cx=41+(ink.actualBoundingBoxLeft-ink.actualBoundingBoxRight)/2;
  const cy=11.5+(ink.actualBoundingBoxAscent-ink.actualBoundingBoxDescent)/2;
  pen.strokeStyle='#18181a';pen.fillStyle='white';pen.strokeText(value,cx,cy);pen.fillText(value,cx,cy);
  labels.set(value,tile);
 }
 return labels.get(value);
}
export function prepareDriverLabels(yards){
 if(Number.isInteger(yards)){labelTile(yards+' yd');labelTile(driverMidpoint(yards)+' yd');}
}
// Native driver range is calculated in float metres before the gauge converts
// to display units. The 211 yd Luigi driver reads 106 halfway, Bowser Jr. 215/107.
function driverMidpoint(yards){
 const metres=Math.fround(Math.fround(.9144)*yards);
 return Math.round(Math.fround(metres*.5*Math.fround(1/.9144)));
}
function shapeFrames(sections,phase){
 if(sections!==lastSections){lastSections=sections;arrows=[];}
 const now=performance.now();
 return (sections??[]).map(([x,y],i)=>{
  const tier=Math.min(3,Math.ceil(Math.hypot(x,y)*3));
  if(!arrows[i]?.tier||!tier)arrows[i]={tier,started:now};
  else arrows[i].tier=tier;
  return tier?Math.min(10*tier-1,phase==='shape'?Math.floor((now-arrows[i].started)*.06):10*tier-1):-1;
 });
}
// Left edge of the live meter at the power lock, including its bend and tilt.
let lockedRim=null;
export function spinLabelAnchor(){
 if(!lockedRim)return null;
 const meter=canvas.getBoundingClientRect(),play=document.getElementById('play').getBoundingClientRect();
 const scale=Math.min(play.width/1920,play.height/1080);
 if(!scale || !meter.width || !meter.height)return null;
 return {
  x:(meter.left-play.left+meter.width*lockedRim[0]/162-play.width/2)/scale,
  y:(play.height/2-meter.top+play.top-meter.height*lockedRim[1]/500)/scale
 };
}
function resetLayer(context,w,h){
 if(context.canvas.width!==w || context.canvas.height!==h){context.canvas.width=w;context.canvas.height=h;}
 context.setTransform(w/162,0,0,h/500,0,0);context.clearRect(0,0,162,500);
}
function chargedStrips(){
 // The recovered gauge_mt has three longitudinal tones. Sample the native
 // boundaries once. Map each tone to its displayed swatch, measured in
 // the same columns on the Bowser Jr. drive and putt at 720p.
 const tile=surface();tile.width=44;tile.height=1;
 const ctx=tile.getContext('2d');ctx.drawImage(fill,90,900,44,1,0,0,44,1);
 const pixels=ctx.getImageData(0,0,44,1).data,strips=[];
 const amber=['#ffa400','#ffa600','#ffa900'],blue=['#00a0ff','#00a0ff','#00a2ff'];
 for(let i=0;i<44;i++){
  if(i && pixels[i*4]===pixels[(i-1)*4])continue;
  const index=Math.min(strips.length,2);
  strips.push({edge:-half+(2*half)*i/44,amber:amber[index],blue:blue[index]});
 }
 return strips;
}
const strips=chargedStrips();

// gaugeWave__gaugeWave_mt uses an opaque white sampler and a separate
// animated material mask (v4 0x34af54). Measured at 720p on the Dunes
// 6I, its fade takes 51–53 px of a 516 px scale, independent of power.
const waveMaterial=surface();waveMaterial.width=2;waveMaterial.height=128;
const wavePen=waveMaterial.getContext('2d'),waveMask=wavePen.createLinearGradient(0,0,0,128);
for(const [offset,alpha] of [[0,.72],[.07,.72],[.20,.66],[.40,.53],[.64,.32],[.84,.14],[.98,.02],[1,0]]){
 waveMask.addColorStop(offset,'rgba(255,255,255,'+alpha+')');
}
wavePen.fillStyle=waveMask;wavePen.fillRect(0,0,2,128);

// The 720p v4 putt has 8.7 px squares across a 24 px tube. A 44 x 44
// crop from greenCheker_mt is one full period, with two 22-pixel cells.
const checkTile=surface();checkTile.width=44;checkTile.height=44;
checkTile.getContext('2d').drawImage(checker,90,8,44,44,0,0,44,44);
// The design samples thirty repetitions. Two native rows suffice for linear
// sampling across the wrap on curved strips.
const checkerSpan=30*checkTile.height;
const checkPlane=surface();checkPlane.width=61;checkPlane.height=2*checkTile.height;
const checkCtx=checkPlane.getContext('2d');
checkCtx.translate(checkPlane.width/2,checkPlane.height);
checkCtx.fillStyle=checkCtx.createPattern(checkTile,'repeat');
checkCtx.fillRect(-checkPlane.width/2,-checkPlane.height,checkPlane.width,checkPlane.height);

export function drawShotGauge(inputs){
 lastInputs=inputs;if(!cssWidth||!cssHeight)return;
 const {putt,puttFeet,driverYards,displayUnit='yd',range,reach=range,distance,green=[],bend=0,risk,addressLie,abbreviatedShape=false,sections,capacity=sections?.length||1,phase,locked,power,sweep,shift,landed}=inputs;
 const top=putt?50:56,height=bottom-top;
 const pin=reach>0&&distance>=0&&distance<=reach?distance/reach:-1;
 const level=Math.min(1,Math.max(0,phase==='ready'?0:phase==='meter'?power:locked));
 const settled=['shape','swing','moving','result'].includes(phase),shaping=phase==='shape';
 const frames=shapeFrames(sections,phase);
 const w=Math.max(1,Math.round(cssWidth*gameFrame.ratio)),h=Math.max(1,Math.round(cssHeight*gameFrame.ratio));
 const staticKey=[w,h,putt,puttFeet,driverYards,displayUnit,reach,bend,risk,addressLie,capacity].join('|');
 const greenKey=green.map(([a,b])=>Math.round(a*h)+'-'+Math.round(b*h)).join('/');
 const key=[staticKey,greenKey,Math.round(pin*h),phase,abbreviatedShape,Math.round(level*h),frames.join(),sections?.flat().join(),shaping?Math.round(sweep*h):0,shift,landed].join('|');
 if(key===oldState)return;oldState=key;
 // Aligned originals show the lower 30% of the meter staying vertical.
 const x=t=>baseX+bend*(Math.max(0,(t-.30)/.70)**1.56);
 const y=t=>bottom-height*t;
 // The Bonny tee, Ridgerock 9I fairway and Highlands 8I rough have
 // different red-zone extents. Other lies retain the earlier estimate.
 const rough=addressLie===11||addressLie===14||addressLie===19;
 const riskDepth=putt?0:rough?.54:addressLie===0?.065:addressLie===5?.12:risk;
 const wing=rough?32:addressLie===0?14:addressLie===5?26:risk*(risk>.3?72:54);
 // Bowser Jr.'s charge is flat near the base. The incline increases with
 // height through the half-power mark, well before the short red zone.
 const curveSlope=t=>bend*1.56/(.70*height)*Math.max(0,(t-.30)/.70)**.56;
 const tilt=t=>putt?0:Math.max(0,.6169*t-.1165)+curveSlope(t);
 const wingWidth=t=>{
  if(!riskDepth)return 0;
  const progress=Math.max(0,Math.min(1,(t-1+riskDepth)/riskDepth));
  if(!rough)return progress*wing;
  // Original rough colours measured at the tube rim, C05 H16 second shot.
  const widths=[0,.12,.24,.38,.60,1];
  const i=Math.min(4,Math.floor(progress*5)),f=progress*5-i;
  return wing*(widths[i]+f*(widths[i+1]-widths[i]));
 };
 function rim(t,side){return [x(t)+side,y(t)+side*tilt(t)];}
 lockedRim=settled && !putt?rim(level,-half):null;
 function line(ctx,t,color,width){
  ctx.beginPath();ctx.moveTo(...rim(t,-half));ctx.lineTo(...rim(t,half));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 function band(ctx,a,b,left=-half,right=half){
  ctx.beginPath();
  const samples=bend?24:1;
  for(let i=0;i<=samples;i++){const p=rim(a+(b-a)*i/samples,left);if(!i)ctx.moveTo(...p);else ctx.lineTo(...p);}
  for(let i=samples;i>=0;i--)ctx.lineTo(...rim(a+(b-a)*i/samples,right));
  ctx.closePath();
 }
 function texture(ctx,im,sourceWidth,sourceHeight,sx,sy,minY,maxY){
  // Checker texels follow the same centreline and transverse transform
  // as the border, clipped green section and charged strips.
  if(!bend && putt){
   ctx.save();ctx.translate(baseX-half,top);ctx.scale(2*half/sourceWidth,height/sourceHeight);ctx.translate(0,-sy);
   ctx.fillStyle=ctx.createPattern(im,'repeat-y');ctx.fillRect(0,sy,sourceWidth,sourceHeight);ctx.restore();return;
  }
  // Only strips touching a green clip can contribute. Include the transverse
  // tilt, the antialias fringe and the short overlap between adjoining strips.
  const fringe=half*(.6169+Math.abs(curveSlope(1)))+2*500/h+3;
  const first=Math.max(0,2*Math.floor((minY-top-fringe)/2));
  const end=Math.min(height,maxY-top+fringe);
  for(let i=first;i<end;i+=2){
   const dy=Math.min(2,height-i),t=1-(i+dy/2)/height,cx=x(t),s=tilt(t);
   ctx.save();ctx.transform(1,s,0,1,0,-cx*s);
   const row=(sy+i/height*sourceHeight)%checkTile.height;
   ctx.drawImage(im,sx,row,sourceWidth,dy/height*sourceHeight,cx-half,top+i,half*2,dy+.4);ctx.restore();
  }
 }
 function nativeFrame(ctx){
  // The bottom two white texels sit beyond the orange/cyan zero-power stripe.
  const sourceTop=56,sourceHeight=bottom-sourceTop,targetTop=putt?50:56,targetHeight=bottom+1.5-targetTop;
  for(let row=0;row<targetHeight;row+=2){
   const dy=Math.min(2,targetHeight-row),t=1-(row+dy/2)/targetHeight;
   const sy=sourceTop+row*sourceHeight/targetHeight,sh=dy*sourceHeight/targetHeight;
   const slope=tilt(t),curve=curveSlope(t),center=x(t);
   ctx.save();
   // Across the frame, y must rise/fall with the very same transverse tilt
   // as the fill. Along its height, x follows the curved centreline.
   const rowCenter=targetTop+row+dy/2;
   ctx.transform(1,slope,-curve,1,center-baseX+curve*rowCenter,-slope*baseX);
   ctx.drawImage(frame,0,sy,162,sh,0,targetTop+row,162,dy+.35);
   ctx.restore();
  }
 }
 const newGeometry=oldStatic!==staticKey;
 if(newGeometry||greenKey!==oldGreen){
  oldGreen=greenKey;resetLayer(base,w,h);
  if(riskDepth){
   // In the native tee frame the two red wings meet the outer white edges.
   // The widest row is at the inclined tip.
   for(const side of [-1,1]){
    const edge=side*half;
    base.save();base.beginPath();
    base.moveTo(...rim(1-riskDepth,edge));
    for(let i=1;i<=24;i++){
     const t=1-riskDepth+riskDepth*i/24;base.lineTo(...rim(t,edge));
    }
    for(let i=24;i>=0;i--){
     const t=1-riskDepth+riskDepth*i/24;base.lineTo(...rim(t,edge+side*wingWidth(t)));
    }
    base.closePath();base.clip();
    base.globalAlpha=.70;base.drawImage(riskZone,side<0?4:136,8,84,1013,0,0,162,500);base.restore();
   }
  }
  // gaugeGray's sampled texel has alpha 206.  The 720p tee shows a neutral
  // interior over grass and sky with about 45% of the scene transmitted.
  band(base,0,1);base.save();base.clip();base.globalAlpha=.68;base.drawImage(neutral,91,700,42,16,0,0,162,500);base.restore();
  if(green.length){
   base.save();const clip=new Path2D();
   let minY=Infinity,maxY=-Infinity;
   for(const [a,b] of green){
    const points=[];for(let i=0;i<=24;i++)points.push(rim(a+(b-a)*i/24,-half));
    for(let i=24;i>=0;i--)points.push(rim(a+(b-a)*i/24,half));
    for(const point of points){minY=Math.min(minY,point[1]);maxY=Math.max(maxY,point[1]);}
    clip.moveTo(...points[0]);for(const point of points.slice(1))clip.lineTo(...point);clip.closePath();
   }
   base.clip(clip);const sourceHeight=checkerSpan*height/(bottom-50);
   texture(base,checkPlane,checkPlane.width,sourceHeight,0,checkerSpan-sourceHeight,minY,maxY);base.restore();
  }
 }
 if(newGeometry){
  oldStatic=staticKey;resetLayer(colour,w,h);resetLayer(overlay,w,h);
  // Paint over the preceding strip so their antialiased shared edge has
  // full coverage on curved lies. No per-scanline texture rebake on aim.
  for(const strip of strips){
   colour.fillStyle=putt?strip.blue:strip.amber;
   band(colour,0,1,strip.edge,half);colour.fill();
  }
  // The original shot_ui flyer mesh owns the complete gauge outline.
  line(overlay,.004,putt?'#00e4ff':'#ff8000',4);
  nativeFrame(overlay);
  if(!putt)for(let i=1;i<capacity;i++)line(overlay,i/capacity,'rgba(255,255,255,.9)',1);
  const unit=displayUnit==='m'?'m':putt?'ft':'yd';
  const full=putt&&unit==='ft'&&puttFeet?puttFeet:!putt&&driverYards&&unit==='yd'?driverYards:null;
  function label(t,amount){
   const text=full!=null?amount+' '+unit:formatGolfDistance(reach*t,unit);
   // The top and halfway labels stay centred in a fixed column even when
   // the gauge tip crosses that column (Highlands 18, original +40 px).
   const width=62.3,height=21.6;
   overlay.drawImage(labelTile(text),baseX+44-width/2,y(t)+(putt?1:-2)-height/2,width,height);
  }
  label(1,full);label(.5,!putt && full!=null?driverMidpoint(full):Math.floor(full/2));
 }
 resetLayer(screen,w,h);screen.drawImage(back,0,0,162,500);
 if(level){
  screen.save();band(screen,0,level);screen.clip();
  screen.drawImage(charged,0,0,162,500);
  // The whole active interval goes red. The independently moving white
  // front travels from zero to the locked power. An unshaped interval
  // returns to amber between the end of that rise and impact.
  const wave=shaping && sweep>0 && !abbreviatedShape;
  if(!putt && !landed && settled){
   screen.fillStyle='#ff3300';
   const t=level*Math.min(1,sweep),activeSegment=Math.min(capacity-1,Math.floor(t*capacity));
   if(phase==='moving'||phase==='result')screen.fillRect(0,0,162,500);
   else for(let i=0;i<capacity&&i/capacity<level;i++){
    const selected=sections?.[i];
    if(!(wave&&i===activeSegment||selected?.some(v=>v!==0)&&(!shaping||wave)))continue;
    band(screen,i/capacity,Math.min(level,(i+1)/capacity));screen.fill();
   }
   if(wave){
    const s=tilt(t);
    band(screen,Math.max(0,t-.10),t);screen.clip();
    screen.transform(1,s,0,1,0,-x(t)*s);
    screen.drawImage(waveMaterial,0,y(t),162,height*.10);
   }
  }
  screen.restore();
 }
 if(settled && !landed && sections && level>0){
  sections.forEach(([sx,sy],i)=>{
   if(!sx&&!sy)return;
   const mid=(i/capacity+Math.min(level,(i+1)/capacity))/2;
   // The source sheet preserves the joint origin. Power 1 and 2 grow
   // lower on that plane. Centre their visible chevrons like intent_v1–v3
   // before rotating, or a horizontal input lands on the edge of the rail.
   const tier=arrows[i].tier,centreY=[0,63,55,48][tier];
   screen.save();screen.translate(x(mid),y(mid));screen.rotate(Math.atan2(sx,sy));
   screen.drawImage(symbols,frames[i]*96,(tier-1)*96,96,96,-21,-centreY*42/96,42,42);screen.restore();
  });
 }
 if(level>0 && !putt){
  // The original orange leading edge reaches across the red wings as the
  // charge enters them. Frame 11346 adds the white automatic shift cursor.
  const span=half+wingWidth(level),angle=Math.atan(tilt(level));
  screen.beginPath();screen.moveTo(...rim(level,-span));screen.lineTo(...rim(level,span));
  screen.lineWidth=3.5;screen.strokeStyle='#ff9000';screen.stroke();
  if(settled){
   const released=phase==='moving'||phase==='result';
   const side=released?Math.max(-1,Math.min(1,(shift??0)/.045))*span:0;
   const [mx,my]=rim(level,side);
   screen.save();screen.translate(mx,my+2.5);screen.rotate(angle);screen.drawImage(marker,-4.5,0,9,7);screen.restore();
  }
 }
 screen.drawImage(front,0,0,162,500);
 if(pin>=0){
  // Register the *white cup* to the indicated distance. The recovered red
  // pennant sits above it and slightly right of the gauge centreline.
  const size=19;
  screen.drawImage(symbols,0,288,96,96,x(pin)-.32*size,y(pin)-.85*size,size,size);
 }
}
