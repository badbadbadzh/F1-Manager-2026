const T=THREE, L=circuit.length, splits=circuit.route.splits, mod=(x,n)=>((x%n)+n)%n, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const trace=new T.CatmullRomCurve3(circuit.route.centreline.map(([x,z])=>vec(x,0,z)),true);
trace.arcLengthDivisions=6000;
const samples=3000, rawTrace=trace.getSpacedPoints(samples);
const closest=(x,z)=>{let best=0;for(let i=1;i<samples;i++)if(rawTrace[i].distanceToSquared(vec(x,0,z))<rawTrace[best].distanceToSquared(vec(x,0,z)))best=i;return best/samples};
const anchors=isShanghai?[[0,0],[.3,.3],[.7,.7],[1,1]]:isMonaco?monacoRoute.anchors.map(([d,u])=>[d/L,u/L]):[[0,0],[1408/L,closest(940,276)],[3652/L,closest(-769,418)],[1,1]];
// Continuous interpolation with shared incoming and outgoing grades. Arc lengths
// remain horizontal, so the FIA timing marks and street junctions stay aligned.
function streetProfile(table,d){
 let i=1;
 while(i<table.length-1&&d>table[i][0])i++;
 const [a,y]=table[i-1],[b,z]=table[i],t=(d-a)/(b-a);
 const grade=k=>{
  const lo=table[k-1],hi=table[k+1];
  return lo&&hi?(hi[1]-lo[1])/(hi[0]-lo[0]):0;
 };
 return mix(y,z,t*t*(3-2*t))+(b-a)*t*(t-1)*((t-1)*grade(i-1)+t*grade(i));
}
const points=Array.from({length:samples+1},(_,i)=>{let f=i/samples,k=f<=anchors[1][0]?1:f<=anchors[2][0]?2:3;let [l,x]=anchors[k-1],[r,y]=anchors[k];const p=trace.getPointAt(mix(x,y,(f-l)/(r-l)));if(isMonaco)p.y=streetProfile(monacoRoute.heights,f*L);return p});

// Survey samples bunch up at the two apexes. Fair the centreline locally before
// deriving normals, so the road, racing lines, wheels and camera share a tangent.
const chicaneSource=points.slice();
if(!isMonaco&&!isShanghai)for(let i=0;i<samples;i++){
 const d=i*L/samples;
 if(d<2510||d>2720)continue;
 const weight=Math.min(tunnelSmooth(2510,2560,d),1-tunnelSmooth(2670,2720,d));
 const avg=vec(0,0,0);let total=0;
 for(let j=-8;j<=8;j++){const w=Math.exp(-j*j/26);avg.addScaledVector(chicaneSource[i+j],w);total+=w}
 points[i]=chicaneSource[i].clone().lerp(avg.multiplyScalar(1/total),weight)
}
// Feather the long straight into the Shanghai hairpin. Both the centre
// and the offset lines need a continuous curvature ramp as the driver turns in.
if(isShanghai)for(let i=0;i<samples;i++){
 const k=Math.abs(i*L/samples-shanghaiRoute.turns[13]);
 if(k>=54)continue;
 const avg=vec(0,0,0);let total=0;
 for(let j=-11;j<=11;j++){
  const w=Math.exp(-.5*(j/3.18)**2);avg.addScaledVector(chicaneSource[i+j],w);total+=w
 }
 points[i]=chicaneSource[i].clone().lerp(avg.multiplyScalar(1/total),1-tunnelSmooth(31,54,k))
}
const tangents=Array.from({length:samples},(_,i)=>{
 const a=points[mod(i-1,samples)],b=points[(i+1)%samples],length=Math.hypot(b.x-a.x,b.z-a.z);
 return {x:(b.x-a.x)/length,z:(b.z-a.z)/length};
});
const shGrades=[[0,0],[485,0],[505,0],[830,3.8],[1240,5.5],[1590,1.7],[1960,.4],[2370,5.9],[2670,3],[3144,.2],[3500,2.9],[3790,1.7],[4810,.12],[5080,0],[5090,0],[5451,0]];
// Hermite tangents keep the inner edge continuous between survey samples.
function shanghaiHairpin(x){return isShanghai&&x>4710&&x<4930}
function hairpinPoint(i,u,lateral){
 const a=points[i],b=points[i+1],p=points[i-1],q=points[i+2];
 const k=u*(1-u),m=u*u*(3-2*u);
 const ux=(b.x-p.x)*.5,uz=(b.z-p.z)*.5,vx=(q.x-a.x)*.5,vz=(q.z-a.z)*.5;
 const dx=6*k*(b.x-a.x)+(1-4*u+3*u*u)*ux+u*(3*u-2)*vx;
 const dz=6*k*(b.z-a.z)+(1-4*u+3*u*u)*uz+u*(3*u-2)*vz;
 const t=lateral/Math.hypot(dx,dz);
 return {x:mix(a.x,b.x,m)+k*mix(ux,-vx,u)+dz*t,z:mix(a.z,b.z,m)+k*mix(uz,-vz,u)-dx*t,
  y:streetProfile(shGrades,(i+u)*L/samples),yaw:Math.atan2(dx,dz)}
}
function road(d,lateral=0){
 const f=mod(d,L)*samples/L,i=Math.floor(f),u=f-i,a=points[i],b=points[i+1],p=tangents[i],q=tangents[(i+1)%samples];
 if(shanghaiHairpin(f*L/samples))return hairpinPoint(i,u,lateral);
 const dx=mix(p.x,q.x,u),dz=mix(p.z,q.z,u),length=Math.hypot(dx,dz);
 return {x:mix(a.x,b.x,u)+lateral*dz/length,y:isShanghai?streetProfile(shGrades,mod(d,L)):isMonaco?mix(a.y,b.y,u):(8.5-Math.min(11,lateral))*.077*Math.exp(-(((mod(d-3652+L/2,L)-L/2)/69)**2)),z:mix(a.z,b.z,u)-lateral*dx/length,yaw:Math.atan2(dx,dz)};
}
function near(x,z){let best=0;for(let i=1;i<samples;i++)if(Math.hypot(points[i].x-x,points[i].z-z)<Math.hypot(points[best].x-x,points[best].z-z))best=i;return best*L/samples}
const turns=isShanghai?shanghaiRoute.turns:isMonaco?monacoRoute.turns:[[5,384],[240,374],[380,230],[565,274],[940,276],[-101,-284],[-116,-229],[-309,-181],[-769,418],[-599,174],[-499,55],[-373,58],[-357,160],[-247,167],[-217,-92],[-12,-162]].map(([x,z])=>near(x,z));
// Track half-width in metres. The widened T5 apex reaches the published 20 m.
function trackHalfWidth(d){
 if(isShanghai)return 7.55+1.55*(1-tunnelSmooth(130,420,Math.abs(signedDistance(0,d))));
 if(isMonaco)return streetProfile(monacoRoute.widths,mod(d,L));
 const distanceTo=t=>Math.abs(mod(d-t+L/2,L)-L/2);
 const taper=(delta,span)=>{let q=clamp(1-delta/span,0,1);return q*q*(3-2*q)};
 return 7.05+2.95*taper(distanceTo(turns[4]),135)+1.10*taper(distanceTo(turns[8]),122)+.9*taper(distanceTo(0),360);
}
const cornerData=turns.map((d,i)=>{
 const prev=turns[mod(i-1,turns.length)],next=turns[(i+1)%turns.length];
 if(isMonaco){
  const span=Math.min(13,mod(d-prev,L)*.55,mod(next-d,L)*.55);
  const delta=road(d+span).yaw-road(d-span).yaw;
  return {d,dir:Math.sign(Math.sin(delta))||1,entry:Math.min(75,mod(d-prev,L)*.44),
   exit:Math.min(77,mod(next-d,L)*.43),late:i===5?0:1.5};
 }
 const sweep=Math.atan2(Math.sin(road(d+30).yaw-road(d-30).yaw),Math.cos(road(d+30).yaw-road(d-30).yaw));
 return {d,dir:Math.sign(sweep)||1,entry:Math.min(i===4||i===8?150:108,mod(d-prev,L)*.46),exit:Math.min(122,mod(next-d,L)*.45),late:[0,4,5,8,11,15].includes(i)?8:1};
});
function makeLine(driver){
 const points=[];
 for(const [i,c] of cornerData.entries()){
  const style=Math.sin(driver*2.73+i*.91), half=trackHalfWidth(c.d);
  const excursion=isShanghai?[.51,.79,.76,.59,.52,.84,.41,.64,.74,.62,.81,.58,.69,.87,.43,.83][i]:isMonaco?monacoRoute.line[i]:[.94,.53,.52,.42,.88,.77,.73,.68,.91,.84,.82,.84,.82,.84,.86,.91][i];
  if(isShanghai&&(i===13||i===14)){
   // One late turn-in and one exit arc. A pair of generic corner profiles
   // used to steer out, back in and out again within 35 m.
   if(i===13)points.push([4702,4.7+style*.24],[4767+style*2,4.42],[4813+style,-2.72+.22*style],[4860,3.1+style*.22],[4931,-1.19]);
   continue
  }
  const previous=cornerData[mod(i-1,cornerData.length)],next=cornerData[(i+1)%cornerData.length];
  // In an S sequence, the first apex is already the outside of the following turn.
  // Connecting the two directly avoids an artificial dip back across the track.
  const linkedEntry=previous.dir!==c.dir&&mod(c.d-previous.d,L)<244;
  const linkedExit=next.dir!==c.dir&&mod(next.d-c.d,L)<244;
  const entryWidth=trackHalfWidth(c.d-c.entry)-1.65-.26*style,exitWidth=trackHalfWidth(c.d+c.exit)-1.75+.24*style;
  if(!linkedEntry)points.push([mod(c.d-c.entry-style*5,L),-c.dir*entryWidth*excursion]);
  points.push([mod(c.d+c.late+style*(c.late>1?4:2),L),c.dir*(half-1.45-.34*(1+style))*excursion]);
  if(!linkedExit)points.push([mod(c.d+c.exit+style*5,L),-c.dir*exitWidth*excursion]);
 }
 points.sort((a,b)=>a[0]-b[0]);let index=0;
 return Float32Array.from({length:L},(_,d)=>{
  while(index<points.length&&points[index][0]<=d)index++;
  let a=points[(index+points.length-1)%points.length],b=points[index%points.length],t=mod(d-a[0],L)/mod(b[0]-a[0],L);
  return mix(a[1],b[1],t*t*t*(10+t*(-15+6*t)));
 });
}
const driverLines=drivers.map((_,i)=>makeLine(i));
function raceLane(d,i,c){
 let offset=c?clamp((c.fuel||0)*.028+Math.max(...c.wear)*3-(c.form||0)*2.2,-2.2,5):0;
 let f=mod(d-offset,L),n=Math.floor(f),table=driverLines[i];
 return mix(table[n],table[(n+1)%L],f-n)*(c?1-Math.max(...c.wear)*.06:1);
}
const turnNames=isShanghai?['SNAIL','','','','','','','','','','','','','HAIRPIN','','']:isMonaco?monacoRoute.names:['','','','','NORTH HAIRPIN','','','','MARSA CORNER','','','HOTEL SECTION','HOTEL SECTION','HOTEL SECTION','',''];
function trackSection(c){
 if(c.recovery)return c.recovery.garage?'TEAM GARAGE':c.recovery.parked?'RED FLAG · PIT QUEUE':c.recovery.pit?'RED FLAG · PIT LANE':'RETURN TO PITS';
 if(c.gridRun)return 'STANDING RESTART · '+(s.formation?.lightsAt?'GRID':'FORMATION');
 if(c.garageMove)return c.garageMove.out?'GARAGE EXIT':'GARAGE ENTRY';
 if(c.road!=='track')return c.road==='garage'?'TEAM GARAGE':'PIT LANE';
 let closest=-1,score=Infinity;
 cornerData.forEach((corner,i)=>{let delta=mod(c.d-corner.d+L/2,L)-L/2,extent=delta<0?corner.entry*.80:corner.exit*.78,progress=Math.abs(delta)/extent;if(progress<1&&progress<score){closest=i;score=progress}});
 if(closest>=0)return 'TURN '+(closest+1)+(turnNames[closest]?' · '+turnNames[closest]:'');
 let d=mod(c.d,L);if(d>turns.at(-1)||d<turns[0])return 'START / FINISH STRAIGHT';
 if(isMonaco){
  if(d>monacoRoute.tunnel[0]&&d<monacoRoute.tunnel[1])return 'TUNNEL';
  if(d>turns[0]&&d<turns[2])return 'BEAU RIVAGE';
  if(d>turns[8]&&d<turns[9])return 'TUNNEL EXIT';
  if(d>turns[10]&&d<turns[11])return 'QUAI DES ÉTATS-UNIS';
  if(d>turns[11]&&d<turns[16])return 'PISCINE';
 }else if(isShanghai?d>turns[12]&&d<turns[13]:d>turns[4]&&d<turns[5])return 'BACK STRAIGHT';
 return 'SECTOR '+(sector(d)+1)+' · STRAIGHT';
}
const releaseSeconds=5.4;
function garageMotion(c){
 const box=stall(c.i), move=c.garageMove, outward=!move||move.out;
 const bayCentre=box-(c.i%2)*6*garageScale;
 const bayOffset=(c.i%2?5.2:-5.2)*garageScale;
 // The rear axle rolls clear of the door before it describes a quarter circle.
 const radius=8.55*garageScale,straight=17.2*garageScale-3-radius,len=straight+Math.PI*.5*radius;
 const clock=move?clamp(1-(move.until-s.elapsed)/releaseSeconds,0,1):0;
 const t=outward?clock:1-clock;
 const distance=len*t*t*(1.65-.65*t), speed=move?3.6*len*(3.30*t-1.95*t*t)/releaseSeconds:0;
 const arc=clamp((distance-straight)/radius,0,Math.PI/2);
 // Both garage bays share the tangent of their building on Monaco's curved
 // pit street. Starting on the spline itself clips the last bay's tool rack.
 const q=pitRoad(isMonaco?bayCentre:box+(c.i%2?-.85:-4.85));
 if(isMonaco)Object.assign(q,localGarage(q,0,bayOffset));
 const endD=box+garageEndOffset(c.i),dest=pitRoad(endD,boxLane);
 const lateral=pitBoxSide*(17.2*garageScale-Math.min(straight,distance)-radius*Math.sin(arc));
 const along=radius*(1-Math.cos(arc));
 const simple=localGarage(q,lateral,along), end=localGarage(q,boxLane,radius);
 // A short parallel roll aligns the manoeuvre with the surveyed pit spline.
 const blend=Math.sin(arc)**2;
 return {x:simple.x+(dest.x-end.x)*blend,z:simple.z+(dest.z-end.z)*blend,
  y:mix(q.y,dest.y,blend),yaw:q.yaw-pitBoxSide*(Math.PI/2-arc)+Math.atan2(Math.sin(dest.yaw-q.yaw),Math.cos(dest.yaw-q.yaw))*blend,
  steer:distance>straight&&arc<Math.PI*.5-.005?pitBoxSide*Math.atan(3.40/radius):0,speed,endD};
}
function localGarage(p,u,v){return {x:p.x+Math.cos(p.yaw)*u+Math.sin(p.yaw)*v,z:p.z-Math.sin(p.yaw)*u+Math.cos(p.yaw)*v}}
function garageRoute(c){return garageMotion(c)}
function freePitExit(c){
 const exit=garageMotion(c).endD;
 return !s.cars.some(o=>o!==c&&!o.excluded&&!o.out&&!o.finish&&o.road==='pit'&&!o.service&&!o.garageMove&&Math.abs(mod(o.d-exit+L/2,L)-L/2)<7&&Math.abs(o.lane-boxLane)<2.6);
}
function steerAngle(c){
 if(c.garageMove)return garageMotion(c).steer;
 if(c.road==='garage'||c.v<1)return 0;
 if(c.road==='track'&&Number.isFinite(c.steering)&&Math.abs(c.d-c.headingAt)<14)return c.steering;
 const path=c.road==='pit'?k=>pitRoad(pitStation(c.d)+k,c.lane):k=>road(c.d+k,raceLane(c.d+k,c.i,c));
 const a=path(-3.4),b=path(0),e=path(3.4);
 const before=Math.atan2(b.x-a.x,b.z-a.z),after=Math.atan2(e.x-b.x,e.z-b.z);
 return clamp(Math.atan(3.40*Math.sin(after-before)/Math.max(1.1,Math.hypot(e.x-a.x,e.z-a.z)*.5))+(c.slipHeading||0)*.20,-.48,.48);
}

