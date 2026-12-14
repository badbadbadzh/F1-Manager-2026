// Monaco's apartments face onto the actual street polygons. Every texture is
// painted locally, so no tile server, live OSM query or third-party model is
// needed when starting the game.
function monacoFacadeMap(T,style){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
 canvas.width=1024;canvas.height=512;
 const tile=128;
 let seed=37+style;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 function fill(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function shade(x,y,w,h,a,b,side=false){
  const l=g.createLinearGradient(x,y,x+(side?w:0),y+(side?0:h));
  l.addColorStop(0,a);l.addColorStop(1,b);fill(l,x,y,w,h);
 }
 function pane(x,y,w,h){
  const light=rand();
  fill('#55555a',x-2,y-2,w+4,h+4);
  shade(x,y,w,h,light>.85?'#93afbb':light>.42?'#7591a0':'#556e7c',
                    light>.70?'#425662':'#21343f');
  if(rand()>.36)shade(x+2,y+2,w*(.12+.38*rand()),h-4,'#edf2ec99','#b3babc56',true);
  if(rand()>.63){
   const down=Math.ceil(h*.8*rand());
   fill(rand()>.5?'#d8d3c6':'#aaa99c',x,y,w,down);
   for(let j=3;j<down;j+=3)fill('#3a2e2b35',x,y+j,w,1);
   fill('#25212288',x,y+down,w,2);
  }
  shade(x,y,w,8,'#1f283988','#1f283900');
  fill('#c1c3bf',x+w*.5-1,y,2,h);
  fill('#222a3359',x+w*.5+1,y,1,h);
 }
 for(let v=0;v<4;v++)for(let u=0;u<8;u++){
  g.save();g.translate(u*tile,v*tile);
  fill('#fff9ed',0,0,tile,tile);
  if(style===0||style===1){
   const shutter=style===0?'#536d60':'#7d6455';
   // Stucco, pale stone reveals, folding painted shutters and wrought iron.
   for(let j=6;j<125;j+=17)fill('#9987753e',0,j,tile,1);
   shade(29,17,77,103,'#7668537c','#755c4400',true);
   fill('#fffffc',29,11,70,103);fill('#c3b496',32,13,64,97);
   pane(37,17,54,90);
   fill('#f6e9d2',39,39,50,3);
   for(const x of [7,100])if(rand()>.15){
    fill(shutter,x,16,21,91);
    for(let j=20;j<103;j+=4)fill('#2739356a',x+3,j,15,2);
    fill('#e2eac445',x,16,2,91);
   }
   fill('#e6ddd1',25,106,78,5);
   shade(25,111,79,10,'#836f5d9e','#947d6800');
   fill('#fffef6',23,7,82,5);
   shade(23,12,82,6,'#61443166','#63442f00');
   if(v%2===0||style===0){
    fill('#3d4446',26,79,76,3);
    for(let x=28;x<103;x+=6)fill('#3c4547',x,82,1.6,24);
   }
  }else if(style===2||style===3){
   // Glazed loggias with deep slab shadows. These details continue to read
   // after the distant blocks lose their geometric balconies.
   fill(style===2?'#d8d1c6':'#c6c1b3',2,2,124,118);
   pane(7,10,53,101);pane(66,10,55,101);
   fill('#e2dfd5',60,11,6,97);
   shade(0,0,128,46,'#18212bb8','#22242d00');
   fill(style===2?'#657b829c':'#d5c6b88c',0,78,128,34);
   for(let x=1;x<129;x+=style===2?42:10)fill('#404548',x,76,2,38);
   fill('#e9e8df',0,75,128,2);
   fill('#626963',0,77,128,2);
   fill('#fffdf5',0,111,128,15);
   fill('#b5b2a8',0,126,128,2);
   if(rand()>.86){
    const tint=style===2?'#ede6cf':'#ce8e74';
    fill(tint,0,0,128,18);for(let x=0;x<128;x+=32)fill('#ede6dd8e',x,0,16,18);
    fill('#37362d48',0,18,128,7);
   }
  }else if(style===6){
   // Ribbed ochre rendering with alternating louvres and French balconies.
   shade(0,0,128,128,'#d1b499','#fff9f0');
   fill('#fffcf0',5,0,10,128);fill('#b48f59',16,0,2,128);
   fill('#ba875f',24,9,96,99);pane(28,15,89,88);
   const down=rand()>.38?14+rand()*66:3;
   fill('#e0dacc',27,14,91,down);
   for(let k=15;k<14+down;k+=3)fill('#64463550',27,k,91,1);
   fill('#514738',18,76,107,3);
   for(let k=19;k<126;k+=7)fill('#594b3f',k,79,1.7,21);
   fill('#fcf5e9',18,99,108,6);
   shade(19,105,107,16,'#2817136e','#20161000');
  }else if(style===7){
   // Floor-to-ceiling blue glazing with pale stone fins and bronze spandrels.
   fill('#4f585a',0,0,128,128);
   for(const x of [11,69]){
    shade(x,4,53,118,rand()>.48?'#86bccb':'#82a0aa','#203947');
    shade(x,5,53,24,'#181e2a9b','#18232c00');
    if(rand()>.43){
     const curtain=12+rand()*21;
     shade(x,6,curtain,112,'#e8ded18f','#e0c7b421',true);
     for(let j=x+3;j<x+curtain;j+=3)fill('#ffeedd29',j,6,1.5,113);
    }
    fill('#344953',x,88,53,2.7);fill('#b7c4c4',x,91,53,1);
   }
   fill('#edece2',0,0,9,128);fill('#927960',9,0,2,128);
   fill('#a3876d',10,117,118,11);fill('#ebdfcb',9,117,119,2);
  }else if(style===8){
   // Belle Époque arcade with a cut-stone surround and key block.
   for(let k=0;k<128;k+=15)fill('#64412635',0,k,128,1);
   for(const [r,col] of [[43,'#ae8b68'],[41,'#fff9ec'],[36,'#a8967d']]){
    g.beginPath();g.arc(64,52,r,Math.PI,2*Math.PI);g.lineTo(64+r,110);
    g.lineTo(64-r,110);g.fillStyle=col;g.fill();
   }
   g.save();g.beginPath();g.arc(64,52,33,Math.PI,2*Math.PI);
   g.lineTo(97,109);g.lineTo(31,109);g.closePath();g.clip();
   pane(30,18,68,92);fill('#e9dfcf',30,51,68,3);g.restore();
   fill('#fff7e8',56,6,16,15);fill('#fffdf3',15,107,98,8);
   shade(15,115,98,13,'#35251568','#35251500');
   fill('#464441',18,82,92,3);
   for(let k=20;k<109;k+=6)fill('#352f29',k,83,1.7,24);
   for(const k of [9,111])fill('#fffdf3',k,51,9,56);
  }else if(style===4){
   shade(0,0,128,127,'#d3cfc1','#fffaec');
   pane(8,24,47,78);pane(73,24,47,78);
   fill('#f2ede5',0,102,128,7);shade(0,109,128,9,'#3b373455','#3b373400');
  }else{
   // Commercial ground floor behind the Armco.
   shade(0,0,128,128,'#7b756f','#e7decf');
   pane(9,27,109,96);fill('#26383b',4,7,120,19);
   if(rand()>.45){
    fill('#f4edd7',22,14,76,2);
    fill('#f4edd7',43,19,34,1);
   }
   shade(6,26,116,13,'#2b3133ad','#33363800');
  }
  // A handful of flower troughs, curtains and projecting striped storefronts
  // break up the colour of the sunlit, south-facing apartment elevations.
  if(style!==5&&style!==7&&rand()>.68){
   const left=rand()<.5?16:59,y=style===6?92:style<2?98:103;
   const palette=['#9f344d','#f2a7a4','#f7dbb5','#c52e56'];
   fill('#a95c47',left,y,49,7);
   fill('#5c443c',left-1,y+7,51,2);
   for(let k=0;k<30;k++){
    const h=3+rand()*6;
    fill(k%2?'#275040':'#6a813c',left+rand()*47,y-h,5,h+2);
   }
   const light=palette[Math.floor(rand()*4)];
   for(let k=0;k<18;k++)fill(light,left+rand()*48,y-rand()*7,2.8,2.8);
  }
  if(style===5&&rand()>.35){
   const col=['#315747','#e6c892','#92273a','#3b5677'][u%4];
   for(let k=0;k<10;k++)fill(k%2?col:'#fbefdc',4+k*12,26,12,21);
   fill('#271a1673',4,47,120,3);shade(6,50,116,38,'#211b248e','#211b2400');
  }
  g.restore();
 }
 const texture=new T.CanvasTexture(canvas);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return texture;
}

function buildMonacoCity({T,V,scene,put,beam,local,material,surface,blocked,ground,landmarks,groundMesh}){
 const sites=[],plans=[],groups=new Map(),cache=new Map();
 const walls=Array.from({length:9},(_,i)=>material(0xffffff,{
  map:monacoFacadeMap(T,i),roughness:i===7?.23:i===2?.46:.8,metalness:i===7?.33:i===2?.11:.025,
  side:T.DoubleSide,vertexColors:true
 }));
 const plain=material(0xffffff,{vertexColors:true,roughness:.8,side:T.DoubleSide});
 const color=value=>{
  if(!cache.has(value))cache.set(value,new T.Color(value));
  return cache.get(value);
 };
 // A district and a material share a draw call, even for unrelated buildings.
 function push(mat,points,ix,shade,uv,occlusion=false){
  const key=mat.id+'/'+Math.floor((points[0].x+840)/(portable?710:2400))+'/'+Math.floor((points[0].z+1080)/(portable?710:2120));
  if(!groups.has(key))groups.set(key,{mat,v:[],i:[],c:[],uv:[]});
  const batch=groups.get(key),n=batch.v.length/3,col=color(shade);
  for(let j=0;j<points.length;j++){
   const p=points[j],ao=occlusion&&(j===0||j===3)?.67:1;
   batch.v.push(p.x,p.y,p.z);batch.c.push(col.r*ao,col.g*ao,col.b*ao);
  }
  for(const index of ix)batch.i.push(n+index);
  if(uv)batch.uv.push(...uv);
 }
 const order=[0,1,2,0,2,3];
 function panel(a,b,c,d,shade){push(plain,[a,b,c,d],order,shade)}
 function windowBand(kind,a,b,c,d,shade,u,v,w,h){
  push(walls[kind],[a,b,c,d],order,shade,[u,v,u,v+h,w+u,v+h,w+u,v],true);
 }
 function span(a,b){
  const dx=b.x-a.x,dz=b.y-a.y;
  const len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;
  return {len,at:(u,h,t=0)=>V(a.x+u*dx+nx*t,h,a.y+u*dz+nz*t)};
 }
 const oldStucco=[0xfff0d6,0xfbc197,0xffedc2,0xe98d73,0xe6ae83,0xffda95,0xdb936e,0xe9bea0,0xffe0c6,0xe4c6bc,0xf8f4e9,0xffc39a];
 const towers=[0xecdfcd,0xfff9e9,0xeacfae,0xfafaf5,0xe6caaa,0xf8dfcf,0xffebd9,0xf3c397,0xe3e7db];
 const terraceGlass=[0x4f6f75,0xa7babc,0xe5d8bc,0x8d6258,0x779da5,0x889284];
 const terraceStone=[0xeacdb4,0xebc19e,0xecd8b7,0xd9b8a0,0xf8f2e2,0xbda686];
 const fabrics=[0x913744,0x336656,0xe1aa5c,0x335070,0xb56645,0xd7c499,0x336e78];
 const rooftopGreen=[0x446334,0x607a42,0x39563d,0x7d8838];
 const tiles=[0xad6040,0xb96b4c,0xc27755,0xb9593e,0xb46b55,0xd0815d];
 const roofs=[0xc6bfb2,0xe0d7c5,0xb9b8ae,0xd2c4ae,0xb2a694];

 const steel=0xa4a5a0;
 const bounds={west:-850,east:1460,north:-1100,south:920};
 const floorAt=(x,z)=>x<bounds.west||x>bounds.east||z<bounds.north||z>bounds.south?
  monacoTerrain(x,z)-1:ground(x,z);
 // Clip only where necessary. Shrink an offending corner towards the
 // centroid; test entire sides and the roof centre before accepting.
 function safeRing(poly,x,z){
  if(blocked(x,z,.4,.4,0))return null;
  for(let k=0;k<7;k++){
   const adjust=new Set();
   for(let i=0;i<poly.length;i++){
    const j=(i+1)%poly.length;
    const a=poly[i],b=poly[j],dx=b.x-a.x,dz=b.y-a.y;
    if(blocked((a.x+b.x)*.5,(a.y+b.y)*.5,.44,Math.hypot(dx,dz)+.28,Math.atan2(dx,dz))){
     adjust.add(i);adjust.add(j);
    }
   }
   if(!adjust.size)return poly;
   for(const i of adjust){
    poly[i].x+=(x-poly[i].x)*.135;poly[i].y+=(z-poly[i].y)*.135;
   }
  }
  return null;
 }
 const landmarksNearby=(x,z,r)=>landmarks?.some(l=>Math.hypot(l.x-x,l.z-z)<r+Math.hypot(l.w,l.d)*.5+8);
 const seaFront=new Map([
  // Visible building palettes. Unmapped heights use an estimated storey count.
  [-8280869,[1,0xffefdb]], // Hôtel de Paris
  [-393226,[4,0xffecd2]], // Prince’s Palace
  [94399524,[2,0xfff2e0]], // Le Mirabeau
  [94399922,[6,0xf4d4bb]], // Le Shangri-La
  [161880705,[2,0xffedce]], // Ermanno Palace
  [94399684,[2,0xf0e0c9]], // Les Caravelles
  [94399585,[7,0xf3eddd]], // Le Panorama
  [94399535,[1,0xf7d1b4]], // Beau Rivage
  [161733281,[8,0xfadde0]], // Sardanapale
  [628296653,[3,0xe9c5ac]] // Palais Heracles
 ]);
 // The Yacht Club sits on a narrow quay. Stack rounded promenade decks
 // above recessed glazing, then rig the masts off the upper sun terrace.
 function yachtClub(base){
  const y=Math.min(base,3.2);
  const pos=(u,h,v)=>local(639,-162,.272,u,y+h,v);
  const white=0xfffdf4;
  const deck=(a,b,r,bottom,top,col,cap,glass=false)=>{
   const perim=[];
   for(let j=0;j<2;j++)for(let k=0;k<=10;k++){
    const t=(k/10+j-.5)*Math.PI;
    perim.push([j?a:b,r*Math.cos(t),r*Math.sin(t)]);
   }
   const ring=perim.map(([u,x,z])=>pos(u+x,top,z));
   for(let i=0;i<ring.length;i++){
    const q=(i+1)%ring.length;
    const p0=ring[i],p1=ring[q],p2=p1.clone(),p3=p0.clone();
    p2.y=p3.y=y+bottom;
    if(glass)windowBand(5,p3,p0,p1,p2,0x95b7c5,0,0,Math.max(.125,Math.round(p0.distanceTo(p1)/3.5)/8),.25);
    else panel(p3,p0,p1,p2,col);
    if(i>0&&q>0)push(plain,[ring[0],p0,p1],[0,1,2],cap);
   }
  };
  deck(-72,72,7.5,-9,1,0xc5bbaa,0xd5c9a8);
  for(let j=0;j<4;j++){
   const a=-73+j*j*2.4,b=74-j*j*4,h=1+j*4.3,r=8.15-j*.42;
   deck(a+3,b-4,r-1.88,h,h+3.81,white,white,true);
   deck(a,b,r,h+3.8,h+4.31,white,0xc7b291);
   for(const s of [-1,1]){
    for(const rise of [4.64,5.14])beam(pos(a-2,h+rise,s*r),pos(b+2,h+rise,s*r),.084,white,'block');
    for(let k=a;k<b;k+=4){
     beam(pos(k,h+4.3,s*r),pos(k,h+5.18,s*r),.085,white,'block');
     if(j===0||k%8<4)beam(pos(k,h,s*(r-.6)),pos(k,h+3.8,s*(r-.6)),.23,white);
    }
   }
  }
  for(const k of [-40,-18,4,26]){
   const peak=pos(k+2,25,0);
   beam(pos(k,18,0),peak,.29,white);
   for(const s of [-1,1]){
    const a=pos(k-10.8,19,s*5.8),b=pos(k+10.8,19,s*5.8);
    beam(peak,a,.09,white);beam(peak,b,.09,white);
    panel(a,b,pos(k+10.8,21,-s*.2),pos(k-10.8,21,-s*.2),white);
   }
  }
 }
 function palace(top){
  for(const [x,z,w,h] of [[2,468,10,12],[-31,493,10,6],[59,516,11,10],[36,543,9,7]]){
   const y=top+h;
   put('block',0xe6c49c,x,y-(h+14)/2,z,w,h+14,w);
   put('block',0xffe7c5,x,y-.46,z,w+1,1,w+1);
   for(const s of [-1,1]){
    for(let i=-2;i<=2;i++){
     const o=i*w*.22;
     put('block',0xead4b7,x+o,y+.69,z+s*w*.47,w*.12,1.45,1.3);
     put('block',0xead4b7,x+s*w*.47,y+.69,z+o,1.3,1.45,w*.12);
     if(Math.abs(i)===1){
      put('block',0x554941,x+o,y-3.6,z+s*w*.501,1.1,2.4,.1);
      put('block',0x554941,x+s*w*.501,y-3.6,z+o,.1,2.4,1.1);
     }
    }
   }
  }
  put('round',0xffffff,2,top+18,468,.31,14,.31);
  for(let j=0;j<2;j++)put('block',j?0xe02638:0xffffff,5,top+21.7+j*1.74,468,6,1.74,.08);
 }
 function paris(poly,roof,triangulation,x,z,base,top){
  const upper=roof.map(p=>V(p.x*.91+x*.09,top+4,p.z*.91+z*.09));
  push(plain,upper,triangulation.flat(),0x80878a);
  for(let i=0;i<poly.length;i++){
   const j=(i+1)%poly.length;
   panel(roof[i],upper[i],upper[j],roof[j],0x4a5767);
   const {len,at}=span(poly[i],poly[j]);
   if(len<2.2)continue;
   const slots=Math.round(len/3.45);
   for(let k=0;k<slots;k++){
    const t=k/slots;
    const a=at(t,base,.19),b=at(t,top,.19);
    beam(a,b,.47,0xffebd4,'block');
    const p=at((k+.5)/slots,top);
    const u=upper[i].clone().lerp(upper[j],(k+.5)/slots);
    p.lerp(u,.37);
    put('block',0xfcf3dd,p.x,p.y,p.z,1.54,2.1,1.54);
    put('cone',0x5d6668,p.x,p.y+1.34,p.z,2.47,.81,2.47);
   }
   for(const y of [base+3.4,top-3.15,top+.04])beam(at(0,y,.31),at(1,y,.31),.56,0xffedd4,'block');
  }
  // Rounded south corner, with a glazed lantern above the slate roof.
  if(!blocked(598,-290,23,23,0)){
   put('round',0xf4e3ce,598,top+2.4,-290,23,4.94,23);
   put('round',0x495964,598,top+6.1,-290,20,2.66,20);
   put('round',0xfff2de,598,top+7.48,-290,22,.58,22);
   put('ball',0x6e7a83,598,top+7.6,-290,20,6.4,20);
   put('round',0xbca470,598,top+11,-290,.62,3,.62);
  }
 }
 for(const [id,height,levels,kind,area,dist,pairs] of monacoBlocks){
  const key=Math.abs(id),poly=[];
  let x=0,z=0;
  for(let i=0;i<pairs.length;i+=2){
   const a=pairs[i]*.1,b=pairs[i+1]*.1;
   x+=a;z+=b;poly.push(new T.Vector2(a,b));
  }
  x/=poly.length;z/=poly.length;
  const radius=Math.max(...poly.map(q=>Math.hypot(q.x-x,q.y-z)));
  if((dist<80||landmarksNearby(x,z,radius))&&!safeRing(poly,x,z))continue;
  const triangulation=T.ShapeUtils.triangulateShape(poly,[]);
  if(!triangulation.length)continue;
  plans.push(poly);
  const heights=poly.map(p=>floorAt(p.x,p.y));
  const cx=floorAt(x,z);
  if(!Number.isFinite(cx)||!heights.every(Number.isFinite))continue;
  const high=Math.max(...heights,cx),low=Math.min(...heights,cx);
  const plinth=Math.max(1,Math.min(cx,low+Math.min(7,(high-low)*.53)));
  // Let a downhill street see the lower commercial storeys instead of
  // a blank retaining wall several metres high.
  const base=dist<100?Math.max(1,Math.min(plinth,low+.18)):plinth;
  if(id===-8269572){
   yachtClub(base);sites.push({id,x,z,storeys:4,top:Math.min(3.2,base)+18.2});continue;
  }
  const rock=x>0&&x<452&&z>420&&z<716;
  const nominal=id===-8280869?6:id===-393226?3:
   id===161883155||id===508221117||id===778744700?1:
   levels||Math.max(1,height?Math.round(height/3.25):
   kind===5?4:rock?3+key%2:kind===4?3+key%3:area<130?2+key%3:
   area<350?3+key%4:area>4700?4+key%3:kind===1||kind===3||z<0?6+key%6:4+key%4);
  const top=Math.max(high+2,plinth+(height||nominal*(kind===5?4.35:3.19)));
  const storeys=nominal+Math.max(0,Math.round((plinth-base)/3.6));
  const levelH=(top-base)/storeys;
  const near=dist<(portable?42:90),close=dist<(portable?24:42);
  const modern=storeys>=7||kind===2||kind===4||kind===3;
  const [style,tint]=seaFront.get(id)??[kind===5?4:modern?[2,3,6,7,2,3,6,2,4,7,3][key%11]:[0,1,8,0,6,1,8,4][key%8],
    modern?towers[key%towers.length]:oldStucco[key%oldStucco.length]];
  const pitched=id===-393226||(!modern&&storeys<7&&area<3000&&(rock||key%4!==0));
  const roofColor=pitched?tiles[key%tiles.length]:roofs[key%roofs.length];
  const roof=poly.map(p=>V(p.x,top,p.y));
  // Hip roofs follow the true footprint. Only fan a polygon when the
  // centre sees every edge, so courtyards stay empty on concave terraces.
  const hipped=pitched&&area>70&&area<1800&&id!==-393226&&dist<590&&poly.every((p,i)=>{
   const q=poly[(i+1)%poly.length];
   return (q.x-p.x)*(z-p.y)-(q.y-p.y)*(x-p.x)>.015;
  });
  if(hipped){
   const rises=Math.min(3.42,.132*Math.sqrt(area));
   const raised=roof.map(p=>V(x+(p.x-x)*.28,top+rises,z+(p.z-z)*.28));
   const colour=new T.Color(roofColor),clay=colour.clone().multiplyScalar(.89).getHex();
   for(let n=0;n<roof.length;n++){
    const j=(n+1)%roof.length;
    panel(roof[n],roof[j],raised[j],raised[n],n%3===1?clay:roofColor);
   }
   push(plain,raised,triangulation.flat(),roofColor);
  }else push(plain,roof,triangulation.flat(),roofColor);
  const width=style>=2?3.45:2.88;
  const innerY=low-9-Math.min(18,Math.max(0,high-low)*.47);
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],{len,at}=span(a,b);
   if(len<.1)continue;
   const bays=Math.max(1,Math.round(len/width));
   const u=((key+i)%8)/8,v=(key%4)/4;
   const p0=at(0,base),p1=at(1,base);
   panel(at(0,innerY),p0,p1,at(1,innerY),0xa39986);
   const shops=close&&(storeys>=3||storeys===1)?1:0;
   if(shops)windowBand(5,p0,at(0,base+levelH),at(1,base+levelH),p1,tint,u,v,bays/8,.25);
   if(storeys>shops)windowBand(style,at(0,base+shops*levelH),at(0,top),at(1,top),at(1,base+shops*levelH),
    tint,u,v,bays/8,(storeys-shops)/4);
   if(!near)continue;
   panel(at(0,top-.10,.13),at(0,top+.32,.13),at(1,top+.32,.13),at(1,top-.10,.13),tint);
   panel(at(0,top+.32,.13),at(0,top+.32,-.13),at(1,top+.32,-.13),at(1,top+.32,.13),0xffedcd);
   if(len<2.44)continue;
   const mid=at(.5,top);
   const clear=depth=>!blocked(mid.x,mid.z,depth*2+.24,len+.34,Math.atan2(b.x-a.x,b.y-a.y));
   const projection=clear(1.32)?1.28:clear(.68)?.61:.14;
   const terraces=(modern||close)&&projection>.35&&id!==-8280869&&style!==7&&style!==8;
   const facadeKey=(key*31+i*17)>>>0;
   const periodic=style===6||style<2;
   const canopy=fabrics[(key>>2)%fabrics.length];
   const rail=(style===2||style===3?terraceGlass:terraceStone)[Math.floor(key/23)%6];
   const trim=style===6?0xc78161:style===7?0xb2c7cc:style===8?0xffedd2:tint;
   if(close&&len>4.6&&levelH>2.48){
    // Full-height corner piers on modern frontages and cornices on older
    // buildings. Use existing mesh batches for thin facade details.
    if(style===7||style===6||style===4){
     for(let n=0;n<bays;n+=style===7?2:3){
      const u=n/bays,b=u+.22/len;
      panel(at(u,base,.17),at(u,top,.17),at(b,top,.17),at(b,base,.17),trim);
      panel(at(b,base,.17),at(b,top,.17),at(b,top,0),at(b,base,0),0x9b8872);
     }
    }
    if(shops&&projection>.54&&(facadeKey%3!==0)){
     const a=.04,b=.96,lip=levelH*.73+base,end=Math.min(projection,1.11);
     panel(at(a,lip+.43,.01),at(b,lip+.43,.01),at(b,lip,end),at(a,lip,end),canopy);
     panel(at(a,lip,end),at(b,lip,end),at(b,lip-.23,end),at(a,lip-.23,end),canopy);
     for(let j=0;j<=bays;j++){
      const u=a+(b-a)*j/(bays+1),v=u+(b-a)*.21/(bays+1);
      panel(at(u,lip+.44,.01),at(v,lip+.44,.01),at(v,lip+.01,end),at(u,lip+.01,end),0xffedcc);
     }
    }
   }
   for(let floor=1;floor<storeys;floor++){
    const y=base+floor*levelH;
    const deck=terraces&&(!periodic||floor%3===1||floor===storeys-1);
    if(!deck&&floor%3!==0)continue;
    const extension=deck?projection:.14;
    const front=(a,b,h,H,d,c)=>panel(at(a,h,d),at(a,H,d),at(b,H,d),at(b,h,d),c);
    const flat=(a,b,h,d1,d2,c)=>panel(at(a,h,d1),at(b,h,d1),at(b,h,d2),at(a,h,d2),c);
    const short=periodic?.15:style===3&&(floor+facadeKey)%3===1?.07:0;
    const a=short,b=1-short;
    flat(a,b,y,-.045,extension,0xc4b29c);
    front(a,b,y-.16,y+.11,extension,trim);
    flat(a,b,y-.16,.02,extension,0x968576);
    if(!deck)continue;
    front(a,b,y+.12,y+.92,extension-.031,rail);
    front(a,b,y+.92,y+1,extension-.023,steel);
    if(close)for(let j=0;j<=bays;j++){
     const u=a+(b-a)*j/bays;
     front(u,u+.066/len,y+.11,y+1,extension-.02,0xe3d9ca);
    }
    if(close){
     for(const u of [a,b])panel(at(u,y+.02),at(u,y+.98),at(u,y+.98,extension),at(u,y+.02,extension),trim);
     const variant=(facadeKey+floor*67)%19;
     if(variant%4===0&&len>3.4&&levelH>2.5){
      const start=a+.046,stop=b-.027,depth=levelH-.81;
      const count=Math.max(1,Math.min(6,bays));
      panel(at(start,y+levelH-.25,.02),at(start,y+depth,extension),at(stop,y+depth,extension),at(stop,y+levelH-.25,.02),canopy);
      front(start,stop,y+depth-.17,y+depth,extension,canopy);
      if(facadeKey%2===0)for(let j=0;j<count;j++){
       const u=start+(stop-start)*j/count,v=u+(stop-start)*.32/count;
       panel(at(u,y+levelH-.24,.02),at(u,y+depth+.01,extension),at(v,y+depth+.01,extension),at(v,y+levelH-.24,.02),0xfff0d8);
       front(u,v,y+depth-.17,y+depth,extension+.011,0xfff0d8);
      }
     }
     if(bays>=2&&variant%3===0){
      const p=at(.23+(variant%5)*.122,y+1.03,extension*.65);
      put('leaf',rooftopGreen[variant%4],p.x,p.y,p.z,.86,.98,.81);
     }
     // Monaco flags and planted balustrades project a few centimetres.
     if(len>=5&&variant===1&&floor>=2){
      const centre=.33+.31*(facadeKey%2),du=1.13/len;
      front(centre-du,centre+du,y+.305,y+.99,extension+.033,0xc71937);
      front(centre-du,centre+du,y-.38,y+.305,extension+.033,0xfffdf4);
     }
     if(variant%5===3&&bays>=2){
      const u=.31+(variant%2)*.36,v=u+Math.min(1.65/len,.21);
      front(u,v,y+.61,y+.85,extension+.055,0xb57152);
      front(u-.008,v+.008,y+.84,y+1.08,extension+.05,0x496a34);
      front(u,v,y+.98,y+1.11,extension+.061,variant===3?0xe75b72:0xe8dca0);
     }
    }
   }
  }
  if(id===-393226)palace(top);
  if(id===-8280869)paris(poly,roof,triangulation,x,z,base,top);
  const center=new T.Vector2(x,z);
  const margin=Math.min(...poly.map((p,i)=>{
   const next=poly[(i+1)%poly.length],e=next.clone().sub(p);
   const t=Math.max(0,Math.min(1,center.clone().sub(p).dot(e)/e.lengthSq()));
   return e.multiplyScalar(t).add(p).distanceTo(center);
  }));
  const inside=poly.every((p,i)=>{
   const q=poly[(i+1)%poly.length];
   return (q.x-p.x)*(z-p.y)-(q.y-p.y)*(x-p.x)>0;
  });
  if(inside&&margin>2&&dist<190&&storeys>=3&&id!==-8280869&&!hipped&&id!==-393226){
   const radius=Math.min(margin*.63,6.45),sky=key%7;
   const box=(u,h,v,w,t,d,c)=>put('block',c,x+u,top+h,z+v,w,t,d);
   if(radius>3.4&&(sky===0||sky===4)){
    // Shallow pool with a stone coping and shadowed planter at roof level.
    box(0,.23,0,radius*1.9,.49,radius*1.34,0xf3e2c7);
    box(0,.49,0,radius*1.77,.04,radius*1.21,sky?0x3595a3:0x50c2c9);
    for(let n=-2;n<=2;n++){
     const u=n*radius*.41;
     box(u,.135,radius*.91,radius*.34,.26,.59,0xeedcbb);
     put('leaf',rooftopGreen[(n+key+4)%4],x+u,top+.66,z+radius*.91,1.75,1.08,1.02)
    }
   }else if(radius>3&&sky>=5){
    // Open timber roof pergola with an inset stucco penthouse.
    box(-radius*.4,1.19,0,radius*.83,2.4,radius*1.44,tint);
    box(-radius*.4,2.46,0,radius*.95,.15,radius*1.58,0xfff8de);
    for(const side of [-1,1])box(radius*.84,1.22,side*radius*.67,.155,2.5,.155,0xe1caa5);
    for(let j=0;j<8;j++)box(radius*.43,2.42,radius*(j*.20-.7),radius,.16,.27,0x936746);
    box(radius*.4,.48,0,radius*.62,.9,radius*.32,0xe5e5d7);
   }else{
    box(0,.74,0,radius*1.74,1.48,radius*1.52,0xb9ad9c);
    box(0,1.53,0,radius*1.82,.13,radius*1.6,0xe8e0d2);
    if(radius>3)for(let j=0;j<4;j++)box(-radius*.45+j*radius*.3,1.7,0,radius*.25,.2,radius*.64,0x5d7783);
   }
  }
  sites.push({id,x,z,storeys,top});
 }
 for(const {mat,v,i,c,uv}of groups.values()){
  const mesh=surface(v,i,mat,uv.length?uv:undefined);
  mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
  mesh.castShadow=true;
 }
 const mineral=monacoSlopeDetail(T);
 monacoStreetAtlas(T,groundMesh,bounds,plans,mineral);
 addMonacoGroves({put,ground:monacoPlantingHeight(groundMesh,ground,bounds),blocked,bounds,plans});
 addMonacoHills({T,V,scene,material,surface,bounds,mineral});
 return sites;
}

