import {mkdir,readFile,writeFile,cp,readdir,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./',import.meta.url));
const manifest=JSON.parse(await readFile(path.join(root,'release.json')));
if(!manifest.release || !manifest.assets['/assets/game_terrain_library/course01/height.f32'])throw Error('Missing Bonny release');
const canonical=JSON.stringify(manifest.assets).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
if(createHash('sha256').update(canonical).digest('hex')!==manifest.release)throw Error('Asset manifest digest mismatch');
const routes={};
for(const [url,a] of Object.entries(manifest.assets)){
 if(!/^\/[\w./-]+$/.test(url)||url.includes('..')||a.clearance!=='owner-approved-public-game'||!a.sources?.length||!Number.isSafeInteger(a.bytes)||a.bytes<=0||a.key!=='m15/'+a.sha256||!/^[0-9a-f]{64}$/.test(a.sha256))throw Error('Unapproved route '+url);
 if(a.storedEncoding!==undefined && (a.storedEncoding!=='gzip'||!a.gzip))throw Error('Invalid stored encoding '+url);
 routes[url]=[a.key,a.bytes,a.mime];
 if(a.gzip){
  const g=a.gzip;
  if(g.clearance!==a.clearance||g.key!=='m15/'+g.sha256||!/^[0-9a-f]{64}$/.test(g.sha256)||!Number.isSafeInteger(g.bytes)||g.bytes<=0||g.bytes>=a.bytes)throw Error('Invalid transport variant '+url);
  routes[url].push(g.key,g.bytes);if(a.storedEncoding==='gzip')routes[url].push('gzip');
 }
}
const out=path.join(root,'dist');
await rm(out,{recursive:true,force:true});await mkdir(out);
for(const name of await readdir(path.join(root,'app'))){
 if(!/^(index\.html|[a-z0-9_]+\.(m?js|css))$/.test(name))throw Error('Unexpected application file '+name);
 const bytes=await readFile(path.join(root,'app',name));
 if(bytes.length>25*1024**2 || /\/(?:Users|home)\/[^/]+\//.test(bytes.toString()))throw Error('Nonportable source '+name);
 await writeFile(path.join(out,name),bytes);
}
for(const name of ['build/three.module.js','examples/jsm/controls/OrbitControls.js','examples/jsm/loaders/GLTFLoader.js','examples/jsm/libs/meshopt_decoder.module.js','examples/jsm/utils/BufferGeometryUtils.js','examples/jsm/utils/SkeletonUtils.js','LICENSE']){
 const dest=path.join(out,'three',name);await mkdir(path.dirname(dest),{recursive:true});await cp(path.join(root,'node_modules/three',name),dest);
}
const hash=createHash('sha256').update(manifest.release);
for(const name of (await readdir(path.join(root,'app'))).sort())hash.update(name).update(await readFile(path.join(root,'app',name)));
// Keep room compatibility tied to the game handler. The entry also serves a downloadable movie.
hash.update('worker.mjs').update(await readFile(path.join(root,'game-worker.mjs')));
for(const file of ['room.mjs','private-access.mjs','hole.json','wrangler.jsonc','package-lock.json'])hash.update(file).update(await readFile(path.join(root,file)));
const version=hash.digest('hex').slice(0,24);
await writeFile(path.join(root,'routes.json'),JSON.stringify({version,manifest:manifest.release,routes}));
await writeFile(path.join(out,'release-id'),version);
console.log('Application',version,Object.keys(routes).length,'pinned asset routes');
