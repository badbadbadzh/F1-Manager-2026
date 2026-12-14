// Ground atlas in local metres. All access roads, parking stripes, spectator
// paths, parkland and ponds are drawn in a single ground pass.
function jiadingGround(){
 const tile=document.createElement('canvas'),n=portable?1536:3072;
 tile.width=tile.height=n;
 const g=tile.getContext('2d'),rng=(()=>{let seed=4483;return ()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296})();
 g.setTransform(n/2048,0,0,n/2048,n*1324/2048,n*911/2048);
 const path=(pts,w,c,dash=[])=>{
  g.beginPath();pts.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));
  g.setLineDash(dash);g.lineWidth=w;g.strokeStyle=c;g.lineJoin='round';g.stroke()
 };
 const lane=(pts,w)=>{
  path(pts,w+2.4,'#bfbca3');path(pts,w,'#696e6c');
  path(pts,.68,'#dfdfcc',[6,6])
 };
 g.fillStyle='#82945c';g.fillRect(-1324,-911,2048,2048);
 for(let i=0;i<3100;i++){
  g.fillStyle=['#76875660','#627f5625','#c6ba8836','#536e4139'][i%4];
  g.fillRect(rng()*2048-1324,rng()*2048-911,25+rng()*91,26+rng()*89)
 }
 const green=[[455,-505],[127,-538],[-794,-202],[-1095,-3],[-1041,363],[-801,778],[-247,874],[167,735],[285,372],[326,-167],[455,-505]];
 g.beginPath();for(let [x,y] of green)g.lineTo(x,y);g.closePath();g.fillStyle='#7d954d';g.fill();
 g.save();g.clip();g.rotate(.34);
 for(let x=-1400;x<1100;x+=19){
  g.fillStyle=x%2?'#45653331':'#b8bd7729';
  g.fillRect(x,-1300,19,2700)
 }
 g.restore();
 for(let i=0;i<95000;i++){g.fillStyle=i%2?'#e6eacb15':'#20301c20';g.fillRect(rng()*2048-1324,rng()*2048-911,2.4,2.4)}
 lane(green,14);
 for(const line of [
 [[443,-492],[317,-559],[-632,-245],[-924,-159],[-1130,13],[-1282,0]],
 [[336,-185],[243,84],[225,414],[92,636],[-81,729],[-247,740],[-681,761],[-864,656]],
 [[111,376],[86,490],[56,590],[-15,664],[-107,686],[-242,635],[-437,702],[-672,686],[-782,634],[-842,513],[-854,388],[-929,273]],
 [[73,385],[193,393],[226,367],[299,519],[625,618]],
 [[203,-89],[311,-95],[492,-31],[679,185]],
 [[145,-237],[235,-273],[294,-253],[338,-205]],
 [[-992,219],[-872,365],[-788,369],[-704,332],[-635,212],[-614,63],[-494,12],[-410,38]],
 [[-210,344],[-162,387],[-131,391],[-78,365],[-77,319],[-214,313],[-218,244],[-210,99],[-221,-59],[-120,-112],[-47,-68]],
 [[-363,293],[-485,393],[-609,452],[-732,469],[-821,413],[-857,377]],
 [[-91,-228],[-274,-169],[-429,-112],[-612,-44],[-681,-24]],
 [[-108,-218],[-167,-135],[-265,-84],[-329,-112],[-331,-135]],
 [[-988,245],[-776,625],[-751,678],[-666,695]]
 ])lane(line,6.2);
 for(const [x,z,w,d] of [[247,64,54,186],[194,448,95,124],[32,699,180,55],[28,-651,246,78],[-450,-435,178,59],[-613,708,225,37],[-1004,462,114,55],[374,-296,110,93]]){
  g.fillStyle='#8b8e86';g.fillRect(x,z,w,d);
  for(let u=5;u<w-6;u+=15)for(let v=1;v<d;v+=3.7){
   g.fillStyle='#cfcfbd';g.fillRect(x+u,z+v,6,.61);
   if(rng()<.62){g.fillStyle=['#dddfe4','#42454a','#606e7e','#9b4b44'][Math.floor(rng()*4)];g.fillRect(x+u,z+v+.6,4.8,2.35)}
  }
 }
 for(const [x,z,w,d] of [[-687,300,61,106],[-586,205,33,87],[-536,328,76,47],[-376,-144,29,8],[-146,-135,41,11]]){
  g.beginPath();g.ellipse(x,z,w,d,.36,0,tau);g.fillStyle='#436866';g.fill();
  g.setLineDash([]);g.strokeStyle='#adbb86';g.lineWidth=4;g.stroke()
 }
 for(let d=0;d<L;d+=3){
  const a=road(d),b=road(d+3);
  g.beginPath();g.moveTo(a.x,a.z);g.lineTo(b.x,b.z);g.lineCap='round';g.strokeStyle='#738e47';g.lineWidth=43;g.stroke()
 }
 const tex=new T.CanvasTexture(tile);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return tex
}

