// Visual approximations from 2026 track photographs. Dimensions in model metres.
// Entry: inner and outer edge, floor and roof of the inlet, corner exponent,
// upper-lip lead (+Z), then droop at the outboard edge.
const coolingPackages={
 'Mercedes':{mouth:[.33,.805,.47,.625,3.1,-.094,-.012],flank:[.825,.36,.615,.52,.20,.052]},
 'Red Bull Racing':{mouth:[.345,.748,.435,.636,3.1,.028,.042],flank:[.814,.31,.66,.44,.24,.07]},
 'Ferrari':{mouth:[.319,.796,.41,.626,3.2,.055,.034],flank:[.82,.32,.664,.39,.24,.058]},
 'McLaren':{mouth:[.327,.784,.49,.615,3.6,.084,-.016],flank:[.813,.365,.629,.43,.23,.044]},
 'Racing Bulls':{mouth:[.337,.766,.434,.628,2.5,.037,-.059],flank:[.826,.295,.665,.48,.25,.066]},
 'Haas':{mouth:[.325,.776,.45,.633,5.1,.014,.002],flank:[.804,.31,.65,.45,.22,.029]},
 'Audi':{mouth:[.337,.441,.335,.686,3.6,.018,.004],flank:[.821,.255,.666,.32,.38,.032]},
 'Alpine':{mouth:[.325,.773,.413,.643,2.35,.035,-.014],flank:[.817,.253,.68,.49,.21,.102]},
 'Williams':{mouth:[.326,.804,.404,.653,3.65,-.058,-.009],flank:[.837,.272,.687,.54,.24,.043]},
 'Aston Martin':{mouth:[.337,.786,.502,.663,3.4,-.111,.028],flank:[.803,.409,.67,.43,.19,.079]},
 'Cadillac':{mouth:[.329,.797,.495,.62,3.4,.004,-.024],flank:[.811,.302,.632,.52,.22,.029]}
};