const zones=isShanghai?[[turns[15]+100,turns[0]-92],[turns[3]+60,turns[5]-120],[turns[9]+100,turns[10]-105],[turns[12]+60,turns[13]-150]]:isMonaco?[]:[[turns[15]+70,turns[0]-85],[turns[3]-75,turns[4]-100],[turns[4]+90,turns[5]-130],[turns[7]+70,turns[8]-115]];
// Hinge fractions measure chord from the leading edge. Dimensions and travel
// times are visual approximations; the mechanism design is selected separately.
const wingDesigns=[
 ['Trailing-edge lift',.94,.035,.012,.31],['High-slot inversion',.57,3.09,.157,.28],
 ['Low-slot inversion',.46,-3.09,-.020,.29],['Inverting flap',.59,3.10,.087,.31],
 ['Trailing-edge lift',.91,.055,.016,.30],['Linked lift flaps',.91,.035,.010,.31],
 ['Mid-chord pivot',.51,-.09,.005,.32],['Leading-edge pivot',.065,-.055,0,.32],
 ['Trailing-edge lift',.94,.02,.010,.30],['Trailing-edge lift',.92,.035,.008,.32],
 ['Faired lift actuator',.93,.045,.009,.32]
];
const trialWings={0:['FP1 inverted prototype',.56,3.09,.075,.32],5:['Practice inversion trial',.55,3.08,.060,.33]};
function wingSpec(team,driver=team*2,stage=s.stage){
 const trial=stage===0&&driver%2===0&&trialWings[team];
 const [name,hinge,openAngle,lift,seconds]=trial||wingDesigns[team];
 return {name,hinge,openAngle,lift,seconds,flip:Math.abs(openAngle)>1.7,trial:!!trial};
}
const wingTime=(i,stage)=>stage===0&&i%2===0&&trialWings[i>>1]?trialWings[i>>1][4]:wingDesigns[i>>1][4];
const zoneAt=d=>s.rainLock?0:zones.findIndex(([a,b],j)=>{
 if(isShanghai&&s.weatherWet>.22)a+=[50,40,40,70][j];
 return a>b?d>=a||d<b:d>=a&&d<b
})+1;
const pitStart=isShanghai?5103:isMonaco?monacoRoute.pitStart:turns[15]-60, pitEnd=isShanghai?475:isMonaco?monacoRoute.pitEnd:turns[2]-70;
const pitBoxSide=isMonaco?1:-1,boxLane=pitBoxSide*3;
const entryLane=isShanghai?-5.45:isMonaco?-3.1:-4.95,mergeLane=isShanghai?-5.52:isMonaco?-3.55:5.35;
const garageSpacing=isMonaco?17:22;
const garageCentre=j=>isMonaco?-253+j*garageSpacing:30+j*garageSpacing;
const garageScale=garageSpacing/22;
// The platform midpoint is 0.80 m behind its modelling origin. Turn the
// complete assembly around that midpoint when garages are on the other side.
function pitWallFrame(center){
 if(isShanghai)return pitRoad(center,6.85);
 if(pitBoxSide<0)return road(center,-12.2);
 const platform=pitRoad(center,-5.15-.80);
 const yaw=platform.yaw+Math.PI;
 return {...localGarage({...platform,yaw},.80,0),y:platform.y,yaw};
}
const garageEndOffset=i=>isMonaco?((i%2?5.2-6:-5.2)+8.55)*garageScale:(i%2?7.70:3.70);
const pitNodes=[];
function pitNode(d,x,y,z){pitNodes.push({d,p:vec(x,y,z)})}
function pitTrack(d,offset,y=0){let p=road(d,offset);pitNode(d,p.x,y,p.z)}
if(isMonaco){
 pitTrack(pitStart,entryLane,road(pitStart).y);
 for(const [d,x,z] of monacoRoute.pit)pitNode(L+d,x,d< -263?mix(3.1,3.35,tunnelSmooth(-364,-263,d)):mix(3.35,road(d).y,tunnelSmooth(-73,5,d)),z);
 pitTrack(L+pitEnd,mergeLane,road(pitEnd).y)
}else if(isShanghai){
 pitTrack(pitStart,entryLane);
 for(const [d,x,z] of [[-314,43,-298],[-284,18,-294],[-248,-17,-286],[-215,-49,-274],[-192,-58,-258],[-168,-54,-228],[-118,-42,-161],[-49,-25,-70],[-15,-21,-19],[0,-21,0],[30,-21,30],[110,-21,110],[190,-21,190],[250,-21,250],[275,-21,275],[330,-19,330],[399,-11.6,399],[440,-7.3,440]])pitNode(L+d,x,0,z);
 pitTrack(L+pitEnd,mergeLane)
}else{
pitTrack(pitStart,-4.95);pitTrack(pitStart+30,-7.15);pitTrack(turns[15],-11.55);pitTrack(turns[15]+40,-19);pitTrack(L-75,-21);pitTrack(L,-21);pitTrack(L+150,-21);pitTrack(L+285,-21);pitNode(L+350,-23,-2,350);pitNode(L+385,-12,-5.8,397);pitNode(L+415,12,-6,402);pitNode(L+450,43,-5.7,385);pitNode(L+500,96,-1.7,377);pitTrack(L+565,13);pitTrack(L+650,10);pitTrack(L+pitEnd,0);
}
const pitCurve=new T.CatmullRomCurve3(pitNodes.map(n=>n.p),false);
function tunnelSmooth(a,b,x){const n=clamp((x-a)/(b-a),0,1);return n*n*(3-2*n)}

