// Three rest-pose layers from shot_ui.cbfmd. Bend and power are applied in screen space.
const canvas=document.querySelector('#shotGauge');
const mainContext=canvas.getContext('2d');
const fullMeter=document.createElement('canvas');
fullMeter.setAttribute('aria-hidden','true');
fullMeter.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
fullMeter.hidden=true;
canvas.after(fullMeter);
const fullContext=fullMeter.getContext('2d');
let meterKey='',compositing=false;
const [body,neutral,fill,riskZone,marker,symbols]=await Promise.all(['body','neutral','fill','risk','marker','symbols'].map(async name=>{
  const im=new Image();
  im.src='/gauge/'+name+'.png';
  await im.decode();
  return im;
}));
let lastSections=null,arrows=[];
function shapeFrames(sections,phase){
 if(sections!==lastSections){lastSections=sections;arrows=[];}
 const now=performance.now();
 return (sections??[]).map(([x,y],i)=>{
  // Stick magnitude maps to three authored power clips. The selection
  // boundaries are provisional. The visibility masks and keys are native.
  const tier=Math.min(3,Math.ceil(Math.hypot(x,y)*3));
  if(arrows[i]?.tier!==tier)arrows[i]={tier,started:now};
  const end=10*tier-1;
  return tier?Math.min(end,phase==='shape'?Math.floor((now-arrows[i].started)*.06):end):-1;
 });
}
function tintedFill(color){
  const layer=document.createElement('canvas');
  layer.width=44;layer.height=508;
  const c=layer.getContext('2d');
  c.drawImage(fill,90,513,44,508,0,0,44,508);
  c.globalCompositeOperation='multiply';
  c.fillStyle=color;c.fillRect(0,0,44,508);
  c.globalCompositeOperation='destination-in';c.drawImage(fill,90,513,44,508,0,0,44,508);
  return layer;
}
const strokeFill=tintedFill('#ffad10'),puttFill=tintedFill('#268dff');
const top=46,bottom=480,height=bottom-top,half=9.5;
const back=document.createElement('canvas'),base=back.getContext('2d'),labels=new Map();
let backKey='',previous='',lastInputs=null,cssWidth=0,cssHeight=0;
// Reading layout after score and club-list DOM writes forced a synchronous reflow at handover.
new ResizeObserver(([entry])=>{
  cssWidth=entry.contentRect.width;
  cssHeight=entry.contentRect.height;
  if(lastInputs)drawShotGauge(lastInputs);
}).observe(canvas);

