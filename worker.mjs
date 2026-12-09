import game, {parseRange} from './game-worker.mjs';
export {GolfRoom, parseRange} from './game-worker.mjs';

const clipPath='/clips/ic9XGDPwtABWivgaluEXuJD3zSBzk-so/Mario-Bonny-Greens.mp4';
const clipKey='shared-clips/14153824024bc4445a0eb2f30f062a5b638189ab4d2021e59fcc7242155c5a73.mp4';

async function download(request,bucket){
  if(request.method!=='GET' && request.method!=='HEAD')return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  const info=await bucket.head(clipKey);
  if(!info)return new Response(null,{status:404});
  const headers=new Headers({
    'content-type':'video/mp4',
    'content-disposition':'attachment; filename="Mario-Bonny-Greens.mp4"',
    'accept-ranges':'bytes',
    'cache-control':'private, max-age=86400',
    'x-robots-tag':'noindex, nofollow, noarchive',
    'x-content-type-options':'nosniff',
    'etag':info.httpEtag
  });
  if(request.headers.get('if-none-match')===info.httpEtag)return new Response(null,{status:304,headers});
  const validator=request.headers.get('if-range');
  const range=parseRange(!validator||validator===info.httpEtag?request.headers.get('range'):null,info.size);
  if(range===false){
    headers.set('content-range','bytes */'+info.size);
    return new Response(null,{status:416,headers});
  }
  headers.set('content-length',String(range?.length??info.size));
  if(range)headers.set('content-range','bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+info.size);
  const init={status:range?206:200,headers};
  if(request.method==='HEAD')return new Response(null,init);
  const object=await bucket.get(clipKey,range?{range}:{});
  return object?new Response(object.body,init):new Response(null,{status:404});
}

export default {fetch(request,env,ctx){
  if(new URL(request.url).pathname===clipPath)return download(request,env.ASSETS_BUCKET);
  return game.fetch(request,env,ctx);
}};
