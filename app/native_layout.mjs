// Private Switch layout projection. Part roots inherit the instance transform,
// rather than scaling their independent editor design rectangle into the slot.
const scenes=await fetch('/shell/native-layout.json').then(r=>{
 if(!r.ok)throw new Error('Native layout catalogue '+r.status);
 return r.json();
});
const images=new Map(),trees=new WeakMap(),tints=new Map();
let revision=0,lastHeader,redraw=0;
const menuSurfaces=new Map();
let ruleMapSource='';
export function clearMenuSurfaces(){
 menuSurfaces.clear();document.querySelector('.pauseHeader')?.remove();
 if(ruleMapSource){
  for(const key of images.keys())if(key===ruleMapSource||key.includes(ruleMapSource+'#'))images.delete(key);
  for(const key of tints.keys())if(key.includes(ruleMapSource+'#'))tints.delete(key);
  ruleMapSource='';
 }
}
function drawMenuSurfaces(){for(const [node,draw] of menuSurfaces)if(node.isConnected)draw();}
window.addEventListener('resize',drawMenuSurfaces);
function repaint(){
 revision++;
 if(!redraw)redraw=requestAnimationFrame(()=>{redraw=0;if(lastHeader)drawNativeHeader(lastHeader);if(lastClubs)drawNativeClubs(lastClubs);if(lastFinder)renderFinder(lastFinder);drawMenuSurfaces();});
}
let lastClubs,lastFinder;
function fontsChanged(){textMetrics.clear();opticalRuns.clear();repaint();}
for(const name of ['Logona','logona_h','gigag','newrodin_eb'])document.fonts.load('32px '+name).then(fontsChanged);
function bitmap(src){
 if(!src)return;
 if(!images.has(src)){
  const image=new Image();images.set(src,image);image.onload=repaint;image.src=src;
 }
 const image=images.get(src);return image.naturalWidth?image:null;
}
function sprite(image,rect){
 const key=image.src+'#'+rect.join(',');
 if(!images.has(key)){
  const [x,y,w,h]=rect,crop=document.createElement('canvas');
  crop.width=w;crop.height=h;crop.src=key;
  crop.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);images.set(key,crop);
 }
 return images.get(key);
}
function trackValue(keys,frame,kind){
 if(frame<=keys[0][0])return keys[0][1];
 for(let i=1;i<keys.length;i++){
  const [a,v,s]=keys[i-1],[b,w,t]=keys[i];
  if(frame>=b)continue;
  if(kind===0)return v;
  const u=(frame-a)/(b-a);
  if(kind===1)return v+(w-v)*u;
  return (1-u)**2*((1+2*u)*v+(b-a)*u*s)+u*u*((3-2*u)*w+(b-a)*(u-1)*t);
 }
 return keys.at(-1)[1];
}
function tree(scene){
 if(!trees.has(scene)){
  const nodes=scene.panes.map(p=>({...p,children:[]}));
  for(const p of nodes)if(p.parent>=0)nodes[p.parent].children.push(p);
  trees.set(scene,nodes[0]);
 }
 return trees.get(scene);
}
const anchor=[.5,0,1];
// BFLYT material endpoints are linear bytes. Browser canvas colours are display sRGB.
const displayByte=Array.from({length:256},(_,i)=>{
 const x=i/255;return Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055));
});
function materialInk(c){return [displayByte[c[0]],displayByte[c[1]],displayByte[c[2]],c[3]];}
function rgba(v){return 'rgba('+v.slice(0,3).join(',')+','+v[3]/255+')';}
function colour(a,b){return a.map((v,i)=>Math.round(v*b[i]/255));}
function fill(ctx,vertices,x,y,w,h){
 const [tl,tr,bl,br]=vertices.length===2?[vertices[0],vertices[0],vertices[1],vertices[1]]:vertices;
 const same=(a,b)=>a.every((v,i)=>v===b[i]);
 const vertical=same(tl,tr) && same(bl,br);
 if(same(tl,tr) && same(tl,bl) && same(tl,br))return rgba(tl);
 const gr=ctx.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
 gr.addColorStop(0,rgba(tl));gr.addColorStop(1,rgba(vertical?bl:tr));return gr;
}
// Panel ramps store a linear R8 coefficient shared by all three colour channels.
function panelRamp(image,ink,black){
 const key=[image.src,ink,black].join('|');
 if(tints.has(key))return tints.get(key);
 const node=document.createElement('canvas');node.width=image.width;node.height=image.height;
 const pen=node.getContext('2d');pen.drawImage(image,0,0);const pixels=pen.getImageData(0,0,node.width,node.height);
 const end=ink.slice(0,3).map(v=>{const s=v/255;return 255*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4);});
 for(let i=0;i<pixels.data.length;i+=4){
  const factor=pixels.data[i]/255;
  for(let c=0;c<3;c++)pixels.data[i+c]=displayByte[Math.round(black[c]+factor*(end[c]-black[c]))];
 }
 pen.putImageData(pixels,0,0);tints.set(key,node);return node;
}
function tint(image,rgbaColor,mask=false){
 if(!mask && rgbaColor.slice(0,3).every(v=>v===255))return image;
 const key=image.src+'|'+mask+'|'+rgbaColor.join(',');
 if(!tints.has(key)){
  const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
  const g=c.getContext('2d');g.drawImage(image,0,0);
  const pixels=g.getImageData(0,0,c.width,c.height);
  for(let i=0;i<pixels.data.length;i+=4){
   if(mask){
    pixels.data[i+3]=pixels.data[i]*pixels.data[i+3]/255;
    for(let ch=0;ch<3;ch++)pixels.data[i+ch]=rgbaColor[ch];
   }else for(let ch=0;ch<3;ch++)pixels.data[i+ch]*=rgbaColor[ch]/255;
  }
  g.putImageData(pixels,0,0);tints.set(key,c);
 }
 return tints.get(key);
}
const clubMaskInk=[4,4,10,255];
let warmedClubMasks;
export function prepareClubMasks(sources){
 if(warmedClubMasks)return warmedClubMasks;
 warmedClubMasks=(async()=>{
  for(const src of new Set(sources)){
   bitmap(src);
   const img=images.get(src);
   // An unavailable icon has the same empty pane as the normal paint path.
   try{await img.decode();}catch{continue;}
   tint(img,clubMaskInk,true);
  }
 })();
 return warmedClubMasks;
}
function paintPicture(ctx,p,scene,o,x,y,w,h){
 const m=scene.materials[p.material],ink=o.tint??materialInk(m.rgba);
 if(o.hit){
  const matrix=ctx.getTransform(),a=matrix.transformPoint(new DOMPoint(x,y)),b=matrix.transformPoint(new DOMPoint(x+w,y+h));
  const box=[a.x,a.y,b.x-a.x,b.y-a.y].map(v=>Math.round(v/devicePixelRatio));
  if(box.join('/')!==o.hit.dataset.rect){
   o.hit.dataset.rect=box.join('/');const [left,top,width,height]=box;
   Object.assign(o.hit.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
  }
 }
 if(o.plate){ctx.fillStyle=o.plate;ctx.fillRect(x,y,w,h);return;}
 if(o.video?.readyState>=2){ctx.drawImage(o.video,x,y,w,h);return;}
 const sampler=o.samplers?.[0]??m.texture[0],src=scene.textures[o.samplers?.[0]]??o.src??scene.textures[sampler];
 if(src){
  if(sampler==='header_grd^r' && m.black.slice(0,3).every(c=>c===255)){
   ctx.fillStyle=rgba(ink);ctx.fillRect(x,y,w,h);
  }
  const sheet=bitmap(src);if(!sheet)return;
  const img=scene.sprites?.[sampler]?sprite(sheet,scene.sprites[sampler]):sheet;
  const [u,v,U,,,V]=o.uv??p.uv,sw=(U-u)*img.width,sh=(V-v)*img.height;
  if(!sw||!sh)return;
  ctx.translate(x+(sw<0?w:0),y+(sh<0?h:0));ctx.scale(Math.sign(sw),Math.sign(sh));
  ctx.globalAlpha*=ink[3]/255;
  const ramp=o.scalarRamp||(!o.src && sampler?.startsWith('panel_') && sampler.endsWith('^c'));
  const tile=ramp?panelRamp(img,ink,o.black??m.black):tint(img,ink,o.mask||(!o.src && /\^[str]$/.test(sampler)));
  if(o.repeatDegrees!==undefined){
   const pattern=ctx.createPattern(tile,'repeat');
   pattern.setTransform(new DOMMatrix().rotate(o.repeatDegrees));
   ctx.fillStyle=pattern;ctx.fillRect(0,0,w,h);return;
  }
  if(p.colors.some(c=>c.some(v=>v!==255))){
   // Vertex colour is multiplied after UV sampling, in pane coordinates.
   // Cache the shaded rectangle at its authored resolution.
   const key=['corners',src,ink,o.black,p.colors,p.uv,o.uv,w,h,o.mask].join('|');
   let shaded=tints.get(key);
   if(!shaded){
    shaded=document.createElement('canvas');shaded.width=Math.max(1,Math.ceil(w));shaded.height=Math.max(1,Math.ceil(h));
    const g=shaded.getContext('2d'),W=shaded.width,H=shaded.height;
    g.drawImage(tile,Math.min(u,U)*img.width,Math.min(v,V)*img.height,Math.abs(sw),Math.abs(sh),0,0,W,H);
    const data=g.getImageData(0,0,W,H),[tl,tr,bl,br]=p.colors;
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
     const tx=sw<0?1-(i+.5)/W:(i+.5)/W,ty=sh<0?1-(j+.5)/H:(j+.5)/H;
     for(let k=0;k<4;k++)data.data[4*(j*W+i)+k]*=((1-ty)*((1-tx)*tl[k]+tx*tr[k])+ty*((1-tx)*bl[k]+tx*br[k]))/255;
    }
    g.putImageData(data,0,0);tints.set(key,shaded);
   }
   ctx.drawImage(shaded,0,0,w,h);return;
  }
  ctx.drawImage(tile,Math.min(u,U)*img.width,Math.min(v,V)*img.height,Math.abs(sw),Math.abs(sh),0,0,w,h);
 }else if(!sampler){
  ctx.fillStyle=fill(ctx,p.colors.map(c=>colour(c,ink)),x,y,w,h);
  if(o.round){ctx.beginPath();ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,2*Math.PI);ctx.fill();}
  else ctx.fillRect(x,y,w,h);
 }
}
// The recovered Bonny HUD and menu windows use one upper-left frame material.
// Reflect its corners and stretch its innermost texel strip along each edge.
function paintWindow(ctx,p,scene,x,y,w,h){
 const win=p.window;
 if(!win || win.frames.length!==1 || win.frames[0][1]!==0 || w<=0 || h<=0)return;
 const mat=scene.materials[win.frames[0][0]],sampler=mat.texture[0];
 const source=bitmap(scene.textures[sampler]);if(!source)return;
 const ink=materialInk(mat.rgba),image=tint(source,ink,true);
 const [l,r,t,b]=win.widths;
 const horizontal=((win.flags>>2)&3)===2;
 const left=Math.min(w/2,l),right=Math.min(w-left,r);
 const top=horizontal?h:Math.min(h/2,t),bottom=horizontal?0:Math.min(h-top,b);
 const xs=[x,x+left,x+w-right,x+w],ys=[y,y+top,y+h-bottom,y+h];
 const cols=[[0,image.width],[image.width-1,1],[0,image.width]];
 const rows=horizontal?[[0,image.height]]:[[0,image.height],[image.height-1,1],[0,image.height]];
 for(const [j,[v,sh]] of rows.entries())for(const [i,[u,sw]] of cols.entries()){
  const width=xs[i+1]-xs[i],height=ys[j+1]-ys[j];
  if(width<=0 || height<=0)continue;
  if(i===1 && (horizontal || j===1)){
   ctx.fillStyle=rgba(materialInk(scene.materials[win.content].rgba));
   ctx.fillRect(xs[i],ys[j],width,height);continue;
  }
  ctx.save();ctx.globalAlpha*=ink[3]/255;
  ctx.translate(i===2?xs[i+1]:xs[i],j===2?ys[j+1]:ys[j]);ctx.scale(i===2?-1:1,j===2?-1:1);
  ctx.drawImage(image,u,v,sw,sh,0,0,width,height);ctx.restore();
 }
}
const opticalRuns=new Map();
const textMetrics=new Map();
document.fonts.addEventListener('loadingdone',fontsChanged);
function measureLabel(ctx,text){
 const key=[ctx.font,ctx.letterSpacing,ctx.textAlign,text].join('|');
 let metrics=textMetrics.get(key);
 if(!metrics){
  metrics=ctx.measureText(text);
  if(textMetrics.size>=512)textMetrics.delete(textMetrics.keys().next().value);
  textMetrics.set(key,metrics);
 }
 return metrics;
}
function opticalText(ctx,text,inset){
 const key=[ctx.font,ctx.letterSpacing,ctx.fillStyle,inset,text].join('|');
 let run=opticalRuns.get(key);
 if(!run){
  const metrics=measureLabel(ctx,text),width=metrics.width;
  const ascent=metrics.actualBoundingBoxAscent,descent=metrics.actualBoundingBoxDescent,margin=3;
  const node=document.createElement('canvas'),ss=3;
  node.width=Math.ceil((width+2*margin)*ss);node.height=Math.ceil((ascent+descent+2*margin)*ss);
  const pen=node.getContext('2d');pen.scale(ss,ss);pen.font=ctx.font;pen.fontKerning='normal';
  pen.letterSpacing=ctx.letterSpacing;pen.fillStyle=ctx.fillStyle;
  pen.fillText(text,margin,margin+ascent);
  // Keep the OTF advances. The filmed Latin cells have a finer optical edge
  // than this demibold outline at sub-16-pixel sizes.
  pen.globalCompositeOperation='destination-out';pen.lineWidth=2*inset;pen.lineJoin='round';
  pen.strokeText(text,margin,margin+ascent);
  if(opticalRuns.size>=128)opticalRuns.delete(opticalRuns.keys().next().value);
  run={node,width,ascent,ss,margin};opticalRuns.set(key,run);
 }
 const {node,width,ascent,ss,margin}=run;
 const x=ctx.textAlign==='center'?-width/2:ctx.textAlign==='right'?-width:0;
 ctx.drawImage(node,x-margin,-ascent-margin,node.width/ss,node.height/ss);
}
function paintText(ctx,p,scene,o,x,y,w,h){
 if(!o.text)return;
 const [sx,sy,tracking]=p.metrics,font=o.font??p.font.split('.')[0];
 const cellScale=o.cellScale??(font==='logona'?.72:.84);
 ctx.font=(sy*cellScale)+'px '+font;ctx.fontKerning='normal';ctx.letterSpacing=tracking+'px';
 const align=o.align??(p.alignment&3);
 ctx.textAlign=['center','left','right'][align];ctx.textBaseline='alphabetic';
 const lines=String(o.text).split('\n'),width=Math.max(...lines.map(line=>measureLabel(ctx,line).width)),hmt=measureLabel(ctx,'Hg');
 const tm=ctx.getTransform();
 const aspect=o.square?Math.hypot(tm.c,tm.d)/Math.hypot(tm.a,tm.b):1;
 const scale=(o.advanceScale??1)*Math.min(aspect*sx/sy,w/Math.max(1,width));
 const advance=o.lineHeight??(sy*cellScale+p.metrics[3]),block=hmt.actualBoundingBoxAscent+hmt.actualBoundingBoxDescent+(lines.length-1)*advance;
 const vert=(p.alignment>>2)&3;
 const ty=y+(h-block)*(anchor[vert]??.5)+hmt.actualBoundingBoxAscent;
 ctx.translate(x+w*anchor[align],ty+(o.baselineShift??0));ctx.scale(scale,1);
 ctx.fillStyle=fill(ctx,p.colors.map(c=>colour(c,o.tint??materialInk(scene.materials[p.material].rgba))),0,-sy/2,w,sy);
 if(o.outline){ctx.lineJoin='round';ctx.lineWidth=o.outline;ctx.strokeStyle='rgba(16,18,24,.86)';lines.forEach((line,i)=>ctx.strokeText(line,0,i*advance));}
 for(const [i,line] of lines.entries()){
  if(i)ctx.translate(0,advance);
  if(o.edgeInset && typeof ctx.fillStyle==='string')opticalText(ctx,line,o.edgeInset);
  else ctx.fillText(line,0,0);
 }
}
export function paintScene(ctx,key,bindings={},motions=[],parts={}){
 const scene=scenes[key];if(!scene)return;
 const sampled=new Map(),materialColors=new Map(),patterns=new Map();
 for(const [name,frame=Infinity] of motions){
  const animation=scene.animations[key+'_'+name];
  for(const [pane,tag,axis,kind,keys,slot] of animation?.tracks??[]){
   if(tag==='FLTP'){
    const sampler=animation.textures[trackValue(keys,frame,0)];
    const slots=patterns.get(pane)??[];slots[slot]=sampler;patterns.set(pane,slots);continue;
   }
   const v=trackValue(keys,frame,kind),o=sampled.get(pane)??{};
   if(tag==='FLMC'){
    let ink=materialColors.get(pane);
    if(!ink){const mat=scene.materials.find(m=>m.name===pane);if(!mat)continue;
     ink={black:[...mat.black],white:[...mat.rgba]};materialColors.set(pane,ink);}
    const endpoint=axis<4?ink.black:ink.white;
    endpoint[axis%4]=Math.max(0,Math.min(255,Math.round(v)));continue;
   }
   if(tag==='FLVI')o.visible=!!v;else if(tag==='FLVC')o.alpha=v;else o[axis]=v;
   sampled.set(pane,o);
  }
 }
 function visit(p,par){
  const o={...sampled.get(p.name),...bindings[p.name]};
  if(!(o.visible??(p.flags&1)))return;
  if(p.material!==undefined)o.samplers=patterns.get(scene.materials[p.material].name);
  if(o.tint==null && p.material!==undefined){
   const animated=materialColors.get(scene.materials[p.material].name);
   if(animated){o.tint=materialInk(animated.white);o.black=animated.black;}
  }
  const t=p.transform,w=o[8]??t[8],h=o[9]??t[9],origin=p.origin;
  const px=(anchor[(origin>>4)&3]-.5)*(par?.[0]??0),py=(anchor[(origin>>6)&3]-.5)*(par?.[1]??0);
  ctx.save();ctx.translate(px+(o[0]??t[0]),py-(o[1]??t[1]));
  ctx.rotate(-(o[5]??t[5])*Math.PI/180);ctx.scale(o[6]??t[6],o[7]??t[7]);
  ctx.globalAlpha*=Math.max(0,Math.min(1,(o.alpha??p.alpha)/255));
  const x=-w*anchor[origin&3],y=-h*anchor[(origin>>2)&3];
  if(p.type==='scr1'){ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();}
  if(p.type==='pic1'){ctx.save();if(o.round){ctx.beginPath();ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);ctx.clip();}paintPicture(ctx,p,scene,o,x,y,w,h);ctx.restore();}
  if(p.type==='wnd1')paintWindow(ctx,p,scene,x,y,w,h);
  if(p.type==='txt1'){ctx.save();paintText(ctx,p,scene,o,x,y,w,h);ctx.restore();}
  if(p.type==='prt1'){
   if(o.image)ctx.drawImage(o.image,x,y,w,h);
   else if(parts[p.name])paintScene(ctx,p.part,...parts[p.name]);
  }
  for(const child of p.children)visit(child,[w,h]);
  ctx.restore();
 }
 visit(tree(scene));
}
const canvas=document.createElement('canvas');
canvas.id='nativeHeader';canvas.setAttribute('aria-hidden','true');
document.querySelector('#play').append(canvas);
// Prepare the native panes on detached canvases. Painting labels on a canvas
// in the document can synchronize pending HTML style changes at turn handover.
function hudLayer(output){
 const layer=document.createElement('canvas');
 const pen=layer.getContext('2d');
 const display=output.getContext('2d');
 return {
  begin(width,height){
   if(layer.width!==width||layer.height!==height){layer.width=width;layer.height=height;}
   pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,width,height);
   return pen;
  },
  present(){
   display.globalCompositeOperation='copy';
   display.drawImage(layer,0,0);
  }
 };
}
const headerLayer=hudLayer(canvas);
let headerKey='';
const seats=[[0,74,224,255],[188,43,41,255]];
export function drawNativeHeader(data){
 lastHeader=data;const {hole,par,distance,wind,angle,players,specials}=data;
 const width=Math.round(innerWidth*devicePixelRatio),height=Math.round(innerHeight*devicePixelRatio);
 const key=JSON.stringify([width,height,revision,hole,par,distance,wind,Math.round(angle),players,specials]);
 if(key===headerKey)return;
 headerKey=key;
 const scale=Math.min(width/1920,height/1080),offset=(height-scale*1080)/2;
 const strip=Math.ceil(offset+scale*168);
 if(canvas.width!==width || canvas.height!==strip){canvas.width=width;canvas.height=strip;canvas.style.height=strip/devicePixelRatio+'px';}
 const ctx=headerLayer.begin(width,strip);
 ctx.setTransform(scale,0,0,scale,width/2,height/2);
 // Latin optical cell fit measured on the settled English HUD. Preserve the
 // native alignment and advances of the containing panes at other resolutions.
 const body={cellScale:.61,baselineShift:3.5};
 const parts={prt_glf_info_1s:[{t_info_00:{text:'Hole '+hole,cellScale:.70,advanceScale:1.18,baselineShift:4},t_info_01:{...body,text:'Par '+par},t_info_02:{...body,text:distance},t_info_03:{...body,text:wind},p_wind_arrow_00:{5:angle,visible:angle!==null}},[['open_info']]]};
 for(const [slot,p] of players.entries()){
  const tint=seats[p.seat];
  parts['prt_info_'+(slot+1)+'p']=[{
   p_chara_icon:{src:'/shell/'+p.id+'.png'},p_bg_chara:{tint},p_bg_up:{tint},p_flag_icon:{visible:false},
   t_name:{...body,text:p.name,edgeInset:.38},t_info:{...body,text:'Stroke '+p.stroke,edgeInset:.47,baselineShift:5,tint:[90,90,95,255]},t_score:{text:p.score===0?'±0':p.score>0?'+'+p.score:String(p.score)}
  },[['open'],['pos_score_center']]];
  if(specials)parts['prt_gauge_'+(slot+1)+'p']=[{s_gauge:{8:p.energy*3.44},p_ball_edge:{round:true},p_bg_ball:{round:true},p_inball:{round:true}},[]];
 }
 paintScene(ctx,'glf_d_screen_4p',{},[['pos_1screen']],parts);
 headerLayer.present();
 document.querySelector('#play').classList.add('layoutHeader');
}
export function titlePrompt(button){
 const layout=scenes.m_title,p=layout.panes.find(p=>p.name==='t_start'),t=p.transform;
 const [w,h]=layout.size;
 Object.assign(button.style,{width:'min('+t[8]/w*100+'vw,'+t[8]/h*100+'vh)',
  fontFamily:p.font.split('.')[0],fontWeight:'400',fontSize:'min('+p.metrics[1]/w*100+'vw,'+p.metrics[1]/h*100+'vh)'});
 const anim=layout.animations.m_title_press_a,track=anim.tracks.find(t=>t[0]==='t_start');
 const frames=Array.from({length:anim.frames+1},(_,i)=>({opacity:trackValue(track[4],i,track[3])/255}));
 button.animate(frames,{duration:anim.frames*1000/60,iterations:anim.loop?Infinity:1});
}

