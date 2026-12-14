// Service routes for the two game circuits. Positions are chosen for these
// meshes, not a survey of real marshal posts. Fluorescent orange denotes
// a removal point as in the FIA event notes (Barcelona 2025, art. 21).
function recoveryBarrierOffset(d,side){
 if(isShanghai)return side*shanghaiEdge(d,side);
 if(isMonaco)return side*(trackHalfWidth(d)+.52);
 let depth=0;
 for(const [i,width,span] of [[0,16,110],[4,35,150],[5,44,140],[8,39,160],[11,15,95]]){
  if(side===cornerData[i].dir)continue;
  const delta=mod(d-turns[i]+L/2,L)-L/2,q=clamp(1-Math.abs(delta)/span,0,1);
  depth=Math.max(depth,width*q*q*(3-2*q));
 }
 return side*(trackHalfWidth(d)+(side>0?5.95:7.95)+depth)
}
let servicePlan;
function recoveryGates(){
 if(servicePlan)return servicePlan;
 const gates=[];
 // Do not cut the tunnel walls, pit merge, protruding grandstands or
 // either side of the hairpin island. Stations line up with fence panels.
 const stations=isShanghai?[
  [1,[306,384,504,624,744,888,1008,1152,1284,1428,1548,1704,1848,1992,2136,2280,2412,2568,2712,2868,3012,3072,3288,3384,3528,3684,3828,3984,4128,4284,4440,4596,4668,5004,5064,5220,5340]],
  [-1,[540,696,840,984,1116,1272,1416,1500,1680,1812,1956,2112,2256,2412,2580,2724,2880,3024,3168,3336,3480,3624,3768,3912,4068,4212,4356,4512,4656,4968]]
 ]:isMonaco?[
  [-1,[282,404,461,625,733,812,971,1070,1155,1296,1436,1906,2010,2188,2245,2552,2672,2892,3056,3299]],
  [ 1,[67,138,313,419,566,685,792,932,1036,1131,1357,1457,1881,2016,2170,2260,2352,2499,2684,2780,2901,2993,3171,3297]]
 ]:[
  [-1,[480,672,870,1068,1248,1530,1716,1920,2124,2328,2484,2748,2940,3144,3348,3504,3804,3960,4128,4254,4506,4674,4800,4980]],
  [ 1,[66,216,330,900,1110,1272,1488,1674,1878,2082,2286,2472,2718,2892,3096,3300,3498,3780,3912,4080,4278,4380,4620,4788,4950,5166]]
 ];
 const make=(a,b,side,properties)=>{
  const len=Math.hypot(b.x-a.x,b.z-a.z),tx=(b.x-a.x)/len,tz=(b.z-a.z)/len;
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2,z=(a.z+b.z)/2;
  const nx=side*tz,nz=-side*tx;
  const at=(u,v,h=0)=>vec(x+tx*u+nx*v,y+(b.y-a.y)*u/len+h,z+tz*u+nz*v);
  gates.push({...properties,id:gates.length,a,b,x,y,z,side,at,len,tx,tz,nx,nz,yaw:Math.atan2(tx,tz)});
 };
 const half=isMonaco?4:6;
 for(const [side,list] of stations)for(const d of list){
  const at=k=>road(k,recoveryBarrierOffset(k,side));
  make(at(d-half),at(d+half),side,{d,half});
 }
 // The emergency lanes end in actual openings cut into the outer wall.
 // Use the same vertices as monaco-runoff so the crash pads terminate at
 // the jambs. The T10 gate is offset from the island and its beacon.
 if(isMonaco)for(const [turn,i,u] of [[1,4,.48],[5,4,.49],[10,3,.69],[15,5,.5]]){
  const {rim,side}=monacoEscapes.find(r=>r.turn===turn);
  const point=([x,z,y])=>vec(x,y,z),a=point(rim[i-2]),b=point(rim[i-1]);
  const half=(turn===10?4:3.6)/a.distanceTo(b);
  make(a.clone().lerp(b,u-half),a.clone().lerp(b,u+half),side,{turn,i});
 }
 return servicePlan=gates;
}
function recoveryGate(d,side){
 return recoveryGates().some(g=>!g.turn&&g.side===side&&Math.abs(d-g.d)<g.half)
}
function recoveryRim(turn,i,a,b){
 const gate=recoveryGates().find(g=>g.turn===turn&&g.i===i);
 return gate?[[a,gate.a],[gate.b,b]]:[[a,b]]
}
function recoveryTerrace(a,b){
 return recoveryGates().some(g=>{
  const dx=b.x-a.x,dz=b.z-a.z;
  const u=clamp(((g.x-a.x)*dx+(g.z-a.z)*dz)/(dx*dx+dz*dz),0,1);
  return Math.hypot(g.x-a.x-dx*u,g.z-a.z-dz*u)<g.len*.5+1.55;
 })
}

