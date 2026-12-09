// Spatially index projected triangles. Heights above the selected layer are ignored.
export function indexPlatform(obj) {
  const cells = new Map(), width = 12;
  const cell = x => Math.floor(x / width);
  for (const mesh of Array.isArray(obj)?obj:[obj]) {
    const vertices=[];
    for (const line of mesh.split(/\r?\n/)) {
      const words = line.trim().split(/\s+/);
      if (words[0] === 'v') vertices.push(words.slice(1,4).map(Number));
      if (words[0] !== 'f') continue;
      const polygon = words.slice(1).map(word => {
        const i = Number(word.split('/')[0]);
        return vertices[i < 0 ? vertices.length + i : i-1];
      });
      for (let i=1; i+1<polygon.length; i++) {
        const a=polygon[0], b=polygon[i], c=polygon[i+1];
        const ux=b[0]-a[0], uz=b[2]-a[2], vx=c[0]-a[0], vz=c[2]-a[2];
        const det=ux*vz-uz*vx;
        if (Math.abs(det)<1e-8) continue;
        const tri={a,ux,uz,vx,vz,det,uy:b[1]-a[1],vy:c[1]-a[1]};
        for(let x=cell(Math.min(a[0],b[0],c[0]));x<=cell(Math.max(a[0],b[0],c[0]));x++) {
          for(let z=cell(Math.min(a[2],b[2],c[2]));z<=cell(Math.max(a[2],b[2],c[2]));z++) {
            const key=x+','+z;
            if(!cells.has(key)) cells.set(key,[]);
            cells.get(key).push(tri);
          }
        }
      }
    }
  }
  return (x,z,ceiling) => {
    let best=-Infinity;
    for(const t of cells.get(cell(x)+','+cell(z)) || []) {
      const dx=x-t.a[0], dz=z-t.a[2];
      const u=(dx*t.vz-dz*t.vx)/t.det, v=(t.ux*dz-t.uz*dx)/t.det;
      if(Math.min(u,v,1-u-v)<-1e-7) continue;
      const y=t.a[1]+t.uy*u+t.vy*v;
      if(y<=ceiling && y>best) best=y;
    }
    return Number.isFinite(best) ? best : NaN;
  };
}