const clubCanvas=document.createElement('canvas');
clubCanvas.id='nativeClubs';clubCanvas.setAttribute('aria-hidden','true');
document.querySelector('#play').append(clubCanvas);
const clubLayer=hudLayer(clubCanvas);
let clubKey='';
export function drawNativeClubs(data){
 lastClubs=data;
 const {items,selected,yard,icon}=data,w=Math.round(innerWidth*devicePixelRatio),h=Math.round(innerHeight*devicePixelRatio);
 const key=[items.join('|'),selected,yard,icon,revision,w,h].join('/');
 if(clubKey===key)return;
 clubKey=key;
 const scale=Math.min(w/1920,h/1080),width=Math.ceil(w/2-660*scale);
 if(clubCanvas.width!==width||clubCanvas.height!==h){clubCanvas.width=width;clubCanvas.height=h;clubCanvas.style.width=width/devicePixelRatio+'px';}
 const ctx=clubLayer.begin(width,h);
 ctx.setTransform(scale,0,0,scale,width-w/2,h/2);

 // Slot spacing and selected row sizes come from the part's rest poses. Align
 // the complete bag inside the safe area, including rows beyond its eight slots.
 const gap=42;
 let y=220-gap*selected;
 for(let i=0;i<items.length;i++){
  const diff=i-selected,number=Math.abs(diff);
  const b={t_name:{text:items[i]},p_clubicon:{visible:!!icon,src:icon,mask:true,tint:clubMaskInk},t_yard:{text:yard,tint:[4,4,10,255]},p_efficon:{visible:false}};
  // The part array is a recycled list. Native names cover eight rows per side.
  // Project additional rows with the same recovered small-slot geometry.
  const offset=diff===0?0:-Math.sign(diff)*(74+gap*(number-1));
  ctx.save();ctx.translate(822+43,-(-60+y+offset));
  paintScene(ctx,'prt_clubslot',b,[[diff===0?'l_wait':'s_wait']]);
  ctx.restore();
 }
 clubLayer.present();
}

