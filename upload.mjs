// Uses the signed-in Wrangler identity. Credentials are only sent to api.cloudflare.com.
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const account='2795ddf18e617ee12f3b6fac5b2dbf53',bucket='boofio-golf-assets';
const m=JSON.parse(await readFile('release.json'));
const files=new Map(Object.values(m.assets).flatMap(a=>a.storedEncoding==='gzip'?[a.gzip]:a.gzip?[a,a.gzip]:[a]).map(a=>[a.key,a]));
for(const a of files.values())if(a.clearance!=='owner-approved-public-game'||a.key!=='m15/'+a.sha256||!/^[0-9a-f]{64}$/.test(a.sha256))throw Error('Unapproved object');
const total=[...files.values()].reduce((n,a)=>n+a.bytes,0);
console.log('Manifest',m.release,'objects',files.size,'bytes',total);
if(['--estimate','--apply','--verify'].some(option=>process.argv.includes(option))){
 const credential=JSON.parse(execFileSync('node_modules/.bin/wrangler',['auth','token','--json'],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
 if(!credential.token)throw Error('Sign into Wrangler with R2 access');
 const auth={Authorization:'Bearer '+credential.token},base='https://api.cloudflare.com/client/v4/accounts/'+account+'/r2/';
 const metrics=await fetch(base+'metrics',{headers:auth});
 if(!metrics.ok)throw Error('Cannot verify account R2 usage: '+metrics.status);
 const usage=(await metrics.json()).result.standard,footprint=usage.published.payloadSize+usage.published.metadataSize+usage.uploaded.payloadSize;
 const inventoryURL=new URL(base+'buckets/'+bucket+'/objects');inventoryURL.searchParams.set('prefix','m15/');inventoryURL.searchParams.set('per_page','1000');
 const objects=new Map();let cursor;
 do{
  if(cursor)inventoryURL.searchParams.set('cursor',cursor);
  const response=await fetch(inventoryURL,{headers:auth});if(!response.ok)throw Error('Inventory status '+response.status);
  const page=await response.json();for(const o of page.result)objects.set(o.key,o);cursor=page.result_info?.cursor;
 }while(cursor);
 const extra=[...files.values()].reduce((n,a)=>n+(objects.has(a.key)?0:a.bytes),0);
 console.log('Existing account footprint',footprint,'additional manifest bytes',extra);
 if(process.argv.includes('--estimate'))process.exit(0);
 if(process.argv.includes('--apply')&&extra>0&&footprint+extra>=10e9)throw Error('R2 storage estimate exceeds free allowance');
 let index=0,added=0,reused=0;const list=[...files.values()];
 async function verify(url,a){const r=await fetch(url,{headers:auth,redirect:'error'});if(r.status===404){await r.body?.cancel();return false;}if(!r.ok){await r.body?.cancel();throw Error('Read status '+r.status);}const hash=createHash('sha256');let bytes=0;
  for await(const chunk of r.body){hash.update(chunk);bytes+=chunk.length;}if(bytes!==a.bytes||hash.digest('hex')!==a.sha256)throw Error('Object verification failed '+a.key);return true;}
 async function upload(a){const url=base+'buckets/'+bucket+'/objects/'+a.key;
  const known=objects.get(a.key);
  if(known && Number(known.size)===a.bytes && known.etag.replace(/"/g,'')===a.md5){reused++;return;}
  if(known){if(await verify(url,a)){reused++;return;}throw Error('Immutable object changed');}
  if(!process.argv.includes('--apply'))throw Error('Missing object '+a.key);
  const content=await readFile('deploy/releases/'+m.release+'/r2-assets/'+a.key);
  if(content.length!==a.bytes||createHash('sha256').update(content).digest('hex')!==a.sha256)throw Error('Staged bytes changed');
  const r=await fetch(url,{method:'PUT',redirect:'error',headers:{...auth,'Content-Type':a.mime,'Content-Length':String(a.bytes)},body:content});
  if(!r.ok){await r.body?.cancel();throw Error('Upload status '+r.status);}await r.body?.cancel();
  if(!await verify(url,a))throw Error('Verification missing');added++;
 }
 await Promise.all(Array.from({length:4},async()=>{while(index<list.length){const a=list[index++];for(let attempt=0;;attempt++){try{await upload(a);break;}catch(e){if(attempt>=3||!/status (429|5\d\d)|fetch failed|terminated/.test(e.message))throw e;await new Promise(r=>setTimeout(r,1200*2**attempt));}}if((added+reused)%40===0)console.log('Verified',added+reused,'of',files.size);}}));
 console.log('Verified',added+reused,'objects · created',added,'· reused',reused,'· account bytes before upload',footprint);
}