function pitStation(d){
 const local=mod(d,L);
 return local>=pitStart?local:local+L;
}
function pitRoad(d,offset=0){
 if(d<(pitStart+pitEnd)/2)d+=L;d=clamp(d,pitStart,L+pitEnd);let i=1;
 while(i<pitNodes.length-1&&d>pitNodes[i].d)i++;
 const u=(i-1+(d-pitNodes[i-1].d)/(pitNodes[i].d-pitNodes[i-1].d))/(pitNodes.length-1);
 const p=pitCurve.getPoint(u),v=pitCurve.getTangent(u),len=Math.hypot(v.x,v.z)||1;
 const lane={x:p.x+v.z/len*offset,y:p.y,z:p.z-v.x/len*offset,yaw:Math.atan2(v.x,v.z)};
 const local=d-L;
 if(isMonaco){
  const exiting=local>0,delta=exiting?pitEnd-local:d-pitStart;
  // The two roads climb at different rates after Sainte Dévote. Project
  // the merge onto the main road's grade so tyres meet the asphalt.
  if(exiting&&local>213){
   const r=road(d);
   const along=(lane.x-r.x)*Math.sin(r.yaw)+(lane.z-r.z)*Math.cos(r.yaw);
   lane.y=mix(lane.y,road(d+along).y,tunnelSmooth(213,235,local));
  }else if(!exiting&&delta<23){
   lane.y=mix(road(d).y,lane.y,tunnelSmooth(12,23,delta));
  }
  const blend=1-tunnelSmooth(0,exiting?18:9,delta);
  if(blend>0){
   const q=road(d,(exiting?mergeLane:entryLane)+offset);
   lane.x=mix(lane.x,q.x,blend);lane.y=mix(lane.y,q.y,blend);lane.z=mix(lane.z,q.z,blend);
   lane.yaw+=blend*Math.atan2(Math.sin(q.yaw-lane.yaw),Math.cos(q.yaw-lane.yaw));
  }
 }else if(isShanghai){
  const exit=local>0,dist=exit?pitEnd-local:d-pitStart;
  const weight=1-tunnelSmooth(0,exit?31:14,dist),q=road(d,(exit?mergeLane:entryLane)+offset);
  lane.x=mix(lane.x,q.x,weight);lane.z=mix(lane.z,q.z,weight);lane.y=mix(lane.y,q.y,weight);
  lane.yaw+=weight*Math.atan2(Math.sin(q.yaw-lane.yaw),Math.cos(q.yaw-lane.yaw))
 }else if(local>530){
  const blend=tunnelSmooth(530,582,local),lateral=mix(13.7,mergeLane,tunnelSmooth(599,pitEnd,local)),q=road(local,lateral+offset);
  lane.x=mix(lane.x,q.x,blend);lane.y=mix(lane.y,q.y,blend);lane.z=mix(lane.z,q.z,blend);
  lane.yaw+=blend*Math.atan2(Math.sin(q.yaw-lane.yaw),Math.cos(q.yaw-lane.yaw));
 }else if(d<pitStart+45){
  const blend=1-tunnelSmooth(pitStart,pitStart+45,d),q=road(d,-4.95+offset);
  lane.x=mix(lane.x,q.x,blend);lane.z=mix(lane.z,q.z,blend);lane.y=mix(lane.y,q.y,blend);
  lane.yaw+=blend*Math.atan2(Math.sin(q.yaw-lane.yaw),Math.cos(q.yaw-lane.yaw));
 }
 return lane;
}
const pitRatio=Array.from({length:L},(_,i)=>{if(i>pitEnd&&i<pitStart)return 1;let a=pitRoad(i),b=pitRoad(i+1);return clamp(Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y),.5,2.2)});
const garageOrder=isMonaco?[10,7,6,5,9,4,8,2,1,0,3]:[3,0,1,2,8,4,9,5,6,7,10];
const stall=i=>garageCentre(garageOrder.indexOf(Math.floor(i/2)))+(i%2)*6*garageScale;
const cornerSpeed=isShanghai?shanghaiRoute.speeds:isMonaco?monacoRoute.speeds:[119,235,216,262,76,86,112,215,125,167,134,100,132,115,157,135];
const profile=Array.from({length:Math.ceil(L/4)},(_,i)=>{let v=isMonaco?309:338;for(let j=0;j<turns.length;j++){let ahead=mod(turns[j]-i*4,L),after=mod(i*4-turns[j],L),min=cornerSpeed[j]/3.6;v=Math.min(v,3.6*Math.sqrt(min*min+2*27*Math.max(0,ahead-5)),3.6*Math.sqrt(min*min+2*12.5*Math.max(0,after-3)))}return v});
// Limit corner speed by available lateral grip on the race line. A backward
// pass propagates each apex constraint into the preceding braking zone.
{
 const count=profile.length;
 function sampleLine(d){return road(d,raceLane(d,0))}
 for(let i=0;i<count;i++){
  const d=i*4,a=sampleLine(d-7),b=sampleLine(d),c=sampleLine(d+7);
  const ab=Math.hypot(a.x-b.x,a.z-b.z),bc=Math.hypot(b.x-c.x,b.z-c.z),ac=Math.hypot(a.x-c.x,a.z-c.z);
  const curvature=Math.abs(2*((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)))/(ab*bc*ac||1);
  const maxVelocity=Math.sqrt(17.8/Math.max(.001,curvature-.0020));
  profile[i]=Math.min(profile[i],Math.max(profile[i]*.87,3.6*maxVelocity));
 }
 for(let pass=0;pass<2;pass++)for(let i=count-1;i>=0;i--){
  const v=profile[(i+1)%count]/3.6;
  profile[i]=Math.min(profile[i],3.6*Math.sqrt(v*v+2*24*4));
 }
}
if(isMonaco)for(let i=0;i<profile.length;i++){
 profile[i]=Math.min(280,profile[i]*streetProfile(monacoRoute.pace,i*4));
}
// Use the lap's corner targets with the safety car's own braking distance.
// The two passes cover a braking zone crossing the start / finish line.
const safetyProfile=profile.map(v=>Math.min(170,v*.84));
for(let pass=0;pass<2;pass++)for(let i=safetyProfile.length-1;i>=0;i--){
 const next=(i+1)%safetyProfile.length,step=next?4:L-4*i;
 safetyProfile[i]=Math.min(safetyProfile[i],Math.sqrt(safetyProfile[next]**2+2*8.2*step*3.6**2));
}
function safetyCruise(d,collecting=false){
 const u=mod(d,L),i=Math.floor(u/4),j=(i+1)%safetyProfile.length;
 const speed=mix(safetyProfile[i],safetyProfile[j],(u-i*4)/(j?4:L-4*i));
 return Math.min(collecting?150:170,speed);
}
const tyreLife=isMonaco?[39,54,73,48,52]:[29,41,55,37,42],opTemp=[96,99,102,81,72];
function weatherTyre(wet){return wet>.70?4:wet>.24?3:null}
function nextCompound(c){
 if(c.i===s.id&&s.auto!=='Engineer')return s.target;
 return weatherTyre(s.weatherWet||0)??(c.t===2?1:2)
}
function fitTyres(c,t){c.t=t;c.age=0;c.wear=[0,0,0,0];c.temp=[74,74,76,76];c.puncture=false}
function carWetness(c){return typeof localWetness==='function'?localWetness(c):s.weatherWet||0}
function rubber(c,metres,dt,oldV,mode,corner){let rate=metres/L/tyreLife[c.t]*.79;
 const wetness=carWetness(c);
 let braking=clamp((oldV-c.v)/(dt*38),0,1),drive=clamp((c.v-oldV)/(dt*18),0,1);
 let side=corner.turn,load=corner.load*clamp(c.v/145,.25,1.45),push=mode==='Attack'?1.28:mode==='Conserve'?.79:1;
 for(let i=0;i<4;i++){let front=i<2,outer=side>0?i%2===0:i%2===1;
 let work=.71+(outer?.36:.14)*load+(front?braking*.48:drive*.47);let target=c.road==='pit'?79:84+load*10+(front?braking*12:drive*14)+(push-1)*15+Math.min(c.v/90,3);
 target+=(s.weatherTrack==null?0:(s.weatherTrack-36)*.18)-wetness*14-(c.t>=3?8:0);
 c.temp[i]+=(target-c.temp[i])*(1-Math.exp(-dt/19));c.wear[i]=clamp(c.wear[i]+rate*work*push*(c.t>=3?1+2*(1-wetness):1)*(1+Math.max(0,c.temp[i]-105)*.025),0,1)}
 c.age+=metres/L;
 if(Math.max(...c.wear)>.985&&!c.puncture&&Math.random()<dt*.003){c.puncture=true;c.box=true;note(drivers[c.i].code+' reports a puncture. Box for replacement tyres.')}
}
function tyreLoss(c){let wear=Math.max(...c.wear),heat=c.temp.reduce((a,b)=>a+b)/4;return wear*4+Math.max(0,wear-.52)**2*90+Math.max(0,(opTemp[c.t]-heat-7))*.13+(c.puncture?125:0)}
// Measured world-space distance per timing metre on a parallel racing line.
const lapGeometry=Array.from({length:L},(_,d)=>{
 const a=road(d-2),b=road(d+2);
 return {scale:Math.hypot(b.x-a.x,b.z-a.z)/4,turnRate:Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))/4};
});
function advanceOnLine(d,lane,metres,sideTravel){
 const metric=lapGeometry[Math.floor(d)];
 const along=Math.sqrt(Math.max(0,metres*metres-sideTravel*sideTravel));
 if(shanghaiHairpin(d)&&metres>0){
  // Solve for actual distance on the offset arc. A fixed minimum scale
  // made the display lose up to half the travel on the inside line.
  const p=road(d,lane-sideTravel);
  let step=along/clamp(metric.scale-metric.turnRate*lane,.31,1.65);
  for(let j=0;j<3;j++){
   const q=road(d+step,lane),dx=q.x-p.x,dz=q.z-p.z;
   const slope=dx*Math.sin(q.yaw)+dz*Math.cos(q.yaw);
   const dist=Math.hypot(dx,dz);
   if(slope<.00001||Math.abs(dist-metres)<.0001)break;
   const next=lapGeometry[Math.floor(d+step)];
   step=clamp(step+(metres-dist)*dist/(slope*clamp(next.scale-next.turnRate*lane,.29,1.73)),0,metres*3.1)
  }
  return step
 }
 return along/clamp(metric.scale-metric.turnRate*lane,.65,1.4);
}
const cornerLoads=profile.map((v,i)=>{let a=road(i*4-8),b=road(i*4+8),curv=Math.sin(b.yaw-a.yaw);return {turn:Math.sign(curv),load:clamp(Math.abs(curv)*6,0,1.6)}});

const sector=d=>mod(d,L)<splits[0]?0:mod(d,L)<splits[1]?1:2;
const isRace=()=>s.stage===6, isQ=()=>s.stage>=3&&s.stage<=5, maxLaps=()=>circuit.laps;
function startLampCount(){if(!isRace()||s.formation&&!s.formation.lightsAt)return 0;const t=s.elapsed-(s.formation?.lightsAt||0);return t>=0&&t<5?1+Math.floor(t):0}
const sessionHour=()=>circuit.minutes[s.stage]%1440/60+s.elapsed/3600;
const duration=()=>[3600,3600,3600,1080,900,780,Infinity][s.stage];
const garagePlan=c=>isQ()?(c.i===s.id&&s.program==='Single flyer'?2:3):c.i===s.id&&s.program==='Long run'?10:4+(c.i%4);
const cut=()=>s.stage===3?16:s.stage===4?10:0;
const init=()=>({stage:0,id:0,weatherMode:'weekend',weatherSeed:(Math.random()*2147483647)|0,setup:'Balanced',program:'Race pace',tyre:1,target:2,stop:isMonaco?31:23,pace:'Balanced',auto:'Pit plan',knowledge:0,grid:[],history:{},elapsed:0,status:'ready',cars:[],msg:'Select a driver and prepare the first run.'});
let s=init();
const key=circuit.saveKey;
try{let p=JSON.parse(localStorage.getItem(key));if(p?.cars?.length===22)s=p;else if(!isMonaco&&!isShanghai){let old=JSON.parse(localStorage.getItem('yas-pitwall-v3'));if(old?.cars?.length===22){for(let k of ['stage','id','setup','program','tyre','target','stop','pace','auto','knowledge','grid'])s[k]=old[k];if(s.stage===4&&s.grid.length===22)s.stage=6;else if(s.stage>=3)s.stage=3;s.msg='Weekend imported. This session starts with the revised circuit.'}}}catch{}
s.weatherMode??='weekend';s.weatherSeed??=(Math.random()*2147483647)|0;
const persist=()=>{try{localStorage.setItem(key,JSON.stringify(s))}catch{}};
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const lapTime=t=>t?Math.floor(t/60)+':'+(t%60).toFixed(3).padStart(6,'0'):'—';
function note(text){s.log.unshift({t:s.elapsed,text});s.msg=text}
if(s.cars.length&&s.rainLock==null)applyConditions(raceWeather());
const baseline=[1.008,1.006,1.005,.998,1.002,1.001,1.001,.999,.984,.980,.978,.974,.975,.973,.978,.974,.970,.968,.961,.956,.951,.949];
function paceFor(i){return baseline[i]+(Math.random()-.5)*.002}
let leadIn=[],nextSample=0;
function sampleCar(c){let p=pose(c);return [p.x,p.y,p.z,p.yaw,c.runoff?runoffPose(c).v:c.v,c.runoff?runoffPose(c).d:c.d,c.runoff?runoffPose(c).lane:c.lane,c.damage,c.out?1:0,c.slide==null?0:Math.sin(Math.PI*clamp((s.elapsed-c.slide)/2,0,1))*(c.slideDir||0)*.5].map(v=>Math.round(v*1000)/1000)}
function recordFrame(){
 if(s.elapsed+.0001<nextSample)return;nextSample=s.elapsed+.16;
 let frame={t:s.elapsed,c:s.cars.map(sampleCar)};leadIn.push(frame);while(leadIn.length&&leadIn[0].t<s.elapsed-4.2)leadIn.shift();
 for(let clip of (s.clips||[]).slice(-3)){if(frame.t>clip.at&&frame.t<clip.at+7)clip.frames.push([frame.t,...clip.ids.map(i=>frame.c[i])])}
}
function incidentClip(ids,reason,flag){
 const cars=ids.map(i=>s.cars[i]);
 const damage=cars.map(c=>({broken:c.broken,damageType:c.damageType,runoff:c.runoff}));
 const longest=Math.max(...cars.map(c=>Math.max(c.runoff?c.runoff.seconds+recoveryDuration(c)+2.6:0,c.broken?c.broken.at+c.broken.clearAt+1.5-s.elapsed:0)));
 if(longest)s.until=Math.max(s.until,s.elapsed+longest);
 let row={at:s.elapsed,ids,reason,flag,damage,length:Math.max(7,longest),frames:leadIn.map(f=>[f.t,...ids.map(i=>f.c[i])])};row.frames.push([s.elapsed,...ids.map(i=>sampleCar(s.cars[i]))]);(s.clips??=[]).push(row);s.log[0].clip=s.clips.length-1}