function canvasFor(node,id){
 let surface=node.querySelector('canvas');
 if(!surface){surface=document.createElement('canvas');surface.id=id;surface.setAttribute('aria-hidden','true');node.append(surface);}
 const w=Math.round(innerWidth*devicePixelRatio),h=Math.round(innerHeight*devicePixelRatio);
 if(surface.width!==w || surface.height!==h){surface.width=w;surface.height=h;}
 const ctx=surface.getContext('2d');
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
 const scale=Math.min(w/1920,h/1080);ctx.setTransform(scale,0,0,scale,w/2,h/2);
 return ctx;
}
let finderKey='';
export function renderFinder(value){
 lastFinder=value;const key=[value,revision,innerWidth,innerHeight].join('/');
 if(key===finderKey)return;
 finderKey=key;
 const node=document.getElementById('finderHud'),ctx=canvasFor(node,'nativeFinder');
 const [distance='',unit='',arrow='',height='']=value.trim().split(/\s+/);
 paintScene(ctx,'glf_rangefinder',{
  t_length:{text:'Distance'},t_l_num:{text:distance},t_yard:{text:unit},t_height:{text:'Elevation'},t_h_num:{text:arrow+' '+height},
  n_graph:{visible:false},n_arrow:{visible:false},n_operation:{visible:false}
 },[['default']]);
}
let eventId=0;
export function playLayoutEvent(scene,track,bindings,extra=[]){
 const serial=++eventId,parent=document.getElementById('nativeShotEvent')??document.createElement('div');
 if(!parent.isConnected){parent.id='nativeShotEvent';document.getElementById('play').append(parent);}
 const anim=scenes[scene]?.animations[scene+'_'+track];if(!anim?.frames)return;
 const started=performance.now();parent.hidden=false;
 function frame(now){
  if(serial!==eventId)return;
  const t=(now-started)*.06;
  if(t>anim.frames || document.querySelector('#console').hidden===false){parent.hidden=true;return;}
  const ctx=canvasFor(parent,'nativeEvent');
  paintScene(ctx,scene,bindings,[...extra,[track,t]]);requestAnimationFrame(frame);
 }
 frame(started);
}
export function nativeGuide(button){
 const s=scenes.prt_btn_guide,p=s.panes.find(p=>p.name==='t_btn_guide');
 const [w,h]=s.size,t=p.transform;
 button.classList.add('nativeGuide');
 Object.assign(button.style,{bottom:((h/2+t[1])/h*100)+'%',right:((w/2-t[0])/w*100)+'%',
 fontFamily:p.font.split('.')[0],fontWeight:'400',fontSize:(p.metrics[1]*.76/h*100)+'vh'});
}

