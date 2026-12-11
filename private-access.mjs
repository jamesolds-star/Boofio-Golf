import {digest,token} from './room.mjs';

const cookieName='golf_participant',week=7*86400000;
export const protocol=1;
const adjectives=['amber','brisk','bright','calm','clear','cool','crisp','dawn','gold','green','happy','hazy','misty','quiet','rosy','sunny'];
const nouns=['bay','birch','brook','cedar','cliff','cloud','dune','fern','glen','grove','hill','lake','maple','palm','pine','ridge'];
const alphabet='abcdefghjkmnpqrstuvwxyz23456789';
export function roomName(){
 const r=crypto.getRandomValues(new Uint8Array(6));
 return adjectives[r[0]%adjectives.length]+'-'+nouns[r[1]%nouns.length]+'-'+Array.from(r.subarray(2),n=>alphabet[n%alphabet.length]).join('');
}
export function normalizeRoom(value){
 if(typeof value!=='string'||value.length>60)return null;
 const name=value.trim().toLowerCase().replace(/[\s-]+/g,'-');
 return /^[a-z]{2,12}-[a-z]{2,12}-[a-z2-9]{4}$/.test(name)?name:null;
}
export function cleanName(value){
 if(typeof value!=='string')return null;
 const name=value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim();
 return [...name].length>=1&&[...name].length<=24?name:null;
}
export const json=(value,status=200,headers={})=>Response.json(value,{status,headers:{'cache-control':'private, no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff',...headers}});
export const fail=(message,status=400)=>json({error:message},status);
const object=(env,name)=>env.ROOMS.get(env.ROOMS.idFromName(name));
export const roomObject=(env,name)=>object(env,'standard-room-v1:'+name);
const sessionObject=(env,sid)=>object(env,'participant-v1:'+sid);
export const call=(stub,path,data)=>stub.fetch('https://internal/'+path,{method:'POST',body:JSON.stringify(data)});
const flags='; Path=/; HttpOnly; Secure; SameSite=Strict';
const cookieValue=req=>(req.headers.get('cookie')||'').split(/;\s*/).find(p=>p.startsWith(cookieName+'='))?.slice(cookieName.length+1);
async function readBody(req){
 if(Number(req.headers.get('content-length'))>1024)throw Error();
 const reader=req.body?.getReader();if(!reader)return {};
 const decoder=new TextDecoder(),parts=[];let n=0;
 for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>1024){await reader.cancel();throw Error();}parts.push(decoder.decode(value,{stream:true}));}
 const text=parts.join('')+decoder.decode();const parsed=text?JSON.parse(text):{};
 if(!parsed||Array.isArray(parsed)||typeof parsed!=='object')throw Error();return parsed;
}
export async function publicMultiplayer(req,env,u,build){
 const p=u.pathname,member=/^\/api\/rooms\/([^/]+)\/(join|socket|leave|close)$/.exec(p);
 if(p!=='/api/session'&&p!=='/api/rooms'&&!member)return fail('Unknown route',404);
 const action=member?.[2]??(p==='/api/session'?'session':'create');
 if(req.method!==(action==='socket'?'GET':'POST'))return fail('Method unavailable',405);
 if(req.headers.get('origin')!==u.origin)return fail('Same-origin room request required',403);
 if(!env.ROOMS)return fail('The room service is unavailable.',503);
 let id;
 if(member){try{id=normalizeRoom(decodeURIComponent(member[1]));}catch{}if(!id)return fail('Enter a name like sunny-pine-k3az.');}
 if(action==='socket'&&req.headers.get('upgrade')?.toLowerCase()!=='websocket')return fail('WebSocket required',426);
 let body;try{body=await readBody(req);}catch{return fail('Invalid room request');}
 if(['create','join','socket'].includes(action)&&(action==='socket'?u.searchParams.get('v'):body.version)!==build.version)return fail('Reload to use the current game version.',409);
 const cookie=cookieValue(req),sid=/^[0-9a-f]{48}$/.test(cookie??'')?await digest(cookie):null;
 if(action==='session'){
  const name=cleanName(body.displayName);if(!name)return fail('Use a display name of 1–24 characters.');
  if(sid){const r=await call(sessionObject(env,sid),'session/open',{name});if(r.status!==401)return r;}
  const value=token(),fresh=await digest(value),r=await call(sessionObject(env,fresh),'session/issue',{sid:fresh,name});
  if(!r.ok)return r;
  return json(await r.json(),200,{'set-cookie':cookieName+'='+value+'; Max-Age=604800'+flags});
 }
 if(!sid)return fail('Enter a display name to open Online Multiplayer.',401);
 const store=sessionObject(env,sid);
 if(action==='socket'){
  const r=await call(store,'session/identity',{id});if(!r.ok)return r;
  return roomObject(env,id).fetch('https://internal/socket',{headers:{upgrade:'websocket','x-identity':JSON.stringify(await r.json())}});
 }
 return call(store,'session/'+action,{id,version:build.version,manifest:build.manifest});
}
export async function handleSession(ctx,env,action,req){
 const db=ctx.storage,input=await req.json(),now=Date.now();
 let session=await db.get('session');
 if(action==='issue'){
  if(session)return fail('Session already in use.',409);
  session={sid:input.sid,name:input.name,expires:now+week,room:null,attempts:[]};
  await db.put('session',session);await db.setAlarm(session.expires);
  return json({displayName:session.name,room:null});
 }
 if(!session||session.expires<=now)return fail('Enter a display name to reconnect.',401);
 const identity=()=>({sid:session.sid,name:session.name,expires:session.expires});
 const route=(name,path)=>call(roomObject(env,name),path,{id:name,...identity(),version:input.version,manifest:input.manifest});
 if(action==='identity')return session.room===input.id?json(identity()):fail('Join this room first.',403);
 if(action==='open'){
  session.name=input.name;
  if(session.room){const r=await route(session.room,'member');if(r.status===404||r.status===403)session.room=null;}
  await db.put('session',session);return json({displayName:session.name,room:session.room});
 }
 if(action==='close'||action==='leave'){
  if(session.room!==input.id)return action==='leave'?json({ok:true}):fail('Join this room first.',403);
  const r=await route(input.id,action);
  if(r.ok||r.status===404){session.room=null;delete session.claim;await db.put('session',session);return json({ok:true});}
  return r;
 }
 if(action!=='join'&&action!=='create')return fail('Unknown session action',404);
 if(session.room){
  const r=await route(session.room,'member');
  if(r.ok){
   const membership=await r.json();
   return action==='create'&&membership.host||session.room===input.id?json({id:session.room}):fail('Leave your current room before joining another.',409);
  }
  if(r.status!==403&&r.status!==404)return r;
  session.room=null;await db.put('session',session);
 }
 session.attempts=session.attempts.filter(a=>a.t>now-600000);
 if(session.attempts.length>=40||action==='create'&&session.attempts.filter(a=>a.action==='create').length>=8)return fail('Please wait before opening another room.',429);
 session.attempts.push({action,t:now});
 for(let attempt=0;attempt<5;attempt++){
  const name=action==='create'?session.claim??roomName():input.id;
  if(action==='create')session.claim=name;
  await db.put('session',session);
  const r=await route(name,action);
  if(r.ok){session.room=name;delete session.claim;await db.put('session',session);return json({id:name},action==='create'?201:200);}
  if(action!=='create'||r.status!==409)return r;
  delete session.claim;
 }
 await db.put('session',session);return fail('Could not allocate a room name. Try again.',503);
}
