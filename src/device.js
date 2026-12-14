// Touch laptops still get the desktop layout. iPadOS can report itself as macOS.
function deviceClass(nav,display,coarse){
 const ua=nav.userAgent||'',touch=nav.maxTouchPoints>0;
 if(/iPad|Tablet|PlayBook|Silk\//i.test(ua)||touch&&/MacIntel/.test(nav.platform)&&nav.maxTouchPoints>1)return 'tablet';
 if(/iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)||nav.userAgentData?.mobile)return 'phone';
 if(/Android/.test(ua))return 'tablet';
 if(touch&&coarse&&!/Windows NT/.test(ua))return Math.min(display.width,display.height)<600?'phone':'tablet';
 return 'desktop'
}
const device=deviceClass(navigator,screen,matchMedia('(pointer: coarse)').matches);
const portable=device!=='desktop';
document.documentElement.dataset.device=device;
function displayBudget(software){
 const cap=device==='phone'?610000:device==='tablet'?870000:2650000;
 const max=software?.73:portable?1.28:1.5;
 let scale=1,cost=0,samples=0,last=0,fast=0;
 return (w,h,active)=>{
  const now=performance.now(),elapsed=now-last;last=now;
  if(active&&elapsed>2&&elapsed<260){
   cost+=elapsed;samples++;
   if(samples===28){
    const frame=cost/samples;
    fast=frame<(portable?25:19)?fast+1:0;
    if(frame>(portable?39:29))scale=Math.max(.68,scale-.1);
    else if(fast>=3){scale=Math.min(1,scale+.05);fast=0}
    samples=0;cost=0;
   }
  }
  return Math.round(100*Math.min(devicePixelRatio,max,Math.sqrt(cap/(w*h)))*scale)/100
 }
}

// Index opaque scenery in horizontal cells once. Clip the chase boom against
// the nearest solid face along the sight line, including the elevated decks.
function cameraClearance(){
 const cells=new Map(),key=(x,z)=>x*4096+z;
 function add(x,y,z,w,h,d,yaw){
  if(Math.max(w,d)<1||h<.38||Math.min(w,d)<.065||h<1&&y<1.3)return;
  const cos=Math.cos(yaw),sin=Math.sin(yaw),ex=(Math.abs(cos*w)+Math.abs(sin*d))*.5+.3,ez=(Math.abs(sin*w)+Math.abs(cos*d))*.5+.3;
  const item={x,y,z,cos,sin,h:[w/2+.18,h/2+.18,d/2+.18],frame:0};
  for(let a=Math.floor((x-ex)/16);a<=Math.floor((x+ex)/16);a++)
   for(let b=Math.floor((z-ez)/16);b<=Math.floor((z+ez)/16);b++){
    const k=key(a,b);if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(item)
   }
 }
 let frame=0;
 function shorten(eye,target){
  const v=eye.clone().sub(target),len=v.length();
  if(len<1||len>120)return;
  let stop=1;frame++;
  for(let i=0,n=Math.ceil(len/5);i<=n;i++){
   const list=cells.get(key(Math.floor((target.x+v.x*i/n)/16),Math.floor((target.z+v.z*i/n)/16)));
   if(!list)continue;
   for(const o of list){
    if(o.frame===frame)continue;o.frame=frame;
    const x=target.x-o.x,z=target.z-o.z,c=o.cos,s=o.sin;
    const p=[c*x-s*z,target.y-o.y,s*x+c*z],dir=[c*v.x-s*v.z,v.y,s*v.x+c*v.z];
    let lo=0,hi=stop;
    for(let k=0;k<3;k++){
     if(Math.abs(dir[k])<1e-6){if(Math.abs(p[k])>o.h[k])hi=-1;continue}
     const a=(-o.h[k]-p[k])/dir[k],b=(o.h[k]-p[k])/dir[k];
     lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
    }
    if(hi>=lo&&lo>0)stop=Math.min(stop,lo)
   }
  }
  if(stop<1)eye.copy(target).addScaledVector(v,Math.max(.3/len,stop-.21/len))
 }
 return {add,shorten}
}