export function mainMenuPanels(page,actions){
 const host=document.createElement('div');host.className='menuLayout';page.prepend(host);
 const movie=document.createElement('video');movie.loop=true;movie.muted=true;movie.playsInline=true;
 movie.src='/shell/panel-match.webm';movie.play().catch(()=>{});
 const base=scenes.m_topmenu;
 const src=(key)=>'/shell/panel-'+key+'.png';
 const row=(label,button,media,art)=>[{
  p_panel:{hit:button},p_movie:media,p_illust:art,
  p_icon:{visible:false},t_index:{text:label,cellScale:.76}
 },[button && button===focus?['request_focus',(nowFrame-focusAt)*.06]:['unfocus']]];
 const start=performance.now();let last=-1,focus,focusAt=start,nowFrame=start;
 function frame(now){
  if(!page.contains(host)){
   movie.pause();movie.removeAttribute('src');movie.load();
   return;
  }
  // Source VP9 panels advance at video cadence. Navigation focus redraws immediately.
  const i=Math.floor((now-start)/1000*30);
  if(last!==i||focus!==document.activeElement){
   if(focus!==document.activeElement)focusAt=now;
   last=i;nowFrame=now;focus=document.activeElement;const ctx=canvasFor(host,'nativeMainMenu');
   const play=base.panes.find(p=>p.name==='prt_panel_l_00');
   const options=base.panes.find(p=>p.name==='prt_button_r_01');
   const height=part=>scenes[part].panes.find(p=>p.name==='p_panel').transform[9];
   const gap=48,playHeight=height(play.part),optionHeight=height(options.part);
   ctx.save();ctx.translate(0,17-(optionHeight+gap)/2);
   paintScene(ctx,play.part,...row('Play Golf',actions[0],{video:movie,src:src('match')},{src:src('match_illust')}));
   ctx.restore();ctx.save();ctx.translate(11,(playHeight+gap)/2);
   paintScene(ctx,options.part,...row('Options',actions[1]));ctx.restore();

  }
  requestAnimationFrame(frame);
 }
 frame(start);
}