// Replace the coupled floor and sidepod assemblies while keeping the donor
// suspension, cockpit, livery mapping and moving-wing component numbers.
function coolingGeometry(T,base,name,level){
 const spec=coolingPackages[name],count=level===0?48:level===1?28:20;
 const original=base.g,originalID=base.part,positions=Array.from(original.attributes.position.array),normals=Array.from(original.attributes.normal.array),ids=originalID.slice(),indices=[];
 for(let k=0;k<original.index.count;k+=3){
  const a=original.index.array[k],part=originalID[a];if(part!==5&&part!==6&&part!==7)indices.push(a,original.index.array[k+1],original.index.array[k+2]);
 }
 const newStart=ids.length;
 buildTeamFloor(name,level,(x,y,z,id)=>{positions.push(x,y,z);normals.push(0,0,0);return ids.push(id)-1},indices);
 function ring(make,id){
  const ring=[];
  for(let j=0;j<count;j++){const a=j*2*Math.PI/count;ring.push(ids.length);positions.push(...make(Math.cos(a),Math.sin(a)));ids.push(id);normals.push(0,0,0)}
  return ring
 }
 function strip(a,b,reverse){
  for(let i=0;i<count;i++){const k=(i+1)%count;
   if(reverse)indices.push(a[i],b[k],b[i],a[i],a[k],b[k]);else indices.push(a[i],b[i],b[k],a[i],b[k],a[k]);
  }
 }
 const power=(v,e)=>Math.sign(v)*Math.abs(v)**(2/e);
 const lerp=(a,b,f)=>a+(b-a)*f;
 const inletScale=.75;
 // A rolled lip turns into an inset carbon throat, capped behind the leading edge.
 function duct(make,side,id,depth){
  const loops=[[1,0,id],[.975,.009,id],[.932,.006,-1],[.901,-.025,-1],[.80,-depth,-1],[.794,-depth-.002,-2],[.001,-depth-.002,-2]].map(([r,z,i])=>ring((x,y)=>make(x,y,r,z),i));
  for(let k=1;k<loops.length;k++)strip(loops[k-1],loops[k],side>0);
  return loops[0]
 }
 const [xi,xo,bot,top,exp,bite,tilt]=spec.mouth,[width,belly,deck,tail,delay,gully]=spec.flank;
 for(const sign of [-1,1]){
  const id=sign>0?5:6;
  function mouth(c,s,r=1,dz=0){
   const u=power(c,exp),v=power(s,exp),f=(1+u)/2;
   const blend=Math.max(0,Math.min(1,(f-.235)/.32));
   const ferrari=name==='Ferrari'?(.125*blend*blend*(3-2*blend)*Math.max(0,-v)):0;
   const sweep=name==='Red Bull Racing'?.139*f*f:name==='Ferrari'?.071*(1-f):name==='Racing Bulls'?.096*f:0;
   return [sign*((xi+xo)/2+(xo-xi)*u*r*inletScale/2),(bot+top)/2+((top-bot)*v/2+tilt*(f-.5)+ferrari)*r*inletScale,.452+(bite*v+dz-.036*f*f-sweep)*inletScale];
  }
  let prev=duct(mouth,sign,id,.102);
  if(name==='Audi'||name==='Red Bull Racing'){
   // A tapered fairing sweeps from the tub into the leading flank.
   const low=name==='Audi',length=low?.64:.36;
   let previous=null;
   for(let k=0;k<=14;k++){const f=k/14,w=Math.sin(Math.PI*f)**.65;
    const row=ring((c,s)=>[sign*(lerp(low?.385:.48,low?.774:.79,f)+.039*w*c),
     (low?.31:.622)+(low?.014:.019)*w*s+(low?.017:.029)*Math.sin(Math.PI*f),
     (low?.46:.37)-length*f+.053*w*c],id);
    if(previous)strip(previous,row,sign<0);previous=row;
   }
  }
  // Cross sections describe the shoulder, undercut, top channel and rear taper.
  const sections=[
   [.452,xi,xo,bot,top,0], [.245,.296,lerp(xo,width,name==='Audi'?.13:.84),lerp(bot,belly,.48),lerp(top,deck,.76),.36],
   [-delay,.264,width,belly,deck,1],[-.64,.258,width-(name==='Ferrari'?.068:name==='Red Bull Racing'?.017:.035),belly-(name==='Ferrari'?.015:.073),deck-(name==='Audi'?.115:name==='McLaren'?.08:.037),1],
   [-1.04,.253,lerp(width,tail,.56),.175,lerp(deck,.32,.52),.68],[-1.38,.247,tail,.129,.32,.25],[-1.56,.243,Math.min(tail-.026,.43),.11,.27,.04]
  ];
  const section=(i,c,s)=>{
   if(i===0)return mouth(c,s);
   const [z,inner,outer,lo,hi,cut]=sections[i],u=power(c,3.5),v=power(s,3.5),f=(u+1)*.5;
   const undercut=name==='Aston Martin'?.235:name==='Red Bull Racing'?.193:name==='Cadillac'?.089:.139;
   const tuck=undercut*cut*f*Math.max(0,-v)**1.4;
   const shoulder=name==='Red Bull Racing'?.036*cut*Math.exp(-((f-.78)**2)/.023)*Math.max(0,v):0;
   const ramp=name==='Ferrari'?.057*cut*f*Math.max(0,v):0;
   return [sign*(lerp(inner,outer,f)-tuck),lerp(lo,hi,(v+1)*.5)+shoulder-ramp-cut*gully*Math.sin(Math.PI*f)**2*Math.max(0,v)**2,z]
  };
  for(let i=0;i<sections.length-1;i++)for(let k=1;k<=3;k++){
   const t=k/3;
   const next=ring((c,s)=>{const p=section(i,c,s),q=section(i+1,c,s),a=section(Math.max(0,i-1),c,s),b=section(Math.min(i+2,sections.length-1),c,s);
    return p.map((v,j)=>lerp(v,q[j],t)+.5*t*(1-t)*((1-t)*(2*v-a[j]-q[j])+t*(v+b[j]-2*q[j])))},id);
   strip(prev,next,sign<0);prev=next
  }
  const cap=ids.length;positions.push(sign*.32,.187,-1.56);normals.push(0,0,0);ids.push(id);
  for(let k=0;k<count;k++){const j=(k+1)%count;if(sign>0)indices.push(cap,prev[j],prev[k]);else indices.push(cap,prev[k],prev[j])}
 }
 // Close the volume between the separate engine-cover skin and the radiator
 // shoulders. Widths describe the waist at the front, middle and tail.
 const cowls={
  'Mercedes':['ridge',.37,.36,.225,.035],
  'Red Bull Racing':['ridge',.405,.352,.196,.067],
  'Ferrari':['shelf',.413,.389,.219,.052],
  'McLaren':['ramp',.427,.402,.185,.066],
  'Racing Bulls':['shelf',.407,.374,.211,.037],
  'Haas':['shelf',.386,.358,.229,.033],
  'Audi':['ramp',.348,.422,.206,.085],
  'Alpine':['channel',.399,.407,.223,.073],
  'Williams':['ridge',.416,.391,.246,.048],
  'Aston Martin':['channel',.368,.34,.181,.089],
  'Cadillac':['ramp',.394,.376,.248,.033]
 };
 const [form,front,mid,rear,relief]=cowls[name];
 const stations=[
  [-.24,.255,.260,.676,.238],[-.37,front,.245,.769,.288],
  [-.61,lerp(front,mid,.62),.228,.778,.277],[-.88,mid,.219,.755,.255],
  [-1.12,lerp(mid,rear,.33),.207,.743,.235],[-1.36,lerp(mid,rear,.72),.199,.725,.207],
  [-1.56,rear,.189,.70,.168],[-1.73,rear*.73,.194,.629,.127],[-1.89,.103,.255,.54,.076]
 ];
 function wallRow([z,w,lo,hi,neck],c,s){
  const f=(power(s,3.0)+1)*.5,bulge=Math.sin(Math.PI*f);
  const shoulder=form==='shelf'?Math.sin(Math.PI*f*f):form==='ridge'?Math.exp(-((f-.53)**2)/.032):form==='channel'?-bulge*bulge:bulge*(1-f);
  const radius=lerp(w,neck,f)+relief*shoulder;
  return [power(c,4.3)*radius,lerp(lo,hi,f),z]
 }
 let jacket=null;
 for(let i=0;i<stations.length-1;i++)for(let k=i?1:0;k<=4;k++){
  const t=k/4,a=stations[i],b=stations[i+1];
  const frame=a.map((v,j)=>lerp(v,b[j],t)+.5*t*(1-t)*((1-t)*(2*v-stations[Math.max(0,i-1)][j]-b[j])+t*(v+stations[Math.min(stations.length-1,i+2)][j]-2*b[j])));
  const row=ring((c,s)=>wallRow(frame,c,s),9);
  if(jacket)strip(jacket,row,false);
  if(!jacket||i===stations.length-2&&k===4){
   const cap=ids.length;positions.push(0,(frame[2]+frame[3])*.5,frame[0]);normals.push(0,0,0);ids.push(9);
   for(let j=0;j<count;j++){const next=(j+1)%count;if(jacket)indices.push(cap,row[next],row[j]);else indices.push(cap,row[j],row[next])}
  }
  jacket=row
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
 // Preserve authored normals on the unchanged original model.
 g.attributes.normal.array.set(original.attributes.normal.array.subarray(0,newStart*3));g.computeBoundingSphere();
 return {g,part:ids}
}

