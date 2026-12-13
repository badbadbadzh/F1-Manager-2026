// Port Hercule. The coastline follows both edges of each finger pier.
// Keep the retaining walls, but cover the space between them with a single
// deck and continue the pedestrian route back to the swimming pool.
function buildMonacoQuays({T,material,local,put,beam,quad,blocked,ground,landmarks,white,wall,vermilion,fleet}){
 const steel=0x7f8d99,ivory=0xe8e5d8,navy=0x253c51,rubber=0x292f36,red=0xbb2335;
 const both=[-1,1],shirts=[0xe2e2db,0xc72728,0x32608a,0xeb9f37,0x273c53,0x46a5ad];
 function frame(x,z,yaw){
  const at=(u,h,v)=>local(x,z,yaw,u,h,v);
  function part(color,u,h,v,w,t,l,shape='block',angle=0){
   const p=at(u,h,v);put(shape,color,p.x,h,p.z,w,t,l,yaw+angle)
  }
  return {at,part};
 }
 function rail(at,u,start,end,base){
  const n=Math.ceil((end-start)/2.5);
  for(let j=0;j<=n;j++){
   const v=start+(end-start)*j/n;
   beam(at(u,base,v),at(u,base+1.04,v),.065,steel,'block');
  }
  for(const h of [.52,1.04])beam(at(u,base+h,start),at(u,base+h,end),.072,ivory,'block')
 }
 // One repeating quay texture shared by the four piers and the access road.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#846f5c';ctx.fillRect(0,0,256,256);
 for(let row=0;row<16;row++){
  ctx.fillStyle=['#c2a688','#c7ae90','#ceb798','#cfb494','#c6a889'][row%5];
  ctx.fillRect(0,row*16,256,15);
  ctx.fillStyle='#927c68';ctx.fillRect((row*109)%256,row*16,1,15)
 }
 const deckMap=new T.CanvasTexture(canvas);
 deckMap.wrapS=deckMap.wrapT=T.RepeatWrapping;deckMap.colorSpace=T.SRGBColorSpace;deckMap.anisotropy=4;
 const timber=material(0xffffff,{map:deckMap,roughness:.86});
 const moorings=[];
 function pier(x,z,X,Z,width,top,roadway=false){
  const length=Math.hypot(X-x,Z-z),yaw=Math.atan2(X-x,Z-z);
  const {at,part}=frame(x,z,yaw),r=width*.5;
  // Test in short lengths. If a stand reaches the landward end, trim only
  // that end instead of losing the whole pier or cutting through the stand.
  const n=Math.ceil(length/5),step=length/n;
  for(let k=0;k<n;k++){
   const a=step*k,b=step*(k+1),v=(a+b)*.5,p=at(0,0,v);
   if(blocked(p.x,p.z,width+.35,step+.23,yaw))continue;
   moorings.push({x:p.x,z:p.z,w:width+.3,d:step,yaw});
   part(0x898884,0,(top-.56)*.5,v,width,top+.42,step+.03);
   part(0xded4c1,0,top-.075,v,width,.13,step);
   quad(timber,at(-r,top,a),at(r,top,a),at(r,top,b),at(-r,top,b),0,width/4,a/4,b/4);
   if(roadway){
    part(0x636468,0,top+.015,v,6.2,.025,step);
    part(ivory,0,top+.035,v,.12,.02,step*.48);
   }
   for(const s of both){
    if(roadway){
     part(ivory,s*3,top+.032,v,.1,.018,step);
     part(steel,s*3.46,top+.27,v,.13,.54,.13);
     part(0xdabe57,s*3.46,top+.57,v,.14,.08,.14);
     continue;
    }
    part(ivory,s*(r-.19),top+.022,v,.4,.06,step);
    part(0x414854,s*r,top-.4,v,.14,.26,step);
    part(rubber,s*(r+.05),top-.81,v,.19,1.54,.42);
    if(k%3===1){
     part(ivory,s*(r-.75),top+.56,v,.58,1.12,.44);
     part(navy,s*(r-.75),top+1.12,v,.64,.18,.5);
     part(0xe5974d,s*(r-.75),top+.85,v,.61,.085,.49);
    }
   }
   if(!roadway&&k===0)rail(at,0,.55,b-.42,top);
  }
 }
 pier(197.7,149.8,269,135.8,25.65,2.15,true);
 pier(205,78,216.7,138.2,9.9,2.07);
 pier(251.5,64.6,264,130.3,15.3,2.08);
 pier(231.4,214.5,219.4,155,9.6,2.07);
 pier(279.5,210,267.1,146.2,15.3,2.08);
 // At Piscine the escape road pushes the quay edge out into the basin.
 // Preserve a continuous seawall on its water side, outside the runoff.
 const seaEdge=[[204.6,159],[210,185],[214.3,206],[215.4,228],[219,257],[225,277],[232,289],[241,301],[253,312],[267,321]];
 for(let i=1;i<seaEdge.length;i++){
  const [x,z]=seaEdge[i-1],[X,Z]=seaEdge[i];
  const yaw=Math.atan2(X-x,Z-z),len=Math.hypot(X-x,Z-z),{at,part}=frame(x,z,yaw);
  const count=Math.ceil(len/5);
  for(let j=0;j<count;j++){
   const a=len*j/count,b=len*(j+1)/count,v=(a+b)*.5;
   // Make the land side as deep as the race barrier allows.
   for(const w of [8.5,6.5,4.4,2.4]){
    const shift=2.25-w*.5,p=at(shift,0,v);
    if(blocked(p.x,p.z,w+.3,b-a+.72,yaw))continue;
    const h=2.065+.019*(i%2);
    part(0x8f918e,shift,.8,v,w,2.4,b-a+.36);
    part(0xc6b9a6,shift,h-.09,v,w,.18,b-a+.25);
    part(ivory,2.01,h+.036,v,.48,.09,b-a+.1);
    part(navy,2.25,1.68,v,.14,.33,b-a+.08);
    part(rubber,2.29,1.08,v,.19,1.73,.54);
    if(j%2===0){
     part(rubber,1.34,h+.24,v,.33,.5,.33,'round');
     part(0xefbe4a,1.34,h+.5,v,.49,.12,.49,'round');
    }
    moorings.push({x:p.x,z:p.z,w:w+.22,d:b-a+.42,yaw});
    break;
   }
  }
 }
 landmarks.push(...moorings);
 // Short cabin launches fit the inner berths. Leave the centre of the
 // channel open, and keep clear of the existing large yacht envelopes.
 function launch(x,z,yaw,id){
  const {at,part}=frame(x,z,yaw),w=3.15,len=10.6;
  if(blocked(x,z,w+.95,len+1.1,yaw))return;
  for(const u of [-1.8,0,1.8])for(const v of [-5.65,-3,0,3,5.65]){
   const p=at(u,0,v);
   if(ground(p.x,p.z)>-.44)return;
   for(const f of fleet){
    const dx=p.x-f.x,dz=p.z-f.z;
    if(Math.abs(dx*f.dx+dz*f.dz)<f.len*.54+1&&Math.abs(dx*f.dz-dz*f.dx)<f.r+1)return;
   }
  }
  landmarks.push({x,z,w:w+.55,d:len+.55,yaw});
  const tone=[navy,ivory,0x526f80,0x99a4a5,ivory][id%5];
  part(tone,0,.13,0,w,1.24,len,'hull');
  part(ivory,0,.77,0,w*.98,.19,len*.94,'cabin');
  part(0xbf9463,0,.87,-2.46,w*.88,.09,len*.39,'cabin');
  part(ivory,0,1.17,.4,2.52,.62,4.4,'cabin');
  part(0x264050,0,1.84,.22,2.4,.79,3.97,'cabin');
  part(id%3===0?red:ivory,0,2.27,.18,2.62,.18,4.28,'cabin');
  part(ivory,0,1.13,-3.67,2.32,.54,.6);
  for(const s of both){
   part(steel,s*1.14,1.87,-.38,.095,.84,.11);
   part(rubber,s*1.53,.57,-1.98,.24,.82,.24,'round');
   beam(at(s*1.31,1.31,-3.86),at(s*1.31,1.31,1.35),.058,ivory,'block');
   for(const v of [-3.86,1.35])part(steel,s*1.31,1.09,v,.055,.5,.06)
  }
  part(steel,0,3.04,-.95,.08,1.54,.08);
  part(ivory,0,3.13,-.95,.54,.28,.54,'round');
  if(id%3===1)part(shirts[id%6],-.38,.923,-2.61,.94,.98,.94,'standing',.7);
 }
 for(let j=0;j<9;j++){
  launch(217.7+j*1.04,83+j*5.58,1.38,j);
  launch(242.4-j*1.15,208-j*5.48,1.37,j+2);
  launch(267.3+j*1.18,69+j*6.2,1.38,j+3);
  launch(293.6-j*1.12,203-j*5.91,1.38,j+1);
 }
 // Stade Nautique Rainier III. The pool itself is already reserved by the
 // venue. Accessories sit on its deck, well inside the track-side edge.
 const {at,part}=frame(164,151,.21);
 for(const s of both){
  part(ivory,s*11.95,2.405,0,.46,.13,49.62);
  part(ivory,0,2.405,s*24.65,23.65,.13,.35);
  part(steel,s*12.29,2.357,0,.15,.055,49.62);
  rail(at,s*12.98,-23,23,2.335);
  for(let j=-4;j<4;j++)part(ivory,(j+.5)*2.56,2.695,s*25.1,.75,.085,.71);
  for(const side of both){
   // Paired chrome ladders at the ends of the long sides.
   for(const v of [21.74,22.35]){
    const a=at(11.34*side,2.42,v*s),b=at(11.34*side,3.07,v*s);
    const c=at(12.18*side,3.07,v*s),d=at(12.18*side,2.35,v*s);
    beam(a,b,.076,steel);beam(b,c,.076,steel);beam(c,d,.076,steel);
   }
   part(steel,side*12.56,3.77,s*19.4,.086,2.9,.086);
  }
  const rope=u=>at(u,4.84+.31*(u/12.56)**2,19.4*s);
  for(let k=0;k<32;k++){
   const u=25.12*(k/32-.5),a=rope(u),b=rope(u+.785),c=rope(u+.39);
   c.y-=.56;
   beam(a,b,.029,steel,'block');
   quad(k%2?white:vermilion,a,b,c,c)
  }
 }
 // Hospitality tents face the track. Each group has its own grounded
 // platform. Check the road, pit wall, stands and previous footprints.
 function canopy(u,v,id){
  const q=at(u,0,v),yaw=.21,w=6,d=6;
  if(blocked(q.x,q.z,w+.7,d+.7,yaw))return;
  const tent=frame(q.x,q.z,yaw),p=tent.at,box=tent.part;
  const levels=[];
  for(const x of [-3,0,3])for(const z of [-3,0,3]){
   const foot=p(x,0,z);levels.push(ground(foot.x,foot.z));
  }
  const lo=Math.min(...levels),hi=Math.max(...levels);
  if(lo<1.1||hi-lo>1.18)return;
  const base=Math.max(2.31,hi+.11),eave=base+2.86;
  landmarks.push({x:q.x,z:q.z,w:w+.16,d:d+.16,yaw});
  box(0x9c9893,0,(base+lo)*.5-.23,0,6,base-lo+.46,6);
  box(0xcdb89e,0,base+.045,0,6,.09,6);
  const corners=[[-3,-3],[3,-3],[3,3],[-3,3]];
  const apex=p(0,eave+1.86,0),trim=id%2?red:navy;
  for(let j=0;j<4;j++){
   const [x,z]=corners[j],[X,Z]=corners[(j+1)%4];
   const a=p(x,eave,z),b=p(X,eave,Z);
   quad(white,a,b,apex,apex);
   beam(p(x*.95,base,z*.95),p(x*.95,eave,z*.95),.097,steel,'block');
   beam(a,b,.21,trim,'block');
   beam(a,apex,.069,ivory,'block')
  }
  box(navy,-2.45,base+1.06,0,.61,1.94,5.53);
  box(trim,-1.37,base+.62,0,.88,1.09,4.88);
  box(ivory,-1.37,base+1.19,0,1.04,.1,5);
  box(steel,2.71,base+.64,0,.087,1.16,5.63);
  box(trim,2.71,base+1.18,0,.13,.17,5.63);
  for(let j=0;j<7;j++){
   const pos=j<5?2.12:.17;
   box(shirts[(id*3+j)%6],pos,base+.092,j<5?j-2:j===5?-1.46:1.16,.98,.94+.03*(j%3),.98,'standing',-1.46-.12*(id%3));
  }
 }
 for(const side of both)for(let row=0;row<2;row++)for(let col=0;col<3;col++)
  canopy(-6.95+col*7.35,side*(31.94+row*7.1),row*3+col);
}