function optionRows(ctx,page,paused){
 const actions=[...page.querySelectorAll('button.choice')];
 const spacing=paused?62:110,scale=paused?.63:.9;
 actions.forEach((button,index)=>{
  ctx.save();ctx.translate(0,paused?-151+index*spacing:-305+index*spacing);
  ctx.scale(scale,scale);
  paintScene(ctx,'btn_option',{
   p_band:{hit:button},n_arrow:{visible:false},
   t_name:{text:button.querySelector('span').textContent,8:800,0:-590,cellScale:.92},
   t_txt:{text:button.querySelector('small')?.textContent,0:420}
  },[[button===document.activeElement?'focus':'unfocus']]);
  ctx.restore();
 });
}
function guideStrip(ctx){
 paintScene(ctx,'m_option',{n_bg:{visible:false},n_heading_01:{visible:false},n_explain:{visible:false}},[['open']],{
  prt_btnGuide:[{t_btn_guide:{0:900,align:0,text:'Ⓑ  Back        Ⓐ  Select',cellScale:.76}},[['normal']]]
 });
}
export function settingsPanel(page){
 const holder=document.createElement('div');holder.className='pauseHeader';page.before(holder);
 const draw=()=>{
  const ctx=canvasFor(holder,'nativePause');
  paintScene(ctx,'m_option',{n_heading_01:{0:-960,1:438},t_heading_01:{text:'Settings'},
   n_explain:{visible:false},p_bg_patt:{repeatDegrees:-10}},[['open']]);
  optionRows(ctx,page,false);guideStrip(ctx);
 };
 menuSurfaces.set(holder,draw);draw();
}
// glf_sd_menu and its nested original parts. The four-icon state is visible
// in the private traditional Rules of Play sequence at 96.1 seconds.
export function pauseHeader(page,selected){
 const holder=document.createElement('div');holder.className='pauseHeader';holder.setAttribute('aria-hidden','true');page.before(holder);
 const types=['score','rule','tut','give'],labels=['Scorecard','Rules','Controls','Quit'];
 const parts={};
 for(const [index,type] of types.entries()){
  const id=String(index).padStart(2,'0'),chosen=type===selected;
  parts['prt_icon_'+id]=[{p_bg:{round:true},p_icon:{src:'/shell/pause-'+type+'.png',mask:true}},[[(chosen?'on_':'off_')+type]]];
  parts['prt_wname_'+id]=[{t_wname:{text:labels[index]}},[[chosen?type:'off']]];
 }
 const draw=()=>{
  const ctx=canvasFor(holder,'nativePause');
  paintScene(ctx,'glf_sd_menu',{n_window:{visible:false},n_guide:{visible:false}},[['default'],['open']],{prt_top:[{},[['icon_4']],parts]});
  if(page.parentElement.dataset.state==='pause'){
   ctx.save();ctx.translate(0,47);
   paintScene(ctx,'glf_sdw_rule',{p_bg_patt:{repeatDegrees:-10},t_header:{text:'Paused',cellScale:.68},
    n_content:{1:-84},p_content_bg_b:{9:564},p_content_bg_w:{9:556}});
   ctx.restore();optionRows(ctx,page,true);guideStrip(ctx);return;
  }
  if(page.parentElement.dataset.state!=='pauseRules')return;
  // glf_sd_menu places the selected window on n_window_02.
  const panes=scenes.glf_sd_menu.panes;
  const window=panes.find(p=>p.name==='n_window').transform,slot=panes.find(p=>p.name==='n_window_02').transform;
  ctx.save();ctx.translate(window[0]+slot[0],-window[1]-slot[1]);
  paintScene(ctx,'glf_sdw_rule',{
   p_bg_patt:{repeatDegrees:-10},
   t_header:{text:page.querySelector('h1').textContent,font:'logona_h',cellScale:.60,baselineShift:9},
   t_content:{text:page.querySelector('.detail').innerText,cellScale:.69,advanceScale:.9,lineHeight:60,baselineShift:3,edgeInset:1}
  });
  ctx.restore();
 };
 menuSurfaces.set(holder,draw);draw();
}
const courseMaps=new Map();
function loadCourseMap(course,part){
 if(!courseMaps.has(course))courseMaps.set(course,fetch('/shell/'+course+'-holes.json').then(async response=>{
  if(!response.ok)throw Error('Course map '+response.status);
  scenes[part]=await response.json();repaint();
 }).catch(error=>{courseMaps.delete(course);console.warn(error);}));
}
export function ruleSelector(page,options,tee,setup,startRound){
 const holder=document.createElement('div');holder.className='ruleLayout';page.prepend(holder);
 const choices=[...page.querySelectorAll('[data-rule]')],back=page.querySelector('.back');
 const guides=[options,back,tee];
 for(const [i,type] of ['more','back','tee'].entries())guides[i].dataset.guide=type;
 const opening=performance.now();let focused=null,focusAt=opening,adjusted=null,adjustAt=0,direction=0,raf=0,drawn=-1,closingAt=null;
 const part='prt_course'+Number(setup.course.slice(6)),map=document.createElement('canvas');
 const bounds=scenes.m_course_setting.panes.find(p=>p.name===part).transform;
 map.width=bounds[8];map.height=bounds[9];loadCourseMap(setup.course,part);
 ruleMapSource='/shell/'+setup.course+'-map.png';holder.setAttribute('role','img');
 let mapKey='';
 function drawMap(){
  const key=[revision,setup.start,setup.holes].join('/');
  if(!scenes[part]||mapKey===key)return;
  holder.setAttribute('aria-label',page.querySelector('.context').textContent+' map, holes '+setup.start+' to '+(setup.start+setup.holes-1));
  mapKey=key;
  const cells={},states=[];
  for(let n=1;n<=18;n++){
   const status=n>=setup.start&&n<setup.start+setup.holes?'on':'off';
   // The native map only defines the on/off states. The start hole is part of
   // the selected round range, so give it the recovered on state as well.
   states.push(['h'+n+'_'+status]);
   cells['prt_hole_'+n]=[{t_number:{text:String(n),cellScale:.80}},[[status]]];
  }
  const ctx=map.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,map.width,map.height);
  ctx.translate(map.width/2,map.height/2);paintScene(ctx,part,{},states,cells);
  if(bitmap(ruleMapSource))holder.dataset.holes=String(Object.keys(cells).length);
 }
 const draw=()=>{
  if(!holder.isConnected)return;
  const now=performance.now(),elapsed=(now-opening)*.06;
  const ctx=canvasFor(holder,'nativeRules'),parts={};
  for(const [i,el] of choices.entries()){
   const selected=el===focused;
   const motions=selected?[['focus',((now-focusAt)*.06)%60]]:[['unfocus']];
   if(closingAt!==null)motions.push(['decide_all',(now-closingAt)*.06]);
   if(selected&&adjusted===el&&now-adjustAt<170)motions.push([direction<0?'arrow_l':'arrow_r',(now-adjustAt)*.06]);
   parts['slot_0'+i]=[{
    p_band:{src:'/shell/mode-band.png',hit:el},p_band_end:{src:'/shell/mode-end.png'},
    p_arrow_l:{src:'/shell/rule-arrow.png'},p_arrow_r:{src:'/shell/rule-arrow.png'},
    t_txt:{text:el.dataset.value,cellScale:.76},t_select:{text:el.dataset.label,cellScale:.72}
   },motions];
  }
  drawMap();
  const motion=closingAt===null?['open',elapsed]:['close',(now-closingAt)*.06];
  const transition=scenes.m_course_setting.animations['m_course_setting_'+motion[0]];
  const alpha=transition.tracks.find(([pane,kind])=>pane==='prt_btnGuide'&&kind==='FLVC');
  const opacity=String(Math.min(1,Math.max(0,trackValue(alpha[4],motion[1],alpha[3])/255)));
  for(const guide of guides)if(guide.style.opacity!==opacity)guide.style.opacity=opacity;
  // p_map_bg is authored with an ^r roughness sampler. The original screen
  // renders it as a softly lit warm surface; mapping roughness to visible
  // luminance incorrectly paints repeated emblems over the course map.
  paintScene(ctx,'m_course_setting',{p_random:{visible:false},p_map_bg:{plate:'#fffef0'},[part]:{visible:true,image:map}},[motion],{
   prt_rule_base:[{t_lv:{text:options.textContent==='Round rules'?'More rules':'Rule Details',cellScale:.76},
    p_grd:{src:'/shell/rule-shadow.png'},p_patt_check:{src:'/shell/rule-check.png',repeatDegrees:0}},[['btn_select_'+choices.length],['base_open',elapsed]],parts]
  });
 };
 const animate=()=>{
  raf=0;if(!holder.isConnected)return;
  const frame=Math.floor((performance.now()-focusAt)*.06);
  if(frame!==drawn){drawn=frame;draw();}
  if(closingAt!==null||choices.includes(focused)||performance.now()-opening<650)raf=requestAnimationFrame(animate);
 };
 const refresh=()=>{drawn=-1;if(!raf)animate();};
 for(const el of [...choices,options,back,tee]){
  el.addEventListener('focus',()=>{focused=el;focusAt=performance.now();refresh();});
  el.addEventListener('rulechange',e=>{adjusted=el;direction=e.detail;adjustAt=performance.now();refresh();});
 }
 menuSurfaces.set(holder,draw);animate();
 return ()=>{
  if(closingAt!==null)return;
  closingAt=performance.now();page.inert=true;
  for(const action of page.querySelectorAll('button'))action.disabled=true;
  refresh();
  const frames=scenes.m_course_setting.animations.m_course_setting_close.frames;
  setTimeout(()=>{if(holder.isConnected)startRound();},frames*1000/60);
 };
}

