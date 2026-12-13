// Facades are batched by district. One ribbon spans each floor. The UVs count
// actual window bays, so the mullions, blinds and occupied rooms share a grid.
function circuitArchitecture({put,beam,local,material,surface,blocked,standSites,venueLamps,shore}){
 const groups=new Map(),sites=[];
 const facade=material(0xffffff,{roughness:.24,metalness:.33,side:T.DoubleSide,emissive:0xffffff,emissiveIntensity:0});
 const limestone=material(0xf0eadf,{roughness:.64,side:T.DoubleSide});
 const trim=material(0x97a2a7,{roughness:.45,metalness:.52,side:T.DoubleSide});
 const ribbon=material(0xe6dfcc,{emissive:0xffd7a3,emissiveIntensity:0,side:T.DoubleSide});
 const steel=material(0x33404c,{roughness:.55,side:T.DoubleSide});
 venueLamps.push(facade,ribbon);
 facade.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 pane;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\npane=uv;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 pane;')
   .replace('#include <color_fragment>',`#include <color_fragment>
   vec2 cell=floor(pane);
   float r=fract(sin(dot(cell,vec2(8.403,31.847)))*441.31);
   vec2 st=fract(pane);
   vec2 frameDist=min(st,1.-st);
   vec2 feather=min(fwidth(pane),vec2(.24));
   vec2 edge=smoothstep(vec2(.008),vec2(.023)+feather,frameDist);
   float opening=mix(edge.x*edge.y,.90,smoothstep(.13,.95,max(fwidth(pane.x),fwidth(pane.y))));
   float blind=smoothstep(.38+.64*r,.4+.64*r,st.y);
   float room=smoothstep(.03,.21,st.y)*(1.-smoothstep(.77,.98,st.y));
   vec3 glass=mix(vec3(.027,.075,.103),vec3(.099,.188,.25),.48*st.y+.46*r);
   glass=mix(glass,vec3(.21,.24,.25),blind*.46);
   diffuseColor.rgb=mix(vec3(.40,.44,.44),glass,opening);
   totalEmissiveRadiance*=opening*room*mix(vec3(.013,.023,.032),mix(vec3(.39,.235,.106),vec3(.165,.275,.34),step(.8,r)),smoothstep(.49,.66,r))*(1.-.85*blind);`);
 };
 function quad(mat,a,b,c,d,from=0,to=1,row=0){
  const key=mat.id+':'+Math.floor(a.x/360)+':'+Math.floor(a.z/360);
  if(!groups.has(key))groups.set(key,{mat,v:[],ix:[],uv:[]});
  const {v,ix,uv}=groups.get(key),k=v.length/3;
  for(const p of [a,b,c,d])v.push(p.x,p.y,p.z);
  ix.push(k,k+1,k+2,k,k+2,k+3);uv.push(from,row,to,row,to,row+1,from,row+1);
 }
 const dry=(x,z)=>{
  let water=false;
  for(let i=0,j=shore.length-1;i<shore.length;j=i++){
   const [ax,az]=shore[i],[bx,bz]=shore[j];
   if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)water=!water;
  }
  return !water;
 };
 // Reserve complete building footprints, including the eaves and the porte cochère.
 function reserve(x,z,w,d,yaw){
  const rect={x,z,width:w,depth:d,yaw};
  function touches(other){
   if(!other.width)return false;
   for(const angle of [yaw,other.yaw]){
    const side=Math.cos(angle),along=Math.sin(angle);
    const reach=(box,axis)=>{
     const a=axis-box.yaw;
     return .5*(Math.abs(Math.cos(a))*box.width+Math.abs(Math.sin(a))*box.depth);
    };
    const dx=x-other.x,dz=z-other.z;
    if(Math.abs(dx*side-dz*along)>reach(rect,angle)+reach(other,angle))return false;
    if(Math.abs(dx*along+dz*side)>reach(rect,angle+Math.PI/2)+reach(other,angle+Math.PI/2))return false;
   }
   return true;
  }
  if(blocked(x,z,w,d,yaw)||sites.some(touches)||standSites.some(touches))return false;
  for(const sign of [-1,1])for(const k of [-1,1]){
   const p=local(x,z,yaw,sign*w/2,0,k*d/2);if(!dry(p.x,p.z))return false;
  }
  sites.push(rect);return true;
 }
 function blockSite(x,z,w,levels,d,yaw,kind){
  const villa=kind==='villa',distant=kind==='city',school=kind==='academy';
  const rise=villa?3.45:distant?3.36:4.18,h=rise*levels;
  if(!reserve(x,z,w+(villa?2:6),d+(villa?3:8),yaw))return false;
  const frame=(u,y,v)=>local(x,z,yaw,u,y,v);
  const box=(a,b,c,sx,sy,sz,color,angle=0)=>{
   const p=frame(a,b,c);put('block',color,p.x,b,p.z,sx,sy,sz,yaw+angle)
  };
  const radius=school?Math.min(w,d)*.43:kind==='club'?d*.32:villa?1.1:distant?2.2:1.55;
  const outline=[];
  for(let turn=0;turn<4;turn++){
   const a=turn*Math.PI/2,steps=school?12:distant?2:5;
   for(let n=0;n<=steps;n++){
    const t=a+Math.PI*.5*n/steps;
    outline.push([Math.sign(Math.cos(a+.6))*(w*.5-radius)+radius*Math.cos(t),
     Math.sign(Math.sin(a+.6))*(d*.5-radius)+radius*Math.sin(t)]);
   }
  }
  const path=outline.concat([outline[0]]);
  const width=path.slice(1).reduce((acc,p,i)=>acc.concat(acc[i]+Math.hypot(p[0]-path[i][0],p[1]-path[i][1])),[0]);
  const panes=Math.round(width.at(-1)/(villa?1.68:distant?3.15:2.28));
  function band(mat,y0,r0,y1,r1,floor=0){
   const p=(i,y,overhang)=>frame(path[i][0]*(1+2*overhang/w),y,path[i][1]*(1+2*overhang/d));
   for(let i=1;i<path.length;i++){
    const tex=panes/width.at(-1);
    quad(mat,p(i-1,y0,r0),p(i,y0,r0),p(i,y1,r1),p(i-1,y1,r1),width[i-1]*tex,width[i]*tex,floor);
   }
  }
  band(steel,-.8,.05,.34,.05);
  for(let floor=0;floor<levels;floor++){
   const bottom=floor*rise,top=bottom+rise;
   const rake=school?floor*.43:0,lip=distant?.26:school?1.54:.82;
   band(facade,bottom+.27,rake,top-.16,rake+(school?.44:0),sites.length*23+floor);
   band(limestone,top-.16,rake+lip,top+.18,rake+lip);
   band(steel,top-.16,rake+lip,top-.16,rake);
   band(trim,top+.18,rake+lip,top+.18,rake);
   if(!distant||floor===levels-1)band(ribbon,top+.07,rake+lip+.012,top+.134,rake+lip+.012);
  }
  band(limestone,h+.18,.35,h+.58,.35);
  band(trim,h+.59,.36,h+.59,-Math.max(.36,radius*.48));
  for(let i=1;i<path.length;i++)quad(steel,frame(0,h+.37,0),frame(path[i-1][0],h+.37,path[i-1][1]),frame(path[i][0],h+.37,path[i][1]),frame(0,h+.37,0));
  box(-w*.14,h+1,-d*.12,w*.34,1.55,d*.38,0x919794);
  box(-w*.14,h+1.86,-d*.12,w*.35,.2,d*.4,0xd4d7d3);
  if(distant){
   for(const side of [-1,1])box(side*(w*.5+.32),h*.5,0,.68,h+.45,d*.23,0xbfb5a7);
   return true;
  }
  for(const sign of [-1,1]){
   for(let u=-w/2+radius;u<=w/2-radius+.05;u+=villa?2.7:4.2){
    const v=sign*(d*.50+.18);
    beam(frame(u,0,v),frame(u,h-.16,v+sign*(school?.9:0)),villa?.145:.26,0xb1c0c2);
    if(!villa)box(u,h*.5,v+sign*.24,.22,h-.3,.82,0xd4d3c9,-.32);
   }
   for(let i=0;i<3;i++)box(0,.07+i*.083,sign*(d*.5+1.57-.34*i),w*.42,.13,1.06,0xb3afa6);
  }
  const overhang=villa?1.2:3.4;
  box(0,3.17,d*.5+overhang*.48,w*.49,.17,overhang,0xe3e6e3);
  for(let side of [-1,1])beam(frame(side*w*.22,0,d*.5+overhang*.78),frame(side*w*.205,3.1,d*.5+overhang*.78),.16,0x747d83);
  for(let i=0;i<(villa?1:4);i++){
   const u=w*.27+(i-1)*1.61;
   box(u,h+.84,-1.4,1.32,.9,1.94,0xc7c6bd);
   for(let j=0;j<5;j++)box(u,h+1.30,-2.1+j*.34,1.13,.05,.116,0x455359);
  }
  if(school||villa){
   const length=w*.66,step=villa?1.25:1.8;
   for(let u=-length*.5;u<=length*.5;u+=step){
    const y=h+3.18+.36*Math.cos(u*.12);
    beam(frame(u,h+.45,d*.26),frame(u,y,d*.34),.108,0x98a3a2);
    beam(frame(u,y,d*.34),frame(u,y+.23,d*.02),.17,0xe2dbc9,'block');
    if(u+step<=length*.5){
     const end=h+3.18+.36*Math.cos((u+step)*.12);
     quad(limestone,frame(u,y,d*.34),frame(u+step,end,d*.34),frame(u+step,end+.23,d*.02),frame(u,y+.23,d*.02));
    }
   }
  }
  return true;
 }
 function districts(venue){
  for(const [u,v,w,n,d,rot,type] of [
    [610,420,74,3,35,.48,'academy'],[790,555,32,2,37,.6,'club'],[864,532,14,2,28,.63,'office'],
    [447,375,69,2,24,.32,'club'],[773,331,57,2,30,.4,'office'],[1130,520,95,2,29,.47,'academy'],
    [1166,544,63,2,31,.47,'club']
  ]){
   const p=venue(u,v);
   for(let j=0;j<25;j++){
    const a=j*Math.PI*.75,r=Math.floor((j+3)/4)*9;
    if(blockSite(p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,w,n,d,rot,type))break;
   }
  }
  for(let j=0;j<11;j++){
   const p=road(23+j*22,-76);
   blockSite(p.x,p.z,16,2,14.8,p.yaw+Math.PI*.5,'villa');
   const bus=road(23+j*22,-58);
   if(!reserve(bus.x,bus.z,4.3,18,bus.yaw))continue;
   const shell=(u,y,v,w,h,d,col)=>{
    const q=local(bus.x,bus.z,bus.yaw,u,y,v);put('block',col,q.x,y,q.z,w,h,d,bus.yaw);
   };
   shell(0,.8,0,2.4,.32,14.3,0x242830);
   shell(0,2.32,-1.6,2.63,2.89,11.68,0xe5e7e7);
   shell(0,1.86,5.98,2.48,2.38,2.8,0xc0c8cb);
   shell(0,2.43,6.33,2.51,1.07,2.24,0x26404d);
   shell(0,3.21,5.9,2.48,.33,2.76,0xededed);
   for(const sign of [-1,1]){
    shell(sign*1.321,2.52,-1.61,.024,.49,11.67,teams[garageOrder[j]][1]);
    for(const v of [-5.97,-4.79,2.22,6.17]){
     const q=local(bus.x,bus.z,bus.yaw,sign*1.14,.49,v);
     put('round',0x23262c,q.x,.49,q.z,1.04,.39,1.04,bus.yaw,0,Math.PI/2);
    }
   }
  }
  // Low, stepped resort blocks and the farther hotel district across the water.
  for(const [x,z,count,angle] of [[-1650,756,19,-.12],[-938,112,9,-1.29],[-490,-691,19,.07],[774,-505,9,.12],[235,810,11,.09],[1110,-305,7,-1.34]]){
   for(let j=0;j<count;j++){
    const a=angle+.04*Math.sin(j*2),p=local(x,z,angle,j*69,0,Math.cos(j*.72)*23);
    const levels=3+(j*17%8)+(j%7===1?4:0);
    blockSite(p.x,p.z,35+(j%4)*6,levels,23+(j%3)*5,a,'city');
   }
  }
 }
 function hotelRooms(facadePoint){
  for(let j=0;j<8;j++){
   const h=j*2.77,r=1-.003*j;
   for(let k=0;k<72;k++){
    const a=k*tau/72,b=(k+1)*tau/72;
    const panel=(mat,y0,y1,inner,outer)=>quad(mat,facadePoint(a,h+y0,inner),facadePoint(b,h+y0,inner),facadePoint(b,h+y1,outer),facadePoint(a,h+y1,outer),k,k+1,j);
    panel(facade,.3,2.77,r+.004,r+.004);
    panel(limestone,.20,.285,r+.017,r+.017);
    panel(steel,.2,.2,r+.017,r);
    panel(trim,.29,.29,r+.017,r);
    if(k%7!==0)panel(ribbon,.15,.19,r+.008,r+.008);
   }
  }
 }
 function yachtWindows(pt,w,h,y,fore,len){
  for(const side of [-1,1]){
   const pane=(depth,alt,z)=>pt(depth*side*w,y+alt*h,fore+z*len);
   quad(facade,pane(.487,.51,-.398),pane(.487,.51,.201),pane(.424,.94,.201),pane(.424,.94,-.398),0,6,Math.floor(len));
   quad(ribbon,pane(.509,.99,-.39),pane(.509,.99,.194),pane(.509,1.03,.194),pane(.509,1.03,-.39));
  }
 }
 function lightLine(a,b,thickness=.065){
  const lift=V(0,thickness,0);quad(ribbon,a,b,b.clone().add(lift),a.clone().add(lift))
 }
 function finish(){
  for(const {v,ix,uv,mat} of groups.values()){
   const m=surface(v,ix,mat,uv);m.castShadow=mat===limestone||mat===facade;
  }
  groups.clear();
 }
 return {sites,dry,districts,hotelRooms,yachtWindows,lightLine,finish};
}
