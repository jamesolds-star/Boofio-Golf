import * as T from 'three';
// Use visible shoe geometry, rather than the rig's proxy-marker elevation alone.
// A bounded subset of vertex indices is cached for each shoe. Each selected vertex
// is evaluated using the actual animated skin and the same ground as the ball.
const cache=new WeakMap();
function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
function samples(avatar){let a=cache.get(avatar);if(a)return a;a=[];avatar.traverse(o=>{if(!o.isMesh||!/shoe|feet|foot/i.test(o.name)||!visible(o))return;const p=o.geometry?.attributes?.position;if(!p||!o.getVertexPosition)return;const ids=new Set();const stride=Math.max(1,Math.floor(p.count/120));for(let i=0;i<p.count;i+=stride)ids.add(i);let min=Infinity;for(let i=0;i<p.count;i++)min=Math.min(min,p.getY(i));for(let i=0;i<p.count;i++)if(p.getY(i)<min+.04)ids.add(i);a.push({o,ids:[...ids]});});cache.set(avatar,a);return a;}
export function supportShoes(avatar,ground,baseY){avatar.updateMatrixWorld(true);const p=new T.Vector3();let max=-Infinity,count=0;for(const {o,ids} of samples(avatar)){if(!visible(o))continue;for(const i of ids){o.getVertexPosition(i,p);p.applyMatrix4(o.matrixWorld);const h=ground(p.x,p.z);if(Number.isFinite(h)){max=Math.max(max,h-p.y);count++;}}}if(count&&Number.isFinite(max)){const correction=T.MathUtils.clamp(max+.006,-2,2);avatar.position.y+=correction;avatar.updateMatrixWorld(true);return {method:'animated shoe vertices',count,correction,maxResidual:max-correction};}return null;}
