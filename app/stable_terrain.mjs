import {gridHeight,validHeight} from './terrain.mjs';
// Collision is independent of render LOD, and never changes when a patch moves.
export function nativeHeight(c,h,x,z){const n=c.resolution;return gridHeight(x,z,c.world_size,n,(i,j)=>{const v=h[Math.min(j,n-1)*n+Math.min(i,n-1)];return validHeight(v,c.id==='course08')?v:NaN;});}
export function terrainSlope(ground,x,z,e=.25){const h=ground(x,z);if(!Number.isFinite(h))return null;const f=(a,b)=>{const v=ground(a,b);return Number.isFinite(v)?v:h;};return {dx:(f(x+e,z)-f(x-e,z))/(2*e),dz:(f(x,z+e)-f(x,z-e))/(2*e)};}
// Screen-space ball sizing, separate from physics radius and capped at near range.
export function displayRadius(distance,fov,height,minPixels=8,radius=.022){return Math.min(radius*6,Math.max(radius*1.65,distance*Math.tan(fov*Math.PI/360)*minPixels/Math.max(1,height)));}