const burnScale=58/circuit.laps;
function configurePower(c){c.energy??=88;c.fuel??=isRace()?Math.max(3,100.2-1.65*burnScale*Math.max(0,c.d/L)):isQ()?12:26;s.fuelMode??='Balanced';s.ersMode??='Neutral'}
function powerDelta(c,metres,dt,mine){
 let fuel=mine?s.fuelMode:'Balanced',energy=mine?s.ersMode:'Neutral',frac=Math.max(0,metres)/L,burn=fuel==='Push'?1.79:fuel==='Lift & coast'?1.45:1.65;
 c.fuel=Math.max(0,c.fuel-frac*burn*burnScale*(c.road==='pit'?.54:1));
 let recover=dt*(.048+c.brake*1.3+(energy==='Harvest'?.24:0));
 let discharge=dt*(c.v<100?.010:energy==='Deploy'?.56:energy==='Harvest'?.04:.125);
 c.energy=clamp(c.energy+recover-discharge,0,100)
}
function prepare(){s.formation=null;s.clearAt=0;s.safety=null;s.yellowNotice=null;leadIn=[];nextSample=0;s.clips=[];
 s.status='ready';s.elapsed=0;s.rainLock=null;s.aeroNoticeUntil=0;s.weatherWet=0;s.weatherTrack=null;s.sessionTime=0;s.checkered=false;s.winTime=0;s.finishShowSeen=false;s.flag='Green';s.until=0;s.nextEvent=45+Math.random()*90;s.log=[];s.scDist=0;
 let admitted=s.stage===4?s.q1:s.stage===5?s.q2:null;s.cars=drivers.map((_,i)=>{let grid=s.grid?.indexOf(i);if(grid<0)grid=i;return {i,wear:[0,0,0,0],temp:[74,74,76,76],puncture:false,excluded:admitted?!admitted.includes(i):false,stintStart:0,stint:1,form:Math.random(),outLap:!isRace(),d:isRace()?-(grid*8+3):stall(i),v:0,lane:isRace()?(grid%2?2.65:-2.65):boxLane,road:isRace()?'track':'garage',release:2+(i%2)*23+((Math.floor(i/2)*7)%11)*4.2+Math.floor(i/2)*.43,age:0,t:i===s.id?s.tyre:isQ()?0:i%3,stops:0,box:false,service:0,pitLap:-1,best:0,finish:0,out:false,cross:0,lastSplit:0,parts:[],laps:[],mini:{},invalid:false,launch:Math.random()*.4,paceRevision:2,skill:paceFor(i),zone:0,damage:0,warnings:0}});s.cars.forEach(configurePower);if(typeof applyGridWeather==='function')applyGridWeather();note(isRace()?'Grid formed. Confirm the starting compound and pit plan.':'Pit exit open. Cars will leave their team garages in sequence.')
}
if(!s.cars.length)prepare();s.cars.forEach(c=>{configurePower(c);if(!c.wear)fitTyres(c,c.t);if(c.paceRevision!==2){c.skill=paceFor(c.i);c.paceRevision=2}});if(s.status==='running')s.status='paused';
function order(){return s.cars.filter(c=>!c.excluded).sort((a,b)=>isRace()?(a.out-b.out||(a.finish&&b.finish?(b.completed||0)-(a.completed||0)||a.finish-b.finish:b.d-a.d)):(a.best||Infinity)-(b.best||Infinity)||a.i-b.i)}
function beginRecovery(){
 s.safety=null;s.formation=null;
 const ranking=order().filter(c=>!c.out&&!c.finish);
 ranking.forEach((c,rank)=>{
  const garage=c.road==='garage'&&!c.garageMove,goal=isRace()?(isMonaco?-74:262)-rank*8:stall(c.i)+garageEndOffset(c.i);
  c.recovery={d:c.d,pit:c.road!=='track',parked:garage,garage,rank,restartLap:Math.max(0,Math.floor(ranking[0].d/L)-lapDeficit(c,ranking[0])),lane:c.lane,goal,compound:c.i===s.id?null:(weatherTyre(s.weatherWet||0)??(c.age>4?c.t:null))};
  c.skipRestartLine=false;c.zone=0;c.service=0;c.box=false;c.contactX=c.contactZ=0;c.serviceExit=null;
 });
}
// Previously saved suspensions used the stall centre and a shorter queue spacing.
if(s.flag==='Red'&&s.cars.some(c=>c.recovery&&c.recovery.garage==null)){
 const leader=order().find(c=>!c.out&&!c.finish);
 for(const c of s.cars){const r=c.recovery;if(!r)continue;
  r.garage=!isRace()&&r.parked;r.restartLap=Math.max(0,Math.floor(leader.d/L)-lapDeficit(c,leader));
  if(!isRace())r.goal=stall(c.i)+garageEndOffset(c.i);
  r.compound=c.i===s.id?null:(weatherTyre(s.weatherWet||0)??(c.age>4?c.t:null));
 }
 if(s.clearAt)s.clearAt=Math.max(s.clearAt,s.elapsed+30);
}
function redTyres(c){
 const r=c.recovery;if(!r?.parked||r.compound==null||r.fitted)return;
 r.previousTyre=c.t;r.fitAt=s.elapsed;if(s.clearAt)s.clearAt=Math.max(s.clearAt,s.elapsed+4);
 fitTyres(c,r.compound);if(c.i===s.id&&!isRace())s.tyre=c.t;c.stint++;r.fitted=true;note(drivers[c.i].code+' fitted fresh '+compounds[c.t]+' tyres under red flag.');
}
function chooseRedTyres(compound){
 const c=s.cars[s.id],r=c.recovery;if(s.flag!=='Red'||!r||r.fitted)return;
 r.compound=compound;redTyres(c)
}
function recovery(dt){
 if(!s.cars.some(c=>c.recovery)){end();return}
 const traffic=trafficLimits(dt);
 let all=true;
 for(const c of s.cars){const r=c.recovery;if(!r)continue;if(r.parked){redTyres(c);continue}all=false;
 if(c.garageMove){const g=garageMotion(c);c.v=g.speed;if(s.elapsed<c.garageMove.until)continue;
  if(!c.garageMove.out){c.garageMove=null;r.garage=r.parked=true;c.v=0;continue}
  r.d+=signedDistance(r.d,g.endD);r.lane=boxLane;r.pit=true;c.garageMove=null;
 }
 const local=mod(r.d,L),rel=local>=pitStart?local-L:local;
 const left=r.goal-rel,approach=r.pit&&left>=-.001&&left<45;
 const speed=approach?Math.min(isMonaco?60:64,Math.max(2.5,3.6*Math.sqrt(9*Math.max(0,left)))):r.pit?(isMonaco?60:64):Math.min(130,profile[Math.floor(local/4)]);
 const limit=traffic[c.i];
 c.v+=clamp(Math.min(speed,limit?.speed??Infinity)-c.v,-37*dt,18*dt);
 let step=c.v*dt/3.6/(r.pit?pitRatio[Math.floor(local)]:1);
 if(limit&&step>limit.advance){c.v*=limit.advance/step;step=limit.advance}
 if(approach&&step>=left){r.d+=left;c.v=0;r.lane=isRace()?0:boxLane;
  if(isRace()){r.parked=true;redTyres(c)}else c.garageMove={out:false,until:s.elapsed+releaseSeconds};continue
 }
 // Monaco's garages and red-flag queue are before the line. Lapped cars may
 // arrive first, so keep a clear second lane until each car reaches its slot.
 const bypass=isMonaco
  ?boxLane*tunnelSmooth(-294,-258,rel)*(1-tunnelSmooth(-71,-45,rel))*(left<0?1:tunnelSmooth(0,7,left))
  :-pitBoxSide*2.95*tunnelSmooth(1,19,left)*(1-tunnelSmooth(275,305,rel));
 const lane=r.pit?(isRace()?bypass:boxLane*(1-tunnelSmooth(0,29,Math.abs(left)))):local>pitStart-130&&local<pitStart?mix(1,entryLane,tunnelSmooth(pitStart-130,pitStart-14,local)):1;
 r.lane+=clamp(lane-r.lane,-dt*2,dt*2);
 if(limit)r.lane=clamp(r.lane,limit.minLane,limit.maxLane);
 if(!r.pit&&local<pitStart&&local+step>=pitStart){r.pit=true;r.lane-=entryLane}
 else if(r.pit&&rel<pitEnd&&rel+step>=pitEnd){r.pit=false;r.lane+=mergeLane}
 r.d+=step;
 }
 if(!all||s.cars.some(c=>c.out&&c.runoff&&!clearedFromTrack(c))||s.elapsed<s.until){s.clearAt=0;return}
 if(!s.clearAt){s.clearAt=s.elapsed+30;note('All active cars accounted for. Tyre changes permitted. Restart in 30 seconds.')}
 if(s.elapsed<s.clearAt)return;
 const standing=isRace()&&(s.weatherWet||0)<.48;
 for(const c of s.cars){const r=c.recovery;if(!r)continue;redTyres(c);replaceWing(c);
 const lap=isRace()?(r.restartLap??Math.max(0,Math.floor(c.d/L))):Math.max(0,Math.floor(c.d/L));if(c.parts.length||mod(c.d,L)>300)c.laps.push({n:lap+1,p:c.parts.slice(),t:0,tag:'RED'});
 c.d=lap*L+(isRace()?r.goal:stall(c.i));c.cross=c.lastSplit=s.elapsed;c.parts=[];c.marks=[];c.invalid=false;c.zone=0;c.v=0;c.served=true;c.pitLap=lap;c.outLap=!isRace();c.road=isRace()?'pit':'garage';
 c.release=s.elapsed+1+r.rank*.8;c.restartWait=isRace()?c.release:0;c.lane=isRace()?0:boxLane;c.contactX=c.contactZ=0;c.lateralSpeed=0;c.bodyYaw=null;c.recovery=null;
 if(isRace()&&!standing){c.exitLap=lap;if(r.goal<0)c.skipRestartLine=true}
 if(standing){c.gridRun={rank:r.rank,d:r.goal,lap,goal:L-4-r.rank*8};}
 }
 s.flag=isRace()?'Safety car':'Green';s.until=s.elapsed+59;if(isRace())dispatchSC(true);
 if(standing)s.formation={lightsAt:0};
 s.nextEvent=s.elapsed+300;note(standing?'STANDING START · Follow the safety car to the grid.':isRace()?'Rolling restart behind the safety car.':'Session restarted. Pit exit open.');
}
function formGrid(dt){
 const sc=s.safety,grid=s.cars.filter(c=>c.gridRun).sort((a,b)=>a.gridRun.rank-b.gridRun.rank);
 if(sc.phase==='exit'||sc.phase==='queue'){const first=grid[0],gap=first?mod(sc.d-first.gridRun.d,L):Infinity;
  const target=sc.phase==='exit'?70:safetyPace(first,gap,safetyCruise(sc.d,true));
  sc.speed+=clamp(target-sc.speed,-30*dt,18*dt);sc.d+=sc.speed*dt/3.6/(sc.phase==='exit'?pitRatio[Math.floor(mod(sc.d,L))]:1);
  if(sc.phase==='exit'&&mod(sc.d,L)>=pitEnd){sc.phase='queue';sc.joinAt=sc.d;sc.notice='STANDING START · FORMATION LAP'}
  if(sc.phase==='queue'&&mod(sc.d,L)>=pitStart-220){sc.phase='in';sc.entry=sc.d-mod(sc.d,L)+pitStart;sc.lights=false;sc.notice='SAFETY CAR IN THIS LAP';note(sc.notice)}
 }else if(sc.phase==='in'){sc.speed+=clamp(safetyCruise(sc.d,true)-sc.speed,-32*dt,16*dt);sc.d+=sc.speed*dt/3.6;if(sc.d>=sc.entry){sc.phase='pit';sc.notice='FORMING THE GRID';note('Safety car in pit lane. Take grid positions.')}}
 else if(sc.phase==='pit'){updateSC(dt,[])}
 let ahead=['exit','queue','in'].includes(sc.phase)?mod(sc.d,L):Infinity,aheadSpeed=sc.speed;
 for(const c of grid){const r=c.gridRun;if(s.elapsed<c.restartWait){ahead=r.d;aheadSpeed=0;continue}
  const left=Math.max(0,Math.min(r.goal,ahead-8)-r.d),speed=Math.min(c.road==='pit'?78:150,3.6*Math.sqrt(12*Math.max(0,r.goal-r.d)),(sc.phase==='pit'||sc.phase==='parked')?3.6*Math.sqrt(12*left):Math.max(0,aheadSpeed+(ahead-r.d-13)*1.3));
  c.v+=clamp(speed-c.v,-dt*44,dt*24);const step=Math.min(left,c.v*dt/3.6/(c.road==='pit'?pitRatio[Math.floor(mod(r.d,L))]:1));r.d+=step;
  if(c.road==='pit'&&r.d>=pitEnd){c.road='track';c.lane=mergeLane}
  if(c.road==='track'){const target=r.d>L-330?(r.rank%2?2.65:-2.65):raceLane(r.d,c.i,c);c.lane+=clamp(target-c.lane,-dt*3,dt*3)}
  if(left<.006){c.v=0;r.d=Math.min(r.goal,ahead-8)}
  ahead=r.d;aheadSpeed=c.v;
 }
 if(!grid.every(c=>c.gridRun.goal-c.gridRun.d<.02))return;
 if(!s.formation.lightsAt){s.formation.lightsAt=s.elapsed;sc.notice='STANDING START · FIVE LIGHTS';note(sc.notice)}
 if(s.elapsed-s.formation.lightsAt<5)return;
 for(const c of grid){const r=c.gridRun;c.d=r.lap*L-4-r.rank*8;c.gridRun=null;c.skipRestartLine=true;c.pitLap=-1;c.exitLap=null;c.cross=c.lastSplit=s.elapsed;c.mini={};c.scLine=null;c.restartWait=s.elapsed+c.launch}
 s.flag='Green';s.formation=null;s.nextEvent=s.elapsed+300;note('Lights out. Race restarted.');
}