// The only state is the lane choice already saved in c.runoff. Rebuild
// deterministic arc length samples on demand after loading a saved race.
const recoveryPlans=new WeakMap();
function recoveryPlan(c){
 const r=c.runoff;
 if(!r||r.pit)return null;
 if(recoveryPlans.has(r))return recoveryPlans.get(r);
 const gates=recoveryGates(),station=r.d+r.v*r.seconds/7.2,side=Math.sign(r.edge)||1;
 const stop=r.path?disabledCar(r.path,1):road(station,r.edge);
 const path=[],nodes=[];
 let gate,dir=1;
 const add=p=>nodes.push(vec(p.x,p.y,p.z));
 add(stop);
 if(r.path){
  gate=gates.find(g=>g.turn===r.path.turn);
  if(!gate)return null;
  // Stay between the split island and the rock wall, then turn out.
  // At Piscine approach on the inside of the yellow bollards.
  const via=r.path.turn===10?[[412.6,-134.28],[408.6,-133.88],[406,-134.1]]:
            r.path.turn===15?[[199.24,228.5],[197.76,233.52],[196.55,236.81]]:[];
  for(const [x,z] of via){
   const surface=typeof monacoPadSamples==='undefined'?null:monacoPadSamples.get(r.path.turn);
   const y=surface?.(x,z,-.034)?.y??mix(stop.y,gate.y,Math.hypot(x-stop.x,z-stop.z)/Math.hypot(gate.x-stop.x,gate.z-stop.z));
   add({x,y,z})
  }
 }else{
  let best=Infinity;
  for(const g of gates){
   if(g.turn||g.side!==side)continue;
   const delta=mod(g.d-station+L*.5,L)-L*.5;
   // Leave room for the handler to line up and reverse through the gap.
   if(Math.abs(delta)<(isMonaco?10:14)||Math.abs(delta)>=best)continue;
   gate=g;dir=Math.sign(delta);best=Math.abs(delta);
  }
  const turnIn=isMonaco?3.5:8.25,run=best-turnIn;
  function verge(d){
   const k=station+d*dir;
   const edge=side*(trackHalfWidth(k)+(isMonaco?-1.42:2.68));
   return road(k,mix(r.edge,edge,tunnelSmooth(0,Math.min(run,13),d)))
  }
  for(let d=1.36;d<run-.6;d+=1.36)add(verge(d));
  add(verge(run));
  // A fillet carries the truck through the gate normal to the barrier.
  const p=nodes.at(-1),q=verge(best),end=gate.at(0,0);
  for(const t of [.2,.4,.6,.8]){
   const b=vec(q.x,q.y,q.z);
   add(p.clone().lerp(b,t).lerp(b.lerp(end,t),t))
  }
 }
 add(gate.at(0,0));
 const idx=nodes.length-1;
 for(const v of [1.7,3.7,6,8,10,12])add(gate.at(0,v));
 const curve=new T.CatmullRomCurve3(nodes),points=curve.getPoints((nodes.length-1)*4);
 let length=0,distance;
 for(let i=0;i<points.length;i++){
  if(i)length+=points[i].distanceTo(points[i-1]);
  if(i===idx*4)distance=length;
  if(!path.length||length-path.at(-1).d>.001)path.push({p:points[i],d:length})
 }
 const travel=distance+3.55;
 const arrival=3+8+travel/8.1,rigged=arrival+3,depart=rigged+5,end=depart+8+travel/6.35;
 const plan={gate,distance,arrival,rigged,depart,end,dir,path,stop,travel,station};
 recoveryPlans.set(r,plan);return plan
}
function recoveryDuration(c){
 return c.runoff?.pit?6:recoveryPlan(c)?.end??39
}
function recoveryWalk(c,offset){
 const plan=recoveryPlan(c);
 if(!plan)return null;
 const {path}=plan;
 function sample(d){
  // Marshals walking behind the disabled car still follow its approach
  // lane, including the switchback and the angle into an escape road.
  if(d<0){
   const r=c.runoff,k=plan.station+d*plan.dir;
   const offset=Math.sign(r.edge)*(trackHalfWidth(k)+(isMonaco?-1.42:2.68));
   const p=r.path?disabledCar(r.path,1+d/r.path.len):road(k,mix(r.edge,offset,tunnelSmooth(0,8,-d)));
   return vec(p.x,p.y,p.z)
  }
  let i=0,j=path.length-1;
  while(j-i>1){const m=(i+j)>>1;if(path[m].d<d)i=m;else j=m}
  const a=path[i],b=path[j];
  return a.p.clone().lerp(b.p,(d-a.d)/(b.d-a.d))
 }
 const p=sample(offset),v=sample(offset+.59).sub(sample(offset-.59));
 return {x:p.x,y:p.y,z:p.z,yaw:Math.atan2(v.x,v.z),pitch:-Math.atan2(v.y,Math.hypot(v.x,v.z))}
}
function recoveryMotion(c){
 const age=recoveryAge(c);
 if(!Number.isFinite(age)||age<3)return null;
 const plan=recoveryPlan(c);
 if(!plan||age>=plan.end)return null;
 const {arrival,rigged,depart,end,gate,distance,travel,stop,dir}=plan;
 // Linear cruise with gentle acceleration / braking over the last metres.
 const cruise=(t,duration)=>{
  const a=Math.min(.34,3/duration),u=clamp(t/duration,0,1);
  const s=u<a?u*u/(2*a):u>1-a?1-a-(1-u)**2/(2*a):u-a*.5;
  return travel*s/(1-a);
 };
 const outbound=cruise(age-depart,end-depart);
 const course=outbound+cruise(arrival-age,arrival-3);
 const car=recoveryWalk(c,outbound),target=recoveryWalk(c,course);
 // A fixed-length boom follows the chord through a bend, not a tangent
 // pointing through the Armco. Keep a full wheelbase clear of the load.
 let reach=4.55,p;
 for(let k=0;k<4;k++){
  p=recoveryWalk(c,course+reach);
  const error=4.55-Math.hypot(p.x-target.x,p.z-target.z);
  if(Math.abs(error)<.003)break;
  reach+=error
 }
 const yaw=Math.atan2(target.x-p.x,target.z-p.z),courseYaw=car.yaw+(dir<0?Math.PI:0);
 const change=courseYaw-stop.yaw,turn=Math.atan2(Math.sin(change),Math.cos(change));
 const carYaw=stop.yaw+turn*tunnelSmooth(0,2.6,outbound);
 return {x:p.x,y:p.y,z:p.z,yaw,carYaw,carX:car.x-stop.x,carY:car.y-stop.y,carZ:car.z-stop.z,
  lift:tunnelSmooth(rigged,depart-1,age),rig:tunnelSmooth(arrival,rigged,age),
  reach:Math.hypot(p.x-target.x,p.z-target.z),height:target.y-p.y,travel:course,
  gate,distance,arrival,rigged,depart,end}
}

