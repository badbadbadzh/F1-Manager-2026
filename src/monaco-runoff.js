// Estimated coordinates are in local east, south, height coordinates. The mouths
// share the race surface's station samples. A straight-through road cannot
// use normal offsets of the racing curve (they fold over at the chicanes).
const monacoPadSamples=new Map();
const monacoEscapes=[
 {turn:1,start:197,end:222,side:1,
  rim:[[113.4,-104,7.59],[111,-122,8.12],[107,-137,8.57],[121,-141,8.59],[125,-129,8.34],[127,-118,8.17]],
  keep:[[118,-117,16,46,.18]],endWall:4},
 {turn:5,start:1090,end:1113,side:1,
  rim:[[701,-574,27.12],[711,-588,26.79],[719,-599,26.51],[729,-591,26.46],[716,-576,26.51]],
  keep:[[710,-579,15,39,-.65]],endWall:4},
 {turn:10,start:2071,end:2165,side:-1,
  rim:[[436,-142.5,2.86],[418,-139,2.75],[399,-135.6,2.66],[391,-132.3,2.60]],
  keep:[[419,-129,51,22,.13],[395,-128,19,12,.13]]},
 {turn:15,start:2695,end:2756,side:1,
  rim:[[206,213,2.30],[208,222,2.31],[206,230,2.31],[201,237,2.32],[190,244,2.33]],
  keep:[[196,227,22,31,-.38]],endWall:2}
];
function buildMonacoRunoffs({T,V,put,beam,scene,quad,landmarks,groundMesh,surface,material,asphalt,slab,concrete,wire,wall,white,vermilion,darkWall,boards,roadXYZ,boundary,marshalPanels}){
 const yellow=material(0xf6bf30),smudge=material(0x31343a,{transparent:true,opacity:.56,depthWrite:false});
 const turquoise=material(0x237d7e,{roughness:.92,map:slab.map});
 const steel=0x414852,up=(p,h)=>V(p.x,p.y+h,p.z),red=0xd62931;
 const beacon=new T.MeshBasicMaterial({color:0x52ff81});
 const cone=(p,tall=false)=>{
  put('block',0x28282b,p.x,p.y+.044,p.z,.42,.073,.42,.12);
  if(tall){
   put('round',0xec2526,p.x,p.y+.49,p.z,.145,.90,.145);
   for(let i=0;i<3;i++)put('round',0xf8f6f2,p.x,p.y+.31+i*.238,p.z,.148,.115,.148)
  }else{
   put('cone',0xff5114,p.x,p.y+.397,p.z,.367,.68,.367);
   put('round',0xf7f3ec,p.x,p.y+.36,p.z,.242,.124,.242);
  }
 };
 // Sort each triangle once and use its own plane for paint, markers and
 // impact blocks. This avoids both floating lines and clipping on hills.
 for(const {side,start,end,rim,turn,keep,endWall} of monacoEscapes){
  for(const [x,z,w,d,yaw] of keep)landmarks.push({x,z,w,d,yaw});
  const rimAt=d=>roadXYZ(d,boundary(d,side),.029);
  const outside=[rimAt(start),...rim.map(([x,z,h])=>V(x,h,z)),rimAt(end)];
  const outline=outside.slice();
  for(let d=end;d>=start;d--)outline.push(roadXYZ(d,side*(trackHalfWidth(d)-.09),.034));
  const faces=T.ShapeUtils.triangulateShape(outline.map(p=>new T.Vector2(p.x,p.z)),[]);
  // Advance the wet-weather texture along the approach, preserving the
  // lateral edge wetness without borrowing a sector across the harbour.
  const entry=road(start),sn=Math.sin(entry.yaw),cs=Math.cos(entry.yaw);
  const pavementUV=outline.flatMap(p=>{
   const u=p.x-entry.x,v=p.z-entry.z;
   return [(side*55+u*cs-v*sn)/12,(start+u*sn+v*cs)/12]
  });
  surface(outline.flatMap(p=>[p.x,p.y,p.z]),faces.flat(),asphalt,pavementUV);
  function onPad(x,z,h=.022){
   for(const [i,j,k] of faces){
    const a=outline[i],b=outline[j],c=outline[k],u=b.x-a.x,v=b.z-a.z,w=c.x-a.x,t=c.z-a.z;
    const det=u*t-v*w;if(Math.abs(det)<1e-7)continue;
    const s=((x-a.x)*t-(z-a.z)*w)/det,r=((z-a.z)*u-(x-a.x)*v)/det;
    if(s>=-.0001&&r>=-.0001&&s+r<=1.0001)return V(x,a.y+s*(b.y-a.y)+r*(c.y-a.y)+h,z)
   }
   return null;
  }
  monacoPadSamples.set(turn,onPad);
  const position=groundMesh.geometry.attributes.position;
  const minH=Math.min(...outline.map(p=>p.y)),bounds=new T.Box3().setFromPoints(outline).expandByScalar(10);
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),z=position.getZ(i);
   if(x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z)continue;
   let dist=onPad(x,z)?0:100;
   for(let j=1;j<outside.length;j++){
    const a=outside[j-1],b=outside[j],dx=b.x-a.x,dz=b.z-a.z;
    const u=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    dist=Math.min(dist,Math.hypot(x-a.x-u*dx,z-a.z-u*dz));
   }
   const y=position.getY(i);
   if(dist<10)position.setY(i,mix(Math.min(y,minH-.52),y,tunnelSmooth(4,10,dist)));
  }
  const line=(a,b,width,mat,h=.026)=>{
   const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),steps=Math.ceil(len/.53);
   const at=(i,s)=>onPad(a[0]+dx*i/steps+s*dz*width*.5/len,a[1]+dz*i/steps-s*dx*width*.5/len,h);
   for(let i=0;i<steps;i++){
    const pts=[at(i,-1),at(i+1,-1),at(i+1,1),at(i,1)];
    if(pts.every(Boolean))quad(mat,...pts)
   }
  };
  const segment=(a,b,width,height,col)=>{
   const yaw=Math.atan2(b.x-a.x,b.z-a.z);
   put('block',col,(a.x+b.x)/2,(a.y+b.y+height)/2,(a.z+b.z)/2,width,height,Math.hypot(a.x-b.x,a.z-b.z)+.015,yaw)
  };
  function crush(a,b,w,h){
   const n=Math.ceil(a.distanceTo(b)/1.45);
   for(let i=0;i<n;i++){
    const u=a.clone().lerp(b,i/n),v=a.clone().lerp(b,(i+.995)/n);
    segment(u,v,w,h,i%4<2?red:0xe8e5d9);
    for(const t of [.24,.78])segment(up(u,t*h),up(v,t*h),w+.017,.035,0x343639)
   }
  }
  for(let i=1;i<outside.length;i++)for(const [a,b] of recoveryRim(turn,i,outside[i-1],outside[i])){
   const dist=a.distanceTo(b),n=Math.ceil(dist/3.7);
   quad(concrete,up(a,-16),up(b,-16),up(b,.1),up(a,.1),0,dist/4,0,4);
   quad(darkWall,a,b,up(b,1),up(a,1));
   quad(wire,up(a,1),up(b,1),up(b,3.45),up(a,3.45),0,dist/1.65);
   for(const y of [1,2.28,3.47])beam(up(a,y),up(b,y),y===1?.15:.04,steel,'block');
   for(let j=0;j<=n;j++){
    const p=a.clone().lerp(b,j/n);
    beam(p,up(p,3.5),.087,steel,'block')
   }
   if(i===endWall||turn===15&&i===3){
    // Ranks of tyres with a belted crash cushion on the approach side.
    const normal=V(b.z-a.z,0,a.x-b.x).normalize().multiplyScalar(-side);
    for(let j=0;j<dist/.68-.5;j++){
     const p=a.clone().lerp(b,(j+.5)*.68/dist).addScaledVector(normal,.36);
     for(let k=0;k<4;k++)put('round',k%2?0x222429:0x303236,p.x,p.y+.13+k*.266,p.z,.667,.258,.667);
     put('round',0x111317,p.x,p.y+1.061,p.z,.37,.012,.37)
    }
    crush(a.clone().addScaledVector(normal,1.18),b.clone().addScaledVector(normal,1.18),.94,.99)
   }else{
    const q=V(b.z-a.z,0,a.x-b.x).normalize().multiplyScalar(-side*.053);
    const u=a.clone().add(q),v=b.clone().add(q);
    if(i%2||turn===10)quad(boards[turn===10?2:i%4],u,v,up(v,1),up(u,1),0,side*Math.max(1,Math.round(dist/8)));
    else for(let j=0;j<3;j++){
     const t=j*.307+.053;
     quad(wall,up(u,t),up(v,t),up(v,t+.25),up(u,t+.25))
    }
   }
  }
  // Local kerbside equipment, reflective bollards and brake traces.
  if(turn===1||turn===5){
   const a=outside[endWall-1],b=outside[endWall];
   const axis=a.clone().lerp(b,.5),l=b.clone().sub(a).normalize();
   const at=(m,j)=>[axis.x+l.x*j-l.z*m,axis.z+l.z*j+l.x*m];
   for(let j=-5.65;j<=5.65;j+=11.30)line(at(1.8,j),at(32,j),.16,white);
   for(let j=0;j<5;j++){
    const offset=j*1.3-2.6;
    for(const s of [-1,1])line(at(2.7,offset+s*.77),at(28,offset-.89+s*.77),.14,smudge,.018+j*.002)
   }
   for(let m=3;m<=10;m+=2){
    for(const j of [-1,1])line(at(m+1.38,5.68*j),at(m,j*2.6),.31,white)
   }
   for(let i=0;i<6;i++){
    const t=at(12+i*2.12,5.1),p=onPad(...t);
    if(p)cone(p)
   }
  }else if(turn===10){
   const island=[[430,-133],[421,-131.38],[408,-129],[401,-127.59],[413,-123.17],[420,-119.81],[430,-121]];
   const pts=island.map(p=>onPad(...p,.029));
   for(let j=1;j<pts.length-1;j++)quad(turquoise,pts[0],pts[j],pts[j+1],pts[0]);
   for(let j=0;j<pts.length;j++){
    const a=pts[j],b=pts[(j+1)%pts.length];
    crush(a,b,.84,.95)
   }
   for(let i=0;i<5;i++)cone(onPad(432.1,-131+i*2.18),true);
   for(let i=0;i<7;i++)line([448-i*6,-142+i*1.1],[445-i*6,-141.46+i*1.1],.17,white);
   for(let s of [-1,1])line([439,-138.4+s*.83],[397,-130.15+s*.83],.15,smudge);
   for(let i=0;i<3;i++){
    const x=423-i*10,z=-135+i*1.78;
    line([x,z],[x-2.9,z+.48],.24,white);
    for(const t of [-1,1])line([x-2.9,z+.48],[x-1.8,z+.28+t*.8],.27,white)
   }
   const base=onPad(401.4,-127.45);
   beam(base,up(base,2.62),.117,steel);
   put('block',0x18252b,base.x,base.y+2.75,base.z,.34,1.12,.58,0);
   for(let j=0;j<2;j++){
    const light=new T.Mesh(new T.CircleGeometry(.195,16),j?beacon:new T.MeshBasicMaterial({color:0x591319}));
    light.position.copy(up(base,3-j*.49));light.position.x+=.176;light.rotation.y=Math.PI/2;scene.add(light);
    if(j)marshalPanels.push({sector:sector(start),lamp:light,rejoin:true})
   }
  }else{
   for(let i=0;i<15;i++){
    const z=215+i*1.63;
    line([210,z],[183,z+7.6],.42,i%3?white:vermilion)
   }
   line([204.9,214.5],[203.7,225],.66,yellow,.046);
   line([203.7,225],[199.5,234],.66,yellow,.046);
   for(const p of [[204.6,219],[204.5,222],[203.7,225],[202.6,228],[201.5,231],[199.5,234]])cone(onPad(...p),true)
  }
 }
 groundMesh.geometry.computeVertexNormals();
 return (d,side)=>monacoEscapes.some(r=>r.side===side&&d>=r.start&&d<r.end);
}