function callFlag(flag,duration,c){s.flag=flag;s.until=s.elapsed+duration;s.sector=sector(c.d);if(flag==='Yellow')s.yellowNotice={at:s.elapsed,sector:s.sector,driver:c.i,location:trackSection(c)};else s.yellowNotice=null;if(flag==='Red'){s.clearAt=0;beginRecovery()}if(flag==='Safety car')dispatchSC();note(flag==='Yellow'?'Yellow flag in sector '+(s.sector+1)+'. Reduce speed.':flag==='Red'?'Red flag. Session suspended for recovery.':'Safety car deployed. Hold position.')}
// A disabled car approaching a paved escape road can coast beyond the
// centreline spline. Bake a short path into the incident for replays and saves.
function escapeRoad(c){
 if(!isMonaco||c.road!=='track'||c.v<50)return null;
 const d=mod(c.d,L),r=monacoRoute.exits.find(q=>d>=q.from&&d<=q.until);
 if(!r||s.cars.some(o=>o.runoff?.path?.turn===r.turn&&!clearedFromTrack(o)))return null;
 const start=road(d,c.lane),pts=[vec(start.x,start.y,start.z)];
 if(Math.hypot(r.stop[0]-start.x,r.stop[1]-start.z)>c.v*.62)return null;
 const [x,z,y]=r.via,[endX,endZ,endY]=r.stop;
 const aim=Math.max(d+3.2,r.aim);
 for(let k=d+5;k<aim-2;k+=6){
  const p=road(k,c.lane*(1-tunnelSmooth(d,aim+4,k)));
  pts.push(vec(p.x,p.y,p.z))
 }
 const q=road(aim,c.lane*clamp(1-(aim-d)/12,0,.72));
 pts.push(vec(q.x,q.y,q.z),vec(x,y,z),vec(endX,endY,endZ));
 const curve=new T.CatmullRomCurve3(pts),len=curve.getLength(),count=Math.ceil(len*.75);
 const surface=typeof monacoPadSamples==='undefined'?null:monacoPadSamples.get(r.turn);
 const points=curve.getSpacedPoints(count).map(p=>{
  const ground=surface?.(p.x,p.z,-.034);
  return [p.x,ground?.y??p.y,p.z]
 });
 return {turn:r.turn,len,tow:r.tow,points,limit:r.aim-d+12};
}
function disabledCar(path,u){
 const last=path.points.length-1,idx=clamp(u,0,1)*last,i=Math.min(last-1,Math.floor(idx));
 const a=path.points[i],b=path.points[i+1],t=idx-i;
 return {x:mix(a[0],b[0],t),y:mix(a[1],b[1],t),z:mix(a[2],b[2],t),yaw:Math.atan2(b[0]-a[0],b[2]-a[2]),pitch:-Math.atan2(b[1]-a[1],path.len/last)}
}
function retireAtVerge(c,edge,seconds){
 const path=escapeRoad(c);
 if(path)seconds=7.2*path.len/c.v;
 if(isMonaco)edge=Math.sign(edge)*(Math.min(trackHalfWidth(c.d),trackHalfWidth(c.d+c.v*seconds/7.2))-1.15);
 else{
  const stop=mod(c.d+c.v*seconds/7.2,L);
  if(isShanghai){if(stop<498||stop>pitStart-25)edge=Math.abs(edge)}
  else if(Math.abs(c.lane)<1.25&&((stop<438||stop>pitStart-20)&&edge<0||stop>475&&stop<pitEnd+20&&edge>0))edge=-edge;
  edge=Math.sign(edge)*Math.min(Math.abs(edge),trackHalfWidth(stop)+3.3);
 }
 c.runoff={at:s.elapsed,d:c.d,lane:c.lane,edge:c.road==='pit'?c.lane:edge,pit:c.road==='pit',v:c.v,seconds,path};c.out=true;c.v=0;c.slide=path?null:s.elapsed;c.slideDir=Math.sign(edge);
}
// Elapsed session time keeps the lift, the vehicle and its map position in sync at every playback rate.
function recoveryAge(c){return !c.out||c.replayPose&&!c.runoff?-Infinity:c.runoff?s.elapsed-c.runoff.at-c.runoff.seconds:Infinity}
function clearedFromTrack(c){return !!c.out&&recoveryAge(c)>=recoveryDuration(c)}
function roadsideLift(c){return recoveryMotion(c)}
function runoffPose(c){
 const r=c.runoff,t=clamp((s.elapsed-r.at)/r.seconds,0,1),progress=t*(2-t);
 const distance=r.v*r.seconds/7.2*progress;
 return {d:r.d+Math.min(r.path?.limit??Infinity,distance),lane:mix(r.lane,r.edge,t*t*(3-2*t)),v:r.v*(1-t),progress}
}
function recordBreak(c,kind,side){
 const part={kind,side:Math.sign(side)||1,at:s.elapsed,d:c.d,lane:c.lane,speed:c.v,origin:pose(c)};
 // A stationary job for the debris crew, independent of whether the
 // damaged car continues to its pit box. Store the nearest same-side access.
 const station=c.d+clamp(c.v*.079,7,22);
 const sideOfRoad=isShanghai&&(mod(station,L)>pitStart||mod(station,L)<pitEnd)?1:part.side;
 const verge=sideOfRoad*(trackHalfWidth(station)+(isMonaco?-1.42:2.68));
 part.pickup={runoff:{at:s.elapsed,d:station,v:0,seconds:0,edge:verge}};
 const plan=recoveryPlan(part.pickup);
 part.arrival=3.3+plan.distance/4.35;
 part.clearAt=part.arrival+3.8+plan.distance/3.4;
 c.broken=part;
 if(kind==='wing'||kind==='endplate'){
  c.box=true;
  part.cost=kind==='wing'?.034:.016;
  c.damage+=part.cost;
 }
}
function replaceWing(c){
 if(!c.broken?.cost)return;
 c.damage=Math.max(0,c.damage-c.broken.cost);c.broken=null;
 c.damageType=c.damage>.001?'Floor damage':null;
 note(drivers[c.i].code+' fitted a replacement front wing.');
}
function incident(type,who){let active=s.cars.filter(c=>!c.excluded&&!c.out&&!c.finish&&c.road==='track'&&c.v>35);if(!active.length)return;let c=who||active[Math.floor(Math.random()*active.length)],code=drivers[c.i].code;
 if(type==='limits'){c.warnings++;if(!isRace())c.invalid=true;else if(c.warnings%4===0)c.penalty=(c.penalty||0)+5;note(code+' exceeded track limits. '+(!isRace()?'Lap deleted.':c.warnings%4===0?'Five-second penalty.':'Warning '+c.warnings+'.'));return}
 const inReach=(a,b)=>a!==b&&Math.abs(a.d-b.d)<6.9&&Math.abs(a.lane-b.lane)<3.3;
 let partner=active.filter(o=>inReach(o,c)).sort((a,b)=>Math.abs(c.d-a.d)-Math.abs(c.d-b.d))[0];
 if(type==='contact'&&!partner){for(let a of active){let b=active.find(b=>inReach(a,b));if(b){c=a;partner=b;break}}}
 if(type==='contact'&&partner){let gap=partner.d-c.d,lat=partner.lane-c.lane;
 // At one tick of overlap the front corner clips the other car's rear wheel.
 
 recordBreak(c,Math.abs(lat)>1.8?'endplate':'wing',partner.lane-c.lane);c.damageType='Front wing damage';partner.damageType='Floor damage';partner.damage+=.023;c.slide=s.elapsed;c.slideDir=c.lane<partner.lane?-1:1;partner.slide=s.elapsed;partner.slideDir=-c.slideDir;c.v*=.52;partner.v*=.7;note('Contact between '+drivers[c.i].code+' and '+drivers[partner.i].code+'. Both cars have damage.');callFlag(Math.random()<.15?'Red':isRace()?'Safety car':'Yellow',45,c);incidentClip([c.i,partner.i],'Contact · front wing and floor damage',s.flag);return}
 if(type==='wing'||type==='endplate'){
  recordBreak(c,type,c.lane<0?-1:1);
  c.damageType=type==='wing'?'Front wing detached':'Front wing endplate lost';
  note(code+' lost part of the front wing. Box for repairs.');
  callFlag('Yellow',32,c);
  incidentClip([c.i],c.damageType+' / debris on track','Yellow');
  return
 }
 if(type==='axle'){
  recordBreak(c,'axle',c.lane<0?-1:1);c.damageType='Front suspension failure';
  c.damage+=.065;retireAtVerge(c,c.broken.side*(trackHalfWidth(c.d)+3),2.38);
  note(code+' stopped with broken front suspension. Retired.');
  callFlag(isRace()?'Safety car':'Yellow',45,c);
  incidentClip([c.i],'Front suspension failure / debris on track',s.flag);
  return
 }
 if(type==='failure'){c.damageType='Power unit failure';retireAtVerge(c,(c.lane<0?-1:1)*(trackHalfWidth(c.d)+3.0),3.1);note(code+(c.runoff.path?' took the escape road at T'+c.runoff.path.turn+'. Power unit failure. Retired.':' stopped with a mechanical failure. Retired.'));callFlag(isRace()&&Math.random()<.6?'Safety car':'Yellow',45,c);incidentClip([c.i],'Power unit failure · retired',s.flag);return}
 if(type==='red'){recordBreak(c,'axle',c.lane<0?-1:1);c.damage+=.045;c.damageType='Suspension damage';retireAtVerge(c,c.lane<0?-13.6:12.0,1.65);note(code+(c.runoff.path?' took the escape road at T'+c.runoff.path.turn+'. Broken suspension. Retired.':' hit the barrier. Broken suspension; retired.'));callFlag('Red',26,c);incidentClip([c.i],c.runoff.path?'Escape road at T'+c.runoff.path.turn+' / suspension failure':'Barrier impact · broken suspension · retired','Red');return}
 c.slide=s.elapsed;c.slideDir=Math.random()<.5?-1:1;c.v*=.45;c.damage+=.015;c.damageType='Underfloor damage';note(code+' ran wide and damaged the floor.');callFlag('Yellow',22,c);incidentClip([c.i],'Off track · underfloor damage','Yellow')
}
const sectorLabels={overall:'Session best',personal:'Personal best',slower:'No improvement',out:'Out lap',untimed:'Untimed',waiting:'Awaiting split'};
function sectorStatus(c,lap){
 if(isMonaco&&!isRace()&&lap>=0&&c.road==='pit'&&c.pitLap===lap)return 'untimed';
 if(c.outLap||c.exitLap===lap)return 'out';
 return c.invalid||c.pitLap===lap||c.recovery?'untimed':null;
}
// Compare the same timing line only, to the millisecond shown on the timing screen.
function sectorResult(c,i,value,at,forced,ownRow){
 if(forced)return {kind:forced,at};
 const ms=Math.round(value*1000);let personal=Infinity,overall=Infinity,holder;
 function consider(rival,v,mark){
  if(!Number.isFinite(v)||v<=0||mark&&(mark.at>at||mark.at===at&&rival.i>c.i||mark.kind==='out'||mark.kind==='untimed'))return;
  const m=Math.round(v*1000);if(rival===c)personal=Math.min(personal,m);
  if(m<overall){overall=m;holder=rival.i}
 }
 for(const rival of s.cars){
  for(const row of rival.laps){if(row!==ownRow&&(!row.tag||row.tag==='PIT'&&row.marks?.[i]))consider(rival,row.p[i],row.marks?.[i])}
  if(rival!==c&&!sectorStatus(rival,Math.floor(rival.d/L)))consider(rival,rival.parts[i],rival.marks?.[i])
 }
 const kind=ms<overall?'overall':ms<personal?'personal':'slower';
 const ref=kind==='overall'?overall:personal;
 return Number.isFinite(ref)?{kind,at,ref,id:kind==='overall'?holder:c.i}:{kind,at};
}
// Sector crossings in the same simulation tick are adjudicated in crossing-time order.
const pendingSplits=[];
function settleSplits(){
 pendingSplits.sort((a,b)=>a.mark.at-b.mark.at||a.c.i-b.c.i);
 for(const e of pendingSplits)Object.assign(e.mark,sectorResult(e.c,e.i,e.value,e.mark.at,e.forced,e.row));
 pendingSplits.length=0;
}
function score(c,old,dt){if(c.skipRestartLine){if(Math.floor(c.d/L)>Math.floor(old/L)){c.skipRestartLine=false;c.cross=c.lastSplit=s.elapsed;c.parts=[]}return}let lap=Math.max(0,Math.floor(old/L)),dx=c.d-old;if(dx<=0)return;
 for(let j=0;j<3;j++){let line=lap*L+splits[j];if(old<line&&c.d>=line){let t=s.elapsed-dt+dt*(line-old)/dx;c.parts[j]=t-c.lastSplit;c.lastSplit=t;
 const forced=sectorStatus(c,lap),mark={at:t,kind:forced};(c.marks??=[])[j]=mark;
 const event={c,i:j,value:c.parts[j],mark,forced,row:null};pendingSplits.push(event);if(j===2){let outLap=forced==='out';if((isRace()||isMonaco)&&c.road==='pit')c.exitLap=lap+1;c.outLap=isMonaco&&!isRace()&&c.road==='pit';c.form=Math.random();let row={n:lap+1,p:c.parts.slice(),marks:c.marks.slice(),t:t-c.cross,tag:outLap?'OUT':c.invalid?'DEL':c.pitLap===lap?'PIT':''};for(const e of pendingSplits)if(e.c===c&&!e.row)e.row=row;c.laps.push(row);if(!row.tag)c.best=c.best?Math.min(c.best,row.t):row.t;c.cross=t;c.parts=[];c.marks=[];c.invalid=false;if((isRace()&&(lap+1>=maxLaps()||s.winTime))||(!isRace()&&s.sessionTime>=duration())){if(isRace()&&!s.winTime){s.winTime=t;s.checkered=true;note('Chequered flag. '+drivers[c.i].code+' wins the Grand Prix.')}c.finish=t+(c.penalty||0);c.completed=lap+1;c.v=0;c.d=line}}}}
 const mini=Math.floor(c.d/35);if(mini>Math.floor(old/35)){c.mini[mini]=s.elapsed-dt*(c.d-mini*35)/dx;delete c.mini[mini-480]}
}
function end(){s.status='finished';let ranked=order().map(c=>c.i);if(s.stage===3){s.q1=ranked.slice(0,16);s.q1out=ranked.slice(16)}if(s.stage===4){s.q2=ranked.slice(0,10);s.q2out=ranked.slice(10)}if(s.stage===5)s.grid=[...ranked,...s.q2out,...s.q1out];if(s.stage<3)s.knowledge+=s.program==='Long run'?1.3:1;note(sessions[s.stage]+' complete. '+(s.cars[s.id].excluded?'Managed driver did not participate.':drivers[s.id].name+(s.cars[s.id].out?' retired.':' classified P'+(order().findIndex(c=>c.i===s.id)+1)+'.')));if(cut())note('Through to '+(s.stage===3?'Q2':'Q3')+': '+ranked.slice(0,cut()).map(i=>drivers[i].code).join(' · '));s.history[s.stage]={laps:s.cars.map(c=>c.laps),log:s.log.slice(),clips:s.clips||[]};persist()}
// Estimate drag reduction from the nearest on-track car at the start of the step.
function slipstream(c,field,d){
 let front=null,gap=115;
 for(const other of field){if(other.i===c.i)continue;
  const distance=mod(other.d-c.d,L);
  if(distance<gap){gap=distance;front=other}
 }
 if(!front||gap<5.5)return 0;
 const alignment=1-tunnelSmooth(.65,3.65,Math.abs(front.lane-c.lane));
 const speed=tunnelSmooth(145,250,Math.min(front.v,c.v));
 const straight=tunnelSmooth(210,285,Math.min(profile[Math.floor(d/4)],profile[Math.floor(mod(front.d,L)/4)]));
 return alignment*speed*straight*(1-tunnelSmooth(9,115,gap));
}
// The mesh extends 2.697 m either side of its origin. Allow for the front
// tyres sweeping out from the nominal 1.90 m width at full steering lock.
const carHalfLength=2.74;
function rollingWidth(c){
 if(c.garageMove||c.road==='pit'||c.recovery?.pit)return 1.11;
 const angle=Math.abs(c.steering||0);
 return Math.max(1,.84+.14*Math.cos(angle)+.36*Math.sin(angle));
}
function signedDistance(from,to){return mod(to-from+L/2,L)-L/2}
function trafficBody(c,d,lane,v,pit){
 const at=mod(d,L),index=Math.floor(at),sample=lapGeometry[index];
 const scale=pit?pitRatio[index]:shanghaiHairpin(at)?clamp(sample.scale-sample.turnRate*lane,.29,1.73):clamp(sample.scale-sample.turnRate*lane,.65,1.4);
 // Only the entry apron and the merge share asphalt with the race track.
 // The tunnel and pit straight lie on a separate surface.
 let roadLane=lane;
 if(pit){
  roadLane=null;
  if((at>=pitStart&&at<pitStart+65)||(at>(isMonaco||isShanghai?pitEnd-38:598)&&at<=pitEnd)){
   const p=pitRoad(at,lane),q=road(at);
   roadLane=(p.x-q.x)*Math.cos(q.yaw)-(p.z-q.z)*Math.sin(q.yaw);
  }
 }
 return {c,at,pit,lane,roadLane,scale,v,width:c?rollingWidth(c):1.10,
  advance:Infinity,speed:Infinity,minLane:-Infinity,maxLane:Infinity};
}
// Use one snapshot for all drivers. A car several laps down, a car in the
// service lane and the safety car must be considered even when not adjacent
// in the classification. All caps apply before timing, wear and fuel.
function trafficLimits(dt){
 const bodies=[],limits=[];
 for(const c of s.cars){
  if(c.excluded||c.finish||c.out||c.garageMove||c.road==='garage'||c.recovery?.garage)continue;
  const route=c.recovery||c;
  const body=trafficBody(c,route.d,route.lane,c.v,route.pit??(c.road==='pit'));
  bodies.push(body);limits[c.i]=body;
 }
 if(safetyCarOnCourse()){
  const sc=s.safety,pit=sc.phase==='exit';
  bodies.push(trafficBody(null,sc.d,pit?0:safetyLane(sc),sc.speed,pit));
 }
 for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
  const a=bodies[i],b=bodies[j];
  let delta=b.at-a.at;
  if(delta>L/2)delta-=L;
  if(delta< -L/2)delta+=L;
  if(Math.abs(delta)>135)continue;
  const crossing=a.pit!==b.pit;
  if(crossing&&(a.roadLane==null||b.roadLane==null))continue;
  const back=delta>=0?a:b,front=delta>=0?b:a;
  const side=crossing?front.roadLane-back.roadLane:front.lane-back.lane;
  const width=back.width+front.width+.23,space=Math.abs(side)-width;
  const gap=Math.abs(delta),length=(front.c?2*carHalfLength:carHalfLength+2.42)
   +(front.pit&&back.pit?(isMonaco?.86:.74):0);
  const scale=Math.min(front.scale,back.scale);
  const closing=(back.v/back.scale-front.v/front.scale)/3.6;
  const near=Math.min(gap,gap-closing*dt)*scale;
  // When travelling abreast each car can use half of the spare room.
  // Begin holding the line before either front wing reaches the rear axle.
  if(near<length+.85&&Math.abs(side)>1.30){
   const freedom=Math.max(0,space/2);
   const left=side>0?back:front,right=side>0?front:back;
   left.maxLane=Math.min(left.maxLane,left.lane+freedom);
   right.minLane=Math.max(right.minLane,right.lane-freedom);
  }
  // The curved Monaco apron compresses the gap on the inside of a bend.
  // Queue in the fast lane until the car ahead has stopped at its box.
  // Team-mates share the same crew and cannot be serviced side by side.
  const singleFile=back.pit&&front.pit&&front.c&&back.c&&!front.c.recovery?.parked&&
   (!front.c.service||(front.c.i>>1)===(back.c.i>>1));
  if(!back.c||(!singleFile&&(space>=0||(gap*scale<length-.15&&Math.abs(side)>1.3))))continue;
  const available=Math.max(0,gap*scale-length-.06);
  const braking=back.pit?9:24;
  const safeSpeed=3.6*Math.sqrt((front.v/3.6)**2+2*braking*available);
  back.speed=Math.min(back.speed,safeSpeed);
  const predicted=front.v*dt/3.6/front.scale;
  back.advance=Math.min(back.advance,Math.max(0,gap+predicted-(length+.06)/scale));
 }
 return limits;
}
function scheduledStop(c,lap){
 if(lap<0)return false;
 if(!isRace())return !s.checkered&&(c.box||lap-c.stintStart>=garagePlan(c))&&duration()-s.sessionTime>(isQ()?125:90);
 if(lap>=maxLaps()-1)return false;
 const automated=c.i!==s.id||s.auto==='Engineer';
 const target=c.i!==s.id?(isMonaco?25+c.i%16:18+c.i%13):s.auto==='Pit plan'?s.stop:automated?(isMonaco?[23,32,41,28,32]:[17,24,31,21,24])[c.t]:Infinity;
 return c.box||(!c.stops&&lap+1>=target)||(automated&&Math.max(...c.wear)>.84);
}
function advance(dt){
 recordFrame();s.elapsed+=dt;if(typeof raceWeather==='function'){applyConditions(raceWeather())}if(s.flag!=='Red'||!isQ())s.sessionTime+=dt;
 if(!isRace()&&!s.checkered&&s.sessionTime>=duration()){s.checkered=true;note('Chequered flag. Cars already on a lap may finish it.')}
 if(s.flag!=='Green'&&s.flag!=='Red'&&s.flag!=='Safety car'&&s.elapsed>=s.until){note(s.flag==='Red'?'Session restarted. Green flag.':'Track clear. Green flag.');s.flag='Green'}
 if(!s.winTime&&s.elapsed>=s.nextEvent&&s.flag==='Green'){let r=Math.random();incident(r<.36?'limits':r<.60?'contact':r<.71?'failure':r<.78?'axle':r<.86?'red':r<.93?'wing':'spin');s.nextEvent=s.elapsed+240+Math.random()*410}
 if(s.formation){formGrid(dt);separateField(dt);return}if(s.flag==='Red'){recovery(dt);separateField(dt);return}
 let field=[...s.cars].filter(c=>!c.excluded&&!c.finish&&!c.out&&c.road==='track').sort((a,b)=>b.d-a.d);
 const wakeField=field.map(({i,d,lane,v})=>({i,d,lane,v}));
 updateSC(dt,field);flagBackmarkers(field);
 const traffic=trafficLimits(dt);
 for(let c of s.cars){if(c.excluded||c.finish||c.out)continue;let old=c.d,oldV=c.v,d=mod(old,L),lap=Math.floor(old/L),mine=c.i===s.id;
 if(c.garageMove){
   const g=garageMotion(c);c.v=g.speed;c.tyreTravel=(c.tyreTravel||0)+g.speed*dt/3.6*(c.garageMove.out?1:-1);
   if(s.elapsed<c.garageMove.until)continue;
   const leaving=c.garageMove.out;c.garageMove=null;c.v=leaving?g.speed:0;
   if(leaving){c.d+=signedDistance(c.d,g.endD);c.lane=boxLane;c.slipHeading=0;c.lateralSpeed=0}else{c.d+=signedDistance(c.d,stall(c.i))}
  }if(c.road==='garage'){if(s.checkered){c.finish=s.elapsed;continue}if(s.elapsed<c.release||!freePitExit(c))continue;c.road='pit';c.fuel=isQ()?12:s.program==='Long run'&&c.i===s.id?26:16;c.energy=92;if(!c.laps.length&&!c.parts.length)c.cross=c.lastSplit=s.elapsed;c.outLap=true;c.pitLap=Math.floor(c.d/L);c.stintStart=c.pitLap+(isMonaco?1:0);c.garageMove={out:true,until:s.elapsed+releaseSeconds};continue}
 if(isRace()&&(s.elapsed<5+c.launch||s.elapsed<(c.restartWait||0)))continue;
 c.tow=0;let wanted=c.lane,vmax=0,mode=mine?s.pace:'Balanced';
 if(c.road==='pit'){
 let rel=d>pitStart?d-L:d,box=stall(c.i)+(!isRace()&&c.returning?garageEndOffset(c.i):0);wanted=(isMonaco?(c.served||!isRace()&&!c.returning):c.pitLap<0||(!isRace()&&lap===0))?0:boxLane*(1-tunnelSmooth(5,34,Math.abs(rel-box)));
 if(c.service>0){c.v=0;c.service-=dt;if(c.service<=0){c.service=0;c.serviceExit={at:s.elapsed,d:c.d,tyre:c.t};c.stops++;c.stint++;c.box=false;c.served=true;replaceWing(c);
 if(isRace()){fitTyres(c,nextCompound(c));note(drivers[c.i].code+' leaves the box on '+compounds[c.t]+' tyres.')}
 else{c.road='garage';c.garageMove={out:false,until:s.elapsed+releaseSeconds};c.release=s.elapsed+(isQ()?30:70)+c.i%9*3;c.returning=false;fitTyres(c,mine?s.tyre:(weatherTyre(s.weatherWet||0)??(isQ()?0:c.stint%3)));c.lane=boxLane}}continue}
 vmax=isMonaco?(rel<8?60:Math.min(126,70+(rel-8)*.39)):rel>315?104:80;if((isRace()||c.returning)&&!c.served&&rel<=box&&rel>box-35)vmax=Math.min(vmax,Math.max(4,Math.sqrt(2*7*(box-rel))*3.6));
 }else{
 let idx=field.indexOf(c),ahead=field[idx-1],gap=ahead?ahead.d-old:Infinity;
 let caution=(s.flag==='Safety car'||c.d<(c.scLine||-Infinity))||s.flag==='Yellow'&&sector(d)===s.sector;
 c.zone=caution?0:zoneAt(d);mode=mine?(isRace()&&s.auto==='Engineer'?(c.age>13?'Conserve':maxLaps()-lap<6?'Attack':'Balanced'):s.pace):'Balanced';
 let base=mix(profile[Math.floor(d/4)],profile[(Math.floor(d/4)+1)%profile.length],(d%4)/4)*(c.skill-c.damage+(mine?Math.min(s.knowledge,4)*.00045:0));let straight=base>245;let sessionGain=isRace()?lap*.055:s.sessionTime/duration()*4.1;
 let warmup=c.age<1.7?(1.7-c.age)*2.3:0;let driverForm=(c.form-.5)*1.9;
 base+=sessionGain+driverForm-warmup+(mine?(s.fuelMode==='Push'?1.6:s.fuelMode==='Lift & coast'?-2.0:0)+(s.ersMode==='Deploy'&&c.energy>2?3.5:s.ersMode==='Harvest'?-1.9:0):0);
 vmax=base-tyreLoss(c)+(2-Math.min(c.t,2))*1.3+(mode==='Attack'?3:mode==='Conserve'?-3:0)+7*(c.aeroTravel||0)+(mine&&s.setup==='Low drag'?(straight?4:-2):mine&&s.setup==='High downforce'?(straight?-3:3):0)+(mine&&!isRace()&&['Qualifying pace','Single flyer'].includes(s.program)?2:0);
 const wet=carWetness(c),tyreCost=c.t===4?Math.max(0,.66-wet)*.16:c.t===3?Math.max(0,.29-wet)*.17:wet*.17;
 vmax*=1-(straight?.07:.17)*wet-tyreCost;
 if(typeof weatherSpeedChange==='function')vmax+=weatherSpeedChange(c,d,straight);
 const circuitWet=s.weatherWet||0;
 if((!mine||s.auto==='Engineer')&&isRace()&&lap>0&&c.age>2.5&&(circuitWet>.42&&c.t<3||circuitWet>.87&&c.t===3||circuitWet<.12&&c.t>=3))c.box=true;
 if(!caution){c.tow=slipstream(c,wakeField,d);vmax+=11*c.tow}
 let physicalFront=ahead,physicalGap=gap;
 if(isRace()&&field.length&&field[0].d-field.at(-1).d>L-115){for(let rival of field){if(rival===c)continue;let proximity=mod(rival.d-old,L);if(proximity<physicalGap){physicalGap=proximity;physicalFront=rival}}}
 let neighbour=field.find(o=>o!==c&&Math.abs(signedDistance(old,o.d))<9);
 const normalLine=raceLane(d,c.i,c);wanted=old<65&&isRace()?c.lane:normalLine;
 const attack=mode==='Attack',launchRange=attack?68:41;
 if(!caution&&physicalFront&&physicalGap<launchRange&&!(c.passUntil>old)&&
    (c.v>physicalFront.v+(attack?-.8:1.2)||physicalGap<(attack?25:14))&&(!neighbour||neighbour===physicalFront)){
  c.passSide=c.lane-physicalFront.lane>1.2?1:physicalFront.lane-c.lane>1.2?-1:physicalFront.lane>=0?-1:1;
  c.passUntil=old+(attack?135:95);c.passStart=old;c.passTarget=physicalFront.i;
 }
 if(caution)c.passUntil=0;
 if(!caution&&c.passUntil>old){
  const rival=s.cars[c.passTarget],nearRival=rival&&!rival.out&&rival.road==='track'&&Math.abs(signedDistance(old,rival.d))<16;
  if(nearRival)c.passUntil=Math.max(c.passUntil,old+32);
  const room=trackHalfWidth(d)-1.25;
  const line=nearRival?c.passSide>0?Math.max(normalLine,rival.lane+2.75):Math.min(normalLine,rival.lane-2.75):normalLine*.55+c.passSide*3.15;
  const blend=tunnelSmooth(0,attack?15:25,old-(c.passStart??old-26))*(1-tunnelSmooth(0,30,30-(c.passUntil-old)));
  wanted=mix(normalLine,clamp(line,-room,room),blend);
  if(physicalFront&&physicalGap<16&&Math.abs(c.lane-physicalFront.lane)<2.1)vmax=Math.min(vmax,Math.max(16,physicalFront.v+(physicalGap-7)*1.8));
 }else if(neighbour&&Math.abs(signedDistance(old,neighbour.d))<7&&(!neighbour.passUntil||neighbour.passUntil<neighbour.d)){
  const side=c.lane===neighbour.lane?(c.i<neighbour.i?-1:1):Math.sign(c.lane-neighbour.lane);
  wanted=side>0?Math.max(wanted,neighbour.lane+2.55):Math.min(wanted,neighbour.lane-2.55)
 }
 if(s.flag==='Green'&&c.road==='track'&&s.elapsed<(c.yieldUntil||0)){wanted=c.yieldLane;vmax*=.907;c.passUntil=0}
 if(physicalFront?.blueFor===c.i){wanted=-physicalFront.yieldLane*.75}
 if(caution){
  c.zone=0;
  if(s.flag==='Yellow')vmax=Math.min(145,vmax*.75);
  else{
   vmax=neutralPace(c,field);
   if(isMonaco)vmax=Math.min(vmax,profile[Math.floor(d/4)]*.91);
   // Reserve one continuous passing lane through the whole train. Switching
   // sides at every apex can pin a waved-through car against a slower queue.
   if(s.safety?.greenLamp)wanted=c.wavePast?3.35:-1.55;
  }
  if(!c.wavePast&&ahead&&!ahead.wavePast&&gap<10)vmax=Math.min(vmax,Math.max(0,ahead.v-(10-gap)*3));
 }
 }
 const approachingPit=c.road==='track'&&d>=pitStart-205&&d<pitStart&&scheduledStop(c,lap);
 if(c.road==='track'){
  if(approachingPit){
   wanted=mix(wanted,entryLane,tunnelSmooth(pitStart-205,pitStart-45,d));
   vmax=Math.min(vmax,3.6*Math.sqrt(((isMonaco?60:80)/3.6)**2+20*Math.max(0,pitStart-d-5)));
  }
  if(c.joinedAt!=null&&old-c.joinedAt<65)wanted=mix(mergeLane,wanted,tunnelSmooth(0,65,old-c.joinedAt));
 }
 if(c.slide!=null&&s.elapsed-c.slide<2)wanted=(c.slideDir||1)*5.4;c.aeroTravel=s.rainLock?0:clamp((c.aeroTravel||0)+(c.zone?1:-1)*dt/wingTime(c.i,s.stage),0,1);let priorLane=c.lane;
 const mps=c.v/3.6,track=c.road==='track',look=clamp(7+mps*.14,7,19);
 const slope=track?(raceLane(d+look,c.i,c)-raceLane(d-look,c.i,c))/(look*2):0;
 const normal=track?raceLane(d,c.i,c):0;
 const feed=track&&(c.slide==null||s.elapsed-c.slide>2)&&Math.abs(wanted-normal)<1.5&&(!isRace()||old>65)?mps*slope:0;
 const maxSide=Math.min(track?8.8:2.5,mps*.26),targetRate=clamp(feed+(wanted-c.lane)*(track?1.7:1.45),-maxSide,maxSide);
 const latAcc=clamp((targetRate-(c.lateralSpeed||0))*5.4,-10.8,10.8);
 c.latAccel=mix(c.latAccel||0,latAcc,1-Math.exp(-dt*7));
 c.lateralSpeed=clamp((c.lateralSpeed||0)+c.latAccel*dt,-maxSide,maxSide);
 const limit=traffic[c.i];
 c.lane+=c.lateralSpeed*dt;
 if(limit){
  vmax=Math.min(vmax,limit.speed);
  const allowed=clamp(c.lane,limit.minLane,limit.maxLane);
  if(allowed!==c.lane){c.lane=allowed;c.lateralSpeed=(allowed-priorLane)/dt;c.latAccel=0}
 }
 if(track){
  const clearance=shanghaiHairpin(d)?1.04+1.18*(1-tunnelSmooth(11,41,Math.abs(d-turns[13]))):isMonaco?1.26+Math.min(.35,Math.abs(lapGeometry[Math.floor(d)].turnRate)*4):1.03;
  c.lane=clamp(c.lane,-trackHalfWidth(d)+clearance,trackHalfWidth(d)-clearance);
 }
 c.slipHeading=Math.atan2(c.lateralSpeed,Math.max(1,mps));
 if(!track&&!c.served&&(isRace()||c.returning)&&(!limit||boxLane<=limit.maxLane&&boxLane>=limit.minLane)){
  const box=stall(c.i)+(isRace()?0:garageEndOffset(c.i)),gap=box-(pitStation(c.d)-L);
  if(gap>=0&&gap<8){
   const f=tunnelSmooth(0,8,gap);
   c.lane=mix(boxLane,c.lane,f);c.slipHeading*=f;c.lateralSpeed*=f
  }
 }const brakingCapacity=c.road==='track'?3.6*(18+Math.min(26,mps*mps*.0039)):49;
 c.v+=clamp(vmax-c.v,-dt*brakingCapacity*(1-carWetness(c)*(c.t>=3?.16:.35)),dt*((c.v<95?53:c.v<180?47:c.v<235?32:c.v<290?20:13)+2.7*c.tow));c.v=Math.max(0,c.v);
 let step=c.v*dt/3.6;if(c.road==='pit')step/=pitRatio[Math.floor(d)%L];else if(s.flag==='Green'&&!(c.d<(c.scLine||-Infinity)))step=advanceOnLine(d,c.lane,step,c.lane-priorLane);
 if(limit&&step>limit.advance){
  c.v*=limit.advance/step;
  step=limit.advance;
 }
 c.d+=step;
 if(track&&!c.wavePast&&s.flag==='Safety car'&&['queue','in'].includes(s.safety?.phase)){
  const clearance=mod(s.safety.d-old,L)-7;
  if(step>clearance){c.d=old+Math.max(0,clearance);c.v=Math.min(c.v,s.safety.speed)}
 }
 if(c.road==='track'&&isRace()&&field.indexOf(c)>0){let front=field[field.indexOf(c)-1],neutral=(s.flag==='Safety car'||c.d<(c.scLine||-Infinity))||s.flag==='Yellow'&&sector(d)===s.sector;
  if(front.d>=old&&neutral&&!c.wavePast&&!front.wavePast&&c.d>front.d-6.3){c.d=Math.max(old,front.d-6.3);c.v=Math.min(c.v,front.v)}}
 step=c.d-old;
 if(track){
  const before=road(old,priorLane),here=road(c.d,c.lane),dx=here.x-before.x,dz=here.z-before.z,dist=Math.hypot(dx,dz);
  if(dist>.005){
   const hairpin=shanghaiHairpin(d);
   const chicane=hairpin||(isMonaco?lapGeometry[Math.floor(d)].turnRate**2>.00018:d>turns[5]-95&&d<turns[6]+92);
   const lookahead=hairpin?Math.min(3,mps*.066):isMonaco?Math.min(4,Math.max(1.1,mps*.055)):4;
   const preview=chicane?road(c.d+lookahead,c.lane+lookahead*c.lateralSpeed/Math.max(8,mps)):null;
   const direction=chicane?Math.atan2(preview.x-before.x,preview.z-before.z):Math.atan2(dx,dz),previous=Number.isFinite(c.bodyYaw)&&Math.abs(old-c.headingAt)<12?c.bodyYaw:before.yaw;
   const change=Math.atan2(Math.sin(direction-previous),Math.cos(direction-previous));
   const rotation=clamp(change*(1-Math.exp(-dt*36)),-dt*3.5,dt*3.5);
   c.bodyYaw=Math.atan2(Math.sin(previous+rotation),Math.cos(previous+rotation));c.headingAt=c.d;
   const tyreAngle=clamp(Math.atan(3.4*rotation/dist),-.47,.47);
   c.steering=mix(c.steering||0,tyreAngle,1-Math.exp(-dt*9));
  }
 }else{c.bodyYaw=null;c.headingAt=null;c.steering=null}
 if(c.road==='pit'){let rel=d>pitStart?d-L:d,arrival=stall(c.i)+(!isRace()&&c.returning?garageEndOffset(c.i):0);
 if((isRace()||c.returning)&&!c.served&&rel<=arrival&&rel+step>=arrival){c.d=old+arrival-rel;c.lane=boxLane;c.lateralSpeed=0;c.latAccel=0;c.slipHeading=0;c.steering=0;c.service=2.1+Math.random()*1.1+(c.broken?.cost?5.2:0);c.serviceLength=c.service;c.v=0;}
 if(rel<pitEnd&&rel+step>=pitEnd){c.road='track';c.lane=mergeLane+c.lane;c.bodyYaw=pitRoad(pitEnd).yaw;c.headingAt=c.d;c.lateralSpeed=0;c.joinedAt=c.d}
 }else if(approachingPit&&d+step>=pitStart){
  c.road='pit';c.lane=clamp(c.lane-entryLane,-3.4,3.4);c.lateralSpeed=0;c.slipHeading=0;
  c.returning=!isRace();c.served=false;c.pitLap=lap;c.zone=0;
  note(drivers[c.i].code+' enters the pit lane.');
 }
 c.tyreTravel=(c.tyreTravel||0)+Math.max(0,c.v*dt/3.6);c.brake=clamp((oldV-c.v)/(dt*37),0,1);c.throttle=c.brake>.1?0:clamp(.54+(c.v-oldV)/(dt*25),0,1);powerDelta(c,Math.max(0,c.d-old),dt,mine);if(c.fuel<=0){if(isRace()){c.damageType='Out of fuel';retireAtVerge(c,c.lane<0?-10:10,3.1);note(drivers[c.i].code+' stopped · out of fuel.');continue}else c.box=true}rubber(c,Math.max(0,c.d-old),dt,oldV,mode,cornerLoads[Math.floor(d/4)]);score(c,old,dt);
 }
 settleSplits();separateField(dt);if(s.cars.every(c=>c.excluded||c.finish||c.out))end()
}
function rawPose(c){if(c.replayPose)return c.replayPose;if(c.gridRun)return c.road==='pit'?pitRoad(c.gridRun.d,c.lane):road(c.gridRun.d,c.lane);if(c.runoff){let m=runoffPose(c),p=c.runoff.path?disabledCar(c.runoff.path,m.progress):c.runoff.pit?pitRoad(mod(m.d,L),m.lane):road(m.d,m.lane),lift=roadsideLift(c);if(lift){p.x+=lift.carX;p.z+=lift.carZ;p.y+=lift.lift*.95+(lift.carY||0);p.yaw=lift.carYaw}return p}if(c.recovery){let r=c.recovery;if(c.garageMove||r.garage||r.parked&&c.road==='garage')return garageMotion(c);return r.pit?pitRoad(mod(r.d,L),r.lane):road(r.d,r.lane)}if(c.road==='garage'||c.garageMove)return garageRoute(c);
 const track=c.road==='track',station=track?c.d:pitStation(c.d),sample=track?road:pitRoad;
 const p=sample(station,c.lane);
 if(!track&&c.service>0)return p;
 if(track&&Number.isFinite(c.bodyYaw)&&Math.abs(c.d-c.headingAt)<14)p.yaw=c.bodyYaw;
 else{
  const a=sample(station-3),b=sample(station+3);
  p.yaw=Math.atan2(b.x-a.x,b.z-a.z)+(c.slipHeading||0);
 }
 return p;
}

