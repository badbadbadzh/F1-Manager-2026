// Terrain and port geometry use the same local east/south coordinates as the
// timed lap, so Monte Carlo and the sea road can have independent elevations.
function monacoLandscape({T,V,material,surface,scene}){
 const samples=[],cells=new Map(),key=(i,j)=>i*1000+j;
 const register=(p,w)=>{
  const k=key(Math.floor(p.x/40),Math.floor(p.z/40));
  if(!cells.has(k))cells.set(k,[]);
  const dot={x:p.x,y:p.y,z:p.z,w};
  cells.get(k).push(dot);samples.push(dot);
 };
 for(let d=0;d<L;d+=2)register(road(d),trackHalfWidth(d));
 for(let d=pitStart-L;d<pitEnd;d+=2){
  register(pitRoad(d),3.6);
  if(d>=-263&&d<=-73)for(let i=6;i<=18;i+=6)register(pitRoad(d,i),4.0)
 }
 const landmarks=[];
 function blocked(x,z,w,d,yaw=0){
  const co=Math.cos(yaw),si=Math.sin(yaw),hw=w*.5,hd=d*.5,r=Math.hypot(hw,hd)+10;
  for(let i=Math.floor((x-r)/40);i<=Math.floor((x+r)/40);i++)
   for(let j=Math.floor((z-r)/40);j<=Math.floor((z+r)/40);j++){
    const group=cells.get(key(i,j));if(!group)continue;
    for(const pt of group){
     const dx=pt.x-x,dz=pt.z-z;
     const a=Math.max(0,Math.abs(dx*co-dz*si)-hw),b=Math.max(0,Math.abs(dx*si+dz*co)-hd);
     if(a*a+b*b<(pt.w+1.36)**2)return true;
    }
   }
  return landmarks.some(p=>{
   const dx=x-p.x,dz=z-p.z;if(Math.abs(dx)+Math.abs(dz)>w+d+p.w+p.d+2)return false;
   const u=Math.cos(p.yaw||0),v=Math.sin(p.yaw||0),c=Math.abs(co*u+si*v),s=Math.abs(si*u-co*v);
   return Math.abs(dx*co-dz*si)<hw+.5*(c*p.w+s*p.d)&&Math.abs(dx*si+dz*co)<hd+.5*(s*p.w+c*p.d)
    &&Math.abs(dx*u-dz*v)<p.w*.5+c*hw+s*hd&&Math.abs(dx*v+dz*u)<p.d*.5+s*hw+c*hd;
  });
 }
 const coast=monacoShore.concat([[-2400,1800],[-2400,-2000],[2500,-2000]]);
 function inland(x,z){
  let inside=false;
  for(let i=0,j=coast.length-1;i<coast.length;j=i++){
   const a=coast[i],b=coast[j];
   if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside
 }
 // A non-uniform mesh keeps the high resolution close to the streets.
 const axis=(lo,hi,a,b)=>{
  const axis=[];
  for(let k=lo;k<hi;k+=k<a||k>b?(portable?22:15):(portable?6:3))axis.push(k);
  axis.push(hi);return axis;
 };
 const X=axis(-850,1460,-80,920),Z=axis(-1100,920,-665,510),nx=X.length,nz=Z.length;
 const table=new Float32Array(nx*nz),weight=new Float32Array(table.length).fill(99);
 const index=(axis,v)=>{
  let i=0,j=axis.length-1;
  while(i+1<j){const m=(i+j)>>1;if(axis[m]<=v)i=m;else j=m}return i
 };
 // Grade the roadbed below the mesh. In areas with two differently elevated
 // roads the higher one sits on a retaining wall instead of a terrain spike.
 for(const p of samples){
  const ix=index(X,p.x),iz=index(Z,p.z);
  for(let j=Math.max(0,iz-12);j<=Math.min(nz-1,iz+12);j++)for(let i=Math.max(0,ix-12);i<=Math.min(nx-1,ix+12);i++){
   const sep=Math.sqrt((X[i]-p.x)**2+(Z[j]-p.z)**2)-p.w,n=j*nx+i;
   if(sep<weight[n]){weight[n]=sep;table[n]=p.y-.61}
   else if(sep<(portable?6:3.8))table[n]=Math.min(table[n],p.y-.61);
  }
 }
 const vertices=[],colors=[],triangles=[],c=new T.Color();
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const n=j*nx+i,x=X[i],z=Z[j],sep=weight[n],dry=inland(x,z);
  let height=monacoTerrain(x,z)-1;
  if(dry){
   height=Math.max(1.35,height);
   if(x>100&&x<568&&z>-118&&z<403)height=Math.min(height,2.05);
   if(x>686&&x<820&&z>-485&&z< -263)height=Math.max(height,15);
  }else height=-2.8;
  if(sep<30)height=mix(table[n],height,tunnelSmooth(portable?7:4,30,sep));
  if(!dry&&sep>2.5)height=Math.min(height,1.5-(sep-2.5)*1.06);
  if(x===X[0]||x===X[nx-1]||z===Z[0]||z===Z[nz-1])height=monacoTerrain(x,z)-1;
  table[n]=height;vertices.push(x,height,z);
  c.set(height>75?0x89866c:height>38?0xa19883:0xb4a998);
  c.lerp(new T.Color(0x868585),1-tunnelSmooth(2,18,sep)).multiplyScalar(.96+.04*Math.cos(x*.3)*Math.sin(z*.41));
  colors.push(c.r,c.g,c.b);
  if(i&&j)triangles.push(n-nx-1,n-1,n,n-nx-1,n,n-nx)
 }
 const groundMesh=surface(vertices,triangles,material(0xffffff,{vertexColors:true,roughness:.95,side:T.DoubleSide}));
 groundMesh.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 function ground(x,z){
  if(x< -850||z< -1100||x>1460||z>920)return monacoTerrain(x,z)-1;
  const i=index(X,x),j=index(Z,z),n=j*nx+i,u=(x-X[i])/(X[i+1]-X[i]),v=(z-Z[j])/(Z[j+1]-Z[j]);
  return mix(mix(table[n],table[n+1],u),mix(table[n+nx],table[n+nx+1],u),v)
 }
 return {ground,groundMesh,blocked,landmarks,inland}
}

