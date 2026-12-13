// Yas Marina's main straight has two glazed suite levels over the lower bowl.
// The Marina Stand reverses the section, with support garages under the seats.
function buildGrandstands({T,geo,put,beam,surface,material,local,blocked,clearSite,venueLamps}){
 const sites=[];
 const concrete=0xc2beb0,fascia=0xdcd8ca,shade=0x89969a,steel=0xe0e3dc,rail=0xb3bfc0;
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const glassDay=canvas(1024,256),glassNight=canvas(1024,256),fabric=canvas(512,512);
 const glass=glassDay.getContext('2d'),lights=glassNight.getContext('2d'),cloth=fabric.getContext('2d');
 let state=3751;
 function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 // Dark solar glass carries a recessed reflection and individual ceiling panels.
 const gradient=glass.createLinearGradient(0,0,0,256);
 for(const [offset,color] of [[0,'#77929c'],[.32,'#a3b1b0'],[.48,'#617c84'],[.62,'#33515d'],[1,'#23343e']])gradient.addColorStop(offset,color);
 glass.fillStyle=gradient;glass.fillRect(0,0,1024,256);
 lights.fillStyle='#0a0e15';lights.fillRect(0,0,1024,256);
 for(let i=0;i<8;i++){
  const x=i*128,lit=i%3!==1;
  glass.fillStyle='rgba(5,21,32,'+(.08+random()*.23)+')';glass.fillRect(x,0,128,256);
  glass.fillStyle='#32444a';glass.fillRect(x-3,0,6,256);
  glass.fillStyle='#d4dedc';glass.fillRect(x+2,0,2,256);
  lights.fillStyle=lit?'#84694e':'#274354';lights.fillRect(x+5,0,118,256);
  for(const ctx of [glass,lights]){
   ctx.fillStyle=ctx===lights?'#fff6cd':'#b7c7c3';
   ctx.fillRect(x+21,20,87,5);ctx.fillRect(x+34,42,62,3);
   ctx.fillStyle=ctx===lights?'#2c2928':'#26363e';
   ctx.fillRect(x+6,185,117,8);
   ctx.fillRect(x+34,188,5,68);ctx.fillRect(x+102,188,5,68);
   for(let j=0;j<2;j++){
    const u=x+25+j*55;
    ctx.fillRect(u-12,163,24,30);ctx.fillRect(u-10,191,3,36);ctx.fillRect(u+9,191,3,36);
   }
  }
  if(i===2||i===6){
   for(let j=0;j<13;j++){
    glass.fillStyle='#879b99';glass.fillRect(x+6,5+j*10,116,2);
    lights.fillStyle='#372f29';lights.fillRect(x+6,5+j*10,116,3);
   }
  }
 }
 cloth.fillStyle='#f9f7ef';cloth.fillRect(0,0,512,512);
 for(let i=0;i<512;i+=32){
  cloth.fillStyle='#dbd9ce';cloth.fillRect(i,0,1.5,512);
  cloth.fillStyle='#fffef8';cloth.fillRect(i+2,0,2,512);
 }
 for(let i=0;i<4;i++){
  cloth.beginPath();cloth.moveTo(256,256);cloth.lineTo(i%2*512,Math.floor(i/2)*512);
  cloth.strokeStyle='#d0ccba';cloth.lineWidth=2;cloth.stroke();
 }
 function map(source){
  const texture=new T.CanvasTexture(source);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;
  return texture;
 }
 const glazing=material(0xffffff,{map:map(glassDay),emissive:0xffeace,emissiveMap:map(glassNight),
  metalness:.31,roughness:.25,side:T.DoubleSide,envMapIntensity:.58});
 const membrane=material(0xfffef8,{map:map(fabric),emissive:0x524d40,roughness:.93,side:T.DoubleSide});
 const lamp=material(0xd3d9d7,{emissive:0xfff4d6,side:T.DoubleSide});
 venueLamps.push(glazing,membrane,lamp);
 // One moulded, folded L-profile per chair, instanced by the scenery renderer.
 const chairProfile=[[-.26,.29],[-.26,.355],[.18,.355],[.236,.79],[.285,.79],[.244,.29]];
 const vertices=[],indices=[];
 for(const side of [-1,1])for(const [depth,h] of chairProfile)vertices.push(side*.262*(1-.18*h),h,depth);
 for(let i=0;i<6;i++){
  const next=(i+1)%6;
  indices.push(i,i+6,next,next,i+6,next+6);
 }
 for(const start of [0,6]){
  for(const tri of [[0,1,2],[0,2,5],[5,2,3],[5,3,4]]){
   const ids=tri.map(i=>i+start);
   indices.push(...(start?ids.reverse():ids));
  }
 }
 geo.grandstandSeat=new T.BufferGeometry();
 geo.grandstandSeat.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.grandstandSeat.setIndex(indices.reverse());geo.grandstandSeat.computeVertexNormals();

 // Movement joints, shutter impressions and form ties on the cast base.
 const concreteSheet=canvas(1024,256),stone=concreteSheet.getContext('2d');
 const wash=stone.createLinearGradient(0,0,0,256);
 for(const [offset,col] of [[0,'#777a76'],[.16,'#bdbbb0'],[.66,'#ccc9bc'],[.94,'#b3b0a7'],[1,'#747977']])wash.addColorStop(offset,col);
 stone.fillStyle=wash;stone.fillRect(0,0,1024,256);
 for(let i=0;i<1024;i++){
  stone.fillStyle='rgba(56,55,46,'+random()*.075+')';stone.fillRect(i,0,1,256);
 }
 for(let i=0;i<4;i++){
  stone.fillStyle='#898985';stone.fillRect(i*256,0,3,256);
  stone.fillStyle='#dad6ca';stone.fillRect(i*256+3,0,2,256);
  for(const dx of [28,228])for(const dy of [38,127,216]){
   stone.beginPath();stone.arc(i*256+dx,dy,2.5,0,Math.PI*2);stone.fillStyle='#777875';stone.fill();
  }
 }
 const precast=material(0xffffff,{map:map(concreteSheet),roughness:.94,side:T.DoubleSide});
 const apron={v:[],ix:[],uv:[]},links={v:[],ix:[],uv:[]},wings={v:[],ix:[],uv:[]},jointSails={v:[],ix:[],uv:[]};
 function face(batch,corners,repeat=1){
  const base=batch.v.length/3;
  for(const p of corners)batch.v.push(p.x,p.y,p.z);
  batch.ix.push(base,base+1,base+2,base,base+2,base+3);
  batch.uv.push(0,0,repeat,0,repeat,1,0,1);
 }

 function stand(name,x,z,yaw,bays,span,kind){
  const main=kind==='main',marina=kind==='marina';
  const width=span*bays,half=width/2,depth=25.8,front=-4.3;
  const centre=local(x,z,yaw,0,0,(depth+front)/2);
  const [cx,cz]=clearSite(centre.x,centre.z,width+1,depth-front+1,yaw);
  x+=cx-centre.x;z+=cz-centre.z;
  sites.push({name,x:cx,z:cz,yaw,width:width+1,depth:depth-front+1,clear:!blocked(cx,cz,width+1,depth-front+1,yaw)});
  const at=(u,h,v)=>local(x,z,yaw,u,h,v);
  function part(u,h,v,w,t,l,color,shape='block',pitch=0){
   const p=at(u,h,v);
   put(shape,color,p.x,h,p.z,w,t,l,yaw,pitch);
  }
  const strut=(a,b,size=.10,color=rail)=>beam(at(...a),at(...b),size,color);
  const panels={v:[],ix:[],uv:[]},lenses={v:[],ix:[],uv:[]},sails={v:[],ix:[],uv:[]};
  function fence(a,b,h,v,height=1.05){
   const count=Math.ceil((b-a)/2.25);
   for(let j=0;j<=count;j++)part(mix(a,b,j/count),h+height/2,v,.059,height,.059,rail);
   for(const r of [.36,.70,1])part((a+b)/2,h+height*r,v,b-a,r===1?.067:.035,.055,rail);
  }
  function windowStrip(left,right,h,v,height){
   face(panels,[at(left,h,v),at(right,h,v),at(right,h+height,v),at(left,h+height,v)],2);
   for(let j=0;j<=8;j++){
    const u=mix(left,right,j/8);
    part(u,h+height/2,v-.075,j%4?.072:.21,height,.17,j%4?rail:fascia);
   }
   part((left+right)/2,h+height*.72,v-.068,right-left,.056,.11,rail);
   part((left+right)/2,h-.11,v-.15,right-left,.22,.52,fascia);
   part((left+right)/2,h+height+.095,v-.35,right-left,.19,1.03,fascia);
  }
  function lightBar(u,h,v,w,depth){
   part(u,h+.10,v,w+.18,.175,depth+.13,0x434e54);
   face(lenses,[at(u-w/2,h,v-depth/2),at(u+w/2,h,v-depth/2),at(u+w/2,h,v+depth/2),at(u-w/2,h,v+depth/2)]);
  }
  function tier(u,base,start,rows,rise,seatDepth){
   const end=start+(rows-1)*seatDepth,upper=base+(rows-1)*rise;
   const aisle=1.65,available=span/2-aisle,count=Math.floor(available/.68);
   part(u,base-.33,(end+start)/2,span-.04,.56,end-start+seatDepth,shade);
   for(let row=0;row<rows;row++){
    const h=base+row*rise,v=start+row*seatDepth;
    part(u,(base+h)/2-.07,v,span-.028,h-base+.14,seatDepth+.015,concrete);
    for(const side of [-1,1]){
     for(let j=0;j<count;j++){
      const seatU=u+side*(.82+available*(j+.5)/count);
      const subject=at(seatU,h,v);
      put('grandstandSeat',random()>.24?0xe5dfc6:0xf6f0d5,subject.x,h,subject.z,1,1,1,yaw);
      if(random()>.84)continue;
      const height=.85+random()*.13;
      put('seated',0xffffff,subject.x,h-.089,subject.z,height,height,height,yaw+Math.PI+(random()-.5)*.16);
     }
    }
    for(let k=0;k<2;k++){
     part(u,h+.045+rise*k/2,v+(k-.5)*seatDepth/2,1.45,.085+rise*k/2,seatDepth*.50,0xe0daca);
    }
   }
   strut([u,base+.96,start-.35],[u,upper+1.05,end+.35],.07,steel);
   for(let k=0;k<rows;k+=3)part(u,base+k*rise+.47,start+k*seatDepth,.06,.97,.06,rail);
   fence(u-span/2+.2,u+span/2-.2,base,start-seatDepth*.58,.93);
  }
  // The fascia, recessed suites and upper terraces are separate volumes.
  const plinth=marina?8.15:2.32,roofHeight=main?19.75:marina?19.2:16.4;
  const rearHeight=roofHeight-2.55;
  part(0,(plinth-1.20)/2,11.08,width,plinth+1.20,21.65,concrete);
  part(0,.015,10.64,width,.095,28.7,0x9f9f97);
  part(0,.091,-.04,width,.068,.75,0x79827e);
  if(!marina)face(apron,[at(-half,-.22,.207),at(half,-.22,.207),at(half,1.83,.207),at(-half,1.83,.207)],width/8.5);
  part(0,rearHeight/2,18.5,width,rearHeight,7.55,shade);
  part(0,plinth-.22,10.51,width+.18,.42,22.05,fascia);
  part(0,plinth-.52,.15,width,.12,.44,0x455861);
  // Translational joints in the raked bowl align with each roof support.
  for(let bay=0;bay<bays;bay++){
   const u=-half+(bay+.5)*span,left=u-span/2,right=u+span/2;
   if(marina){
    for(let k=0;k<4;k++){
     const mid=left+span*(k+.5)/4,w=span/4-.37;
     part(mid,1.91,.15,w,3.82,.24,0x49565c);
     for(let j=0;j<10;j++)part(mid,.24+j*.36,-.02,w-.16,.326,.14,j%3?0xb9bdba:0xb0b8b9);
     part(mid,3.93,-.05,w+.36,.33,.43,fascia);
    }
    windowStrip(left+.17,right-.17,4.46,.02,2.97);
    tier(u,plinth+.11,.72,15,.45,.93);
   }else{
    tier(u,plinth+.11,.72,8,.49,.94);
    part(u,6.55,11.2,span-.08,2.55,7.35,0xabaea5);
    part(u,6.91,7.48,3.65,2.06,.26,0x1d2c33);
    part(u,7.86,7.23,4.06,.21,.68,fascia);
    part(u,7.59,7.29,1.32,.27,.09,0x006d64);
    part(u,8.13,11.78,span,.49,10.85,fascia);
    tier(u,8.49,7.14,main?4:6,.48,.97);
    const boxY=main?9.82:10.97;
    windowStrip(left+.12,right-.12,boxY,main?11.55:13.36,main?2.50:2.45);
    part(u,boxY+1.19,14.22,span-.10,3.43,main?4.7:1.34,0x28393e);
    if(main){
     part(u,12.80,11.9,span-.03,.49,9.76,fascia);
     tier(u,13.14,7.76,3,.44,.95);
     windowStrip(left+.11,right-.11,14.20,11.35,2.53);
     part(u,15.0,14.10,span-.05,3.58,5.26,0x293942);
    }
   }
   // Open rear breezeway, cross-bracing, soffits and the projecting gallery.
   for(const h of [4.1,8.28,rearHeight]){
    part(u,h,19.43,span-.02,.33,11.34,fascia);
    if(h>5)fence(left+.15,right-.15,h+.18,24.95);
    lightBar(u,h-.31,23.64,span*.61,.18);
   }
   windowStrip(left+.22,right-.22,4.55,22.37,3.13);
   windowStrip(left+.22,right-.22,8.77,22.37,3.04);
   for(let j=0;j<4;j++){
    const col=left+(j+.5)*span/4;
    part(col,2.02,22.41,span/4-.22,3.75,.18,0x485659);
    for(let k=0;k<4;k++)part(col,2.43+k*.28,22.53,span/4-.30,.095,.24,0x98a6a7);
   }
   for(const side of [-1,1]){
    const anchor=u+side*(span*.5-.48);
    part(anchor,rearHeight*.5,24.42,.37,rearHeight,.42,rail);
    strut([anchor,4.26,24.46],[u,8.02,24.46],.18,steel);
    strut([u,8.4,24.46],[anchor,rearHeight,24.46],.17,steel);
   }
   // PTFE membrane with a high central crown and scalloped free edge.
   function canopy(a,b){
    const lateral=2*a-1,longitudinal=2*b-1;
    const radius=Math.hypot(lateral,longitudinal);
    const edge=Math.sin(a*Math.PI)*(1-b)**2;
    const peak=5.35*Math.max(0,1-radius*.89)**1.72;
    return at(left+a*span,roofHeight+1.37*b+peak-1.24*edge,-4.10+29.08*b+1.65*edge);
   }
   const sub=16,start=sails.v.length/3;
   for(let i=0;i<=sub;i++)for(let j=0;j<=sub;j++){
    const p=canopy(i/sub,j/sub);sails.v.push(p.x,p.y,p.z);sails.uv.push(i/sub,j/sub);
    if(i&&j){const k=start+i*(sub+1)+j;sails.ix.push(k-sub-2,k-1,k,k-sub-2,k,k-sub-1)}
   }
   const cap=canopy(.5,.5),apex=[u,cap.y,10.44];
   part(u,cap.y+.07,apex[2],1.06,.22,1.06,steel,'round');
   part(u,cap.y+1.21,apex[2],.106,2.36,.106,rail,'round');
   const hub=[u,roofHeight-.50,16.7];
   strut([u,0,17.7],hub,.61,steel);strut(hub,apex,.34,steel);
   for(let i=0;i<=sub;i++){
    if(i>0)beam(canopy((i-1)/sub,0),canopy(i/sub,0),.15,steel);
    if(i%4===0)for(let j=0;j<8;j++)beam(canopy(i/sub,j/8),canopy(i/sub,(j+1)/8),.045,rail);
   }
   for(const side of [0,1]){
    const tip=canopy(side,0),joint=canopy(side,.46);
    beam(at(...hub),tip,.26,steel);beam(at(...hub),canopy(side,.97),.24,steel);
    beam(at(...hub),joint,.19,steel);
    beam(tip,joint,.35,steel);beam(tip,cap,.063,rail);
    beam(joint,at(mix(left+.5,right-.5,side),rearHeight,18.9),.22,steel);
   }
   const barY=roofHeight-1.64;
   strut([left+.18,barY,-1.94],[right-.18,barY,-1.94],.15,steel);
   for(let i=0;i<10;i++){
    const fraction=(i+.5)/10,p=left+span*fraction;
    if(i===0||i===9||i===4)beam(at(p,barY,-1.94),canopy(fraction,.055),.086,steel);
    part(p,barY-.17,-1.98,.79,.45,.60,0x4c565d,'block',-.35);
    face(lenses,[at(p-.335,barY-.46,-2.12),at(p+.335,barY-.46,-2.12),
     at(p+.335,barY-.18,-2.34),at(p-.335,barY-.18,-2.34)]);
   }
  }
  // End faces enclose the floor plates. Access stairs rise through the
  // exposed rear galleries, outside the sightline from the public seating.
  for(const side of [-1,1]){
   const end=side*(half-.14);
   part(end,rearHeight/2,17.89,.32,rearHeight,8.74,concrete);
   const outer=side*(half+.055);
   for(let j=0;j<3;j++){
    const h=.12+j*plinth/3,top=h+plinth/3-.17;
    face(apron,[at(outer,h,.30),at(outer,h,13.52),at(outer,top,13.52),at(outer,top,.30)],1.5);
   }
   for(let j=0;j<3;j++){
    const h=.45+4.13*j;
    face(panels,[at(outer,h,14.1),at(outer,h,21.94),at(outer,h+3.04,21.94),at(outer,h+3.04,14.1)],.81);
    part(outer,h+3.28,18.08,.56,.19,8.55,fascia);
   }
   for(let level=0;level<3;level++){
    const bottom=level*4.12,base=side*(half-1.3);
    for(let j=0;j<18;j++){
     const pos=level%2?17-j:j;
     part(base-side*pos*.34,bottom+.23*j,23.47,.37,.19,2.10,concrete);
    }
    const first=base-side*(level%2?17:0)*.34,last=base-side*(level%2?0:17)*.34;
    strut([first,bottom+.96,24.49],[last,bottom+4.94,24.49],.074,steel);
   }
  }
  surface(panels.v,panels.ix,glazing,panels.uv);
  surface(lenses.v,lenses.ix,lamp,lenses.uv);
  surface(sails.v,sails.ix,membrane,sails.uv).castShadow=true;
  return (side,h,v)=>at(side*half,h,v);
 }
 // Adjacent tangent sections share a tapered concourse. The narrower end
 // follows the seating rake, the wide end carries the hospitality windows.
 function connect(a,b){
  const left=(h,v)=>a(1,h,v),right=(h,v)=>b(-1,h,v);
  const wall=(batch,v,h,top)=>face(batch,[left(h,v),right(h,v),right(top,v),left(top,v)],Math.max(.5,left(h,v).distanceTo(right(h,v))/12));
  const slab=(batch,v,end,h,top)=>face(batch,[left(h,v),right(h,v),right(top,end),left(top,end)]);
  function stairFlight(v0,v1,h0,h1,rows){
   const point=(t,h,v)=>left(h,v).lerp(right(h,v),t);
   for(let j=0;j<rows;j++){
    const v=mix(v0,v1,j/rows),next=mix(v0,v1,(j+1)/rows);
    const level=mix(h0,h1,j/rows),step=mix(h0,h1,(j+1)/rows);
    wall(links,v,level,step);
    slab(links,v,next,step,step);
    const start=left(step,v),end=right(step,v),w=start.distanceTo(end);
    const yaw=Math.atan2(start.z-end.z,end.x-start.x);
    if(j%2===0&&w>4.2)for(let i=1.1;i<w-1;i+=.72){
     if(Math.abs(i-w/2)<.84)continue;
     const p=point(i/w,step+.06,next);
     put('grandstandSeat',0xe7e1cb,p.x,p.y,p.z,1,1,1,yaw);
     if(random()<.84)put('seated',0xffffff,p.x,p.y-.11,p.z,.9,.9,.9,yaw+Math.PI);
    }
    if(j%4===0)beam(point(.5,step,v),point(.5,step+1.05,v),.066,rail);
   }
   beam(point(.5,h0+1.20,v0),point(.5,h1+1.05,v1),.078,rail);
   for(const height of [.32,.68,.99])beam(left(h0+height,v0),right(h0+height,v0),.047,rail);
  }
  slab(links,-3.71,.25,.06,.06);
  wall(apron,.25,-.75,2.32);
  stairFlight(.25,7.48,2.32,5.83,16);
  wall(wings,7.49,5.83,7.92);
  stairFlight(6.36,14.00,8.36,11.08,14);
  wall(apron,6.35,7.92,8.36);
  wall(wings,14.00,11.08,13.62);
  wall(apron,14.00,13.62,13.85);
  slab(links,14.00,24.88,13.85,13.85);
  wall(apron,24.88,-.80,3.96);
  wall(wings,24.88,3.96,13.85);
  for(const h of [4.10,8.28,12.06,13.90])beam(left(h,24.88),right(h,24.88),.24,steel,'block');
  for(const edge of [left,right]){
   beam(edge(.10,24.88),edge(17.77,24.88),.23,rail);
   beam(edge(6.19,7.47),edge(7.98,7.47),.20,rail);
   beam(edge(11.03,14.06),edge(13.72,14.06),.18,rail);
  }
  slab(jointSails,-4.1,24.98,16.4,17.77);
  beam(left(16.4,-4.1),right(16.4,-4.1),.19,steel);
 }
 stand('Main Grandstand',27.9,43,1.528,12,27.5,'main');
 // Chord lengths keep the terraces tangent to the outer barrier at each
 // hairpin. Reserve the full overhang and rear stairs in the clearance test.
 function bowl(name,cx,cz,radius,start,count,angle){
  const width=2*(radius-4.3)*Math.tan(angle/2)-1.2;
  let last;
  for(let j=0;j<count;j++){
   const yaw=start+j*angle;
   const next=stand(name,cx+radius*Math.sin(yaw),cz+radius*Math.cos(yaw),yaw,2,width*.5,'bowl');
   if(last)connect(last,next);
   last=next;
  }
 }
 bowl('North Grandstand',891,267,118,.02,8,.414);
 const westStraight=stand('West Grandstand',-44,-351,-3.43,5,24,'bowl');
 const westApex=stand('West Grandstand',-150,-326,-2.33,3,23.2,'bowl');
 connect(westStraight,westApex);
 bowl('South Grandstand',-747,359,132,-1.57,5,.525);
 const p=road(turns[7]+277,-35);
 stand('Marina Grandstand',p.x,p.z,p.yaw-Math.PI/2,7,26,'marina');
 surface(apron.v,apron.ix,precast,apron.uv);
 surface(links.v,links.ix,material(0xbebeb5,{side:T.DoubleSide}),links.uv);
 surface(wings.v,wings.ix,glazing,wings.uv);
 surface(jointSails.v,jointSails.ix,membrane,jointSails.uv).castShadow=true;
 return sites;
}