// The outer panels share the same Terrain Tiles sample as the street mesh.
// Drop the visible edge one storey, hiding DEM interpolation seams at the join.
function addMonacoHills({T,V,scene,material,surface,bounds,mineral}){
 const {west,east,north,south}=bounds;
 const land=material(0xffffff,{map:mineral,vertexColors:true,roughness:.94,side:T.DoubleSide});
 const coast=0x988e75,slope=0x546c54,forest=0x465d46,cliff=0x9d9b89;
 function strip(x0,z0,x1,z1){
  const vertices=[],indices=[],colors=[];
  const cols=Math.ceil((x1-x0)/(portable?80:40)),rows=Math.ceil((z1-z0)/(portable?80:40));
  const sample=(x,z)=>monacoTerrain(x,z)-1;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const x=x0+(x1-x0)*i/cols,z=z0+(z1-z0)*j/rows;
   let h=sample(x,z);
   const dx=sample(x+10,z)-sample(x-10,z),dz=sample(x,z+10)-sample(x,z-10);
   const gradient=Math.hypot(dx,dz)*.05;
   const random=Math.abs((Math.sin((i+1)*12.9898+(j+1)*78.233)*43758.5453)%1);
   const t=.50+.26*Math.sin(x*.013-z*.014)+.21*Math.cos(x*.031+z*.037)+.18*random;
   const col=new T.Color(slope).lerp(new T.Color(forest),Math.max(.05,Math.min(.95,t)));
   if(h<12)col.lerp(new T.Color(coast),.48);
   col.lerp(new T.Color(cliff),Math.max(0,Math.min(1,(gradient-.32+random*.10)*1.74)));
   col.multiplyScalar(.81+random*.25);
   if(h<1)h=-5;
   colors.push(col.r,col.g,col.b);vertices.push(x,h,z);
   if(i&&j){const k=j*(cols+1)+i;indices.push(k-cols-2,k-1,k,k,k-cols-1,k-cols-2)}
  }
  function skirt(a,b){
   const n=vertices.length/3;
   for(const k of [a,b]){
    vertices.push(vertices[k*3],vertices[k*3+1]-16,vertices[k*3+2]);
    colors.push(...colors.slice(k*3,k*3+3));
   }
   indices.push(a,b,n,n,b,n+1);
  }
  for(let i=0;i<cols;i++){skirt(i,i+1);skirt(i+rows*(cols+1),i+rows*(cols+1)+1)}
  for(let j=0;j<rows;j++){
   const q=j*(cols+1);skirt(q,q+cols+1);skirt(q+cols,q+2*cols+1);
  }
  const uv=[];
  for(let i=0;i<vertices.length;i+=3)uv.push(vertices[i]/91,vertices[i+2]/91);
  const mesh=surface(vertices,indices,land,uv);
  mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 }
 strip(-2950,-3830,3600,north);strip(-2950,south,3600,2840);
 strip(-2950,north,west,south);strip(east,north,3600,south);
}
// Project the side streets onto the ground itself. A second road mesh placed
// on top of the DEM flickers on hills and cuts across the hairpin in depth.
function monacoStreetAtlas(T,groundMesh,bounds,plans,mineral){
 if(!groundMesh)return;
 const {west,east,north,south}=bounds;
 const atlas=document.createElement('canvas');
 atlas.width=atlas.height=portable?1024:2048;
 const g=atlas.getContext('2d');
 g.setTransform(atlas.width/(east-west),0,0,atlas.height/(south-north),0,0);
 g.translate(-west,-north);
 g.lineJoin=g.lineCap='round';
 function line(data){
  g.moveTo(data[1],data[2]);
  for(let i=3;i<data.length;i+=2)g.lineTo(data[i],data[i+1]);
 }
 for(const park of monacoGreenSpace){
  g.beginPath();line(park);g.closePath();
  g.fillStyle=park[0]?'#88935fd9':'#41573eff';g.fill();
 }
 for(const [expand,tint] of [[3.6,'#d2c9b6'],[.76,'#f0e6d8'],[0,'#858282']]){
  for(let width=3;width<=9;width++){
   g.beginPath();
   for(const data of monacoSideStreets)if(data[0]===width)line(data);
   g.strokeStyle=width<=3?'#d4c8b2':tint;
   g.lineWidth=width+expand;g.stroke();
  }
 }
 g.setLineDash([2.6,4.8]);g.lineWidth=.41;g.strokeStyle='#f5eedbaa';
 g.beginPath();for(const data of monacoSideStreets)if(data[0]>=7)line(data);
 g.stroke();g.setLineDash([]);
 // Layered ambient contact at the actual foundation, including the few
 // corners pulled back for clearance during construction.
 g.beginPath();
 for(const ring of plans){
  g.moveTo(ring[0].x,ring[0].y);
  for(let i=1;i<ring.length;i++)g.lineTo(ring[i].x,ring[i].y);
  g.closePath();
 }
 for(const width of [10,4,1.65]){
  g.lineWidth=width;g.strokeStyle='#31282126';g.stroke();
 }
 g.fillStyle='#372e2759';g.fill();
 const tex=new T.CanvasTexture(atlas);
 tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;
 const geo=groundMesh.geometry;
 const pos=geo.getAttribute('position'),uv=[];
 for(let i=0;i<pos.count;i++)
  uv.push((pos.getX(i)-west)/(east-west),(pos.getZ(i)-north)/(south-north));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const shades=geo.getAttribute('color'),normals=geo.getAttribute('normal');
 if(shades&&normals){
  const moss=new T.Color(0x627243),scrub=new T.Color(0x48553b),limestone=new T.Color(0x9e927e);
  const color=new T.Color();
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),h=pos.getY(i);
   const grade=1-Math.abs(normals.getY(i)),band=Math.sin(.093*x+.05*z)+.85*Math.cos(.17*z-.035*x);
   const slope=Math.min(.92,grade*3);
   const inland=Math.max(0,Math.min(1,(h-83)/84));
   const amount=Math.max(inland,slope);
   if(h<2||amount<.02)continue;
   color.fromBufferAttribute(shades,i).lerp(band>0?moss:scrub,amount*.83);
   if(grade>.49)color.lerp(limestone,Math.min(.9,grade*.88-band*.15));
   shades.setXYZ(i,color.r,color.g,color.b);
  }
  shades.needsUpdate=true;
 }
 const mat=groundMesh.material,rock=monacoLimestone(T);
 mat.addEventListener('dispose',()=>rock.dispose());
 mat.map=tex;
 mat.onBeforeCompile=shader=>{
  shader.uniforms.hillside={value:mineral};
  shader.uniforms.mcLimestone={value:rock};
  // Separate projection planes keep strata level across changes in grade.
  // Blend the two vertical axes using the fourth power of the normal.
  const vary='varying vec3 mcPosition;varying vec2 mcSlope;\n';
  shader.vertexShader=vary+shader.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    mcPosition=position;
    vec2 mcWeight=normal.xz*normal.xz;
    mcWeight*=mcWeight;
    mcSlope=vec2(abs(normal.y),mcWeight.x/max(0.0001,mcWeight.x+mcWeight.y));`);
  shader.fragmentShader=vary+'uniform sampler2D hillside;uniform sampler2D mcLimestone;\n'+shader.fragmentShader
   .replace('#include <map_fragment>','')
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec4 street=texture2D(map,vMapUv);
    float mcFlat=smoothstep(.54,.89,mcSlope.x);
    float mcGrain=texture2D(hillside,mcPosition.xz/51.).r;
    diffuseColor.rgb=mix(diffuseColor.rgb,street.rgb,street.a*smoothstep(.76,.94,mcSlope.x))*mcGrain*1.14;
    float mcBed=mcPosition.y+.055*mcPosition.x-.064*mcPosition.z;
    vec3 mcXY=texture2D(mcLimestone,vec2(mcPosition.x/24.,mcBed/16.)).rgb;
    vec3 mcZY=texture2D(mcLimestone,vec2(mcPosition.z/24.,mcBed/16.)+vec2(.31,.18)).rgb;
    vec3 mcRock=mix(mcXY,mcZY,mcSlope.y);
    float mcDamp=smoothstep(.455,.75,mcRock.g+.36*(mcGrain-.89)+.085*mcFlat);
    vec3 mcStone=mix(vec3(.335,.293,.245),vec3(.107,.134,.068),mcDamp);
    mcStone*=max(.14,mcRock.r*1.49+mcRock.b*.40-.105);
    diffuseColor.rgb=mix(mcStone,diffuseColor.rgb,mcFlat);`);
 };
 mat.needsUpdate=true;
}