function buildMonacoVenue(api){
 const {geo,put,beam,local,material,surface,strip,letter,people,cam,scene,renderer,soft,asphalt,pitSurface,slab,paint,edge,venueLamps,suiteLamp,makeYachts}=api;
 const environment=monacoLandscape({T,V,scene,material,surface});
 const {ground,groundMesh,blocked,landmarks,inland}=environment;
 const [mouth,exit]=monacoRoute.tunnel;
 const standSites=[],marshalPanels=[],gridLights=[],mastLights=[];
 const pale=0xe1e0d8,iron=0x7f858a,red=0xd02c33;
 const roadXYZ=(d,u,h=0,sample=road)=>{const p=sample(d,u);return V(p.x,p.y+h,p.z)};
 const boundary=(d,sign,extra=0)=>sign*(trackHalfWidth(d)+.52+extra);
 const batches=new Map();
 function quad(mat,a,b,c,d,l=0,r=1,lo=0,hi=1){
  if(!batches.has(mat))batches.set(mat,{v:[],idx:[],uv:[]});
  const {v,idx,uv}=batches.get(mat),n=v.length/3;
  for(const p of [a,b,c,d])v.push(p.x,p.y,p.z);
  idx.push(n,n+1,n+2,n,n+2,n+3);uv.push(l,lo,r,lo,r,hi,l,hi);
 }
 function flush(){
  for(const [m,b] of batches){
   m.side=T.DoubleSide;
   const mesh=surface(b.v,b.idx,m,b.uv);mesh.castShadow=!!m.userData.solid;
  }
  batches.clear();
 }
 const concrete=material(0xb9b6ac,{map:slab.map}),shade=material(0x505962),white=material(0xf6f0df),vermilion=material(red);
 const wall=material(0x969b9b,{roughness:.55,metalness:.37});
 const darkWall=material(0x555e64,{roughness:.51,metalness:.31});
 const arch=material(0xbbbcb6);arch.userData.solid=true;
 const glaze=material(0x3e6377,{roughness:.2,metalness:.45});
 const lamp=new T.MeshBasicMaterial({color:0xffefd4});
 const wireCanvas=document.createElement('canvas');wireCanvas.width=wireCanvas.height=128;
 const grid=wireCanvas.getContext('2d');grid.strokeStyle='#545959';grid.lineWidth=1.8;grid.beginPath();
 for(let k=-128;k<=256;k+=19){grid.moveTo(k,0);grid.lineTo(k+128,128);grid.moveTo(k,0);grid.lineTo(k-128,128)}
 grid.stroke();
 const wireMap=new T.CanvasTexture(wireCanvas);wireMap.wrapS=wireMap.wrapT=T.RepeatWrapping;
 const wire=new T.MeshBasicMaterial({map:wireMap,transparent:true,opacity:.68,depthWrite:false});
 const wrap=(word,bg,fg)=>{
  const c=document.createElement('canvas');c.width=1024;c.height=128;
  const ink=c.getContext('2d');ink.fillStyle=bg;ink.fillRect(0,0,1024,128);
  ink.fillStyle=fg;ink.font='bold italic 83px Arial';ink.textAlign='center';ink.textBaseline='middle';ink.fillText(word,512,69,864);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.anisotropy=8;
  return material(0xffffff,{map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.29});
 };
 const boards=[wrap('MONACO','#ad1c30','#ffffff'),wrap('MONTE CARLO','#ede6d7','#922635'),wrap('GRAND PRIX  26','#133a46','#f1dfac'),wrap('CIRCUIT DE MONACO','#122942','#fefefe')];
 buildRecoveryAccess({T,scene,put,beam,landmarks,groundMesh});
 const inRunoff=buildMonacoRunoffs({T,V,put,beam,scene,quad,landmarks,groundMesh,surface,material,asphalt,slab,concrete,wire,wall,white,vermilion,darkWall,boards,roadXYZ,boundary,marshalPanels});
 const gate=(d,side)=>recoveryGate(d,side)||side<0&&(d>pitStart-9&&d<pitStart+34||d>208&&d<pitEnd+6);
 // The two sides of a temporary street course follow different radii.
 // Each run of rails and catch fencing shares the same cross-sections.
 strip(0,L,-7.05,7.05,.04,asphalt,edge,1);
 const bed=material(0x7a7c7e,{map:slab.map});
 for(const sgn of [-1,1]){
  strip(0,L,sgn*6.78,sgn*6.94,.058,paint,edge,1);
  for(let d=0;d<L;d++){
   const a=d,b=d+1,mid=d+.5;
   const at=(k,u,h)=>roadXYZ(k,boundary(k,sgn,u),h);
   const span=(mat,offset,y,offset2,y2,scale=6)=>quad(mat,at(a,offset,y),at(b,offset,y),at(b,offset2,y2),at(a,offset2,y2),a/scale,b/scale);
   if(inRunoff(mid,sgn))continue;
   span(bed,-.72,.018,1.65,.018);
   if(gate(mid,sgn))continue;
   span(concrete,.55,-.02,.55,-40);
   if(mid>=mouth&&mid<=exit&&sgn<0)continue;
   const fenced=mid<mouth||mid>exit;
   span(darkWall,.12,.01,.12,1.02);
   const ad=fenced&&((Math.floor(d/48)+(sgn===1?1:3))%5)<3;
   if(ad){
    const mat=boards[(Math.floor(d/96)+(sgn===1?0:2))%4];
    quad(mat,at(a,-.06,.025),at(b,-.06,.025),at(b,-.06,1.016),at(a,-.06,1.016),sgn*a/8,sgn*b/8);
   }else for(let i=0;i<3;i++){
    const y=.049+i*.314;
    span(wall,.097,y,-.038,y+.075);span(wall,-.038,y+.075,-.044,y+.231);span(wall,-.044,y+.231,.097,y+.307)
   }
   span(wall,-.065,1.015,.37,1.015);
   if(!fenced)continue;
   span(wire,.25,1.015,.25,3.34,1.65);
   for(const h of [1.13,2.28,3.35])span(darkWall,.24,h,.24,h+.026);
   span(wire,.25,3.34,-.12,3.79,1.65);
   if(!(d%4)){
    beam(at(a,.27,.04),at(a,.27,3.36),.077,0x454f57,'block');
    beam(at(a,.27,3.33),at(a,-.13,3.83),.065,0x454f57,'block');
   }
  }
 }
 buildMonacoStreet({T,V,put,beam,roadXYZ,quad,material,asphalt,slab,white,vermilion,shade,wall,local,boundary,inRunoff,gate});
 // Rubber and paint left from the streets remain visible below the racing
 // surface. Split long markings at metre intervals to follow the gradient.
 const oldPaint=material(0x828586,{map:slab.map,roughness:.97});
 const joining=material(0xd9d4c3,{map:slab.map,roughness:.94});
 const rubber=material(0x24272c,{transparent:true,opacity:.22,depthWrite:false});
 const lanePatch=(mat,a,b,fn,width,h=.052)=>{
  for(let k=a;k<b;k++){
   const j=Math.min(k+1,b);
   quad(mat,roadXYZ(k,fn(k)-width,h),roadXYZ(j,fn(j)-width,h),roadXYZ(j,fn(j)+width,h),roadXYZ(k,fn(k)+width,h),k/5,j/5,0,width);
  }
 };
 for(const station of [99,379,675,920,1063,1281,1400,2230,2871,3075]){
  for(let j=-5;j<=5;j++)lanePatch(oldPaint,station,station+2.84,()=>j*.79,.20);
 }
 for(const [a,b] of [[251,449],[553,701],[954,1060],[1110,1215],[1350,1450],[1540,1869],[1940,2050],[2160,2300],[3060,3130]]){
  for(let d=a;d<b;d+=11.4)lanePatch(oldPaint,d,d+3.2,()=>-.38,.052);
 }
 for(const [n,side] of [[0,1],[4,1],[5,1],[7,1],[9,-1],[11,1],[14,-1],[17,-1]]){
  const k=turns[n];
  for(const u of [-.8,.83])for(let j=0;j<2;j++){
   lanePatch(rubber,k-49+j*7,k-8+j*2,d=>side*(1.61+.70*Math.sin((k-d)/24))+u+.36*j,.114,.051);
  }
 }
 lanePatch(joining,2963,2991,d=>-trackHalfWidth(d)+.08+1.68*tunnelSmooth(2963,2991,d),.073,.072);
 lanePatch(joining,232,311,d=>-trackHalfWidth(d)+.08+2.68*tunnelSmooth(232,257,d)*(1-tunnelSmooth(279,311,d)),.067,.073);
 // Kerbs are raised only on the inside of the corner. The approach has a
 // short tapered transition rather than a vertical step across the road.
 for(const [index,corner] of cornerData.entries()){
  if(index===8||index===1)continue;
  const len=Math.min(26,corner.entry*.69,corner.exit*.67);
  for(let d=corner.d-len;d<corner.d+len;d+=.95){
   const kerb=(k,f)=>{
    const width=tunnelSmooth(0,5,len-Math.abs(k-corner.d));
    return roadXYZ(k,corner.dir*(trackHalfWidth(k)+.23-f*.97*width),.063+(1-f)*width*.101);
   };
   quad(Math.floor(d/1.9)%2?vermilion:white,kerb(d,0),kerb(d+.95,0),kerb(d+.95,1),kerb(d,1));
  }
  const k=corner.d-24,s=corner.dir*-1,p=road(k,boundary(k,s,-.18));
  if(gate(mod(k,L),s)||inRunoff(mod(k,L),s))continue;
  const signal=new T.Mesh(new T.PlaneGeometry(.91,.52),new T.MeshBasicMaterial({color:0x19422f}));
  signal.position.set(p.x,p.y+2.29,p.z);signal.rotation.y=p.yaw+Math.PI+s*.61;scene.add(signal);
  marshalPanels.push({sector:sector(corner.d),lamp:signal});
 }
 for(const n of [0,4,9,11,14,16,17])for(const distance of [50,100]){
  const d=turns[n]-distance,side=-cornerData[n].dir,p=road(d,boundary(d,side,-.28));
  if(!gate(d,side))letter(String(distance),'#f7f2df','#151820',1.08,.65,V(p.x,p.y+2.94,p.z),p.yaw+Math.PI+side*.77)
 }
 for(let j=0;j<22;j++){
  const k=-3-8*j,u=j%2?2.65:-2.65;
  for(const side of [-1,1]){
   const pos0=roadXYZ(k-2,u+side*1.23,.061),pos1=roadXYZ(k+1.92,u+side*1.23,.061);
   beam(pos0,pos1,.075,pale,'block')
  }
  quad(white,roadXYZ(k+1.87,u-1.26,.064),roadXYZ(k+1.87,u+1.26,.064),roadXYZ(k+2,u+1.26,.064),roadXYZ(k+2,u-1.26,.064));
 }
 for(let n=-11;n<11;n++)for(let i=0;i<2;i++){
  const tile=(a,b)=>roadXYZ(.54*a,.54*b,.069);
  quad((n+i)%2?white:shade,tile(i,n),tile(i+1,n),tile(i+1,n+1),tile(i,n+1));
 }
 // Connect the fast lane to the streets. At either merge the main surface
 // takes priority and the pit strip narrows to the portion outside it.
 const pitEdges=[];
 for(let d=pitStart-L;d<=pitEnd;d++){
  const p=pitRoad(d),join=d< -341||d>218;
  let right=-3.1,left=2.14+5.88*tunnelSmooth(-293,-269,d)*(1-tunnelSmooth(-72,-22,d));
  if(join){
   const gap=lane=>{
    const k=pitRoad(d,lane),m=near(k.x,k.z),r=road(m);
    return Math.hypot(r.x-k.x,r.z-k.z)-trackHalfWidth(m)+.13;
   };
   if(gap(right)<=0)left=right;
   else if(gap(left)<0){
    let a=right,b=left;
    for(let i=0;i<9;i++){let m=(a+b)/2;if(gap(m)>0)a=m;else b=m}
    left=b;
   }
  }
  pitEdges.push([right,left]);
 }
 const pitWidth=(d,side)=>pitEdges[Math.round(d-pitStart)][side];
 const pitEdge=(d,t)=>pitRoad(d,mix(pitWidth(d,0),pitWidth(d,1),(t+3)/11));
 strip(pitStart,L+pitEnd,-3,8,.039,pitSurface,pitEdge,1);
 strip(L-270,L-73,4.17,8.58,.073,slab,pitRoad,.75);
 strip(L-265,L-72,1.26,1.41,.059,paint,pitRoad,1);
 for(let k=pitStart;k<L+pitEnd;k++){
  for(const side of [0,1]){
   const x=k-L;
   if(!side&&x> -268&&x< -71||side&&x>=-269&&x<=-77)continue;
   if(side&&(x>=-16&&x<210||x< -343||x>225))continue;
   const at=(d,u,h)=>roadXYZ(d,pitWidth(d,side)+(side?u:-u),h,pitRoad);
   const top=side?1.09:.92;
   quad(concrete,at(k,0,-.77),at(k+1,0,-.77),at(k+1,0,top),at(k,0,top),k/4,(k+1)/4);
   quad(white,at(k,0,top),at(k+1,0,top),at(k+1,.24,top),at(k,.24,top));
  }
 }
 const pitComplex=makePitComplex({scene,cam,put,beam,material,local,surface,suiteLamp,people});
 // The covered sea road runs under the Fairmont. Gallery openings on the
 // water side allow shafts of daylight between the reinforced concrete ribs.
 const tile=material(0xa69b84,{map:slab.map,roughness:.71,emissive:0x342b1c,emissiveIntensity:.43});
 const vault=material(0x40434a,{roughness:.79,emissive:0x2b2622,emissiveIntensity:.45});
 const emergency=material(0xe6b65b,{emissive:0xd28225,emissiveIntensity:.34});
 const roofGarden=material(0x627446);
 for(let d=mouth;d<exit;d++){
  const ribbon=(mat,u,h,v,y)=>{
   quad(mat,roadXYZ(d,u,h),roadXYZ(d+1,u,h),roadXYZ(d+1,v,y),roadXYZ(d,v,y),d/3,(d+1)/3)
  };
  ribbon(arch,-8,5.62,8.34,5.62);
  ribbon(vault,-6.45,5.2,6.92,5.2);
  ribbon(tile,-6.08,.02,-6.08,4.58);
  ribbon(shade,-6.08,.08,-6.08,.99);
  ribbon(wall,-5.86,.11,-5.86,.94);
  ribbon(white,-5.85,.94,-6.11,.94);
  ribbon(emergency,-6.06,1.4,-6.06,1.58);
  ribbon(concrete,-6.08,4.58,-5.47,5.19);
  ribbon(arch,7.14,4.33,7.14,5.62);
  ribbon(arch,6.81,4.28,7.18,4.28);
  ribbon(arch,6.81,4.28,6.81,5.2);
  ribbon(arch,6.86,.02,6.86,-16);
  ribbon(arch,8.34,5.62,8.34,4.86);
  if(d>1645&&d<1840)ribbon(roofGarden,-7.96,5.63,8.31,5.63);
  if(d<mouth+20||d>exit-14||d%12<2)ribbon(arch,6.82,-.14,6.82,5.21);
  if(d%12===0){
   const p=road(d,6.55);
   put('block',0xbababc,p.x,p.y+2.26,p.z,1.1,4.74,1.66,p.yaw);
   beam(roadXYZ(d,6.7,3.7),roadXYZ(d,5.54,5.2),.54,0xbbb9ac,'block');
   beam(roadXYZ(d,-6.03,5.04),roadXYZ(d,6.72,5.04),.28,0x797774,'block');
   mastLights.push(roadXYZ(d+1.8,-.78,3.87));
  }
  for(const u of [-4.09,2.49]){
   ribbon(darkWall,u-.19,4.82,u+.19,4.82);
   if(d%6<5)ribbon(lamp,u-.114,4.803,u+.114,4.803);
  }
  if(d%6===0){
   const p=road(d,-5.88);
   put('block',0x666262,p.x,p.y+2.74,p.z,.12,3.54,.077,p.yaw)
  }
  if(d%24===0)ribbon(lamp,-5.83,.25,-5.83,.36);
 }
 const feature=(d,label,bg,fg,height=6.82)=>{
  const p=road(d),width=trackHalfWidth(d)*2+2.2;
  put('block',bg,p.x,p.y+height,p.z,width,1.73,.61,p.yaw);
  for(const side of [-1,1]){
   const q=road(d,side*(width*.5-.16));
   put('block',0x606972,q.x,q.y+height*.5,q.z,.32,height,.51,q.yaw);
  }
  letter(label,'#'+bg.toString(16).padStart(6,'0'),fg,width-.03,1.71,local(p.x,p.z,p.yaw,0,p.y+height,-.329),p.yaw+Math.PI)
 };
 feature(3,'GRAND PRIX DE MONACO',0x981b2c,'#fff7e8',7.2);
 feature(418,'MONTE CARLO',0x163b45,'#f2dfb1');
 feature(1046,'MONACO',0xad1422,'#ffffff');
 feature(mouth,'MONTE CARLO',0x152d48,'#fff5dd',6.03);
 feature(exit,'MONACO',0xa5182f,'#ffffff',6.03);
 feature(2257,'MONACO  •  2026',0xa91425,'#ffffff');
 feature(2642,'GRAND PRIX DE MONACO',0x153644,'#f4eee3');
 feature(3114,'MONTE CARLO',0x1c354b,'#f7e7b9');
 for(let i=0;i<5;i++){
  const x=(i-2)*.58,p=road(2.87,x),lens=new T.MeshBasicMaterial({color:0x421a20});
  gridLights.push(lens);
  put('block',0x13151a,p.x,p.y+5.88,p.z,.54,1.0,.56,p.yaw);
  for(const y of [5.68,6.08]){
   const disk=new T.Mesh(new T.CircleGeometry(.172,16),lens);
   disk.position.copy(local(p.x,p.z,p.yaw,0,p.y+y,-.293));disk.rotation.y=p.yaw+Math.PI;scene.add(disk)
  }
 }
 // Hanging national colours at the harbour and along the hill.
 for(const [a,b,side] of [[28,144,-1],[293,390,-1],[540,670,1],[2363,2520,-1],[2589,2722,-1],[3052,3240,1]]){
  for(let d=a;d<b;d+=17){
   const root=roadXYZ(d,boundary(d,side,.45),3.26);
   const top=root.clone().add(V(0,2.72,0));
   beam(root,top,.061,0xa7a8a8);
   const front=road(d).yaw;
   const silk=(k,h)=>local(root.x,root.z,front,.27*Math.sin(k*4),top.y-h-.086*k,k);
   for(let i=0;i<8;i++)for(let j=0;j<2;j++){
    const x=i*.22,y=j*.655;
    quad(j?white:vermilion,silk(x,y),silk(x+.22,y),silk(x+.22,y+.655),silk(x,y+.655));
   }
  }
 }
 // Temporary bleachers, safety rails, fascia panels and spectators on the quays.
 const reserve=(x,z,w,d,yaw)=>landmarks.push({x,z,w,d,yaw});
 function grandstand(station,side,rows,length,offset=0){
  const p=road(station,side*(trackHalfWidth(station)+1.94+rows*.425+offset)),yaw=p.yaw;
  const depth=rows*.85+1;
  if(blocked(p.x,p.z,depth,length,yaw))return;
  reserve(p.x,p.z,depth,length,yaw);
  standSites.push({clear:true,x:p.x,z:p.z,yaw});
  const at=(u,h,v)=>local(p.x,p.z,yaw,u*side,p.y+h,v);
  const bar=(u,h,v,w,t,l,col,shape='block')=>{
   const q=at(u,h,v);put(shape,col,q.x,q.y,q.z,w,t,l,yaw)
  };
  for(let i=0;i<rows;i++){
   const h=2.3+i*.49,u=(i+.5-rows*.5)*.85;
   bar(u,h,0,.85,.15,length,0xb5bec1);
   bar(u-.401,h-.292,0,.052,.49,length,0x919ba6);
   for(let j=0;j<Math.floor((length-1.65)/.64);j++){
    const z=-length*.5+1+j*.64;
    if(Math.abs(z)<.9)continue;
    const q=at(u,h+.078,z);
    if(rand()<.94)put('seated',[0xb11f25,0xf4e0b5,0x326496,0xe2a11a,0xe8e9df][(i+j)%5],q.x,q.y,q.z,.98,1,.97,yaw-side*Math.PI/2)
   }
  }
  for(const end of [-1,1]){
   const u=end*rows*.425,h=2.3+(end>0?rows*.49:0);
   for(let a=-length*.5;a<=length*.5+.01;a+=length/6){
    bar(u,h*.5-1,a,.14,h+4,.14,iron);
    if(a<length*.49)beam(at(u,-.6,a),at(u,h,a+length/6),.105,iron);
   }
   for(const y of [.6,1.04])bar(u,h+y,0,.056,.056,length,pale);
  }
  const front=-rows*.425-.08;
  quad(boards[3],at(front,.6,-length/2),at(front,.6,length/2),at(front,2.12,length/2),at(front,2.12,-length/2),0,side*2);
 }
 for(const [a,b,side,rows,extra] of [[31,139,-1,13,10],[287,377,-1,6,0],[859,902,1,6,1],[2389,2527,-1,12,1],[2588,2664,1,8,1],[2763,2830,1,9,1],[2948,2983,1,6,2],[3038,3158,1,9,1]]){
  for(let d=a;d<b;d+=22)grandstand(d,side,rows,21.2,extra);
 }
 // Two sea-facing rows along the swimming pool and the breakwater.
 function pool(){
  const x=164,z=151,yaw=.21;
  const pt=(u,v,h)=>local(x,z,yaw,u,h,v);
  const box=(u,v,h,w,d,t,c)=>{
   const p=pt(u,v,h);put('block',c,p.x,h,p.z,w,t,d,yaw)
  };
  box(0,0,1.16,29,56,2.35,0xece0ce);
  box(0,0,2.352,23.5,49,.05,0x0cbfce);
  for(let i=-4;i<=4;i++){
   box(i*2.56,0,2.384,.14,47,.025,i%2?0xf2edc4:0x244766)
  }
  for(const side of [-1,1])for(let i=-4;i<4;i++)box((i+.5)*2.56,25.1*side,2.51,.67,.65,.35,0x3977ac);
 }
 pool();
 reserve(164,151,29,56,.21);
 buildMonacoTrackside({T,V,put,beam,material,slab,quad,white,wall,darkWall,local,roadXYZ,boundary,inRunoff,gate,blocked,landmarks,groundMesh,letter});
 buildMonacoLandmarks({T,V,scene,put,beam,local,material,surface,blocked,ground,groundMesh,landmarks,letter});
 const sites=buildMonacoCity({T,V,scene,put,beam,local,material,surface,blocked,ground,groundMesh,landmarks});
 // The OSM shoreline bounds a continuous Mediterranean surface. The quay cap
 // hides the junction between the irregular shore and the sampled terrain.
 const water=new T.Mesh(new T.PlaneGeometry(5600,5600),new T.MeshBasicMaterial());
 water.rotation.x=-Math.PI/2;water.position.set(380,-.16,130);scene.add(water);
 const harbourSurface=harbourMirror({T,scene,water,renderer,soft});
 const district={sites,yachtWindows(pt,w,h,y,z,len){
   for(const side of [-1,1]){
    const at=(v,t)=>pt(w*.501*side,y+t*h,z+v*len);
    quad(glaze,at(-.38,.56),at(.2,.56),at(.2,.86),at(-.38,.86));
   }
  },lightLine(a,b){
    const delta=V(0,.082,0);quad(white,a,b,b.clone().add(delta),a.clone().add(delta))
  }};
 const yacht=makeYachts(district,blocked);
 const fleet=[];
 for(let i=1;i<monacoShore.length;i++){
  const [x,z]=monacoShore[i-1],[u,v]=monacoShore[i];
  if(x<142||x>870||z< -530||z>470)continue;
  const len=Math.hypot(u-x,v-z),yaw=Math.atan2(u-x,v-z);
  if(len<.4||len>300)continue;
  const count=Math.ceil(len/7);
  for(let k=0;k<count;k++){
   const t=(k+.5)/count,X=mix(x,u,t),Z=mix(z,v,t),size=len/count;
   if(blocked(X,Z,3.7,size,yaw))continue;
   const top=1.63;
   put('block',0x8c8e87,X,top*.5-.07,Z,3.92,top+.69,size+.13,yaw);
   put('block',0xe1d5c4,X,top+.26,Z,4.1,.16,size+.06,yaw);
   if(k%2===0)put('round',0x303537,X,top+.51,Z,.38,.5,.38)
  }
 }
 // Moor each boat in open water, allowing clearance to the nearby piers.
 function berth(x,z,len,angle){
  const dx=Math.sin(angle),dz=Math.cos(angle),r=len*.148;
  for(let i=-2;i<=2;i++)for(const edge of [-r,0,r]){
   const u=x+dx*len*.25*i+dz*edge,v=z+dz*len*.25*i-dx*edge;
   if(inland(u,v)||ground(u,v)>-.25)return;
   for(const f of fleet){
    const X=u-f.x,Z=v-f.z;
    if(Math.abs(X*f.dx+Z*f.dz)<f.len*.52+1&&Math.abs(X*f.dz-Z*f.dx)<f.r+1)return
   }
  }
  if(yacht(x,z,len,angle,fleet.length)){
   fleet.push({x,z,len,dx,dz,r});
   const stern=local(x,z,angle,0,len*.125,-len*.31);
   put('block',[0x224562,0x364559,0xeee3ce,0x704344][fleet.length%4],stern.x,stern.y,stern.z,r*1.13,.16,len*.182,angle);
  }
 }
 for(let i=0;i<20;i++)berth(185+i*17,-49-i*2.65,39+7*(i%4),.155);
 for(let i=0;i<14;i++)berth(191+i*2,-54+i*15,28+8*(i%4),1.39);
 for(let i=0;i<14;i++)berth(302+i*16,238-i*2.95,36+7*(i%4),-.25+Math.PI);
 for(let i=0;i<13;i++)berth(316+i*16,50+i%2*9,35+8*(i%3),.18);
 for(let i=0;i<9;i++)berth(584+i*18,-89-i*3.33,46+i%4*6,.32);
 for(let i=0;i<12;i++)berth(288+i*20,154-i%2*21,34+5*(i%3),-.21);
 for(let i=0;i<12;i++)berth(385+i*45,496+29*Math.sin(i*2.3),18+i%3*7,i*1.18);
 buildMonacoQuays({T,material,local,put,beam,quad,blocked,ground,landmarks,white,wall,vermilion,fleet});
 // Slender lamp posts along the quay and the ascending boulevard.
 for(let d=14;d<L;d+=36){
  if(d>=mouth&&d<=exit)continue;
  const side=d%72===14?1:-1,p=road(d,boundary(d,side,1.25));
  if(blocked(p.x,p.z,.23,.23,p.yaw))continue;
  const foot=roadXYZ(d,boundary(d,side,1.25),-.45),top=foot.clone().add(V(0,8.56,0));
  const tip=roadXYZ(d,boundary(d,side,-.76),8.72);
  beam(foot,top,.127,iron);beam(top,tip,.107,iron);
  put('block',0x37414a,tip.x,tip.y,tip.z,.69,.14,.36,p.yaw);
 }
 flush();
 return {standSites,district,marshalPanels,mastLights,gridLights,harbourSurface,pitComplex,hotelLights:[],floodLens:lamp};
}
