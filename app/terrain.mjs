// Shared triangle interpolation (Three PlaneGeometry winding: a,b,d / b,c,d).
export function triangleHeight(a,b,d,c,u,v){return u+v<=1?a+(d-a)*u+(b-a)*v:c+(b-c)*(1-u)+(d-c)*(1-v);}
export function gridHeight(x,z,size,n,vertex){if(!Number.isFinite(x+z)||Math.abs(x)>size/2||Math.abs(z)>size/2)return NaN;let u=(x/size+.5)*n,v=(z/size+.5)*n;const i=Math.min(n-1,Math.floor(u)),j=Math.min(n-1,Math.floor(v));u-=i;v-=j;const a=vertex(i,j),b=vertex(i,j+1),d=vertex(i+1,j),c=vertex(i+1,j+1);if(u+v<=1){if(![a,b,d].every(Number.isFinite))return NaN;return triangleHeight(a,b,d,c,u,v);}if(![b,d,c].every(Number.isFinite))return NaN;return triangleHeight(a,b,d,c,u,v);}
export const validHeight=(h,voidCourse=false)=>Number.isFinite(h)&&(!voidCourse||h>-500);
