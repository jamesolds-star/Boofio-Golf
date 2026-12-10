import {digest,token} from './room.mjs';

const encoder=new TextEncoder();
const day=86400000;
const hash=value=>crypto.subtle.digest('SHA-256',encoder.encode(value));
const object=(env,name)=>env.ROOMS.get(env.ROOMS.idFromName(name));
const internal=(stub,path,data)=>stub.fetch('https://private/'+path,{method:'POST',body:JSON.stringify(data)});
const cookieFlags='; Path=/; HttpOnly; Secure; SameSite=Strict';
export const clearCookie='golf_access=; Max-Age=0'+cookieFlags;
export const activeRoom=(env,version)=>object(env,'private-play-v1:'+version);
function generation(env,role){
 return digest(JSON.stringify([env.ACCESS_SECRET,role,role==='host'?env.HOST_CODE:env.GAME_PASSWORD]));
}
export async function currentSession(req,env){
 const value=(req.headers.get('cookie')??'').split(/;\s*/).find(v=>v.startsWith('golf_access='))?.slice(12);
 if(!value)return null;
 let legacy=null;
 if(!/^[0-9a-f]{48}$/.test(value)){
  // Accept an unexpired M15 owner cookie only after verifying its original signature.
  const match=/^host\.(\d{13})\.([0-9a-f]{64})$/.exec(value);
  if(!match||Number(match[1])<=Date.now())return null;
  const key=await crypto.subtle.importKey('raw',encoder.encode(env.ACCESS_SECRET),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  const signature=Uint8Array.from(match[2].match(/../g),v=>parseInt(v,16));
  if(!await crypto.subtle.verify('HMAC',key,signature,encoder.encode('host.'+match[1])))return null;
  legacy={role:'host',expires:Number(match[1]),generation:await generation(env,'host')};
 }
 const sid=await digest(value),r=await internal(object(env,'session:'+sid),'session',{legacy});
 if(!r.ok)return null;const s=await r.json();
 if(s.expires<=Date.now()||s.generation!==await generation(env,s.role))return null;
 return {...s,sid};
}
export async function signIn(req,env,input,json){
 const role=input.role==='host'?'host':'guest',expected=role==='host'?env.HOST_CODE:env.GAME_PASSWORD;
 if(!expected)return json({error:'Sign-in unavailable'},503);
 const candidate=role==='host'?input.code:input.password;
 const [given,wanted]=await Promise.all([hash(typeof candidate==='string'?candidate:''),hash(expected)]);
 const valid=crypto.subtle.timingSafeEqual(given,wanted);
 const address=req.headers.get('cf-connecting-ip')??'loopback';
 const bucket=await digest(JSON.stringify([env.ACCESS_SECRET,role,address]));
 const attempt=await internal(object(env,'attempt:'+bucket),'attempt',{valid});
 if(!attempt.ok)return json({error:'Please try again shortly'},429,{'retry-after':'60'});
 if(!valid)return json({error:'Sign-in unsuccessful'},403);
 const value=token(),sid=await digest(value);
 await internal(object(env,'session:'+sid),'issue',{role,expires:Date.now()+7*day,generation:await generation(env,role)});
 return json({ok:true},200,{'set-cookie':'golf_access='+value+'; Max-Age=604800'+cookieFlags});
}
export async function revoke(env,s){
 await internal(object(env,'session:'+s.sid),'revoke',{expires:s.expires});
}
export async function stillCurrent(env,session){
 return session.expires>Date.now()&&session.generation===await generation(env,session.role);
}
// Each login bucket and browser session uses its own disposable Durable Object.
export async function handleAccess(ctx,path,req){
 const data=await req.json(),db=ctx.storage;
 if(path==='/attempt'){
  const now=Date.now();let attempts=await db.get('attempts');
  if(!attempts||attempts.until<=now)attempts={count:0,until:now+60000};
  if(attempts.count>=6)return new Response(null,{status:429});
  if(!data.valid){attempts.count++;await db.put('attempts',attempts);await db.setAlarm(attempts.until);}
 }else if(path==='/issue'||path==='/revoke'){
  await db.put('session',path==='/issue'?data:{revoked:true});await db.setAlarm(data.expires);
 }else if(path==='/session'){
  let s=await db.get('session');
  if(!s&&data.legacy){s=data.legacy;await db.put('session',s);await db.setAlarm(s.expires);}
  return s&&!s.revoked?Response.json(s):new Response(null,{status:403});
 }
 return new Response(null,{status:204});
}