export function loadingTip(page){
 const host=document.createElement('div');host.className='tipLayout';host.setAttribute('role','status');
 const tip=['The standard number of strokes set for each hole.','The total of par for each hole is considered par for the course.'];
 host.setAttribute('aria-label','Loading. Tips. Par. '+tip.join(' '));page.append(host);
 const draw=()=>paintScene(canvasFor(host,'nativeTip'),'m_tips_loading',{
  t_tips:{text:'Tips'},t_title:{text:'Par'},t_main:{text:tip.join('\n')}
 });
 menuSurfaces.set(host,draw);draw();
}
export function scoreDetails(scroll){
 const host=document.createElement('div');host.className='scoreLayout';scroll.before(host);
 const tables=[...scroll.querySelectorAll('table')];
 const screen=scenes.glf_score_dtl;
 const names={albatross:'Hole in One/Albatross',eagle:'Eagle',birdie:'Birdie',par:'Par',bogie:'Bogey or worse'};
 const colours=Object.fromEntries(Object.keys(names).map(code=>{
  const pane=screen.panes.find(p=>p.name==='p_'+code);
  return [code,materialInk(screen.materials[pane.material].rgba)];
 }));
 const label=(text,style={})=>({text,cellScale:.78,...style});
 const relative=value=>value===''||value==null?'':Number(value)>0?'+'+value:Number(value)===0?'±0':String(value);
 let seat=0;
 const opened=performance.now();
 function draw(){
  if(!host.isConnected)return;
  const ctx=canvasFor(host,'nativeScorecard'),bindings={},parts={},totals=[0,0,0];
  for(const [code,title] of Object.entries(names))bindings['t_'+code]=label(title);
  bindings.p_albatross={src:'/shell/score-gold.png'};
  for(const [half,table] of tables.entries()){
   const prefix=half?'un':'up',suffix=half?'in':'out';
   for(const [i,row] of [...table.rows].slice(0,2).entries()){
    const key='t_'+prefix+'_'+(i?'par':'hole');
    bindings[key]=label(row.cells[0].textContent);
    for(let j=0;j<9;j++)bindings[key+'_num_0'+j]=label(row.cells[j+1].textContent);
    bindings['t_'+prefix+'_'+(i?'par_':'')+suffix]=label(row.cells[10].textContent);
   }
   if(half){
    bindings.t_un_total=label('TOTAL');
    bindings.t_un_par_total=label(String(Number(tables[0].rows[1].cells[10].textContent)+Number(table.rows[1].cells[10].textContent)));
   }
   for(let row=0;row<4;row++){
    const slot='prt_player_'+prefix+'_0'+row,idx=half*4+row;
    const pane=screen.panes.find(p=>p.name===slot);
    const values=row<3?table.rows[2+seat*3+row]:null,body={...pane.partBounds},panels={};
    const cells=values?[...values.cells]:[];
    const played=values&&cells.slice(1,10).some(cell=>cell.textContent!=='');
    const total=played?cells[10].textContent:'';
    if(row<3)totals[row]+=Number(total);
    const icon=cells[0]?.querySelector('img');
    body.p_chara_icon={...body.p_chara_icon,src:icon?.src,visible:!!icon};
    for(const key of ['p_playercol_00','p_playercol_01'])body[key]={...body[key],tint:seats[seat],visible:!!values&&(row===0||key.endsWith('01'))};
    body.t_total={...body.t_total,...label(row===2?relative(total):total,{tint:[12,12,12,255],cellScale:.88})};
    bindings['t_name_0'+idx]=row>0?label(cells[0]?.textContent,{align:2,0:half?-1137:-875,8:430}):label(cells[0].textContent);
    for(let j=0;j<9;j++){
     const cell=cells[j+1],code=cell?.dataset.result;
     panels['prt_panel_0'+j]=[{
      p_bg:{tint:colours[code??'par']},
      p_bg_gold:{visible:code==='albatross',src:'/shell/score-gold.png'},
      t_num:label(row===2?relative(cell?.textContent):cell?.textContent,{cellScale:.9})
     }];
    }
    parts[slot]=[body,[],panels];
    if(half)bindings['t_un_total_0'+row]=label(row===2?relative(totals[row]):row<2?String(totals[row]):'',{cellScale:.9});
   }
  }
  // The screen owns both slide and fade. Apply its authored open tracks once.
  paintScene(ctx,'glf_score_dtl',bindings,[['open',(performance.now()-opened)*.06],['supple_on']],parts);
 }
 const frame=()=>{draw();if(host.isConnected&&performance.now()-opened<500)requestAnimationFrame(frame);};
 menuSurfaces.set(host,draw);document.fonts.load('36px logona_u').then(fontsChanged);frame();
 return index=>{seat=index;draw();};
}

