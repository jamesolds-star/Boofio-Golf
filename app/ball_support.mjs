// Highest centre of a radius-r sphere touching the triangles beneath its footprint.
// On a sloping plane the contact lies uphill of the centre by r*g/sqrt(1+g²).
// Sample gradients on either side of cell joins; evaluate the actual receiving
// surface at every candidate, retaining gaps and layered support selection.
export function sphereCentre(floor,x,z,r,height){
 if(!Number.isFinite(height))return height;
 const e=Math.min(r,.012);
 const xp=floor(x+e,z),xm=floor(x-e,z),zp=floor(x,z+e),zm=floor(x,z-e);
 const right=(xp-height)/e,left=(height-xm)/e,front=(zp-height)/e,back=(height-zm)/e;
 let centre=height+r;
 function face(dx,dz){
  if(!Number.isFinite(dx+dz))return;
  const k=r/Math.hypot(1,dx,dz),h=floor(x+k*dx,z+k*dz);
  if(Number.isFinite(h))centre=Math.max(centre,h+k);
 }
 face(right,front);
 if(Math.abs(left-right)+Math.abs(back-front)>.0001){
  face(left,back);face(left,front);face(right,back);
 }
 return centre;
}

// Exact upper contact of the sphere over a right-triangle height lattice.
// At a join the nearest point may be on a shared edge or a corner. Extending
// either face as an infinite plane there would raise the ball off the surface.
export function latticeCentre(x,z,r,grid,vertex){
 const {x0,z0,step,cols,rows}=grid;
 const gx=(x-x0)/step,gz=(z-z0)/step,reach=r/step;
 let best=-Infinity;
 function edge(ax,az,ah,bx,bz,bh){
  const ex=bx-ax,ez=bz-az,len=Math.hypot(ex,ez),ux=ex/len,uz=ez/len;
  const along=-ax*ux-az*uz,perp=ax*uz-az*ux,rr=r*r-perp*perp;
  if(rr<0)return;
  const grade=(bh-ah)/len;
  const q=Math.max(0,Math.min(len,along+Math.sqrt(rr)*grade/Math.hypot(1,grade)));
  const elevation=rr-(q-along)**2;
  if(elevation>=0)best=Math.max(best,ah+q*grade+Math.sqrt(elevation));
 }
 function face(i,j,upper,a,b,c){
  if(!Number.isFinite(a+b+c))return;
  const sign=upper?-1:1,ax=(i+Number(upper)-gx)*step,az=(j+Number(upper)-gz)*step;
  const dx=(b-a)/(sign*step),dz=(c-a)/(sign*step);
  const h=r/Math.hypot(1,dx,dz);
  const u=(h*dx-ax)/(sign*step),v=(h*dz-az)/(sign*step);
  if(u>=0&&v>=0&&u+v<=1){best=Math.max(best,a+(b-a)*u+(c-a)*v+h);return;}
  const bx=ax+sign*step,cz=az+sign*step;
  edge(ax,az,a,bx,az,b);edge(ax,az,a,ax,cz,c);edge(bx,az,b,ax,cz,c);
 }
 for(let j=Math.max(0,Math.floor(gz-reach));j<=Math.min(rows-1,Math.floor(gz+reach));j++){
  for(let i=Math.max(0,Math.floor(gx-reach));i<=Math.min(cols-1,Math.floor(gx+reach));i++){
   const b=vertex(i+1,j),c=vertex(i,j+1);
   const diagonal=(gx-i+gz-j-1)*step;
   if(diagonal<=r*Math.SQRT2)face(i,j,false,vertex(i,j),b,c);
   if(diagonal>=-r*Math.SQRT2)face(i,j,true,vertex(i+1,j+1),c,b);
  }
 }
 return best;
}
