// Temporary race installations sit on the pavement, separate from both the
// OSM building outlines and the braking / rescue access on the other side.
function buildMonacoTrackside({T,V,put,beam,material,slab,quad,white,wall,darkWall,local,roadXYZ,boundary,inRunoff,gate,blocked,landmarks,groundMesh,letter}){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
 const g=canvas.getContext('2d');
 let state=1985;
 const rand=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296;
 g.fillStyle='#71685f';g.fillRect(0,0,1024,512);
 for(let j=0;j<12;j++){
  const y=j*512/12;
  for(let i=0;i<=12;i++){
   const x=(i-.5*(j%2))*1024/12,shade=Math.round(155+rand()*58);
   g.fillStyle='rgb('+shade+','+(shade-9)+','+(shade-23)+')';g.fillRect(x+1,y+1,83.5,41);
   g.fillStyle='rgba(255,250,234,.6)';g.fillRect(x+2,y+2,81,1.9);
   g.fillStyle='rgba(65,58,42,.28)';g.fillRect(x+2,y+38,82,3.6);
   for(let k=0;k<155;k++){
    g.fillStyle=rand()<.5?'rgba(66,59,47,.11)':'rgba(255,251,234,.23)';
    g.fillRect(x+3+rand()*78,y+2+rand()*36,1+rand()*3,1+rand()*1.75);
   }
  }
 }
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=8;
 const stone=material(0xd7d4cb,{map:texture,roughness:.95});
 const paving=material(0xc6c1b9,{map:slab.map}),cap=material(0xd2cab8);
 const steel=0x3d4643;
 // The harbour road cuts a shelf into the hill behind the buildings.
 // All uprights are measured from the *outside* face of the Armco.
 function terrace(points,height,depth){
  const outside=[];
  for(let i=1;i<points.length;i++){
   if(recoveryTerrace(points[i-1],points[i])){outside.length=0;continue}
   const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
   const normal=V(dz/d*depth,0,-dx/d*depth);
   const at=(t,h,u=0)=>a.clone().lerp(b,t).addScaledVector(normal,u).add(V(0,h,0));
   const n=Math.ceil(d/3.21);
   quad(paving,a,b,at(1,0,1),at(0,0,1),0,d/4,0,Math.abs(depth)/4);
   quad(stone,at(0,-6,1),at(1,-6,1),at(1,height,1),at(0,height,1),0,d/10,0,(height+6)/5);
   quad(cap,at(0,height-.24,.965),at(1,height-.24,.965),at(1,height,.965),at(0,height,.965));
   quad(cap,at(0,height,.965),at(1,height,.965),at(1,height,1.31),at(0,height,1.31));
   if(outside.length){
    const c=outside.at(-1),u=at(0,0,1);
    quad(paving,c,u,a,a);
    quad(stone,c.clone().add(V(0,-6,0)),at(0,-6,1),at(0,height,1),c.clone().add(V(0,height,0)),0,c.distanceTo(u)/10,0,(height+6)/5)
   }
   outside.push(at(1,0,1));
   for(let j=0;j<n;j++){
    const u=j/n;
    beam(at(u,.01,1),at(u,height,1),.26,0xc2b7a1,'block');
    beam(at(u,height,1),at(u,height+1,1),.079,steel);
    if((i+j)%4===0){
     const p=at(u+.48/n,height+.12,1.12);
     for(let k=0;k<3;k++)put('leaf',[0x415f31,0x617635,0x345432][k],p.x+.53*Math.cos(k*2),p.y+.26*rand(),p.z+.43*Math.sin(k*2),1.29,.97,1.55,k)
    }
   }
   for(const h of [.42,.97])beam(at(0,height+h,1),at(1,height+h,1),.065,steel)
  }
 }
 const roadside=(lo,hi,side,step=6)=>{
  const out=[];
  for(let d=lo;d<hi;d+=step)out.push(roadXYZ(d,boundary(d,side,.11),.109));
  out.push(roadXYZ(hi,boundary(hi,side,.11),.109));
  return out
 };
 const esc=(turn)=>monacoEscapes.find(x=>x.turn===turn);
 const rim=(t)=>esc(t).rim.map(([x,z,y])=>V(x,y+.08,z));
 terrace([...roadside(1886,2071,-1,10),...rim(10),...roadside(2165,2372,-1,9)],5.7,-3.64);
 terrace([...rim(5).slice(2),...roadside(1113,1147,1,5)],4.52,3.02);
 terrace(roadside(148,197,1),3.9,3.13);
 terrace(roadside(223,284,1),3.8,2.35);
 terrace(roadside(1154,1209,-1),3.13,-2.86);
 const isNear=(d,sign)=>gate(d,sign)||inRunoff(d,sign);
 for(const [station,sign,post] of [[164,1,'1'],[218,1,'1B'],[260,-1,'2'],[521,-1,'4'],[826,-1,'6'],[943,1,'7'],[1073,1,'8'],[1134,1,'9'],[1200,1,'10'],[1307,-1,'11'],[1394,-1,'12'],[1482,-1,'13'],[1893,-1,'14'],[2023,-1,'15'],[2115,1,'16'],[2179,-1,'17'],[2318,-1,'18'],[2373,1,'19'],[2549,1,'20'],[2678,-1,'21'],[2747,-1,'22'],[2867,-1,'23'],[2915,1,'24'],[3016,1,'25'],[3233,1,'26']]){
  if(isNear(station,sign)||isNear(station+2,sign)||isNear(station-2,sign))continue;
  const base=road(station,boundary(station,sign,1.39)),{x,y,z,yaw}=base;
  if(blocked(x,z,.71,2.84,yaw))continue;
  landmarks.push({x,z,w:1.6,d:3.8,yaw});
  const pt=(u,h,v)=>local(x,z,yaw,u*sign,y+h,v);
  const box=(u,h,v,w,t,l,col,shape='block')=>{
   const p=pt(u,h,v);put(shape,col,p.x,p.y,p.z,w,t,l,yaw)
  };
  box(0,-.67,0,1.72,2.95,3.68,0x898884);
  box(0,.855,0,1.85,.15,3.76,0xb7b5aa);
  box(0,3.28,0,1.92,.15,3.91,0x1b3948);
  box(0,3.415,0,1.82,.12,3.85,0xf1eadb);
  for(const l of [-1.7,1.7]){
   for(const u of [-.73,.73])box(u,2.03,l,.075,2.42,.074,steel);
   box(0,1.91,l,1.42,.047,.054,steel);
   box(0,1.56,l,1.42,.037,.047,steel);
  }
  box(.77,1.94,0,.065,.054,3.4,steel);
  for(let j=0;j<2;j++){
   const v=j?-.77:.61,k=pt(-.29,.932,v);
   const face=yaw-sign*(1.82+rand()*.76);
   put('marshal',j?0xf8500d:0xff7719,k.x,k.y,k.z,1.04,1.04,1.04,face);
   const hat=local(k.x,k.z,face,0,k.y+1.727,.024);
   put('ball',j?0xfcf7e6:0xff7621,hat.x,hat.y,hat.z,.277,.215,.296,face);
   put('round',0xf4eee1,hat.x,hat.y-.031,hat.z,.301,.027,.325,face);
  }
  box(.48,1.295,-1.33,.21,.7,.21,0xd92121,'round');
  box(.48,1.68,-1.33,.091,.14,.094,0x282c33,'round');
  const tag=pt(-.43,2.78,-1.755);
  letter(post,'#182b3d','#f8f4de',.84,.52,tag,yaw+Math.PI);
 }
 // Graded aprons under the two most visible open rock faces. Low filtered
 // retaining walls keep the neighbouring terraces clear of the route.
 const pos=groundMesh.geometry.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);
  let ceiling=Infinity;
  if(x>692&&x<749&&z< -549&&z> -610){
   const r=Math.max(0,Math.hypot(x-720,z+575)-21);
   ceiling=26.1+Math.max(0,r*.78)
  }else if(x>176&&x<489&&z< -92&&z> -163){
   const behind=-z-122.4-(x-390)*.15;
   if(behind>0)ceiling=3.31+Math.max(0,behind-6)*.84+(x>380?2:0)
  }
  if(pos.getY(i)>ceiling)pos.setY(i,ceiling)
 }
}