// A small seamless tile packed as exposed rock, moss mask and aggregate.
// Warp the strata and break them up with staggered joints before baking the
// edge shade and highlight. No per-fragment procedural noise is required.
function monacoLimestone(T){
 const side=512,px=new Uint8Array(side*side*4);
 let state=548;
 const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
 const bits=Float32Array.from({length:side*side},random);
 const fetch=(u,v,s)=>bits[(u&(s-1))+(v&(s-1))*side];
 function noise(x,y,s){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
  const p=fetch(i,j,s),q=fetch(i,j+1,s);
  return p+(fetch(i+1,j,s)-p)*a*(1-b)+(q-p)*b+(fetch(i+1,j+1,s)-q)*a*b;
 }
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const u=x/side,v=y/side,k=(x+y*side)*4;
  const broad=noise(u*4,v*4,4),seam=noise(u*16,v*16,16);
  const chip=noise(u*64,v*64,64),grain=noise(u*128,v*128,128),sand=bits[k/4];
  const warp=2.36*broad+1.19*seam+.24*chip+.11*grain+.044*sand;
  const bed=16*v+warp,row=Math.floor(bed),edge=bed-row;
  const joint=8*u+.53*seam+.18*grain+.23*chip+fetch(row,13,16);
  const width=joint-Math.floor(joint);
  const crack=Math.min(Math.min(edge,1-edge),1.38*Math.min(width,1-width));
  const shade=Math.max(0,.137-crack)*(2.17+.76*seam);
  const ledge=Math.max(0,.16-Math.abs(edge-.16))*.79;
  const vein=noise(32*u,64*v+warp*4,32);
  const tone=.132+.235*fetch(Math.floor(joint)&7,row,16)+.28*vein+.22*grain+.15*sand;
  px[k]=Math.max(0,Math.min(255,(tone+ledge-shade)*255));
  px[k+1]=(broad*.48+seam*.28+chip*.19+grain*.05)*255;
  px[k+2]=(sand*.45+chip*.31+grain*.24)*255;
  px[k+3]=255;
 }
 const tex=new T.DataTexture(px,side,side);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}

