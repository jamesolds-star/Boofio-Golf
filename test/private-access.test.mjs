import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../game-worker.mjs';
import build from '../routes.json' with {type:'json'};
import {gzipSync} from 'node:zlib';
test('anonymous start is independent of room bindings, legacy cookies and access credentials', async()=>{
 const env={STATIC:{fetch:()=>new Response('public golf')}};
 const request=p=>new Request('https://golf.test'+p,{headers:{Cookie:'golf_guest=expired'}});
 assert.equal(await (await worker.fetch(request('/'),env)).text(),'public golf');
 assert.equal((await worker.fetch(request('/api/release'),env)).status,200);
 assert.equal((await worker.fetch(request('/api/access'),env)).status,404);
});
test('compressed-only terrain preserves identity, byte ranges and representation validators',async()=>{
 const text=new TextEncoder().encode('original terrain array');const compressed=gzipSync(text);
 const path='/test-terrain',id='a'.repeat(64),gz='b'.repeat(64);
 build.routes[path]=['m15/'+id,text.length,'application/octet-stream','m15/'+gz,compressed.length,'gzip'];
 const env={ASSETS_BUCKET:{async get(key){
  assert.equal(key,'m15/'+gz);return {size:compressed.length,body:new Response(compressed).body};
 }}};
 const get=headers=>worker.fetch(new Request('https://golf.test'+path,{headers}),env);
 try{
  assert.equal(await (await get({})).text(),'original terrain array');
  const partial=await get({Range:'bytes=3-6'});assert.equal(partial.status,206);assert.equal(await partial.text(),'gina');
  assert.equal((await get({'If-None-Match':'"'+id+'"'})).status,304);
  const packed=await get({'Accept-Encoding':'gzip'});assert.equal(packed.headers.get('etag'),'"'+gz+'"');assert.deepEqual(Buffer.from(await packed.arrayBuffer()),compressed);
 }finally{delete build.routes[path];}
});