function dispatchSC(restart=false){
 let leader=order().find(c=>!c.out&&!c.finish);if(!leader)return;
 for(let c of s.cars){let lap=Math.floor(c.d/L);c.scEligibility=(lap+(mod(c.d,L)<pitStart?2:3))*L;c.wasLapped=null;c.wavePast=false}
 const traffic=s.cars.filter(c=>c.road==='pit'&&!c.out&&!c.finish&&!c.excluded);
 let release=isMonaco?122:280;
 while(release<(isMonaco?210:isShanghai?421:550)&&traffic.some(c=>Math.abs(signedDistance(release,c.d))<11))release+=11;
 s.safety={phase:'exit',d:Math.floor(leader.d/L)*L+release,speed:0,entry:0,lights:true,restart,notice:'SAFETY CAR DEPLOYED'};
}
function safetyCarOnCourse(){return !!s.safety&&!['pit','parked'].includes(s.safety.phase)}
function safetyLane(sc){
 return sc.phase==='in'&&sc.entry-sc.d<130?entryLane*tunnelSmooth(0,115,130-(sc.entry-sc.d)):sc.joinAt!=null?mergeLane*(1-tunnelSmooth(0,65,sc.d-sc.joinAt)):0;
}
function safetyPose(){const sc=s.safety;if(!sc)return null;const d=mod(sc.d,L),rel=d>=pitStart?d-L:d;
 if(['exit','pit','parked'].includes(sc.phase))return pitRoad(d,sc.phase==='parked'?pitBoxSide*6:sc.phase==='pit'?pitBoxSide*6*clamp((rel-15)/180,0,1):0);
 return road(sc.d,safetyLane(sc))
}
// While collecting the field, let the leading racer's speed and actual gap
// constrain the pace. A slow or stopped leader must be able to catch the car.
function safetyPace(leader,gap,cruise){
 if(!leader)return 32;
 const correction=clamp((gap-18)*1.5,-25,48);
 return clamp(Math.min(cruise,leader.v-correction),0,cruise);
}
function updateSC(dt,field){
 let sc=s.safety;if(s.flag==='Safety car'&&!sc){dispatchSC();sc=s.safety}if(!sc)return;
 let leader=field[0],loc=mod(sc.d,L);if(sc.phase==='exit'){
 // If the entire field boxes under caution, the first car in the exit
 // queue must also be able to release the safety car.
 const toExit=pitEnd-loc;
 if(!leader)leader=order().find(c=>!c.out&&!c.finish&&c.road==='pit');
 const leaderDistance=leader?mod(pitEnd-leader.d,L):Infinity;
 if(!sc.restart&&leaderDistance<205&&leaderDistance>12&&toExit<52)sc.releaseExit=true;
 const wait=!sc.restart&&!sc.releaseExit;
 const gateSpeed=wait?3.6*Math.sqrt(12*Math.max(0,(toExit-12)*pitRatio[Math.floor(loc)])):78;
 sc.speed+=clamp(Math.min(78,gateSpeed)-sc.speed,-48*dt,23*dt);
 sc.d+=sc.speed/3.6*dt/pitRatio[Math.floor(loc)];
 if(mod(sc.d,L)>=pitEnd){sc.phase='queue';sc.d=leader?leader.d+mod(sc.d-leader.d,L):sc.d;sc.joinAt=sc.d}
 }else if(sc.phase==='pit'){
 let rel=loc>=pitStart?loc-L:loc;sc.speed+=clamp((rel>180?Math.max(4,Math.sqrt(Math.max(0,205-rel))*9):78)-sc.speed,-50*dt,22*dt);
 sc.d+=sc.speed/3.6*dt/pitRatio[Math.floor(loc)];if(rel>=205){sc.phase='parked';sc.speed=0}
 }else if(sc.phase!=='parked'){
 // Once cars have been waved through, the race leader may be at the back
 // of the physical queue. Waiting for that car would block the entire train.
 let head=leader,headGap=leader?mod(sc.d-leader.d,L):Infinity;
 if(sc.phase==='in'||sc.waveLap!=null){
  head=null;headGap=Infinity;
  for(const car of field){
   if(car.wavePast)continue;
   const distance=mod(sc.d-car.d,L);
   if(distance<headGap){head=car;headGap=distance}
  }
 }
 const spread=field.some(c=>mod(sc.d-c.d,L)>55+field.length*18);
 const cruise=safetyCruise(loc,spread);
 const leaving=sc.phase==='in'&&sc.entry-sc.d<190;
 const target=leaving?safetyCruise(loc):safetyPace(head,headGap,cruise);
 sc.speed+=clamp(target-sc.speed,-32*dt,16*dt);sc.d+=sc.speed*dt/3.6;
 let ranks=field.map(c=>mod(sc.d-c.d,L)).sort((a,b)=>a-b);
 let queued=leader&&mod(sc.d-leader.d,L)<54&&ranks.every((v,i)=>v-(ranks[i-1]||0)<54)&&!s.cars.some(c=>!c.excluded&&!c.out&&!c.finish&&c.road==='pit');
 let finalLap=leader&&leader.d>=(maxLaps()-1)*L;
 let leaderGap=leader?mod(sc.d-leader.d,L):Infinity;
 if(sc.phase==='queue'&&leaderGap<420&&!sc.waveLap){for(let other of field){let g=mod(sc.d-other.d,L);if(other!==leader&&g<leaderGap-3&&g<70&&!other.wavePast){other.wavePast=true;other.waveTarget=other.d+g;other.waveBase=sc.d-other.waveTarget;sc.greenLamp=true}}}
 
 for(let c of field)if(c.wasLapped==null&&c.d>=c.scEligibility)c.wasLapped=leader.d-c.d>=L;
 if(sc.phase==='queue'&&leader&&sc.waveLap==null&&!finalLap&&s.elapsed>=s.until&&ranks[0]<54&&ranks.every((v,i)=>v-(ranks[i-1]||0)<54)){
 let lapped=field.filter(c=>c.wasLapped);if(lapped.length){
 sc.waveLap=Math.floor(sc.d/L);sc.greenLamp=true;sc.notice='LAPPED CARS MAY NOW OVERTAKE';note(sc.notice+'. Rejoin the back of the queue.');
 for(let c of lapped){c.wavePast=true;c.waveTarget=c.d+mod(sc.d-c.d,L);c.waveBase=sc.d-c.waveTarget}
 }}
 for(let c of field)if(c.wavePast&&c.d-sc.d+(c.waveBase||0)>7)c.wavePast=false;
 if(sc.greenLamp&&!field.some(c=>c.wavePast)){sc.greenLamp=false;sc.notice='SAFETY CAR DEPLOYED'}
 let followingLap=sc.waveLap!=null&&Math.floor(sc.d/L)>sc.waveLap&&!sc.greenLamp;
 if(sc.phase==='queue'&&((!sc.greenLamp&&s.elapsed>=s.until&&(sc.waveLap!=null?followingLap:queued&&!field.some(c=>leader.d-c.d>L&&c.wasLapped==null)))||finalLap)&&loc<pitStart-90){
 sc.phase='in';sc.lights=false;sc.entry=sc.d-mod(sc.d,L)+pitStart;sc.notice='SAFETY CAR IN THIS LAP';note(sc.notice+'. Lights out. The leader controls the pace.');
 }
 if(sc.phase==='in'&&sc.d>=sc.entry){sc.phase='pit';sc.notice='SAFETY CAR IN PIT LANE';note(sc.notice+'. Hold position until the control line.');
 for(let c of s.cars)if(!c.excluded&&!c.out&&!c.finish)c.scLine=(Math.floor(c.d/L)+1)*L}
 }
 if(s.flag==='Safety car'&&['pit','parked'].includes(sc.phase)&&!s.winTime&&leader&&leader.d>=leader.scLine){s.flag='Green';note(leader.d>=maxLaps()*L?'Chequered flag.':'Green track. Racing resumes individually at the control line.')}
 s.scDist=sc.d
}
function neutralPace(c,field){
 let sc=s.safety,p=mod(c.d,L),best=Infinity,v=120;
 for(const o of field)if(o!==c&&!o.wavePast){
  const g=mod(o.d-c.d,L);
  // A pair side by side but a lap apart can have an identical station.
  // Give one priority so they cannot both slow down to follow each other.
  if(g<.1&&(o.d<c.d||o.d===c.d&&o.i>c.i))continue;
  if(g<best){best=g;v=o.v}
 }
 if(c.wavePast)return Math.min(218,profile[Math.floor(p/4)]*.87);if(sc&&['in','queue'].includes(sc.phase)){let gap=mod(sc.d-c.d,L);if(gap<best){best=gap;v=sc.speed}}
 let leading=sc?.phase==='in'&&c===field[0]&&sc.entry-sc.d<190,limit=leading?145:206;
 return best<105?clamp(v+(best-(leading?48:13))*1.25,18,limit):limit;
}
// Oriented chassis footprints. Resolve geometric contact in the horizontal plane only on the same level.
function overlapVector(a,b){
 let dx=b.x-a.x,dz=b.z-a.z;if(Math.abs(dx)>6||Math.abs(dz)>6||Math.abs(a.y-b.y)>1.5)return null;
 let overlap=Infinity,nx=0,nz=0;
 for(let n of [[a.fx,a.fz],[a.fz,-a.fx],[b.fx,b.fz],[b.fz,-b.fx]]){
 let [x,z]=n,extent=p=>p.halfL*Math.abs(p.fx*x+p.fz*z)+p.halfW*Math.abs(p.fz*x-p.fx*z);
 let along=dx*x+dz*z,depth=extent(a)+extent(b)-Math.abs(along);if(depth<=.00001)return null;
 if(depth<overlap){overlap=depth;let sign=along>=0?1:-1;nx=sign*x;nz=sign*z}}
 return [nx*(overlap+.006),nz*(overlap+.006)]
}
function collisionShape(c){
 const p=c?rawPose(c):safetyPose();
 const drift=c?.slide==null?0:Math.sin(Math.PI*clamp((s.elapsed-c.slide)/2,0,1))*(c.slideDir||0)*.5;
 const fixed=!c||c.service>0||c.recovery?.parked||c.road==='garage'&&!c.garageMove||c.out&&recoveryAge(c)>=0;
 return {c,x:p.x+(c?.contactX||0),z:p.z+(c?.contactZ||0),y:p.y,
  fx:Math.sin(p.yaw+drift),fz:Math.cos(p.yaw+drift),
  halfL:c?carHalfLength:2.42,halfW:c?rollingWidth(c):1.1,fixed};
}
function displaceBody(body,other,dx,dz){
 const c=body.c;
 if(!c||dx===0&&dz===0)return;
 body.x+=dx;body.z+=dz;
 c.contactX+=dx;c.contactZ+=dz;
 if(dx*body.fx+dz*body.fz<-.015)c.v=Math.min(c.v,other.c?.v??s.safety?.speed??c.v);
}
// Feed the correction back into the driving line. Only the small longitudinal
// residue is eased away visually, without rewriting a recorded timing split.
function absorbSideContact(c){
 if(c.out||c.garageMove||c.road==='garage'||c.service>0||c.recovery?.parked)return;
 if(!c.contactX&&!c.contactZ)return;
 const route=c.recovery||c,d=c.gridRun?.d??route.d;
 const pit=route.pit??(c.road==='pit'),yaw=pit?pitRoad(mod(d,L)).yaw:road(d).yaw;
 const x=Math.cos(yaw),z=-Math.sin(yaw),side=c.contactX*x+c.contactZ*z;
 const half=pit?3.45:trackHalfWidth(d)-1.03;
 const move=clamp(route.lane+side,-half,half)-route.lane;
 route.lane+=move;
 c.contactX-=move*x;c.contactZ-=move*z;
 if(move*c.lateralSpeed<0){c.lateralSpeed=0;c.latAccel=0}
 if(Math.abs(c.contactX)+Math.abs(c.contactZ)<1e-5)c.contactX=c.contactZ=0;
}
function separateField(dt){
 const shapes=[],decay=Math.exp(-dt*3);
 for(const c of s.cars){
  if(c.finish||c.excluded||clearedFromTrack(c))continue;
  c.contactX=(c.contactX||0)*decay;c.contactZ=(c.contactZ||0)*decay;
  shapes.push(collisionShape(c));
  if(c.out){
   const rig=roadsideLift(c);
   if(rig)shapes.push({c:null,x:rig.x,y:rig.y,z:rig.z,fx:Math.sin(rig.yaw),fz:Math.cos(rig.yaw),halfL:1.93,halfW:1.12,fixed:true});
  }
 }
 if(safetyCarOnCourse())shapes.push(collisionShape(null));
 for(let iter=0;iter<64;iter++){
  let touching=false;
  shapes.sort((a,b)=>a.x-b.x);
  for(let i=0;i<shapes.length;i++){
   const a=shapes[i];
   for(let j=i+1;j<shapes.length;j++){
    const b=shapes[j];
    if(b.x-a.x>6)break;
    if(!a.c&&!b.c)continue;
    const dep=overlapVector(a,b);
    if(!dep)continue;
    touching=true;
    const weight=!a.c?0:!b.c?1:a.fixed===b.fixed ? .5 : a.fixed?0:1;
    displaceBody(a,b,-dep[0]*weight,-dep[1]*weight);
    displaceBody(b,a,dep[0]*(1-weight),dep[1]*(1-weight));
   }
  }
  if(!touching)break;
 }
 for(const body of shapes)if(body.c)absorbSideContact(body.c);
}
function pose(c){let p=rawPose(c);if(c.replayPose)return p;return {...p,x:p.x+(c.contactX||0),z:p.z+(c.contactZ||0)}}

