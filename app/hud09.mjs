import {drawShotGauge} from './shot_gauge.mjs';
const el=id=>document.getElementById(id);
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const cache=new Map();
async function cropSprite(sprite,url){if(cache.has(sprite.file+'|'+sprite.uv))return cache.get(sprite.file+'|'+sprite.uv);const img=new Image();img.src=url(sprite.file);await img.decode();let src=img.src;if(sprite.uv){const [u,v,U,V]=sprite.uv,c=document.createElement('canvas');c.width=Math.max(1,Math.round((U-u)*img.width));c.height=Math.max(1,Math.round((V-v)*img.height));c.getContext('2d').drawImage(img,u*img.width,v*img.height,(U-u)*img.width,(V-v)*img.height,0,0,c.width,c.height);src=c.toDataURL();}cache.set(sprite.file+'|'+sprite.uv,src);return src;}
const slots=[
 {id:'nativeMapFrame',source:/glf_minimap_bg|glf_minimap/,name:/^(?:map|minimap)(?:frame|border|ring)$|^(?:frame|ring)(?:map|minimap)$/,aspect:(w,h)=>w>0&&h>0&&w/h>.8&&w/h<1.25},
 {id:'nativeClubFrame',source:/prt_clubslot|glf_clubslot/,name:/^(?:club|clubslot)(?:base|bg|frame)$|^club(?:back|panel)$/,aspect:(w,h)=>w>h*1.5}
];
export async function bindNativeHUD(data,url,bindings={}){const matches=[];for(const role of slots){const rows=(data.sprites||[]).filter(r=>role.source.test(r.source)&&role.aspect(r.width,r.height)&&[r.pane,r.material].some(n=>role.name.test(norm(n))));const unique=bindings[role.id]?.file?[bindings[role.id]]:[...new Map(rows.map(r=>[r.file+'|'+r.uv,r])).values()];if(unique.length===1){try{const im=el(role.id);im.src=await cropSprite(unique[0],url);im.hidden=false;matches.push({slot:role.id,source:unique[0].source,pane:unique[0].pane});}catch(e){console.warn('Native HUD',e);}}}return matches;}
const resolvedPortraits=new WeakMap();
function findPortrait(id,data){
 const aliases={mario:['mario','mar'],luigi:['luigi','lug'],luigi_original:['luigioverall','lugoverall'],mario_original:['mariooverall','maroverall'],luigi_opengolf:['luigiopen','lugopen'],mario_opengolf:['marioopen','maropen']};const names=aliases[id]||[norm(id)];const portrait=(data.textures||[]).find(r=>r.source==='layout/commonres/parts/prt_charaicon_all.bin' && names.includes(norm(r.name.split('^')[0].replace(/^icon_/,''))));
const exact=portrait || (data.textures||[]).find(r=>names.some(n=>norm(r.name)==='icon'+n||norm(r.name)===n&&r.source.includes('/face/')));let r=exact;if(!r){const options=(data.sprites||[]).filter(r=>/charaicon|player_icon|charasel_icon/.test(r.source)&&r.width/r.height>.5&&r.width/r.height<1.7&&names.some(n=>[r.pane,r.material].some(k=>['icon'+n,n+'icon','chara'+n,n].includes(norm(k)))));if(options.length===1)r=options[0];}return r;
}
export async function bindPortrait(id,target,data,url,isCurrent=()=>true,bindings={}){
 let resolved=resolvedPortraits.get(data);
 if(!resolved){resolved=new Map();resolvedPortraits.set(data,resolved);}
 if(!resolved.has(id))resolved.set(id,bindings['portrait:'+id]??findPortrait(id,data));
 const sprite=resolved.get(id);
 if(!sprite)return false;
 try{
  const src=await cropSprite(sprite,url);
  if(!isCurrent())return false;
  target.src=src;target.hidden=false;return true;
 }catch{return false;}
}
export function setupClubList(onSelect){const select=el('club'),list=el('clubList');lastClubState='';list.replaceChildren();for(const op of select.options){const btn=document.createElement('button');btn.type='button';btn.dataset.club=op.value;btn.textContent=op.textContent;btn.onclick=()=>{if(select.disabled)return;select.value=op.value;select.dispatchEvent(new Event('change'));onSelect?.();};list.append(btn);}}
export function hudText(node,value){
  const text=String(value);
  if(node.textContent!==text)node.textContent=text;
}
let lastClubState='';
export function updateGauge({reach,green,bend,addressLie,abbreviatedShape,capacity,displayUnit,puttFeet,shift,sections,landed,power,locked,phase,shape,risk,sweep,putt,range,driverYards,distance,lie,stroke,score,name}){
  drawShotGauge({reach,green,bend,addressLie,abbreviatedShape,capacity,displayUnit,puttFeet,shift,sections,landed,power,locked,phase,shape,risk,sweep,putt,range,driverYards,distance});
  hudText(el('activeLie'),lie);hudText(el('activeStroke'),'Stroke '+stroke);
  hudText(el('activeScore'),score===0?'±0':score>0?'+'+score:String(score));
  hudText(el('activeName'),name);
  const select=el('club'),key=select.value+'/'+select.disabled;
  if(key===lastClubState)return;
  lastClubState=key;
  for(const button of el('clubList').children){
    button.classList.toggle('selected',button.dataset.club===select.value);
    button.disabled=select.disabled;
  }
}

export async function bindClubIcon(club,target,url,bindings,isCurrent=()=>true){const r=bindings['club:'+club];if(!r){target.hidden=true;return false;}try{const src=await cropSprite(r,url);if(!isCurrent())return false;target.src=src;target.hidden=false;return true;}catch(e){target.hidden=true;return false;}}
