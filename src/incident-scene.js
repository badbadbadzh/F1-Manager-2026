// Animated scene elements are derived from the session clock. Rewinding a
// replay, resuming a save and using fast forward all sample the same paths.
function createIncidentScene({T,scene,models,people}){
 const damage=createCarDamage(T,models),spawn=createMarshalCrew(T,people);
 const crews=[],jobs=new Map(),chipMat=new T.MeshStandardMaterial({color:0x242630,metalness:.28,roughness:.5});
 const stamp=new T.PlaneGeometry(1,1),shadowMat=recoveryShadow(T);
 const carbon=new T.TetrahedronGeometry(1);
 const at=(p,u,v,h=0)=>V(p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),p.y+h,p.z-u*Math.sin(p.yaw)+v*Math.cos(p.yaw));
 const place=(p,h=0)=>V(p.x,p.y+h+elevation(p.x,p.z),p.z);
 function shadow(w,d){
  const m=new T.Mesh(stamp,shadowMat);m.scale.set(w,d,1);m.rotation.x=-Math.PI/2;m.renderOrder=1;scene.add(m);return m
 }
 function person(role,base,yaw,time,speed,crouch,carry=false){
  let m=crews.find(o=>o.role===role&&!o.group.visible);
  if(!m){
   const group=spawn(role);
   scene.add(group);m={role,group,shade:shadow(.82,.93)};crews.push(m)
  }
  const {group,shade}=m;
  group.position.copy(place(base,.082));group.rotation.y=yaw;group.visible=true;
  group.userData.carrying=carry;group.userData.animate(time,speed,crouch);
  shade.visible=true;shade.position.copy(group.position);shade.position.y-=.009;
  return group
 }
 function crewAtCar(c){
  const age=recoveryAge(c);
  if(!c.runoff||c.excluded||c.finish||age<2.55)return;
  const plan=recoveryPlan(c);if(!plan||age>=plan.end)return;
  const {distance,gate,arrival,depart,end,dir}=plan;
  // The yellow machine travels down the centre of the recovery corridor.
  // Staff keep to the inboard flank beside the load, clear of its wheels.
  for(let k=0;k<2;k++){
   const from=distance+1.85+k,goal=k?-1.35:.62;
   const start=2.55+k*.52,reach=start+(from-goal)/4.8;
   const leave=Math.max(reach+3.7,depart-.5)+k*.57;
   const back=leave+(from-goal)/4.9;
   if(age<start||age>back)continue;
   const f=clamp((age-start)/(reach-start),0,1),b=clamp((age-leave)/(back-leave),0,1);
   const offset=mix(from,goal,f)+b*(from-goal);
   const q=recoveryWalk(c,offset),sign=c.runoff.path?(k?-1:1):-gate.side*dir;
   const side=sign*1.57;
   const p=at(q,side,0);p.y=q.y;
   const walk=f<1||b>0,angle=q.yaw+(f<1?Math.PI:b>0?0:-sign*Math.PI*.5);
   const lowered=tunnelSmooth(reach+.15,reach+1.05,age)*(1-tunnelSmooth(leave-1.33,leave-.35,age));
   person(k?'fire':'rescue',p,angle,age+k*.36,walk?4.8:0,lowered)
  }
 }
 function makeJob(id,part){
  const count=part.kind==='axle'?4:1,pieces=[];
  for(let i=0;i<count+9;i++){
   const chip=i>=count;
   const m=chip?new T.Mesh(carbon,chipMat):damage.fragment(id,part.kind,part.side,i);
   if(!m)continue;
   if(chip){
    const scale=.024+.047*(Math.sin(i*67)*.5+.5);
    m.scale.set(scale,.012,scale*(.66+.76*Math.abs(Math.sin(i*29))));
    m.userData.origin=V(part.side*.63,.28,part.kind==='axle'?1.46:2.25);
    m.userData.halfSize=m.scale.clone()
   }
   const dim=m.userData.halfSize;
   const shade=chip?null:shadow(dim.x*2.32,dim.z*2.26);
   m.rotation.order='YXZ';
   scene.add(m);
   pieces.push({m,i,shade,chip,dim})
  }
  return pieces;
 }
 // First contact follows gravity, then two diminishing bounces and a
 // sliding phase. The height is always relative to the road under the part.
 function bounce(t,h,speed){
  let ground=0;
  for(let i=0;i<4;i++){
   const duration=(speed+Math.sqrt(speed*speed+19.62*h))/9.81;
   if(t<=duration)return {height:h+speed*t-4.905*t*t,hit:ground};
   t-=duration;h=0;speed=(9.81*duration-speed)*.39;ground++
  }
  return {height:0,hit:ground}
 }
 let subject=null;
 function scatter(id,part,age){
  if(!part.pickup||age<0||age>part.clearAt)return;
  let pieces=jobs.get(part);
  if(!pieces){pieces=makeJob(id,part);jobs.set(part,pieces)}
  pieces.active=true;
  const job=part.pickup,plan=recoveryPlan(job),arrive=part.arrival,leave=arrive+2.91;
  const pathStart=plan.distance+1.15;
  const offset=age<arrive?mix(pathStart,.50,clamp((age-3.1)/(arrive-3.1),0,1)):mix(.50,pathStart,clamp((age-leave)/(part.clearAt-leave),0,1));
  const q=recoveryWalk(job,offset),yaw=q.yaw+Math.PI*(1-tunnelSmooth(leave-.58,leave,age));
  const carrying=age>=arrive+1.28;
  const crouch=tunnelSmooth(arrive+.12,arrive+.95,age)*(1-tunnelSmooth(arrive+1.58,arrive+2.33,age));
  const worker=age>3.1?person('debris',q,yaw,age,age<arrive?4.35:age>leave?3.4:0,crouch,carrying):null;
  const grip=worker&&carrying?worker.localToWorld(worker.userData.grip.clone()):null;
  const s0=part.d,target=job.runoff.d,edge=job.runoff.edge;
  for(const {m,i,shade,chip,dim} of pieces){
   const origin=m.userData.origin,sign=part.side;
   const jitter=chip?1.15:.13;
   const init=at(part.origin,origin.x,origin.z,.071+origin.y);
   const fly=.90+.24*Math.sin(i*3.89)+.003*part.speed;
   const ratio=clamp(age/fly,0,1),run=1-(1-ratio)**2;
   const d=mix(s0+origin.z,target+Math.sin(i*2.31)*jitter,run);
   const lane=mix(part.lane+origin.x,edge+Math.cos(i*4.817)*jitter*.58,run);
   const roadPoint=road(d,lane),snap=tunnelSmooth(0,.11,age);
   const near=road(d+.43,lane),slope=-Math.atan2(near.y-roadPoint.y,.43);
   const jump=bounce(age,Math.max(.012,origin.y-dim.y),chip?2.42+.91*Math.sin(i*6.14):1.55+i*.28);
   const twist=1-(1-clamp(age/1.16,0,1))**2;
   m.rotation.set(slope+Math.PI*2*twist,part.origin.yaw+sign*run*(1.15+i*1.55),sign*twist*Math.PI*(chip?3:2),'YXZ');
   const basis=new T.Matrix4().makeRotationFromEuler(m.rotation).elements;
   const h=Math.abs(basis[1])*dim.x+Math.abs(basis[5])*dim.y+Math.abs(basis[9])*dim.z;
   m.position.copy(place(init)).lerp(place(roadPoint,.06+h+Math.max(0,jump.height)),snap);
   m.visible=!chip||age<arrive+1.46;
   if(grip){
    const hold=grip.clone();hold.y+=dim.y*.51+i*.024;
    m.position.lerp(hold,tunnelSmooth(arrive+1.28,arrive+1.6,age));
    m.rotation.y=yaw+.11*i;
   }
   if(shade){
    shade.position.copy(place(roadPoint,.071));shade.rotation.set(-Math.PI/2+slope,m.rotation.y,0,'YXZ');shade.visible=!grip
   }
   if(i===0&&id===focus)subject={part,point:m.position.clone(),age,roadPoint,carrier:carrying?worker.position:null};
  }
 }
 function render(){
  for(const m of crews)m.group.visible=m.shade.visible=false;
  for(const pieces of jobs.values())pieces.active=false;
  subject=null;
  updateRecoveryGates(s.cars);
  for(const c of s.cars){
   if(c.excluded)continue;
   const part=c.broken;
   damage.apply(c.i,part&&s.elapsed>=part.at?part.kind:null,part?.side);
   if(c.out)crewAtCar(c)
  }
  for(const clip of s.clips||[]){
   if(s.elapsed<clip.at||s.elapsed>clip.at+(clip.length||7)+1)continue;
   for(let j=0;j<clip.ids.length;j++){
    const part=clip.damage?.[j]?.broken;
    if(part&&part.at===clip.at)scatter(clip.ids[j],part,s.elapsed-part.at)
   }
  }
  for(const [part,pieces] of jobs)if(!pieces.active){
   for(const {m,shade} of pieces){scene.remove(m);if(shade)scene.remove(shade)}
   jobs.delete(part)
  }
 }
 // Start on the breaking corner, cut to the scattered parts, then follow
 // the load all the way through the access gate. Also used by Watch recovery.
 function camera(c,base,side,forward,live){
  const age=recoveryAge(c),r=c.runoff,plan=r?recoveryPlan(c):null;
  function gateView(gate){
   const opening=place(gate,1),az=gate.yaw,normal=V(gate.nx,0,gate.nz);
   const eye=opening.clone().addScaledVector(normal,-8.4).add(V(4.32*Math.sin(az),4.36,4.32*Math.cos(az)));
   return {eye,to:opening.clone().addScaledVector(normal,1.83),fov:62}
  }
  // Keep the camera on the circuit side of the wall. A marshal turns
  // through 180 degrees on pickup, so their facing is not a camera axis.
  if(!live&&!r&&c.broken?.pickup&&s.elapsed>=c.broken.at+c.broken.clearAt-1.95)
   return gateView(recoveryPlan(c.broken.pickup).gate);
  if(!live&&subject&&subject.age>.74&&(!plan||subject.age<2.24||s.elapsed>r.at+r.seconds+plan.end)){
   const {point,part,roadPoint,carrier}=subject;
   const az=roadPoint.yaw;
   const off=Math.sign(part.pickup.runoff.edge),near=subject.age<part.arrival-2;
   const height=near?.62:1.52,distance=near?1.67:3.9;
   const anchor=near?point:place(roadPoint);
   if(carrier)anchor.lerp(carrier,tunnelSmooth(part.arrival+1.28,part.arrival+2.4,subject.age));
   const eye=at({...anchor,yaw:az},-off*distance,distance*.62,height);
   return {eye,to:near?point.clone().add(V(0,.04,0)):anchor.add(V(0,.78,0)),fov:near?44:48}
  }
  if(plan&&age>.4){
   const {gate,dir,end,distance}=plan;
   const motion=roadsideLift(c),progress=motion?.travel??0;
   if(age>end-6.8||motion&&age<plan.arrival-2.6&&progress>distance-9)return gateView(gate);
   const axis=recoveryWalk(c,motion&&age>=plan.depart?progress:0);
   const u=V(Math.cos(axis.yaw),0,-Math.sin(axis.yaw)),f=V(Math.sin(axis.yaw),0,Math.cos(axis.yaw));
   const sign=r.path?-1:-gate.side*dir;
   const truck=motion?place(motion,.71):null;
   const near=age<plan.arrival-1.3;
   const to=base.clone().add(V(0,.72+(motion?.lift||0)*.72,0));
   if(truck&&!near)to.lerp(truck,.44);
   const eye=base.clone().addScaledVector(u,sign*(near?4.8:6.8)).addScaledVector(f,near?3.7:-4.4).add(V(0,near?1.8:3.57,0));
   return {eye,to,fov:near?49:57}
  }
  const sign=c.broken?.side||1;
  return {eye:base.clone().addScaledVector(side,sign*3.33).addScaledVector(forward,4.81).add(V(0,1.31,0)),to:base.clone().addScaledVector(forward,.67).add(V(0,.57,0)),fov:54}
 }
 return {render,camera}
}