function lapDeficit(car,leader){
 if(!leader||car===leader)return 0;
 if(car.finish&&leader.finish)return Math.max(0,leader.completed-car.completed);
 return Math.max(0,Math.floor((leader.d-car.d+.0001)/L));
}
function flagBackmarkers(field){
 for(let car of s.cars){car.blueFor=null;car.blueSide=0}
 if(!isRace()||s.flag!=='Green'||field.length<2)return;
 const front=field[0];for(let slow of field){if(front.d-slow.d<L-115||slow.d<(slow.scLine||-Infinity))continue;
 let chosen=null,nearest=Infinity;for(let fast of field){let delta=fast.d-slow.d;if(delta<L-115)break;let n=Math.round(delta/L),distance=n*L-delta;
 if(n<1||distance<=0||distance>Math.min(115,Math.max(33,fast.v/3.6*1.3))||distance>=nearest)continue;
 chosen=fast;nearest=distance}
 if(!chosen)continue;
 let prior=slow.yieldId===chosen.i&&slow.yieldUntil>s.elapsed;
 if(!prior){let ideal=raceLane(slow.d+42,chosen.i);slow.yieldLane=ideal>=0?-3.95:3.95;slow.yieldId=chosen.i}
 slow.yieldUntil=s.elapsed+1.1;slow.blueFor=chosen.i;slow.blueSide=slow.yieldLane;
 }
}