// The initial elevation table predates the church cutting, casino plinth
// and escape roads. Sample the *rendered triangles* for trees and scrub.
// Each grid cell is split along its north-west to south-east diagonal.
function monacoPlantingHeight(groundMesh,ground,bounds){
 if(!groundMesh)return ground;
 const p=groundMesh.geometry.getAttribute('position');
 let cols=1;
 while(cols<p.count&&p.getZ(cols)===p.getZ(0))cols++;
 if(cols===p.count||p.count%cols)return ground;
 const rows=p.count/cols;
 const X=Float32Array.from({length:cols},(_,i)=>p.getX(i));
 const Z=Float32Array.from({length:rows},(_,i)=>p.getZ(i*cols));
 function interval(axis,v){
  let lo=0,hi=axis.length-1;
  while(hi-lo>1){
   const m=(lo+hi)>>1;
   if(axis[m]>v)hi=m;else lo=m;
  }
  return lo;
 }
 return (x,z)=>{
  if(x<bounds.west||x>bounds.east||z<bounds.north||z>bounds.south)return ground(x,z);
  const i=interval(X,x),j=interval(Z,z),n=j*cols+i;
  const u=(x-X[i])/(X[i+1]-X[i]),v=(z-Z[j])/(Z[j+1]-Z[j]);
  const a=p.getY(n),d=p.getY(n+cols+1);
  return u>=v?a*(1-u)+(u-v)*p.getY(n+1)+v*d:
   a*(1-v)+(v-u)*p.getY(n+cols)+u*d;
 };
}

