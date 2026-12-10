import {digest,token} from './room.mjs';

const week=7*86400000;
const cookieName='golf_network_seat';
const flags='; Path=/; HttpOnly; Secure; SameSite=Strict';
export const clearCookie=cookieName+'=; Max-Age=0'+flags;
const object=(env,name)=>env.ROOMS.get(env.ROOMS.idFromName(name));
export const activeRoom=(env,version)=>object(env,'network-room-v1:'+version);
const sessionStore=(env,sid)=>object(env,'network-session-v1:'+sid);
const internal=(stub,path,data)=>stub.fetch('https://private/'+path,{method:'POST',body:JSON.stringify(data)});

export function canonicalIP(value){
 if(typeof value!=='string'||!value)return null;
 if(/^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(value)){
  return value.split('.').every(n=>Number(n)<=255)?value:null;
 }
 if(!value.includes(':')||!/^[0-9A-Fa-f:.]+$/.test(value))return null;
 try{return new URL('http://['+value+']/').hostname.slice(1,-1);}catch{return null;}
}
function addresses(value){
 if(typeof value!=='string')return null;
 const entries=value.split(',').map(v=>canonicalIP(v.trim()));
 return entries.every(Boolean)?new Set(entries):null;
}
export function networkRole(address,env){
 const hosts=addresses(env.MULTIPLAYER_HOST_IPS),guests=addresses(env.MULTIPLAYER_GUEST_IPS);
 if(!hosts||!guests||[...guests].some(ip=>hosts.has(ip)))return null;
 return hosts.has(address)?'host':guests.has(address)?'guest':null;
}
export function clientAddress(req){
 if(req.headers.has('cf-worker'))return null;
 const peer=canonicalIP(req.headers.get('cf-connecting-ip'));
 if(!peer||peer==='2a06:98c0:3600::103')return null;
 if(peer.includes('.')&&Number(peer.split('.')[0])>=240){
  const v6=canonicalIP(req.headers.get('cf-connecting-ipv6'));
  return v6?.includes(':')&&v6!=='2a06:98c0:3600::103'?v6:null;
 }
 return peer;
}
export async function currentSession(req,env,peer,role){
 if(!role)return null;
 const value=(req.headers.get('cookie')??'').split(/;\s*/).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1);
 if(!value||!/^[a-f0-9]{48}$/.test(value))return null;
 const sid=await digest(value),response=await internal(sessionStore(env,sid),'session',{});
 if(!response.ok)return null;
 const record=await response.json();
 return record.expires>Date.now()&&record.role===role&&record.peer===peer?{...record,sid}:null;
}
export async function admit(env,peer,role,session,json){
 if(session)return json({role});
 const value=token(),sid=await digest(value);
 const record={role,peer,expires:Date.now()+week};
 const r=await internal(sessionStore(env,sid),'issue',record);
 if(!r.ok)return json({error:'Seat unavailable'},503);
 return json({role},200,{'set-cookie':cookieName+'='+value+'; Max-Age=604800'+flags});
}
export function stillCurrent(env,s){
 return s&&s.expires>Date.now()&&networkRole(s.peer,env)===s.role;
}
export async function revoke(env,s){
 await internal(sessionStore(env,s.sid),'revoke',{});
}
export async function handleAccess(ctx,path,req){
 const db=ctx.storage;
 if(path==='/issue'){const data=await req.json();await db.put('session',data);await db.setAlarm(data.expires);}
 else if(path==='/revoke'){await db.delete('session');await db.deleteAlarm();}
 else if(path==='/session'){const s=await db.get('session');return s?Response.json(s):new Response(null,{status:403});}
 return new Response(null,{status:204});
}