export function courseSelector(page,choices,preview,names,ids){
 const host=document.createElement('div');host.className='courseLayout';page.prepend(host);
 const footer=page.querySelector('.back');
 const started=performance.now();let selected=0,focusTime=started,descriptions={},lastFrame=-1;
 const guide=[{t_btn_guide:{text:'Ⓑ  Back      Ⓐ  OK',cellScale:.76}},[['normal']]];
 const redraw=()=>{
  if(!host.isConnected)return;
  const now=performance.now(),t=(now-started)*.06;
  const ctx=canvasFor(host,'nativeCourse');
  const parts={};
  choices.forEach((btn,i)=>{
   const chosen=i===selected,bindings={t_index:{text:names[i],advanceScale:.9},t_sub:{visible:false},
    p_band:{hit:btn,src:'/shell/mode-band.png'},p_band_end:{src:'/shell/mode-end.png'},p_focus:{src:'/shell/mode-focus.png'}};
   // The native unfocused band is transparent. Its pane still supplies the
   // full hit rectangle to pointer and assistive clients.
   parts['slot_0'+i]=[bindings,[[chosen?'focus':'unfocus',chosen?(now-focusTime)*.06:Infinity]]];
  });
  const mask={p_map:{plate:'transparent',hit:preview},n_score:{visible:false},prt_modebase:{visible:true},
   t_course_text:{text:descriptions[ids[selected]]??'',advanceScale:.88,baselineShift:7}};
  paintScene(ctx,'m_course_select',mask,[['open',t]],{
   prt_modebase:[{t_lv:{text:'Courses'}},[['btn_6'],['base_open',t]],parts],
   prt_btnGuide:guide
  });
 };
 menuSurfaces.set(host,redraw);
 fetch('/shell/course-text.json').then(r=>r.json()).then(data=>{descriptions=data;redraw();});
 const animate=()=>{
  if(!host.isConnected)return;
  const now=performance.now();
  if(now-started<800 || now-focusTime<1030){redraw();lastFrame=requestAnimationFrame(animate);}
  else lastFrame=-1;
 };
 choices.forEach((btn,i)=>{
  const prior=btn.onfocus;
  btn.onfocus=()=>{prior();selected=i;focusTime=performance.now();if(lastFrame<0)animate();};
 });
 footer.setAttribute('aria-label','Back');
 animate();
}