function addMonacoGroves({put,ground,blocked,bounds,plans}){
 let n=289;
 const olive=[0x567341,0x354f32,0x486337,0x657f4c,0x425d41,0x728452];
 // Low scrub on the escarpment above the port. Keep its crowns out of
 // track clearances and window openings even on the steepest sections.
 const boxes=[];
 for(const p of plans){
  const xx=p.map(q=>q.x),zz=p.map(q=>q.y);
  const a=Math.min(...xx),b=Math.max(...xx),c=Math.min(...zz),d=Math.max(...zz);
  if(a<900&&b>25&&c<460&&d>-660)boxes.push([a-3,b+3,c-3,d+3]);
 }
 const random=()=>(n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296;
 // Small patches spread along the local contour. Individually anchor the
 // smaller crowns so the downhill half never hangs in front of the cutting.
 function scrub(x,y,z,span){
  const dx=ground(x+1,z)-ground(x-1,z),dz=ground(x,z+1)-ground(x,z-1);
  const grade=Math.hypot(dx,dz)*.5;
  if(grade>2.05)return;
  const heading=Math.atan2(dx,dz)+.29*Math.sin(x*7+z*3);
  const size=span*(.91-.18*Math.min(1,grade));
  const dense=(n>>4)&3,index=n%olive.length;
  put('leaf',olive[index],x,y+.13*size,z,size,size*(.55+dense*.087),size*.72,heading);
  const sign=n%2?1:-1,step=sign*.41*size;
  const u=x+Math.cos(heading)*step,v=z-Math.sin(heading)*step,h=ground(u,v);
  if(Math.abs(h-y)<size*.45)
   put('leaf',olive[(index+1)%olive.length],u,h+.107*size,v,size*.69,size*.57,size*.55,heading+.16);
  if(dense===2){
   const a=x-.36*size*Math.cos(heading)*sign,b=z+.36*size*Math.sin(heading)*sign;
   const level=ground(a,b);
   if(Math.abs(level-y)<size*.4)put('leaf',0x718342,a,level+.15*size,b,size*.56,size*.67,size*.39,heading-.28);
  }
 }
 for(let i=0;i<8200;i++){
  const x=33+random()*690,z=-349+random()*354,y=ground(x,z);
  if(y<5||y>49||boxes.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d))continue;
  const grade=Math.hypot(ground(x+2,z)-ground(x-2,z),ground(x,z+2)-ground(x,z-2));
  if(grade<2.1||blocked(x,z,7,7,0))continue;
  scrub(x,y,z,4.3+random()*2.6);
 }
 // Terraced planting follows the steep garden beside Mirabeau and
 // the hillside behind Anthony Noghès. Keep both ends of the pits clear.
 for(const [cx,cz,ww,dd] of [[680,-591,150,152],[48,210,176,211],[706,-528,63,98]]){
  for(let i=0;i<385;i++){
   const x=cx+random()*ww,z=cz+random()*dd,y=ground(x,z);
   if(y<6||y>50||blocked(x,z,5.5,5.5)||boxes.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d))continue;
   const slope=Math.abs(ground(x+2,z)-ground(x-2,z))+Math.abs(ground(x,z+2)-ground(x,z-2));
   if(slope<1.8)continue;
   scrub(x,y,z,1.8+random()*3.7);
  }
 }
 // Evergreen rows and stone pine canopies soften terraced road cuttings.
 // Probe each crown against both street envelopes and the adjacent blocks.
 const occupied=[];
 for(const [start,end,side] of [[4,195,-1],[241,690,1],[659,752,-1],[811,940,1],[950,1121,-1],[1104,1393,1],[1144,1417,-1],[1890,2050,1],[2073,2347,1],[2478,2568,1],[2940,3294,1]]){
  for(let d=start;d<end;d+=5+random()*4){
   const cypress=random()>.55;
   const size=cypress?1.55+random()*.83:3.8+random()*2;
   const p=road(d,side*(trackHalfWidth(d)+3.65+size*.45+random()*8.2));
   const {x,z}=p,y=ground(x,z);
   if(y<1.5||y<p.y-9||y>p.y+23||blocked(x,z,size+1,size+1,p.yaw))continue;
   if(Math.hypot(ground(x+1,z)-ground(x-1,z),ground(x,z+1)-ground(x,z-1))>2.92)continue;
   if(boxes.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d))continue;
   if(occupied.some(q=>(q.x-x)**2+(q.z-z)**2<11))continue;
   occupied.push(p);
   const height=5.4+random()*5.7;
   put('block',0x665340,x,y+height*.21-1,z,.29,height*.58+2,.29,p.yaw);
   if(cypress){
    put('leaf',0x30492d,x,y+height*.61,z,size,height*.99,size,p.yaw);
    put('cone',0x3c5831,x,y+height*.995,z,size*.69,height*.46,size*.69,p.yaw);
   }else{
    for(let i=0;i<3;i++){
     const a=i*2.09+p.yaw;
     put('leaf',olive[(n+i)%olive.length],x+size*.205*Math.cos(a),y+height*(.55+i*.058),
      z+size*.205*Math.sin(a),size*.80,size*.70,size*.87,a);
    }
   }
  }
 }
 // Multi-scale scrub groups instead of a uniformly empty slope behind Sainte
 // Dévote. Restrict to the high, undeveloped woodland on the DEM.
 for(let k=0;k<388;k++){
  const x=-672+random()*1540,z=-1040+random()*1080;
  if(x>=0&&z> -685)continue;
  const y=ground(x,z);
  if(y<93||y>550||Math.abs(ground(x+4,z)-ground(x-4,z))>13)continue;
  const d=8+random()*13;
  if(blocked(x,z,d,d)||plans.some(r=>r.some(p=>Math.abs(p.x-x)<d&&Math.abs(p.y-z)<d)))continue;
  put('leaf',olive[n%6],x,y+d*.11,z,d,d*.64,d*1.12,n*.0004);
 }
 for(const [x,z] of monacoCityTrees){
  n=(Math.imul(n,1664525)+1013904223)>>>0;
  if(x<bounds.west||x>bounds.east||z<bounds.north||z>bounds.south)continue;
  const tall=n%5===2,diameter=tall?1.95:4+n%5;
  if(blocked(x,z,diameter,diameter,0))continue;
  const y=ground(x,z);
  if(y<.18||Math.hypot(ground(x+1,z)-ground(x-1,z),ground(x,z+1)-ground(x,z-1))>3.12)continue;
  const h=tall?10+n%7:5+n%4;
  const bark=0x715541;
  put('block',bark,x,y+h*.34-1,z,.34,h*.68+2,.34,n%9);
  const tint=olive[n%olive.length];
  if(tall){
   put('leaf',tint,x,y+h*.53,z,diameter,h*.96,diameter,n%6);
   put('cone',tint,x,y+h*.95,z,diameter*.83,h*.54,diameter*.83);
  }else{
   for(let k=0;k<3;k++){
    const a=n*.031+k*2.094,r=diameter*.19;
    put('leaf',olive[(n+k%2)%olive.length],x+Math.cos(a)*r,y+h*(.68+k*.065),
     z+Math.sin(a)*r,diameter*.74,diameter*.64,diameter*.74,a);
   }
  }
 }
}

// A small seamless multiscale tile provides rock grain and tree clumps on
// distant slopes. Use world metres so the pattern survives mesh simplification.
function monacoSlopeDetail(T){
 const c=document.createElement('canvas');
 c.width=c.height=256;
 const g=c.getContext('2d'),data=g.createImageData(256,256);
 let state=481;
 const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
 const field=Float32Array.from({length:65536},random);
 const read=(x,y,n)=>field[(x%n)+256*(y%n)];
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
  let v=0;
  for(const n of [4,16,32,64,128,256]){
   const x=i*n/256,y=j*n/256,a=x|0,b=y|0,t=x-a;
   const p=read(a,b,n)*(1-t)+read(a+1,b,n)*t;
   const q=read(a,b+1,n)*(1-t)+read(a+1,b+1,n)*t;
   v+=p*(1-y+b)+q*(y-b)-.5;
  }
  const value=222+v*37;
  data.data.set([value,value,value,255],(i+j*256)*4);
 }
 g.putImageData(data,0,0);
 const texture=new T.CanvasTexture(c);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 return texture;
}
