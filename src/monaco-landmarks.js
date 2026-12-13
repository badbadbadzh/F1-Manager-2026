// Landmark positions in the same local metre grid as monacoRoute, using
// OSM ways 161769674, 94399398 and relation 2093796 for plan dimensions.
// Facades, terraces, planting, clocks and masonry are built here at load time.
function buildMonacoLandmarks({T,V,scene,put,beam,local,material,surface,blocked,ground,landmarks,letter,groundMesh}){
 const pi=Math.PI,round=2*pi;
 const cream=0xffebc8,ivory=0xfff7e7,stucco=0xe4bc83,trim=0xc49361;
 const green=0x507871,copper=0x67908c,bronze=0x424b4d,gold=0xd5a34e,glass=0x30434e;
 // Local +Z always points towards the principal entrance.
 function frame(x,y,z,yaw){
  const at=(u,h,v)=>local(x,z,yaw,u,y+h,v);
  function shape(kind,c,u,h,v,w,H,d,a=0,p=0,r=0){
   const q=at(u,h,v);
   put(kind,c,q.x,q.y,q.z,w,H,d,yaw+a,p,r);
  }
  function block(...args){shape('block',...args)}
  function reserve(u,v,w,d){
   const q=at(u,0,v);
   landmarks.push({x:q.x,z:q.z,w,d,yaw});
  }
  return {at,block,shape,reserve,yaw};
 }
 // DEM samples can fall on rooftops and bridge decks. Cut down the terrain
 // below each entrance, leaving a sloped transition beyond the courtyard.
 function grade(f,halfWidth,depth,falloff,height){
  if(!groundMesh)return;
  const pos=groundMesh.geometry.attributes.position;
  const origin=f.at(0,0,0),co=Math.cos(f.yaw),si=Math.sin(f.yaw);
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i)-origin.x,z=pos.getZ(i)-origin.z;
   if(Math.abs(x)>halfWidth+depth+falloff||Math.abs(z)>halfWidth+depth+falloff)continue;
   const u=x*co-z*si,v=x*si+z*co,cap=height(u,v);
   if(!cap)continue;
   const [y,d]=cap;
   if(d>=falloff||pos.getY(i)<=y)continue;
   pos.setY(i,mix(y,pos.getY(i),tunnelSmooth(0,falloff,d)));
  }
  pos.needsUpdate=true;
 }
 // One vertex-coloured batch per landmark. Keeping each site independent
 // lets the renderer cull the gardens when the camera is in another street.
 const vertices=[],ix=[],colors=[],tint=new T.Color();
 const stonework=material(0xffffff,{vertexColors:true,side:T.DoubleSide});
 function face(c,...corners){
  const base=vertices.length/3;
  tint.set(c);
  for(const p of corners){
   vertices.push(p.x,p.y,p.z);
   colors.push(tint.r,tint.g,tint.b);
  }
  for(let i=2;i<corners.length;i++)ix.push(base,base+i-1,base+i);
 }
 function finishSite(){
  const m=surface(vertices,ix,stonework);
  m.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  m.castShadow=true;
  vertices.length=ix.length=colors.length=0;
 }
 function mansard(f,x,h,z,w,d,rise,inset){
  const outline=(k,y)=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>f.at(x+i*(w/2-k),y,z+j*(d/2-k)));
  const a=outline(0,h),b=outline(inset,h+rise);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   face(green,a[i],a[j],b[j],b[i]);beam(a[i],b[i],.19,gold);
  }
  face(copper,...b);
 }
 function dome(f,x,h,z,r,rise){
  const section=(a,t)=>f.at(x+r*Math.cos(a)*Math.cos(t),h+rise*Math.sin(t),z+r*Math.sin(a)*Math.cos(t));
  for(let i=0;i<16;i++)for(let j=0;j<6;j++){
   const a=i*pi/8,b=(i+1)*pi/8,t=j*pi/12,u=(j+1)*pi/12;
   const p=section(a,t),q=section(a,u);
   face(i%2?green:copper,p,q,section(b,u),section(b,t));
   if(i%2===0)beam(p,q,.13,gold,'block');
  }
  f.shape('round',gold,x,h,z,r*2+.25,.25,r*2+.25);
  f.shape('round',green,x,h+rise+.38,z,r*.36,1.2,r*.36);
  f.shape('cone',gold,x,h+rise+1.48,z,r*.52,1.25,r*.52);
  f.shape('ball',gold,x,h+rise+2.16,z,.52,.64,.52);
 }
 function arch(f,x,y,z,w,h,c=glass){
  const r=w/2,e=y+h-r;
  f.block(c,x,(e+y)/2,z,w,e-y,.24);
  const span=(a,radius,offset)=>f.at(x+Math.cos(a)*radius,e+Math.sin(a)*radius,z+offset);
  for(let i=0;i<12;i++){
   const a=i*pi/12,b=(i+1)*pi/12;
   face(c,f.at(x,e,z+.12),span(a,r,.12),span(b,r,.12));
   face(cream,span(a,r,.22),span(a,r+.34,.22),span(b,r+.34,.22),span(b,r,.22));
   if(i%2===0)beam(f.at(x,e,z+.17),span(a,r,.17),.065,trim,'block');
  }
  for(const i of [-1,1])f.block(cream,x+i*(r+.17),(e+y)/2,z,.34,e-y,.46);
  f.block(bronze,x,e,z+.16,w,.13,.12);
  f.block(cream,x,e+r+.16,z+.25,.55,.65,.44);
  f.block(trim,x,(y+e)/2,z+.16,.09,e-y,.12);
  f.block(ivory,x,y,z,w+1,.24,.68);
 }
 function emblem(f,x,y,z,r,clock){
  const {shape}=f;
  for(const [dr,dp,c] of [[.36,0,cream],[.16,.09,gold],[0,.17,clock?ivory:glass]])
   shape('round',c,x,y,z+dp,2*(r+dr),.22,2*(r+dr),0,pi/2);
  for(let i=0;i<12;i++){
   const t=pi*i/6;
   const end=k=>f.at(x+Math.sin(t)*r*k,y+Math.cos(t)*r*k,z+.31);
   beam(end(clock?.76:.14),end(.97),.09,clock?bronze:cream,'block');
  }
  if(clock){
   const center=f.at(x,y,z+.38);
   beam(center,f.at(x-.55*r,y+.29*r,z+.38),.12,bronze);
   beam(center,f.at(x+.72*r,y+.39*r,z+.38),.09,bronze);
  }
 }
 // Feather palms with a ringed stem, drooping outer leaves and younger,
 // upright spears. The leaflets are tapered to leave daylight between them.
 function palm(p,height=9){
  const root=p.clone(),top=p.clone();
  root.y-=1.8;top.y+=height;top.x+=Math.sin(p.z)*.6;top.z+=Math.sin(p.x)*.28;
  beam(root,top,.43,0x866344);
  for(let i=0;i<height-.68;i+=.51){
   const k=(1.8+i)/(height+1.8),mid=root.clone().lerp(top,k);
   put('round',i%1<.5?0xa4855e:0x70533f,mid.x,mid.y,mid.z,.46,.097,.46);
  }
  put('leaf',0x626137,top.x,top.y-.18,top.z,1.18,1.79,1.18);
  for(let j=0;j<19;j++){
   const tier=j%3,a=j*2.4+p.x,cs=Math.cos(a),sn=Math.sin(a);
   const length=(2.21+height*.175)*(.96+.11*Math.sin(j*3.33)-.1*tier);
   const lift=1.27*tier-2.04,arc=1.39+tier*.41+.28*Math.sin(a*7);
   function end(s,cross=0,drop=0){
    return V(top.x+length*s*cs-cross*sn,top.y+lift*s+arc*Math.sin(pi*s)-drop,top.z+length*s*sn+cross*cs);
   }
   const shades=[0x314e29,0x4c7036,0x71924a],tips=[0x496632,0x75913b,0x89a557];
   for(let i=0;i<8;i++){
    const s=i/8,t=(i+1)/8,size=Math.sin(pi*(s+.04))**.59;
    const width=.18*size;
    face(shades[tier],end(s,-width),end(t,-width*.82),end(t,width*.82),end(s,width));
    for(const sign of [-1,1]){
     const drop=.18+.18*Math.sin(i*2+j+sign);
     face(i%3?shades[tier]:tips[tier],end(s),end(t+.01),end(t+.07,sign*size*(.59+.06*Math.cos(i+j)),drop*size));
    }
   }
  }
 }
 // Interleaved foliage and clusters of blooms, scaled down to individual
 // petals near the apex. A deterministic pattern keeps camera cuts stable.
 function flowers(p,size,color,seed){
  const end=(t,r,y)=>V(p.x+size*r*Math.cos(t),p.y+size*y,p.z+size*r*Math.sin(t));
  for(let i=0;i<5;i++){
   const a=i*round/5+seed;
   face(i%2?0x506c26:0x849c39,p,end(a,1.1,.4),end(a+.8,.58,.05));
   const center=end(a,.33,.27);
   face(color===ivory?0xe8c88c:0xa13038,center,end(a-.71,.73,.41),end(a,.88,.7),end(a+.71,.73,.41));
   face(color,end(a,.04,.54),end(a-.67,.67,.68),end(a,.79,.81),end(a+.67,.67,.68));
  }
 }
 function flag(p,h){
  beam(p,V(p.x,p.y+h,p.z),.095,0xf7f2e8);
  for(const k of [0,1])put('block',k?0xffffff:0xc92037,p.x+.9,p.y+h-.4-k*.63,p.z,1.8,.63,.065);
 }

 // Casino and Opéra Garnier. The east and west wings have different
 // lengths; the twin cupolas frame the entrance on the square.
 function buildCasino(){
  const plinth=44.42,f=frame(691,plinth,-408,-2.217),{at,block,shape,reserve}=f;
  grade(f,97,65,8,(x,z)=>[plinth-.18,Math.max(-57-x,x-93,-53-z,z-72)]);
  reserve(0,-19,106,38);reserve(73,-22,42,54);reserve(14,32,131,64);reserve(8,64,130,7);
  block(0xd7c3aa,8,-7.85,28,130,15.5,61);
  block(0xd7c3aa,77,-7.64,30,20,15.1,58);
  const portico=12;
  // Main hall, side salons and taller auditorium towards the sea.
  for(const [x,z,w,d,h,n] of [[0,-19,105,38,14.2,19],[73,-22,41,53,16.6,7],[13,-36,38,26,20,7]]){
   block(stucco,x,(h-36)/2,z,w,h+36,d);
   const front=z+d*.5;
   for(const [y,t,c] of [[.5,1,cream],[7,.52,cream],[h-1.1,.24,trim],[h,.88,cream],[h+.65,.45,ivory]])
    block(c,x,y,z,w+1.4,t,d+1.1);
   mansard(f,x,h+.8,z,w,d,4.7,3.7);
   for(let j=0;j<n;j++){
    const u=x+w*((j+.5)/n-.5);
    if(x!==13){
     arch(f,u,.82,front+.12,3.05,5.3);
     arch(f,u,7.74,front+.12,2.35,h-9.3);
     block(cream,u,6.81,front+.69,4,.37,1.32);
     block(bronze,u,7.7,front+1.16,3.86,.13,.13);
     for(let k=-1;k<=1;k++)block(bronze,u+1.77*k,7.24,front+1.16,.13,.87,.13);
     if(j%2===0){
      block(cream,u,h+2,front-.8,2.5,2.2,1.78);
      block(glass,u,h+1.9,front+.21,1.45,1.65,.28);
      block(green,u,h+3.2,front-.72,2.84,.23,2.1);
     }
    }
    const back=z-d*.5;
    block(cream,u,h*.56,back-.11,3.3,h*.69,.55);
    block(glass,u,h*.56,back-.41,2.5,h*.61,.24);
    block(trim,u,h*.56,back-.57,.17,h*.61,.11);
   }
   for(let j=-2;j<=2;j++){
    const u=x+w/2+.16,v=z+j*d/5.4;
    block(cream,u,h*.53,v,.54,h*.69,3.5);
    block(glass,u+.27,h*.53,v,.21,h*.6,2.9);
    block(trim,u+.38,h*.56,v,.17,.26,2.9);
    block(cream,u+.36,h*.53,v,.28,h*.62,.16);
   }
  }
  // Pair of limestone pavilions with copper ribs and stone quoins.
  for(const side of [-1,1]){
   const u=portico+side*12;
   block(stucco,u,10.7,-3.4,8.3,21.4,12.1);
   for(let j=0;j<4;j++){
    const x=u+(j-1.5)*2.45;
    shape('round',cream,x,7.55,2.83,.76,14.7,.76);
    shape('round',ivory,x,14.55,2.85,1.23,.77,1.23);
    shape('round',ivory,x,.84,2.85,1.21,1.7,1.21);
   }
   for(const k of [-1,1]){
    arch(f,u+k*1.5,16.05,2.78,1.65,3.44);
    arch(f,u+k*2.43,2.19,2.83,1.38,9.3);
   }
   for(const h of [1,7.5,14,15.3,20,21.1])block(h===20?trim:cream,u,h,-3.27,9.3,.61,13.3);
   shape('round',cream,u,21.7,-2.2,8.91,1.17,8.91);
   dome(f,u,22.25,-2.2,4.38,5.9);
  }
  // Slender pinnacles and gilded crown mouldings break the skyline.
  for(const sign of [-1,1]){
   const x=portico+sign*12;
   for(const k of [-1,1]){
    const u=x+3.79*k;
    block(cream,u,21.56,2.29,1.22,1.13,1.27);
    shape('round',trim,u,22.58,2.29,.61,1.14,.61);
    shape('ball',ivory,u,23.25,2.29,.79,.98,.79);
    shape('cone',gold,u,24.02,2.29,.39,1.09,.39);
   }
   shape('round',green,x,30.44,-2.2,.92,1.88,.92);
   shape('cone',gold,x,32.59,-2.2,1.12,2.64,1.12);
   shape('ball',gold,x,34.06,-2.2,.49,.57,.49);
   block(0xb29267,x,12,3.25,5.93,.43,.73);
   for(let k=-2;k<=2;k++)shape('ball',cream,x+k,11.69,3.48,.43,.51,.53);
  }
  for(let i=0;i<19;i++){
   const x=105*((i+.5)/19-.5);
   if(x>-6&&x<30)continue;
   block(cream,x+2.38,10.5,.24,.43,6.97,.65);
   block(ivory,x+2.38,13.68,.35,.88,.32,.82);
   block(trim,x+2.38,13.34,.35,.74,.29,.74);
   block(0x983134,x,4.28,1.42,4.44,.18,2.47,0,.34);
   block(0x7d2430,x,3.76,2.57,4.43,.37,.13);
   block(0xe7bd7c,x,3.63,2.61,4.41,.073,.13);
   for(const k of [-1,1])beam(at(x+1.99*k,3.19,.37),at(x+1.99*k,3.81,2.54),.086,bronze);
  }
  // Clock pediment and the three arched doors under a glass marquee.
  block(cream,portico,8.3,.68,16.2,16.6,3.5);
  for(let i=-1;i<=1;i++){
   arch(f,portico+5*i,.41,2.54,3.78,6.3,0x51372c);
   arch(f,portico+5*i,7.6,2.54,3.4,5.4);
  }
  block(cream,portico,15.4,2.45,17,.6,1.1);
  for(const s of [-1,1]){
   block(ivory,portico+s*4,17.81,1.51,9,.59,2.76,0,0,-s*.38);
   for(let j=0;j<4;j++)shape('ball',cream,portico+s*(3.2+j*1.2),17.65-j*.45,2.56,1.07,1.56,1.02);
  }
  emblem(f,portico,17.65,2.81,1.75,true);
  letter('C A S I N O','#ecd0a0','#695537',12,1.57,at(portico,14.18,2.57),f.yaw);
  block(0x456565,portico,4.83,5.56,18,.24,5.6,0,.06);
  for(let i=0;i<=10;i++)block(bronze,portico-8.9+1.78*i,5.03,5.56,.15,.16,5.7,0,.06);
  block(gold,portico,4.65,8.42,18,.34,.25);
  for(const i of [-1,1])shape('round',bronze,portico+i*8.72,2.44,8.12,.23,4.89,.23);
  for(let i=0;i<4;i++)block(ivory,portico,.28-.12*i,8.87+i*.49,19+i,.28,.62);
  flag(at(portico,18,-3),6.5);
  // The forecourt fountain and circular mirror sit between the palm rows.
  const basin=43;
  for(const [r,h,c] of [[12,.12,cream],[11.45,.24,trim],[11.22,.32,0x6fbebf]])
   shape('round',c,portico,h,basin,r*2,.23,r*2);
  shape('round',0xd9e3db,portico,.62,basin,5,.5,5);
  const mirror=new T.Mesh(new T.SphereGeometry(2.54,32,18),material(0xacc3cf,{metalness:.68,roughness:.13,envMapIntensity:1.3}));
  mirror.position.copy(at(portico,3.06,basin));mirror.scale.z=.19;
  mirror.rotation.set(-.21,f.yaw,0,'YXZ');mirror.castShadow=true;
  scene.add(mirror);
  // Porphyry inlay around the circular pool and the entrance carriageway.
  for(let j=0;j<40;j++){
   const a=round*j/40,b=round*(j+1)/40;
   const end=(t,r,y=-.058)=>at(portico+r*Math.cos(t),y,basin+r*Math.sin(t));
   face(j%2?0x9e795d:0xe8cca6,end(a,11.9),end(b,11.9),end(b,12.6),end(a,12.6));
   if(j%2===0){
    const jet=(s,k)=>end(a+k,10.3-5*s,.44+4.45*s*(1-s));
    for(let k=0;k<6;k++)face(0xbce6e5,jet(k/6,-.006),jet(k/6,.006),jet((k+1)/6,.006),jet((k+1)/6,-.006));
   }
  }
  for(const u of [-43,-30,52,65]){
   for(const s of [-1,1]){
    const x=u+s*2.94;
    shape('round',bronze,x,1.45,10,.09,3.19,.09);
    shape('round',ivory,x,.8,10,2.38,.12,2.38);
    shape('round',bronze,x,.14,10,.69,.19,.69);
    for(let k=0;k<8;k++){
     const a=k*pi/4,b=(k+1)*pi/4;
     const rim=(t,h)=>at(x+2.73*Math.cos(t),h,10+2.73*Math.sin(t));
     face(k%2?cream:ivory,rim(a,2.81),rim(b,2.81),at(x,3.59,10));
     face(0x982e32,rim(a,2.81),rim(b,2.81),rim(b,2.58),rim(a,2.58));
    }
    for(const dir of [-1,1]){
     block(0x70412e,x,.44,10+dir*1.53,1.86,.18,.59);
     block(0xab4238,x,.83,10+dir*1.76,1.86,.67,.15);
     for(const k of [-1,1])block(bronze,x+k*.68,.16,10+dir*1.52,.07,.61,.54);
    }
   }
  }
  // Stone balustrade and beds facing the track on the downhill side.
  block(0xceb796,8,-5.16,62.4,130,10,10.8);
  block(cream,8,.16,66,130,.71,.53);
  for(let j=0;j<64;j++){
   const u=-55.8+j*2;
   block(cream,u,.73,66,.36,.78,.52);
   if(j%8===0){
    block(cream,u,1,66,1.16,1.7,1.13);
    shape('ball',ivory,u,2.15,66,.69,.79,.69);
   }
   if(j%16<12&&Math.abs(u-portico)>6){
    block(0x4e6032,u,.56,62.1,2.04,1.16,2.8);
    for(let k=0;k<2;k++)shape('leaf',j%3===0?ivory:0xcc3551,u+k*.9-.46,1.31,63,1.17,.73,1.23);
   }
  }
  block(ivory,8,1.16,66,130,.21,.65);
  // The square is level, but the street drops by twelve metres. The stone
  // retaining wall and the planted verge step down independently of it.
  reserve(8,70.4,130,6.7);
  block(0xad9981,8,-8.24,67.84,130,16,.42);
  block(cream,8,-.2,67.94,130,.37,.81);
  const ledge=u=>Math.min(-.82,-5.22+(u-8)*.093);
  const sandstone=[0xc4b297,0xb9a58a,0xd0bc9b,0xd6c7ac];
  for(let i=0;i<26;i++){
   const a=-57+i*5,u=a+2.5,h=ledge(u);
   block(0xa9967c,u,h-5,70.31,5,10,4.62);
   block(0xe6d0ab,u,h,70.32,5,.21,4.86);
   block(0x445a2e,u,h+.17,70.51,5,.19,3.94);
   block(0x526932,u,h+.48,71.92,5.08,.69,1.24);
   for(let j=0;j<Math.ceil(-h/.7);j++){
    for(let k=0;k<3;k++){
     const z=68.09,top=-.29-j*.7,x=a+5*k/3;
     face(sandstone[(j+3*i+2*k)%4],at(x,top,z),at(x+1.62,top,z),at(x+1.62,top-.66,z),at(x,top-.66,z));
    }
   }
   block(0xcbb397,a,-7,68.2,.62,13.81,.56);
   block(cream,a,-.56,68.25,1.02,.48,.73);
   if(i%2===0&&h< -4.7){
    arch(f,u,h+.3,68.23,3.24,3.9,0x61594a);
    for(let k=-2;k<=2;k++)block(bronze,u+.55*k,h+1.61,68.48,.08,2.35,.07);
   }
   for(let j=0;j<5;j++){
    const x=a+.49+j;
    shape('leaf',j%2?0x4a6733:0x698140,x,h+.53,69.67,1.63,1.06,1.73);
    if((i+j)%3)flowers(at(x,h+.72,71.99),.54,i%4?0xe83955:ivory,i+j);
    if(i%4===0){
     const drop=.82+.36*Math.cos(j*4+i);
     shape('leaf',j%2?0x6c863e:0x536f34,x,-drop,68.6,1.78,drop*2.57,1.72);
     flowers(at(x,-drop+.07,69.25),.48,0xe94673,i-j);
    }
   }
   if(i%3===1){
    shape('round',bronze,u,2.44,65.04,.14,5.02,.14);
    shape('round',bronze,u,.59,65.04,.39,1.27,.39);
    for(const s of [-1,1])beam(at(u,3.82,65.04),at(u+s*.84,4.46,65.04),.102,bronze);
    for(let k=-1;k<=1;k++){
     const y=5.36-.63*Math.abs(k);
     shape('round',bronze,u+k*.84,y-.28,65.04,.38,.22,.38);
     shape('ball',ivory,u+k*.84,y+.09,65.04,.56,.75,.56);
     shape('cone',bronze,u+k*.84,y+.49,65.04,.68,.3,.68);
    }
    if(i%2===0)flag(at(u-1.58,0,65.05),6.65);
   }
  }
  for(const s of [-1,1]){
   for(let i=0;i<4;i++){
    const u=portico+s*(19+i*12.7);
    block(0xd8c2a0,u,.21,44,11.85,.53,25.4);
    block(0x65874a,u,.41,44,11.35,.36,24.9);
    for(const v of [36,51]){
     const p=at(u,.59,v);
     palm(p,9.8+1.42*Math.cos(i*2+v));
     shape('round',0x364e32,u,.92,v,4.3,.84,4.3);
    }
   }
   for(let j=0;j<5;j++){
    const u=portico+s*(16+j*12);
    if(u>80)continue;
    shape('round',0xd4ae82,u,.39,16,2.95,.98,2.95);
    shape('ball',0x3b6137,u,2.14,16,3.68,3.4,3.67);
   }
  }
 }
 buildCasino();finishSite();

 // The Fairmont sits over the tunnel. The deck is just above the soffit.
 // All guest rooms and balconies over the track start above deck level.
 function buildFairmont(){
  const deck=18.9,roof=38.55;
  const plan=[[737,-320],[748,-334],[756,-314],[778,-311],[798,-337],
   [792,-352],[757,-357],[765,-375],[754,-399],[759,-424],[772,-445],
   [795,-443],[808,-461],[830,-485],[841,-481],[854,-454],[844,-440],
   [852,-422],[835,-400],[843,-382],[820,-354],[827,-336],[795,-291],[750,-294]];
  const lobbySite=frame(781,deck,-430,pi-.09);
  grade(lobbySite,30,28,12,(x,z)=>[deck-.21,Math.max(Math.abs(x)-23,Math.abs(z)-24)]);
  const border=plan.map(([x,z])=>new T.Vector2(x,z));
  const cap=T.ShapeUtils.triangulateShape(border,[]);
  for(const [a,b,c] of cap){
   for(const [y,tint] of [[deck,0x857a6d],[roof,0xd0c6b6]])
    face(tint,...[a,b,c].map(k=>V(border[k].x,y,border[k].y)));
  }
  for(let i=0;i<plan.length;i++){
   const [x,z]=plan[i],[u,v]=plan[(i+1)%plan.length],length=Math.hypot(u-x,v-z);
   const f=frame((x+u)/2,deck,(z+v)/2,Math.atan2(v-z,x-u));
   const {block,reserve}=f,n=Math.max(1,Math.round(length/4.52));
   // The seaward side drops to the water. Check each pier individually so
   // the open gallery and the entrances to the tunnel stay unobstructed.
   block(0xafa69e,0,.21,-.4,length+.27,.42,1.28);
   for(let j=0;j<n;j++){
    const off=length*((j+.5)/n-.5),p=f.at(off,0,-.73),bay=length/n;
    if(!blocked(p.x,p.z,bay,1.61,f.yaw)){
     block(0x938e88,off,-9.7,-.71,bay+.03,19,.99);
     block(0xc2bcb3,off-.45*bay,-10,-.13,.62,19.6,.81);
     if(i>=14){
      for(const h of [-4.2,-8.4,-12.6,-16.8])block(0xbeb9b1,off,h,-.12,bay,.33,.58);
     }
    }
   }
   reserve(0,-1,length+1,6);
   block(0xe7e0d4,0,9.8,-.35,length+.4,19.6,.71);
   block(0x344451,0,2.1,.1,length,4.2,.3);
   for(let j=0;j<n;j++)block(0xd6ccbf,(j/n-.5)*length,2.25,.35,.43,4.51,.62);
   for(let j=0;j<5;j++){
    const h=4.42+j*3,shade=j%2===0?0x495966:0x44545f;
    block(shade,0,h+1.53,.1,length,2.81,.3);
    block(0xf0ede3,0,h,.59,length+.38,.29,2.24);
    block(0x74858a,0,h+.58,1.48,length,.78,.085);
    block(0xeee8dc,0,h+1.03,1.53,length,.14,.12);
    for(let k=0;k<n;k++){
     const off=length*(k/n-.5);
     block(0xeeeadf,off,h+1.55,.79,.29,3.07,1.91);
     block(0xb4b2a8,off+length*.45/n,h+1.42,.29,.091,2.66,.13);
     if((k+3*i+j*7)%5<2)block(0xafa79a,off+.61,h+1.5,.32,.81,2.59,.075);
    }
   }
   block(0xece7db,0,19.45,.59,length+.98,.65,2.5);
   block(0x798388,0,20.14,1.43,length,.76,.08);
  }
  // Landward support walls stop before the tunnel entrance.
  const front=frame(783,deck,-426,pi-.083);
  front.reserve(0,0,34,61);
  front.block(0xc6bcab,0,-7,0,34,14,59);
  front.block(0xb4a893,0,-7,0,56,14,38);
  const lobby=frame(782,deck,-445,pi-.09);
  lobby.block(0x6a747a,0,4.14,4.26,24,.53,7.85);
  lobby.block(0x26363f,0,4.38,8.18,24,1.53,.35);
  lobby.block(gold,0,3.63,8.27,24,.106,.24);
  for(const u of [-10,-7,7,10])lobby.shape('round',0xd0b688,u,1.99,7.25,.31,4.07,.31);
  letter('FAIRMONT   •   MONTE CARLO','#26363f','#f9deaa',17.2,1.28,lobby.at(0,4.41,8.38),lobby.yaw);
  // Rooftop pool, cabanas, parasols and the slatted restaurant canopy.
  const terrace=frame(807,roof,-412,-.33);
  terrace.reserve(0,0,45,74);
  terrace.block(0xf3ece1,0,.11,0,20,.21,31);
  terrace.block(0x5eaab0,0,.25,0,12.9,.12,25.9);
  terrace.block(0x50c3d4,0,.32,0,12.4,.09,25.4);
  for(const s of [-1,1])for(let j=-3;j<=3;j++){
   const u=s*8.3,v=j*3.82;
   terrace.block(0xf0f0e6,u,.52,v,2.72,.34,1.13);
   terrace.block(0x739595,u+s*.75,.85,v,1.02,.32,1.13,0,0,s*.53);
   if(j%2===0){
    terrace.shape('round',0x786c5e,u,.96,v+1.12,.09,2.31,.09);
    terrace.shape('cone',ivory,u,2.42,v+1.12,3.74,.67,3.74);
   }
  }
  terrace.block(0x6b787b,0,1.84,31,24,3.69,14);
  terrace.block(ivory,0,3.89,31,28,.35,17);
  for(let j=-6;j<=6;j++)terrace.block(0xd2b38c,j*2,4.27,31,.26,.46,17);
  for(const [x,z] of [[780,-432],[780,-417],[809,-441],[800,-322],[817,-361]]){
   const p=frame(x,roof,z,-.29);
   p.block(0xdcd3c5,0,1.47,0,12,2.93,11);
   for(const i of [-1,1])p.shape('round',0x727577,i*2.8,3.36,0,4.41,1.02,4.41);
  }
  for(const [x,z,h] of [[757,-455,8],[766,-453,9],[799,-455,8],[807,-461,10],[750,-478,9],[744,-488,8]]){
   if(!blocked(x,z,1.4,1.4,0))palm(V(x,Math.max(ground(x,z),deck),z),h);
  }
  // The planted island follows the narrowing strip between both lanes.
  // The downhill face needs full-depth masonry, not just a cap at the apex.
  const island=frame(774.18,18.29,-478.86,.58);
  island.reserve(0,-1.89,6.95,11.75);
  island.reserve(-.3,-10.5,2.13,8.8);
  const rim=(a,h,r=1)=>island.at(r*Math.cos(a)*(3.18+.66*Math.sin(a)),h,-1.9+5.8*r*Math.sin(a));
  const limestone=[0xc8b89f,0xb3a28c,0xbab09c,0xd3c0a4];
  for(let i=0;i<44;i++){
   const a=round*i/44,b=round*(i+1)/44;
   face(0x766e60,rim(a,-4),rim(b,-4),rim(b,.58),rim(a,.58));
   face(0x4a7036,rim(a,.6),rim(b,.6),island.at(0,.6,-1.9));
   face(cream,rim(a,.62,1.027),rim(b,.62,1.027),rim(b,.62,.94),rim(a,.62,.94));
   face(0xd4c0a3,rim(a,.39,1.027),rim(b,.39,1.027),rim(b,.62,1.027),rim(a,.62,1.027));
   for(let j=0;j<9;j++){
    const y=.4-.43*j,shift=j%2*.067;
    face(limestone[(i+j*3)%4],rim(a+shift,y,1.009),rim(b+shift-.004,y,1.009),
     rim(b+shift-.004,y-.401,1.009),rim(a+shift,y-.401,1.009));
   }
  }
  for(let row=0;row<6;row++){
   const radius=.895-row*.15,count=62-row*9;
   for(let j=0;j<count;j++){
    const a=round*(j+.36*row)/count,p=rim(a,.59+row*.057,radius);
    const c=[0xf82637,0xd4102d,ivory,0xf4597f,0xcb1f4e,ivory][(row+(Math.sin(3*a+row*.44)>.38?1:0))%6];
    put('leaf',j%3?0x39612c:0x588239,p.x,p.y,p.z,.71,.47,.76);
    p.y+=.185+.048*Math.sin(j*31);
    flowers(p,.326,c,j*2.36);
   }
  }
  // A stepped hedge runs back uphill from the flower beds.
  for(let i=0;i<7;i++){
   const u=-.24-i*.034,v=-7.6-i*1.01,h=1+i*.153,w=2.07-i*.135;
   island.block(0xb2a28a,u,h-2.41,v,w,4.52,1.02);
   island.block(0xe7d4b4,u,h-.11,v,w+.08,.17,1.08);
   island.shape('leaf',i%2?0x46713e:0x365533,u,h+.08,v,w,.88,1.49);
   for(const s of [-1,1])flowers(island.at(u+s*w*.24,h+.31,v),.38,i%3?0xf44b77:ivory,i*s);
  }
  palm(island.at(0,.76,0),6.15);
 }
 buildFairmont();finishSite();

 function buildChapel(){
  const slab=10.72,f=frame(85.4,slab,-161,.904);
  const {at,block,shape,reserve}=f;
  reserve(-8,9,46,88);reserve(0,-33,41,27);
  grade(f,30,70,11,(x,z)=>{
   const center=-.32*Math.max(0,z-4);
   const d=Math.max(Math.abs(x-center)-12,-26-z,z-66);
   return [slab-.18-.053*Math.max(0,z-6),d];
  });
  // The chapel occupies a ravine beneath the modern viaduct.
  block(0x908e83,0,29,-9,60,2.27,11.31);
  block(0xb5b2a5,0,30.9,-3.5,60,1.54,.55);
  for(const sign of [-1,1]){
   block(0xaaa595,sign*10.45,13.83,-9,3.1,29.1,10.94);
   block(0xc7bcaa,sign*10.45,26.89,-9,5.5,2.47,11.08);
   block(0xa99d84,sign*12.3,6.3,-13,3.72,14.1,28.5);
   // Recessed limestone courses, tapering down to the forecourt. The eastern
   // parapet ends first so neither shrubs nor pots stand on the T1 escape.
   const edge=(v,offset=0)=>sign*(12.04+offset)-.32*Math.max(0,v-4);
   const foot=v=>-.053*Math.max(0,v-6);
   const coping=v=>10.67-.19*Math.max(v,0);
   const stones=[0xa69b89,0xbaae98,0xab9e8a,0xc2b6a3,0xb5a792];
   for(let i=0;i<(sign===1?17:21);i++){
    const lo=-24+3*i,hi=lo+3;
    const bank=(v,h,o=0)=>at(edge(v,o),h,v);
    face(0x766d5e,bank(lo,-4),bank(hi,-4),bank(hi,coping(hi)),bank(lo,coping(lo)));
    face(0x637442,bank(lo,coping(lo)),bank(hi,coping(hi)),bank(hi,coping(hi),8),bank(lo,coping(lo),8));
    face(0x9d9487,bank(hi,-4),bank(hi,coping(hi)),bank(hi,coping(hi),8),bank(hi,-4,8));
    for(let j=0;j<11;j++){
     const base=foot(hi)-1.1+j*1.03;
     if(base>coping(lo)-.52)break;
     for(let k=0;k<2;k++){
      const v0=lo+k*1.5,v1=v0+1.46;
      const tile=(z,t)=>bank(z,Math.min(coping(z),base+t),-.055);
      face(stones[(j+2*i+3*k)%5],tile(v0,0),tile(v1,0),tile(v1,.99),tile(v0,.99));
     }
    }
    beam(bank(lo,coping(lo)),bank(hi,coping(hi)),.45,0xd2c4af,'block');
    if(i%2===0)block(0xbfb29d,edge(lo,-.16),coping(lo)*.5-1,lo,.53,coping(lo)+2.4,.68);
    const z=lo+1.5,h=coping(z);
    for(let k=0;k<2;k++){
     const x=edge(z,1.5+3*k);
     shape('leaf',k?0x435d38:0x49653b,x,h+.55,z,4.3,3.1,4.18);
     shape('leaf',i%3===0?0x627948:0x52743d,x,h+1.93,z,3.91,3.2,4.02);
     if(i%3===1){
      shape('round',0x79583e,x,h+3.5,z,.34,7.8,.35);
      shape('leaf',0x35593c,x,h+7.31,z,4.43,7.12,4.48);
     }
    }
   }
  }
  for(let i=0;i<18;i++){
   const z=9+i*.88;
   block(0xc9beaf,-(z-5)*.2,-.47-i*.06,z,7.4,1.06,1.1);
  }
  for(const s of [-1,1]){
   const stair=(z,h)=>at(3.55*s-(z-5)*.2,.99-.068*(z-9)+h,z);
   for(const v of [9,12,15,18,21,24])beam(stair(v,-1.13),stair(v,0),.09,bronze);
   for(const h of [0,-.57])beam(stair(9,h),stair(24,h),.095,bronze);
   for(let i=0;i<3;i++){
    const v=8+i*7,u=8*s-.32*(v-4),h=-i*.39;
    shape('round',0x99785e,u,h-.24,v,2.45,1.52,2.45);
    shape('round',0xb69376,u,h+.41,v,2.61,.26,2.61);
    shape('leaf',0x37553a,u,h+1.61,v,2.77,2.81,2.77);
   }
  }
  block(0xb6a595,0,-4,-7,16,7.99,32);
  block(0xe2c6a7,0,4.8,-11.8,13.72,9.6,23.6);
  block(cream,0,10.52,-11.8,7.19,4.39,23.6);
  for(const k of [-1,1]){
   block(0xa95a43,k*2.05,13.17,-11.8,4.69,.39,24.66,0,0,-k*.36);
   block(0xb16a56,k*5.41,10.02,-11.8,4.12,.34,24.68,0,0,-k*.31);
   for(const u of [3.19,6.56]){
    block(ivory,k*u,4.79,.31,.65,9.57,.66);
    block(cream,k*u,8.91,.59,1.07,.48,.67);
    block(cream,k*u,1,.52,1.07,2,.66);
   }
   for(let j=0;j<4;j++)block(0x6b7774,k*6.88,5.7,-3-5*j,.13,4.23,1.9);
   arch(f,k*4.85,1.59,.12,1.39,4.47);
   block(ivory,k*1.79,12.88,.42,4.39,.36,.71,0,0,-k*.36);
   shape('round',0xb77758,k*3.7,.52,3.2,1.49,1.1,1.49);
   shape('leaf',0x446335,k*3.7,1.88,3.2,2.1,2.22,2.1);
   flag(at(k*6.2,0,4.8),6.9);
  }
  arch(f,0,.46,.31,4.18,6.08,0x624035);
  emblem(f,0,9.97,.35,1.54,false);
  block(cream,0,7.31,.6,7.5,.48,.81);
  for(let i=0;i<4;i++)block(0xc7b7a3,0,.42-i*.13,1.13+i*.52,5.63+i,.21,.84);
  for(const [u,h,z] of [[0,14.79,.5],[-4,22.76,-18]]){
   block(bronze,u,h,z,.17,2.04,.18);
   block(bronze,u,h+.38,z,1.24,.16,.18);
  }
  block(cream,-4,11,-18,3.77,14.41,4.1);
  for(const h of [13.7,17.81])block(ivory,-4,h,-18,4.37,.41,4.7);
  arch(f,-4,14.3,-15.86,1.77,2.71,0x393634);
  shape('cone',0xad634d,-4,20,-18,5.24,4.29,5.24);
 }
 buildChapel();finishSite();
 if(groundMesh)groundMesh.geometry.computeVertexNormals();
}