// Jiading. The local +Z axis points down the start straight. The driver sees -X on the right.
function shanghaiCamera(name,orbit){
 const shot=(p,q,fov)=>({eye:V(...p),to:V(...q),fov});
 switch(name){
 case 'Shanghai aerial':return shot([313+Math.sin(orbit)*70,380,-229],[-178,2,100],56);
 case 'Main grandstand':return shot([-12,9,-111],[30,16,45],61);
 case 'Sky bridges':return shot([-147,72,-133],[5,15,64],54);
 case 'Pit straight':return shot([5.7,2.2,-106],[-3,9,50],57);
 case 'Lotus canopies':return shot([10,72,-532],[217,5,-370],51);
 case 'Team villas':return shot([-217,55,310],[-107,4,113],54);
 case 'Turn 1':return shot([-220,132,317],[-65,6,542],57);
 case 'Esses':return shot([-487,140,463],[-321,5,158],58);
 case 'Banking':return shot([-990,135,-41],[-739,2,99],57);
 case 'Hairpin':return shot([414,86,-512],[264,1,-422],53)
 }
}
function buildShanghaiVenue(api){
 const {scene,material,put,beam,local,letter,surface,strip,edge,asphalt,slab,pitSurface,paint,sand,people,cam,suiteLamp,grain,soft}=api;
 const steel=0xbac2c6,white=0xe9ece8,ink=0x232f39,red=0xde242b,concrete=0x989c9b;
 const standSites=[],sites=[],mastLights=[],gridLights=[],marshalPanels=[];
 const box=(x,y,z,w,h,d,color,yaw=0,pitch=0,roll=0)=>put('block',color,x,y,z,w,h,d,yaw,pitch,roll);
 const pole=(x,z,y,h,r,c)=>put('round',c,x,y+h/2,z,r,h,r);
 const P=(d,u=0,h=0)=>{const p=road(d,u);return V(p.x,p.y+h,p.z)};
 const mesh=(color,opt={})=>material(color,{side:T.DoubleSide,...opt});
 const green=mesh(0x637f43,{map:grain}),apron=mesh(0x536068,{map:grain});
 const blue=mesh(0x3379b9),carmine=mesh(red),cream=mesh(white),tin=mesh(0xacb7c1,{metalness:.4,roughness:.44});
 const glass=mesh(0x315067,{metalness:.66,roughness:.22,emissive:0x0b1720}),coal=mesh(0x283540);
 const groups=new Map();
 function quad(mat,a,b,c,d){
  if(!groups.has(mat))groups.set(mat,{pos:[],ix:[]});
  const {pos,ix}=groups.get(mat),n=pos.length/3;
  for(const v of [a,b,c,d])pos.push(v.x,v.y,v.z);
  ix.push(n,n+1,n+2,n,n+2,n+3)
 }
 function flush(){
  for(const [mat,g] of groups){
   const m=surface(g.pos,g.ix,mat);m.castShadow=mat===glass||mat===tin||mat===cream||mat===coal
  }
  groups.clear()
 }
 // Sweep an elliptical cross section through the roof, spandrels and glazing.
 function oval(x,z,rows,steps=72){
  for(let j=1;j<rows.length;j++){
   const [y,w,d]=rows[j-1],[h,u,v,mat]=rows[j];
   const pt=(r,t,k,a)=>V(x+r*Math.cos(a),k,z+t*Math.sin(a));
   for(let i=0;i<steps;i++){
    const a=i*tau/steps,b=(i+1)*tau/steps;
    quad(mat,pt(w,d,y,a),pt(w,d,y,b),pt(u,v,h,b),pt(u,v,h,a))
   }
  }
 }
 // Continuous ground extending to the catch fence. At tight apexes an
 // offset larger than the bend radius would fold over the racing surface.
 const field=mesh(0x7c9158,{map:grain});
 const rubber=mesh(0x14171a,{transparent:true,opacity:.17,depthWrite:false});
 const jade=mesh(0x188862,{map:grain});
 surface([-3150,-.48,-2400,2800,-.48,-2400,2800,-.48,2500,-3150,-.48,2500],[0,2,1,0,3,2],field,[0,0,181,0,181,150,0,150]);
 surface([-1324,-.345,-911,724,-.345,-911,724,-.345,1137,-1324,-.345,1137],[0,2,1,0,3,2],mesh(0xffffff,{map:jiadingGround()}),[0,0,1,0,1,1,0,1]);
 strip(0,L,-7.12,7.12,.041,asphalt,edge,1.55);
 const buttress=recoveryBarrierOffset;
 const opening=(d,side)=>side<0&&(d>=pitStart-5||d<pitEnd+2);
 const point=(d,side,h=0)=>P(d,buttress(d,side),h);
 const wall=mesh(0xb6bcb9),rail=mesh(0x8a9498);
 const ads=[['SHANGHAI','#016748'],['CHINESE GRAND PRIX','#192838'],['PITWALL  26','#b22433']];
 // Survey the whole inside of the spiral and the two reverse turns as
 // continuous arcs. The kerb ends taper out rather than forming square steps.
 const kerbs=[[504,726],[726,836],[860,940],[942,1058],[1318,1384],[1555,1628],[1968,2157],[2290,2420],[2522,2596],[2641,2709],[3117,3171],[3204,3275],[3275,3544],[4785,4843],[4843,4908],[5146,5214]];
 for(const side of [-1,1]){
  strip(0,L,side*6.87,side*7.05,.054,paint,edge,1.6);
  const out=(d,u)=>road(d,mix(side*trackHalfWidth(d),buttress(d,side),u));
  strip(0,L,0,1.002,-.015,green,out,1.2);
  const skirt=(d,u)=>{
   const p=point(d,side);
   const tangent=road(d).yaw;
   const space=Math.max(0,1-Math.abs(Math.sin(road(d+9).yaw-road(d-9).yaw))*2);
   const k=space*u*19*side;
   p.x+=k*Math.cos(tangent);p.z-=k*Math.sin(tangent);p.y=mix(p.y,-.49,u);return p
  };
  strip(0,L,0,1,-.048,field,skirt,2.4);
  // Independent shoulder widths and a hatched paved escape lane, fading to gravel.
  for(const [s,t,span] of shRunoffs){
   if(side!==s||opening(t,s))continue;
   const start=t-span,end=t+span;
   const sweep=(d,u)=>{
    const f=Math.max(0,1-((d-t)/span)**2);
    const w=trackHalfWidth(d),width=shanghaiEdge(d,s)-w;
    return road(d,s*(w+width*f*u))
   };
   strip(start,end,.302,.946,.033,[565,741,1565,2060,2350,3142,3466,4811].includes(t)?sand:apron,sweep,1.22);
   strip(start,end,.149,.306,.035,apron,sweep,1.22);
   strip(start,end,0,.153,.039,jade,sweep,1.22);
   strip(start,end,.299,.304,.05,paint,sweep,1.22);
   for(let d=start+5;d<end-7;d+=6){
    const v=(k,u)=>{const p=sweep(k,u);return V(p.x,p.y+.054,p.z)};
    quad(cream,v(d,.158),v(d+.32,.158),v(d+3.84,.288),v(d+3.52,.288))
   }
  }
  for(const [i,[a,b]] of kerbs.entries()){
   const inside=cornerData[i].dir===side;
   if(!inside&&i===15&&side===-1)continue;
   const start=a,end=b;
   const pt=(d,n,h)=>P(d,side*(trackHalfWidth(d)+n*tunnelSmooth(0,9,Math.min(d-start,end-d))),h);
   for(let d=start;d<end;d+=2.36){
    const e=Math.min(end,d+2.36),mat=Math.floor(d/2.36)%2?carmine:cream;
    const w=inside?1.0:1.52;
    quad(mat,pt(d,0,.063),pt(d,w,.099),pt(e,w,.099),pt(e,0,.063));
    quad(jade,pt(d,w,.099),pt(d,w+.72,.049),pt(e,w+.72,.049),pt(e,w,.099))
   }
  }
  for(const [a,b] of [[400,825],[1460,1620],[2480,2570],[3000,3170],[4610,4836],[5110,5200]]){
   strip(a,b,-.19,.19,.052,rubber,(d,u)=>road(d,raceLane(d,0)+side*.8+u),2)
  }
  for(let d=0;d<L;d+=3){
   const e=Math.min(d+3,L);
   if(opening(d,side)||recoveryGate(d+1.5,side))continue;
   const a=point(d,side),b=point(e,side),top=(k,h)=>P(k,buttress(k,side)+side*.3,h);
   const impact=shanghaiEdge(d,side)>21;
   quad(impact?jade:wall,a,b,point(e,side,1.14),point(d,side,1.14));
   if(impact&&d%6===0){const pad=(k,h)=>P(k,buttress(k,side)-side*.045,h);quad(cream,pad(d,.07),pad(e,.07),pad(e,1.11),pad(d,1.11))}
   quad(rail,point(d,side,1.13),point(e,side,1.13),top(e,1.13),top(d,1.13));
   if(d%6===0){
    pole(a.x,a.z,a.y+1.1,2.56,.109,ink);
    if(!soft)beam(point(d,side,3.6),P(d,buttress(d,side)-side*.44,4.02),.062,ink,'block')
   }
   for(const h of [1.68,2.55,3.61])beam(point(d,side,h),point(e,side,h),.04,steel,'block');
   if(d%42===0&&!recoveryTerrace(point(d-8,side),point(d+8,side))){
    const [txt,col]=ads[(d/42)%3],loc=road(d),u=buttress(d,side)-side*.18;
    if(Math.abs(Math.sin(road(d+8).yaw-road(d-8).yaw))<.088&&Math.abs(buttress(d-8,side)-u)<.44&&Math.abs(buttress(d+8,side)-u)<.44)
     letter(txt,col,'#fff',12,1,P(d,u,.57),loc.yaw-side*Math.PI/2)
   }
  }
  flush()
 }
 buildRecoveryAccess({T,scene,put,beam,landmarks:sites});
 // Fast lane bends round T16 and rejoins the grid on the driver's right.
 strip(pitStart,L+pitEnd,-4.3,3.65,.049,pitSurface,pitRoad,1.45);
 strip(L-47,L+290,-10.6,-3.85,.051,pitSurface,pitRoad,2);
 strip(L-36,L+319,3.6,10.2,.044,slab,pitRoad,2);
 for(const u of [3.16,-1.44,-1.73])strip(L-28,L+306,u,u+.14,.065,u===-1.44?carmine:paint,pitRoad,2);
 for(const [a,b] of [[pitStart,L-38],[L+283,L+pitEnd]])strip(a,b,1.94,2.1,.067,paint,pitRoad,1.6);
 strip(L-242,L+337,-3.9,-3.74,.068,paint,pitRoad,1.6);
 for(let z=-236;z<326;z+=4){
  const q=road(z,-10.55);
  box(q.x,.72,q.z,.56,1.49,4.02,concrete);
  box(q.x,1.49,q.z,.62,.09,4.02,steel);
  if(z%12===0)letter('SHANGHAI  2026','#02694c','#fff',11.98,1.16,V(-10.24,.79,z),Math.PI/2);
  if(z<-21||z>316)continue;
  box(-10.54,2.47,z,.087,2.06,.087,steel);
  for(const y of [2.09,3.36])box(-10.54,y,z+2,.051,.069,4.1,steel)
 }
 for(let d=pitStart+75;d<L+pitEnd-10;d+=3){
  const start=d<L-54,end=d>L+278;
  const pos=(k,u,y)=>{const q=pitRoad(k,u);return V(q.x,q.y+y,q.z)};
  if(start||end)quad(wall,pos(d,-5,0),pos(d+3,-5,0),pos(d+3,-5,1.13),pos(d,-5,1.13));
  if(d<pitStart+103||d>=L-71)continue;
  quad(wall,pos(d,4.2,0),pos(d+3,4.2,0),pos(d+3,4.2,1.04),pos(d,4.2,1.04))
 }

 for(let i=0;i<22;i++){
  const u=i%2?2.65:-2.65,z=-3-i*8;
  box(u,.061,z+2.7,3,.022,.16,white);
  for(let sign of [-1,1])box(u+sign*1.45,.061,z+1.71,.1,.02,2,white)
 }
 for(let i=-18;i<18;i++)for(let j=0;j<2;j++)box(i*.49,.06,j*.47,.492,.021,.473,(i+j)%2?white:ink);
 const pitComplex=makePitComplex({scene,cam,put,beam,material,local,surface,suiteLamp,people});
 // Triple-deck main stand. Each aisle interrupts the actual seating rows.
 function stand(x,z,yaw,cols,tiers,label,base=0,level=0){
  const pt=(u,h,v)=>local(x,z,yaw,u,h+base,v);
  const block=(u,h,v,w,t,l,c)=>{const p=pt(u,h,v);box(p.x,p.y,p.z,w,t,l,c,yaw)};
  const len=cols*.69,start=-len/2;
  standSites.push({x,z,yaw,w:tiers*17,d:len,label});
  for(let layer=level;layer<level+tiers;layer++){
   const foot=1.42+layer*10.2,depth=layer*12.5;
   block(-depth-8,foot*.5-.45,0,16.2,foot+.88,len,concrete);
   block(-depth,foot+.24,0,.22,1.27,len,0x27333d);
   for(let row=0;row<18;row++){
    const u=-depth-.92*row,h=foot+row*(layer?.51:.45);
    block(u,h,0,1,.50,len,0x8b959d);
    block(u+.32,h+.38,0,.24,.20,len,[0x753471,0xc63250,0xe27635,0xfac84d][(layer+Math.floor(row/5))%4]);
    for(let col=0;col<cols;col++){
     if(col%28<3||rand()<.12)continue;
     const p=pt(u,h+.27,start+col*.69);
     put('seated',[0x235987,0xda4243,0xeae9e1,0xe87c27,0x253744,0x462956][Math.floor(rand()*6)],p.x,p.y,p.z,.95,.96,.96,yaw+Math.PI/2)
    }
   }
   for(let i=0;i<cols;i+=28){
    const v=start+.68+i*.69;
    beam(pt(-depth+.28,foot+.52,v),pt(-depth-15.6,foot+8.8,v),1.34,0xb5b4ab,'block');
    block(-depth-15,foot-1.22,v,1,2.56,4.4,ink)
   }
  }
 }

 stand(23,107,Math.PI,438,2,'Grandstand A');
 stand(23,108,Math.PI,320,1,'Upper gallery',0,2);
 // Local cross-sections run from the stand, westward across pit lane.
 const west=(x,...args)=>box(-x,...args),westV=(x,...args)=>V(-x,...args);
 const westPole=(x,...args)=>pole(-x,...args),westOval=(x,...args)=>oval(-x,...args);
 // Continuous, set-back hospitality floors over the working garages.
 west(40,5.76,140,22.3,.6,247,white);
 for(let j=0;j<3;j++){
  const h=6.06+j*3.87;
  west(41,h+1.8,140,16,3.7,244,0x304653);
  west(39,h+3.74,140,22,.29,247,steel);
  for(let z=18;z<262;z+=3.75){
   const u=32.90-j*.42;
   quad(glass,westV(u,h,z),westV(u,h,z+3.74),westV(u-.3,h+3.6,z+3.74),westV(u-.3,h+3.6,z));
   west(u-.3,h+1.84,z,.13,3.67,.132,steel);
   west(28.16,h+.54,z,.079,1.13,.072,white);
   west(28.16,h+1.1,z+1.875,.077,.08,3.75,white);
  }
 }
 west(39.5,17.9,140,27,.75,254,0x99a9ae);
 for(let z=16;z<265;z+=11){
  west(37.9,18.38,z,25,.28,.19,white);
  beam(westV(28,17.55,z),westV(31.9,14.1,z),.21,steel)
 }
 // Broad curved cantilever with genuine circular openings. Square-to-disc
 // patches leave a clear aperture through the roof, ringed by a coloured soffit.
 const roofY=(x,z)=>39.7+.063*(x+26)-.000074*(z-107)**2-.0027*(x+31)**2;
 const roof=(x,z,h=0)=>westV(x,roofY(x,z)+h,z);
 const shade=[0xd9282e,0xf0a12c,0xffc144,0xc62b37,0xef632a].map(c=>mesh(c));
 for(let j=0;j<16;j++){
  const z=-43+j*20;
  for(let col=0;col<3;col++){
   const x=-60+col*20,r=[4.2,6.25,4.9][col],tint=shade[(j*3+col)%5];
   const path=(k,rim,h)=>{
    const a=tau*k/32,dx=Math.cos(a),dz=Math.sin(a),radius=rim?10/Math.max(Math.abs(dx),Math.abs(dz)):r;
    return roof(x+dx*radius,z+dz*radius,h)
   };
   for(let i=0;i<32;i++){
    for(const h of [0,-1.45])quad(h?coal:tin,path(i,0,h),path(i,1,h),path(i+1,1,h),path(i+1,0,h));
    quad(tint,path(i,0,0),path(i+1,0,0),path(i+1,0,-1.5),path(i,0,-1.5));
    if(col===2&&Math.cos(tau*(i+.5)/32)>.707||col===0&&Math.cos(tau*(i+.5)/32)<-.707||j===0&&Math.sin(tau*(i+.5)/32)<-.707||j===15&&Math.sin(tau*(i+.5)/32)>.707)
     quad(cream,path(i,1,0),path(i+1,1,0),path(i+1,1,-1.45),path(i,1,-1.45))
   }
  }
  if(j%2===0){
   westPole(-65,z,0,37,1.35,white);
   for(const k of [-1,1])beam(westV(-65,23,z),roof(-49,z+10*k,-1.5),.94,steel)
  }
  for(let x=-70;x< -10;x+=4)beam(roof(x,z-10,-1.78),roof(x+4,z-10,-1.78),.42,steel,'block');
 }
 // Twin lens-shaped bridges. Lower belly, glazing, fascia and roof are
 // concentric continuous shells. Both supports are outside the pit apron.
 for(const z of [-25,241]){
  for(const x of [-45,57]){
   westPole(x,z,0,25,6.6,0xb4bfc4);
   for(const s of [-1,1])beam(westV(x,13,z),westV(x+s*12,24,z),2.08,steel)
  }
  westOval(3,z,[[20.4,0,0],[20.65,33,7,coal],[21.4,53,13,tin],[23,65,16.4,cream],[23.76,67,17,tin],[24,66,16.6,coal],[29,67,17.2,glass],[29.21,68,17.8,tin],[30.2,69,18.3,cream],[30.71,67,17,tin],[32.3,43,11,tin],[32.62,0,0,cream]],112);
  for(let i=0;i<112;i++){
   const a=i*tau/112;
   beam(westV(3+66*Math.cos(a),23.94,z+16.6*Math.sin(a)),westV(3+67.1*Math.cos(a),29,z+17.38*Math.sin(a)),.129,steel,'block')
  }
  for(let q of [-1,1]){
   const p=westV(3,26.46,z+17.4*q);
   west(-p.x,p.y,p.z,31,3.21,.29,0xa11b30);
   letter('S H A N G H A I','#a11b30','#fff',30,2.94,westV(3,p.y,p.z+q*.17),q>0?0:Math.PI)
  }
 }
 flush()

 // Paddock lagoon with a stepped bank, floating villas and narrow access decks.
 west(131,-.14,114,129,.43,373,0x858d85);
 const water=mesh(0x416a70,{roughness:.19,metalness:.39,map:grain});
 surface([-69,.11,-69,-193,.11,-69,-193,.11,297,-69,.11,297],[0,2,1,0,3,2],water,[0,0,9,0,9,25,0,25]);
 west(132,.59,113,6,.42,363,0xada197);
 for(let k=0;k<6;k++)for(let sign of [-1,1]){
  const x=132+sign*33,z=-22+k*55+(sign>0?6:0);
  west(x-sign*22,.58,z,17,.42,3.1,steel);
  for(const dx of [-10,10])for(const dz of [-10,10])westPole(x+dx,z+dz,-.2,1.76,.73,ink);
  west(x,1.3,z,27,.59,28,white);
  for(let f=0;f<2;f++){
   const h=3.37+f*4.1;
   west(x,h,z,21.7,3.81,23.2,0x36586a);
   west(x,h+2.05,z,28,.49,29,ink);
   west(x,h+2.33,z,28,.12,29,steel);
   for(const s of [-1,1])for(let j=-10;j<=10;j+=2){
    west(x+j,h,z+s*11.63,.1,3.91,.14,steel);
    west(x+s*10.9,h,z+j,.19,3.91,.12,steel)
   }
  }
 }

 function lotus(x,z,level,r){
  pole(x,z,0,level+5.3,.84,white);
  oval(x,z,[[level-2.9,.65,.65],[level-1.5,r*.45,r*.45,cream],[level,r,r,cream],[level+.27,r,r,tin],[level+.16,.53,.53,cream]],36);
  for(let k=0;k<12;k++){
   const a=k*tau/12,tip=V(x+r*Math.cos(a),level,z+r*Math.sin(a));
   beam(V(x,level-3.18,z),tip,.17,steel);
   beam(V(x,level+4.95,z),tip,.075,ink)
  }
 }
 // Paired H and K stands look across T14. The second canopy row is
 // staggered; each disc has a slung underside and a closed upper skin.
 const terraces=[];
 function gallery(x,z,a,cols,label,base=0,leaves=false){
  const l=.69*cols;
  stand(x,z,a,cols,1,label,base);
  const pt=(u,h,v)=>local(x,z,a,u,h+base,v);
  const block=(u,h,v,w,b,d,c)=>{let p=pt(u,h,v);box(p.x,p.y,p.z,w,b,d,c,a)};
  terraces.push({x,z,a,l});
  block(-10.2,1.03,0,11.68,3.82,l,concrete);
  block(-16.54,5.54,0,.4,10.1,l,0x5a686f);
  block(-16.82,10.51,0,.47,.39,l,white);
  block(-8,1.24,0,16,.35,l,ink);
  block(.35,2.12,0,.21,1.28,l,0x125d4c);
  for(let t=-l/2+1;t<=l/2;t+=9.6){
   block(-17.09,5.48,t,.8,10.72,.26,steel);
   beam(pt(-17.51,.17,t),pt(-17.51,9.98,Math.min(l/2,t+9.6)),.17,steel);
   if(!soft)for(let n=0;n<8;n++)block(-16.91,3.41+n*.82,t,.09,.23,9.6,0x91a1a9)
  }
  if(leaves)for(let i=0;i<Math.floor(l/24);i++)for(let row=0;row<2;row++){
   const p=pt(-18.45+row*16.2,0,-l/2+9+i*24+row*9.6);
   lotus(p.x,p.z,base+21.7-row*5,12.49)
  }
 }
 gallery(146,-438,-1.22,368,'Grandstand H',0,true);
 gallery(172,-293,1.96,321,'Grandstand K',0,true);
 // Fan-shaped B bleachers follow the tightening opening corner. Align
 // each seating block with the tangent of the arc, leaving radial aisles.
 for(let n=0;n<9;n++){
  const a=-.35+n*.305,r=154;
  const x=-94+r*Math.cos(a),z=503+r*Math.sin(a);
  gallery(x,z,Math.PI-a,65,'Grandstand B',1.65);
  const t=(u,h,v)=>local(x,z,Math.PI-a,u,h,v);
  for(let j=0;j<4;j++){
   const v=-22+j*11,q=t(-16,16.4,v);
   box(q.x,q.y,q.z,24,.45,11.24,white,Math.PI-a,0,-.10);
   const end=t(-18.5,15.83,v);
   pole(end.x,end.z,0,15.83,.48,steel);
   beam(t(-18.5,12,v),t(-5,15.20,v),.26,steel)
  }
 }
 gallery(-538,640,1.679,250,'Grass C terrace',1.7);
 for(let i=0;i<6;i++){
  const a=-.05+i*.357,r=167;
  gallery(-809-r*Math.cos(a),69+r*Math.sin(a),a,82,'Grandstand E',2.8)
 }
 // Grid boxes, balustrades, red-and-white aisle flags and visible
 // galleries behind the main A stand.
 for(let t=-37;t<253;t+=8){
  box(66.9,13.82,t,1.6,28.51,.75,steel);
  box(68.32,13.85,t,1.12,27.99,7.95,0x315167);
  for(let h=1;h<=28;h+=4){
   box(69.27,h,t,1.25,.36,8,white);
   box(68.98,h+1.73,t,.22,3.9,.18,steel)
  }
  beam(V(67.8,23,t),V(64,34,t),.68,steel);
  if(t%3===0){
   pole(19,t,0,8,.11,steel);
   box(19,7.08,t+1,.085,1.42,2.11,red)
  }
 }
 for(const [x,y] of [[22.6,1.88],[35,12.22],[47.46,22.47]]){
  const length=y>20?219:301;
  box(x,y,107,.25,1.45,length,0x273246);
  for(let v=-length/2+.1;v<length/2-12;v+=12)
   letter('SHANGHAI   /   2026','#1b3041','#ffffff',11.94,1.14,V(x-.142,y,113+v),-Math.PI/2);
 }
 // Broad hardstanding and bus parking behind the main building. The paddock
 // water garden stays accessible via cross paths and covered footbridges.
 box(134,-.08,104,128,.44,382,0x989a92);
 box(99,.17,107,9,.11,375,0x61676a);
 for(const z of [-63,60,178,273]){
  for(let x=117;x<=179;x+=11){
   box(x,1.16,z,8,2.1,8,0xdddeda);
   put('cone',white,x,3.65,z,11,3.14,11)
  }
 }
 for(let k=0;k<29;k++){
  const x=144+(k%4)*11,z=-32+Math.floor(k/4)*11.1;
  box(x,.77,z,3.44,1.24,8.7,0x374452);
  box(x,1.98,z-.42,3.51,1.47,7.78,[0xe0dfda,0x26536f,0xb93e2b][k%3]);
  box(x,2.76,z-.36,3.61,.24,7.82,white)
 }
 for(const z of [-51,10,119,284]){
  box(-131,.67,z,125,.32,3.57,steel);
  for(let x=-188;x<=-71;x+=10){
   pole(x,z,.68,3,.17,ink);
   box(x,3.78,z,10,.27,3.65,white)
  }
 }
 // Dedicated camera and video towers.
 for(const [d,side] of [[403,1],[712,-1],[1525,1],[1970,-1],[2484,-1],[3020,-1],[3435,-1],[4677,1],[4988,1]]){
  const u=buttress(d,side)+side*5.6,loc=road(d,u),p=P(d,u,6.08);
  const a=loc.yaw-side*Math.PI/2;
  pole(p.x,p.z,loc.y,5.9,1.17,steel);
  box(p.x,p.y,p.z,12.5,6.8,.6,ink,a);
  letter('PITWALL  /  CHINA','#192333','#ffffff',12,2.1,P(d,u-side*.37,6.8),a);
  letter('LIVE    +    SECTOR  '+(sector(d)+1),'#bb2238','#ffffff',12,1.48,P(d,u-side*.37,4.96),a)
 }
 flush();

 // Gantries, grid lighting, radio posts and brake markers.
 for(const d of [4,548,1354,1908,2904,3712,4488,4974]){
  const p=road(d),w=d===4?10:13,bg=d===4?'#161e2a':'#ba1930';
  for(const s of [-1,1]){
   const q=P(d,w*s);
   pole(q.x,q.z,q.y,8.04,.45,steel)
  }
  box(p.x,p.y+7.31,p.z,2*w+.5,1.52,1.1,d===4?ink:red,p.yaw);
  letter('SHANGHAI   /   2026',bg,'#ffffff',2*w,1.47,P(d+.58,0,7.31),p.yaw);
  letter(d===4?'SHANGHAI INTERNATIONAL CIRCUIT':'CHINESE GRAND PRIX     /     2026',bg,'#ffffff',2*w,1.49,P(d-.58,0,7.31),p.yaw+Math.PI)
 }
 for(let j=-2;j<=2;j++){
  const lens=new T.MeshBasicMaterial({color:0x421a20});gridLights.push(lens);
  box(j*.62,6,4,.59,1.12,.47,ink);
  for(const y of [5.78,6.27]){
   const disk=new T.Mesh(new T.CircleGeometry(.19,16),lens);
   disk.position.set(j*.62,y,3.74);disk.rotation.y=Math.PI;scene.add(disk)
  }
 }
 for(const t of turns){
  const s=t>pitStart?1:-1,p=road(t),u=buttress(t,s)-s*.3;
  const lamp=new T.Mesh(new T.BoxGeometry(1.16,.72,.27),new T.MeshBasicMaterial({color:0x183a31}));
  lamp.position.copy(P(t,u,2.51));lamp.rotation.y=p.yaw-.35;scene.add(lamp);
  marshalPanels.push({sector:sector(t),lamp})
 }
 for(const [i,t] of turns.entries()){
  if(![0,5,8,10,13,15].includes(i))continue;
  for(const d of [50,100,150]){
   let q=t-d,s=-cornerData[i].dir;
   if(i===15)s=1;
   const a=road(q),u=s*(trackHalfWidth(q)+2.13);
   const sign=P(q,u,1.02);
   box(sign.x,sign.y,sign.z,2.34,1.46,.14,0xc7cbc6,a.yaw);
   letter(String(d),'#f1f0e5','#151c22',2.29,1.43,P(q-.092,u,1.02),a.yaw+Math.PI);
   for(const v of [-.82,.82]){
    const foot=P(q,u+v);pole(foot.x,foot.z,foot.y,.35,.08,steel)
   }
  }
 }
 for(let d=0;d<L;d+=92){
  const q=point(d,-1),loc=road(d);
  if(opening(d,-1)||recoveryGate(d,-1))continue;
  const p=P(d,buttress(d,-1)-1,0);
  pole(p.x,p.z,p.y,11,.17,steel);box(p.x,p.y+11,p.z,1.6,.45,.38,ink,loc.yaw);
  mastLights.push(V(q.x,q.y+11,q.z))
 }
 const check=[];
 for(let i=0;i<L;i+=7)check.push(road(i));
 const close=(x,z,dist)=>check.some(p=>(p.x-x)**2+(p.z-z)**2<dist*dist);
 const plant=(x,z,h)=>{
  pole(x,z,-.38,h*.72,.32,0x564231);
  const tint=[0x29563a,0x396331,0x557133,0x395839,0x465b27,0x6c833b][Math.floor(rand()*6)];
  for(let n=0;n<(portable?2:4);n++){
   const a=n*2.1+x;
   put('leaf',tint,x+Math.sin(a)*h*.14,h*(.6+n*.087),z+Math.cos(a)*h*.14,h*.53,h*.54,h*.54,rand()*6)
  }
 };
 for(let i=0;i<(portable?1960:4100);i++){
  const x=rand()*1980-1260,z=rand()*1670-710;
  if(x>-207&&x<348&&z>-155&&z<498||x<-462&&x>-777&&z>109&&z<404||x>59&&z<-498||x<-21&&x>-672&&z>615&&z<770)continue;
  if(x>-210&&x<211&&z>-272&&z<342||close(x,z,59))continue;
  if(terraces.some(t=>{
   const dx=x-t.x,dz=z-t.z;
   return Math.abs(dx*Math.sin(t.a)+dz*Math.cos(t.a))<t.l/2+11&&Math.abs(dx*Math.cos(t.a)-dz*Math.sin(t.a)+10)<42
  }))continue;
  plant(x,z,4+rand()*9)
 }
 // Tree belts along service roads and the perimeter of the spectator plaza.
 for(const [x,z,X,Z,n] of [[206,319,213,-146,59],[74,298,71,384,12],[-206,-62,-209,289,40],[-59,381,-159,368,14],[-320,624,-495,658,22],[-419,703,-650,699,36],[-199,-316,-735,-121,69],[263,-511,18,-423,32],[231,-148,308,-219,14],[26,-210,56,-61,18],[-290,155,-284,94,9]]){
  for(let i=0;i<n;i++){
   const px=mix(x,X,i/n)+rand()*1.6,pz=mix(z,Z,i/n)+rand()*1.6;
   if(!close(px,pz,32))plant(px,pz,6+rand()*4)
  }
 }
 for(let i=0;i<128;i++){
  const a=.57+Math.floor(i/15)*1.27,x=-280+Math.cos(a)*(1260+rand()*230)+(i%15-7)*58,z=52+Math.sin(a)*(1070+rand()*380);
  const h=10+rand()**2*55,w=18+rand()*31;
  box(x,h/2-.5,z,w,h,26,0xa4a6a4);
  box(x,h+.3,z,w+.5,1.6,26.4,0xb8c1c3);
  box(x,h+2,z,w*.64,2.3,16,0x89989f);
  for(let j=4;j<h;j+=5)box(x,j,z,w+.24,2.25,26.4,0x5a7181)
 }
 const harbourSurface={uniforms:{daylight:{value:1},waterTime:{value:0}},update(){}};
 return {standSites,district:{sites},mastLights,gridLights,marshalPanels,pitComplex,hotelLights:[],harbourSurface,floodLens:material(white)}
}
