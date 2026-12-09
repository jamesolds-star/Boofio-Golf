// Pure vector helpers tested without the browser. Shaft direction points towards
// the head, not necessarily from the right hand to the left: the putter reverses it.
const norm=v=>{const n=Math.hypot(...v);return n>1e-8?v.map(x=>x/n):null;};
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export function fitShaftAxis(left,right,head){const mid=left.map((x,i)=>(x+right[i])*.5),target=norm(head.map((x,i)=>x-mid[i]));if(!target)return null;let hand=norm(left.map((x,i)=>x-right[i]));if(!hand)return target;let d=dot(hand,target);if(d<0){hand=hand.map(x=>-x);d=-d;}const blend=d>.65?.25+.35*Math.min(1,(d-.65)/.35):0;return norm(target.map((x,i)=>x*(1-blend)+hand[i]*blend));}