// Movable paired panels share one instanced draw call. Side screens
// contain the service yard; there is no invisible drive through a wall.
let animateRecoveryDoors;
function updateRecoveryGates(cars){animateRecoveryDoors?.(cars)}
function buildRecoveryAccess({T,scene,put,beam,landmarks,protectedPaths,groundMesh}){
 const gates=recoveryGates(),orange=0xff6c11,ivory=0xf5f0de,steel=0x414953;
 const bayDepth=11.45,position=groundMesh?.geometry.attributes.position;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=192;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#39434b';ctx.fillRect(0,0,512,192);
 ctx.fillStyle='#fa7514';ctx.fillRect(0,6,512,180);
 ctx.fillStyle='#24323a';ctx.fillRect(0,29,512,133);
 ctx.fillStyle='#ff8121';
 for(let i=-1;i<7;i++){
  ctx.beginPath();ctx.moveTo(i*95+60,33);ctx.lineTo(i*95+97,33);
  ctx.lineTo(i*95+37,158);ctx.lineTo(i*95,158);ctx.closePath();ctx.fill()
 }
 ctx.fillStyle='#26323c';ctx.fillRect(72,54,368,86);
 ctx.fillStyle='#fff8e8';ctx.font='bold 61px Arial';ctx.textAlign='center';
 ctx.fillText('RECOVERY',256,119,335);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const doors=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({map:tex,roughness:.73}),gates.length*2);
 const dummy=new T.Object3D(),last=new Float32Array(gates.length).fill(-1);
 doors.name='Service gates';doors.receiveShadow=true;doors.instanceMatrix.setUsage(T.DynamicDrawUsage);
 scene.add(doors);
 for(const g of gates){
  const {at,yaw,side,len}=g,half=len*.5,mid=at(0,bayDepth/2);
  if(landmarks)landmarks.push({x:mid.x,z:mid.z,w:bayDepth+.36,d:len+.75,yaw});
  if(protectedPaths)for(const v of [1,5,9.2]){
   const p=at(0,v);protectedPaths.push({x:p.x,z:p.z,radius:half+.45})
  }
  // Cut the same sliver in the coarse hillside where the gate opens.
  if(position)for(let i=0;i<position.count;i++){
   const dx=position.getX(i)-g.x,dz=position.getZ(i)-g.z;
   if(Math.abs(dx)>22||Math.abs(dz)>22)continue;
   const u=dx*g.tx+dz*g.tz,v=dx*g.nx+dz*g.nz;
   if(v<-.22||v>bayDepth+2.1||Math.abs(u)>half+2.1)continue;
   position.setY(i,Math.min(position.getY(i),at(u,v).y-.44))
  }
  const box=(color,u,v,h,w,t,l)=>{
   const p=at(u,v,h);put('block',color,p.x,p.y,p.z,w,t,l,yaw)
  };
  // Infill beneath the ramp also supports the harbour-side service bays.
  const tiles=Math.ceil(len/1.2),size=len/tiles;
  for(let i=0;i<tiles;i++){
   const u=-half+(i+.5)*size;
   box(0x85857e,u,bayDepth*.5,-1.54,bayDepth,3.13,size+.035);
   box(0x586064,u,bayDepth*.5,.027,bayDepth,.08,size+.012)
  }
  for(const s of [-1,1]){
   const u=s*half;
   box(steel,u,.23,1.72,.21,3.44,.22);
   box(orange,u,-.015,.74,.46,1.4,.41);
   box(orange,u,.18,3.37,.30,.52,.38);
   for(const y of [.39,.93])box(ivory,u,-.024,y,.49,.18,.43);
   box(0x9b9d98,u,bayDepth*.5,.62,bayDepth,1.23,.22);
   box(steel,u,bayDepth*.5,1.23,bayDepth,.105,.29);
   box(ivory,s*(half-.66),bayDepth*.5,.083,bayDepth-.22,.024,.12);
   for(const v of [3.6,7.2,11.38])box(steel,u,v,2,.09,2.05,.09);
   for(const h of [1.62,2.19,2.98])beam(at(u,.25,h),at(u,11.38,h),.065,steel,'block');
  }
  beam(at(-half,bayDepth,.7),at(half,bayDepth,.7),.22,steel,'block');
  beam(at(-half,bayDepth,1.1),at(half,bayDepth,1.1),.11,ivory,'block');
 }
 if(position){position.needsUpdate=true;groundMesh.geometry.computeVertexNormals()}
 const values=new Float32Array(gates.length);
 animateRecoveryDoors=cars=>{
  values.fill(0);
  for(const c of cars){
   if(!c.out||!c.runoff||c.runoff.pit)continue;
   const age=recoveryAge(c),plan=recoveryPlan(c);
   if(!plan||age<0||age>plan.end+2.6)continue;
   const fraction=tunnelSmooth(.15,2.7,age)*(1-tunnelSmooth(plan.end,plan.end+2.6,age));
   values[plan.gate.id]=Math.max(values[plan.gate.id],fraction)
  }
  for(const clip of s.clips||[])for(const {broken} of clip.damage||[]){
   if(!broken?.pickup)continue;
   const t=s.elapsed-broken.at;
   if(t<0||t>broken.clearAt+1.5)continue;
   const g=recoveryPlan(broken.pickup).gate;
   const open=tunnelSmooth(1.5,3,t)*(1-tunnelSmooth(broken.clearAt,broken.clearAt+1.5,t));
   values[g.id]=Math.max(values[g.id],open)
  }
  let dirty=false;
  for(const g of gates){
   const t=values[g.id];if(last[g.id]===t)continue;
   for(const s of [-1,1]){
    // Retract both leaves into the reinforced jambs.
    const width=g.len*.5*(1-.995*t);
    const u=s*(g.len-width)*.5,h=isMonaco?1.01:1.24;
    dummy.position.copy(g.at(u,.13,h*.5+.062));
    dummy.rotation.set(0,g.yaw-Math.PI/2,Math.atan2(g.b.y-g.a.y,g.len),'YXZ');
    dummy.scale.set(width,h,.23);dummy.updateMatrix();
    doors.setMatrixAt(g.id*2+(s===1?1:0),dummy.matrix)
   }
   dirty=true;last[g.id]=t
  }
  if(dirty)doors.instanceMatrix.needsUpdate=true
 };
 animateRecoveryDoors([])
}