let pinAppearance='',pinLeft;
let guideViewport;
function sizePinGuide(){
 guideViewport={width:innerWidth,scale:Math.min(innerWidth/1920,innerHeight/1080),dpr:devicePixelRatio};
 pinAppearance='';
}
sizePinGuide();window.addEventListener('resize',sizePinGuide);
export function drawPinGuide(screenX,height){
 const canvas=document.getElementById('pinDirection');
 const {width,scale,dpr}=guideViewport;
 const px=Math.round(screenX*width);
 if(px!==pinLeft){canvas.style.left=px+'px';pinLeft=px;}
 // The source has three elevation strengths. Only the single-arrow drive
 // has a registered height, so retain one direction cue on other slopes.
 const direction=Math.abs(height)<1?'none':height>0?'up_1':'down_1';
 const key=direction+revision;
 if(key===pinAppearance)return;
 pinAppearance=key;
 const w=128,h=78,s=scale*dpr;
 canvas.width=Math.ceil(w*s);canvas.height=Math.ceil(h*s);
 canvas.style.width=w*scale+'px';canvas.style.height=h*scale+'px';
 const ctx=canvas.getContext('2d');ctx.setTransform(s,0,0,s,w*s*.25,h*s*.5);
 const bindings={n_flag_center:{1:0},p_flag:{0:0,1:0},n_height:{0:58,1:0}};
 if(direction!=='none')bindings.p_arr={src:scenes.glf_flag_mark.textures['height_'+(direction==='up_1'?'up':'down')+'_1^t'],mask:true};
 paintScene(ctx,'glf_flag_mark',bindings,[['arrow_'+direction]]);
}

// Render the travelling distance in the original part's 366 × 232 editing pane.
// The original shows the growing left portion of the carry mask until first contact.
const carryCanvas=document.createElement('canvas');
carryCanvas.id='nativeCarry';carryCanvas.setAttribute('aria-hidden','true');
document.getElementById('shotTravel').append(carryCanvas);
export function drawTravel({putt,carry,run,fraction,runFraction,landed}){
 const ctx=carryCanvas.getContext('2d'),scale=Math.min(innerWidth/1920,innerHeight/1080)*devicePixelRatio;
 const w=Math.ceil(390*scale),h=Math.ceil(160*scale);
 if(carryCanvas.width!==w || carryCanvas.height!==h){carryCanvas.width=w;carryCanvas.height=h;}
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.setTransform(scale,0,0,scale,w/2,110*scale);
 const text={cellScale:.76,outline:3},bodySize=32*text.cellScale;
 ctx.font=bodySize+'px Logona';const before=ctx.measureText(carry).width,after=run?ctx.measureText(run).width+7:0;
 const split=(before-after)*.5,length=252*Math.min(1,fraction),clip=length/252;
 paintScene(ctx,'prt_carry_run',{
  n_gauge_all:{visible:!putt},n_flag:{visible:false},
  p_base:{8:252},p_gauge:{8:249},p_carry:{8:length,uv:[0,0,clip,0,0,1,clip,1]},
  n_run:{visible:landed},p_run:{8:Math.max(0,Math.min(252-length,252*runFraction)),0:length,tint:[61,124,255,255]},
  t_total:{...text,text:putt?carry:'',tint:[75,130,255,255]},
  t_carry:{...text,text:putt?'':carry,0:split,tint:[255,158,26,255]},
  t_run:{...text,text:putt?'':run,0:split+7,tint:[76,137,255,255]}
 });
}

addEventListener('resize',drawMenuSurfaces);
document.addEventListener('focusin',()=>{if(document.querySelector('#console:is([data-state=settings],[data-state=pause])'))drawMenuSurfaces();});
