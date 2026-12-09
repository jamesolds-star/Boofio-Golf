// Logical controls use the owner's existing Gamepad API indices.
export const commands={0:'Confirm / shot',1:'Back',2:'Spin',3:'Grid',4:'Previous club',5:'Next club',6:'Shot plan',7:'Range finder',9:'Pause',10:'Special shot',12:'Up',13:'Down',14:'Left',15:'Right'};
const defaults=()=>({buttons:{},axes:[0,1],centres:[],invert:[false,false],deadzone:.45,rumble:true});
const storageKey='superrush.controllers.v1';
let saved={};
try{saved=JSON.parse(globalThis.localStorage?.getItem(storageKey)||'{}')||{};}catch{}
function persist(){try{globalThis.localStorage?.setItem(storageKey,JSON.stringify(saved));}catch{}}
const identities=new Map();
function deviceKey(pad){
 const id=pad.id||'Generic',mapping=pad.mapping||'',buttons=pad.buttons.length,axes=pad.axes.length;
 const current=identities.get(pad.index);
 if(current && current.id===id && current.mapping===mapping && current.buttons===buttons && current.axes===axes)return current.key;
 const family=JSON.stringify([id,mapping,buttons,axes]);
 const taken=new Set([...identities.values()].filter(item=>item.family===family).map(item=>item.ordinal));
 let ordinal=0;while(taken.has(ordinal))ordinal++;
 const key=ordinal?family+'#'+ordinal:family;
 identities.set(pad.index,{id,mapping,buttons,axes,family,ordinal,key});return key;
}
export function profile(pad){
 const key=deviceKey(pad);
 saved.profiles??={};
 return saved.profiles[key]??=defaults();
}
export function saveProfile(){persist();}
export function resetProfile(pad){Object.assign(profile(pad),defaults());persist();}
export const rawPads=()=>Array.from(navigator.getGamepads?.()||[]).filter(p=>p && p.connected!==false);
export const assigned=[null,null];
let paired=false;
export function mode(){return saved.mode||'auto';}
export function setMode(value){saved.mode=value;persist();}
export function independent(){return mode()==='dual'||(mode()==='auto'&&paired);}
export function assign(index,slot){
 const previous=assigned.findIndex(p=>p?.index===index);
 if(previous===slot)return;
 const raw=rawPads().find(p=>p.index===index);
 if(!raw)return;
 if(previous>=0)assigned[previous]=assigned[slot];
 assigned[slot]={index,id:raw.id||'Generic'};
}
export function samplePads(){
 const pads=rawPads();
 for(const index of identities.keys())if(!pads.some(p=>p.index===index))identities.delete(index);
 if(pads.length>=2)paired=true;
 const live=(p,a)=>a && p.index===a.index && (p.id||'Generic')===a.id;
 for(const p of pads){
  if(assigned.some(a=>live(p,a)))continue;
  const vacant=assigned.map(a=>!pads.some(q=>live(q,a)));
  let i=assigned.findIndex((a,n)=>vacant[n] && a?.id===(p.id||'Generic'));
  if(i<0)i=vacant.indexOf(true);
  if(i>=0)assigned[i]={id:p.id||'Generic',index:p.index};
 }
 return pads.map(raw=>{
  const cfg=profile(raw);
  const axes=cfg.axes.map((i,axis)=>{
   const n=(raw.axes[i]||0)-(cfg.centres[i]||0);
   return Math.abs(n)<=cfg.deadzone?0:Math.max(-1,Math.min(1,n))*(cfg.invert?.[axis]?-1:1);
  });
  const buttons=Array.from({length:17},(_,i)=>raw.buttons[cfg.buttons[i]??i]||{pressed:false,value:0});
  return {index:raw.index,id:raw.id||'Generic',buttons,axes,deadzone:cfg.deadzone,raw};
 });
}
export function ownerIndex(player,pads){
 if(independent())return assigned[player]?.index;
 return pads.find(p=>p.index===assigned[0]?.index)?.index??pads[0]?.index;
}
export function vibrate(pad){
 const actuator=pad?.vibrationActuator||pad?.hapticActuators?.[0];
 if(!actuator||!profile(pad).rumble)return false;
 try{
  const result=actuator.playEffect?.('dual-rumble',{duration:110,strongMagnitude:.35,weakMagnitude:.18})??actuator.pulse?.(.35,110);
  result?.catch(()=>{});return result!==undefined;
 }catch{return false;}
}

export function shotHaptics(player){
 const pads=samplePads(),index=ownerIndex(player,pads);
 const pad=pads.find(p=>p.index===index);
 if(pad)vibrate(pad.raw);
}