function labelTile(value){
  if(!labels.has(value)){
    const tile=document.createElement('canvas');tile.width=156;tile.height=44;
    const c=tile.getContext('2d');c.scale(2,2);c.fillStyle='white';c.strokeStyle='#172028';
    c.lineWidth=3.7;c.font='15px Logona';c.lineJoin='round';
    c.strokeText(value,2,16);c.fillText(value,2,16);labels.set(value,tile);
  }
  return labels.get(value);
}
export function prepareDriverLabels(yards){
  if(Number.isInteger(yards)){labelTile(yards+' yd');labelTile(Math.floor(yards/2)+' yd');}
}
export function drawShotGauge(inputs){
  lastInputs=inputs;
  if(!cssWidth || !cssHeight)return;
  const {shortFeet=false,shift=0,sections,landed,power,locked,phase,shape,risk,sweep,putt,range,driverYards,distance}=inputs;
  const fillLevel=phase==='ready'?0:phase==='meter'?power:locked;
  const settled=['shape','swing','moving','result'].includes(phase);
  const riskyLie=risk>.3;
  const bend=putt?0:(riskyLie?-29:0)+shape*21;
  const pin=distance<=range?Math.round(distance/range*height):-1;
  const width=Math.max(1,Math.round(cssWidth*devicePixelRatio));
  const pixels=Math.max(1,Math.round(cssHeight*devicePixelRatio));
  const level=Math.round(Math.max(0,Math.min(1,fillLevel))*height);
  const frames=shapeFrames(sections,phase);
  const state=[phase,frames.join(),shift,sections?.flat().join(),width,pixels,level,Math.round(sweep*100),settled,landed,bend,risk,putt,range,shortFeet,driverYards,pin].join('|');
  if(state===previous)return;
  previous=state;
  if(canvas.width!==width || canvas.height!==pixels){canvas.width=width;canvas.height=pixels;}
  const x=t=>69+bend*t*t;
  // Sample curved bands from the mesh bakes. Wings widen towards the top of the risk region.
  const strip=2;
  const staticKey=[bend,risk,putt,width,pixels].join(',');
  if(staticKey!==backKey){
   backKey=staticKey;back.width=width;back.height=pixels;
   base.setTransform(width/162,0,0,pixels/500,0,0);

  const riskBand=risk*(riskyLie?.92:.49);
  for(let i=0;i<height;i+=strip){
    const h=Math.min(strip,height-i),t=1-(i+h/2)/height,cx=x(t),y=top+i;
    const src=8+i/height*1013,srcH=h/height*1013;
    base.save();
    const bevel=putt?0:.55*Math.max(0,1-i/(height*riskBand));
    base.transform(1,bevel,0,1,0,(5-cx)*bevel);
    if(!putt && t>1-riskBand){
      const wing=(riskyLie?29:14)*(t-1+riskBand)/riskBand;
      base.globalAlpha=riskyLie?.64:.46;
      base.drawImage(riskZone,4,src,84,srcH,cx-half-wing,y,wing,h+.3);
      base.drawImage(riskZone,136,src,84,srcH,cx+half,y,wing,h+.3);
    }
    base.globalAlpha=putt?.78:.87;
    if(putt)base.drawImage(body,90,src,44,srcH,cx-half,y,2*half,h+.3);
    else base.drawImage(neutral,90,513+i/height*507,44,h/height*507,cx-half,y,2*half,h+.4);
    base.restore();
   }
  }
  function paint(ctx,level){
   ctx.setTransform(width/162,0,0,pixels/500,0,0);
   ctx.clearRect(0,0,162,500);
    ctx.drawImage(back,0,0,162,500);
    if(bend===0 && level>0){
      const y=bottom-level,cx=x(0)-half,image=putt?puttFill:strokeFill;
      ctx.drawImage(image,0,(height-level)/height*508,44,level/height*508,cx,y,half*2,level);
      if(settled && !putt && !landed && (phase!=='shape'||sweep>.34)){
        ctx.fillStyle='rgba(239,45,12,.92)';ctx.fillRect(cx,y,half*2,level);
        if(phase==='shape'){
          const pulse=bottom-(sweep-.34)/.66*level,span=height/12;
          const glow=ctx.createLinearGradient(0,pulse-span,0,pulse+span);
          glow.addColorStop(0,'transparent');glow.addColorStop(.5,'rgba(239,190,172,.92)');glow.addColorStop(1,'transparent');
          ctx.fillStyle=glow;ctx.fillRect(cx,y,half*2,level);
        }
      }
    }else{
    for(let i=Math.max(0,Math.ceil((height-level)/strip)*strip);i<height;i+=strip){
      const h=Math.min(strip,height-i),t=1-(i+h/2)/height,cx=x(t),y=top+i;
      if(i>=height-level){
        const image=putt?puttFill:strokeFill;
        ctx.drawImage(image,0,i/height*508,44,h/height*508,cx-half,y,2*half,h+.3);
        if(settled && !putt && !landed){
          const pulse=phase==='shape' && sweep>.34 ? Math.max(0,1-Math.abs(t-(sweep-.34)/.66*fillLevel)*12) : 0;
          ctx.fillStyle=phase==='shape' && sweep<=.34?'transparent':`rgba(239,${45+145*pulse},${12+160*pulse},.92)`;
          ctx.fillRect(cx-half,y,2*half,h+.3);
        }
      }
    }
    }
    ctx.lineWidth=1.6;ctx.strokeStyle='rgba(255,255,255,.95)';
    for(const side of [-half,half]){
      ctx.beginPath();ctx.moveTo(x(0)+side,bottom);
      ctx.quadraticCurveTo(x(0)+side,bottom-height/2,x(1)+side,top+(putt?0:.55*(side+5)));
      ctx.stroke();
    }
    function tick(t,color,lineWidth){
      ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.beginPath();
      ctx.moveTo(x(t)-half,bottom-height*t);ctx.lineTo(x(t)+half,bottom-height*t);ctx.stroke();
    }
    tick(0,'#ffa129',2);
    ctx.beginPath();ctx.moveTo(x(1)-half,top+(putt?0:.55*(5-half)));
    ctx.lineTo(x(1)+half,top+(putt?0:.55*(5+half)));ctx.strokeStyle='#fff';ctx.lineWidth=1.6;ctx.stroke();
    if(settled && sections && level>0){
      sections.forEach(([sx,sy],i)=>{
        if(i)tick(i*level/(height*sections.length),'#fff',1.5);
        if(!sx && !sy)return;
        const mid=(i+.5)*level/(height*sections.length);
        ctx.save();ctx.translate(x(mid),bottom-height*mid);ctx.rotate(Math.atan2(sx,sy));
        const tier=arrows[i].tier;
        ctx.drawImage(symbols,frames[i]*96,(tier-1)*96,96,96,-21,-21,42,42);ctx.restore();
      });
    }
    if(pin>=0){
      const t=pin/height,y=bottom-pin,flagX=x(t)+half+2;
      tick(t,'#df4a36',2);ctx.drawImage(symbols,0,288,96,96,flagX-3,y-15,18,18);
    }
    if(settled){
      tick(level/height,'#fff',2);
      if(!putt && (phase!=='shape' || sweep>.65)){
        const cx=x(level/height)+Math.max(-1,Math.min(1,shift/.045))*half;
        const y=bottom-level;
        ctx.drawImage(marker,cx-4,y-6,8,6);
      }
    }
    function label(value,tx,ty){
      ctx.drawImage(labelTile(value),tx,ty-16,78,22);
    }
    const amount=shortFeet?30:driverYards??range,unit=shortFeet?'ft':driverYards==null?'u':'yd';
    label(Math.round(amount)+' '+unit,x(1)+19,top+7);
    label(Math.floor(amount/2)+' '+unit,x(.5)+19,top+height/2+5);
  }
  // Outside the risk bend, power only changes the height of a straight fill.
  // Retain both native endpoint paintings and reveal complementary pixel rows.
  // The pin, score labels and all alpha-covered edges are painted exactly once.
  if(!settled && !bend && (phase==='ready' || phase==='meter')){
    const key=[staticKey,pin,shortFeet,driverYards,range].join('/');
    if(!compositing || key!==meterKey){
      paint(mainContext,0);
      if(key!==meterKey){
        fullMeter.width=width;fullMeter.height=pixels;paint(fullContext,height);
        meterKey=key;
      }
      compositing=true;
    }
    fullMeter.hidden=level===0;
    if(level){
      const edge=Math.round((bottom-level)*pixels/500)/pixels*100;
      canvas.style.clipPath='inset(0 0 '+(100-edge)+'% 0)';
      fullMeter.style.clipPath='inset('+edge+'% 0 0 0)';
    }else canvas.style.clipPath='';
    return;
  }
  if(compositing){compositing=false;fullMeter.hidden=true;canvas.style.clipPath='';}
  paint(mainContext,level);
}
