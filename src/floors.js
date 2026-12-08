// Visible floor families observed during the 2026 season. The station dimensions
// fit the game's chassis; they are not manufacturer CAD measurements.
const floorTrims={
 'Mercedes':['stack',.866,.055,.035,.046,.18],
 'Red Bull Racing':['stack',.855,.052,.058,.062,.21],
 'Ferrari':['tower',.873,.068,.047,.075,.20],
 'McLaren':['split sail',.864,.074,.068,.060,.22],
 'Racing Bulls':['split tower',.870,.061,.053,.070,.19],
 'Haas':['tower',.858,.048,.035,.049,.18],
 'Audi':['stack',.874,.057,.042,.079,.23],
 'Alpine':['front peak',.862,.070,.041,.061,.19],
 'Williams':['rear sail',.869,.062,.056,.066,.20],
 'Aston Martin':['split sail',.856,.078,.067,.079,.22],
 'Cadillac':['wide stack',.860,.051,.032,.084,.18]
};
function buildTeamFloor(name,level,addVertex,indices){
 const [family,width,cut,roll,twist,exit]=floorTrims[name];
 // Loft closed transverse outlines. End caps use an interior centroid.
 function solid(rows,id=7){
  let prev=null;
  for(let k=0;k<rows.length;k++){
   const row=rows[k],n=row.length,ring=row.map(p=>addVertex(...p,id));
   if(prev)for(let i=0;i<n;i++){const j=(i+1)%n;indices.push(prev[i],ring[i],ring[j],prev[i],ring[j],prev[j])}
   if(k===0||k===rows.length-1){
    const ctr=[0,0,0];for(const p of row)for(let a=0;a<3;a++)ctr[a]+=p[a]/n;
    const c=addVertex(...ctr,id);
    for(let i=0;i<n;i++){const j=(i+1)%n;if(k===0)indices.push(c,ring[i],ring[j]);else indices.push(c,ring[j],ring[i])}
   }
   prev=ring;
  }
 }
 // Full-width floor skin. The side edge curls upward and pinches ahead of the rear tyre.
 const deck=[[1.01,.31,.095],[.88,.58,.109],[.72,width-.052,.118],[.49,width,.113],
  [.14,width-.012,.109],[-.36,width-cut,.111],[-.78,width-cut*.64,.117],
  [-1.14,width-.009,.125],[-1.38,width-.022,.137],[-1.53,.574,.144],
  [-1.61,.478,.148],[-1.95,.46,exit],[-2.24,.42,exit+.045]];
 solid(deck.map(([z,w,y])=>{
  const edge=roll*Math.max(0,1-Math.abs(z+.72)/1.24);
  const half=[[0,y-.048],[w*.58,y-.039],[w-.048,y-.026+edge],[w,y-.012+edge],[w,y+edge],[w-.037,y+.004+edge],[w*.67,y+.008],[0,y+.011]];
  return half.concat(half.slice(1,-1).reverse().map(([x,h])=>[-x,h])).map(([x,h])=>[x,h,z])
 }));
 // Recessed tub sidewalls join the floor to the radiator housings. The exterior
 // passage is open to air, while its inboard wall and underside are opaque.
 const belly=[[.83,.285,.33],[.59,.34,.445],[.39,.425,.55],[.18,.49,.57],[-.22,.55,.568],[-.61,.528,.516],[-.99,.46,.442],[-1.35,.349,.33],[-1.57,.30,.273],[-1.72,.255,.23]];
 solid(belly.map(([z,w,h])=>{
  const inset=cut*.5;const half=[[0,.076],[w*.72,.082],[w-inset,.116],[w,.153],[w-.014,.21],[w-.067,h*.79],[w-.078,h],[0,h+.008]];
  return half.concat(half.slice(1,-1).reverse().map(([x,y])=>[-x,y])).map(([x,y])=>[x,y,z])
 }),10);
 // Each element is a closed, twisted section, tied into the foot by two stays.
 for(const sign of [-1,1]){
  function blade(k,a,b,topShape){
   const rows=[],steps=level===0?20:10;
   for(let i=0;i<=steps;i++){
    const f=a+(b-a)*i/steps,z=.855-.70*f,x=width-.068+.048*Math.sin(Math.PI*f*.8)-.054*(1-f)**3;
    const base=.122+k*.085+.025*f,ang=twist*(.16+.75*f);
    let height=k===2?.09:.055;
    if(k===2){if(family.includes('tower')||family==='front peak')height+=(family==='front peak'?.086:.156)*Math.max(0,1-f*3.8);
     if(family.includes('sail'))height+=.137*f*f;
     if(family==='wide stack')height+=.060;
     if(name==='Mercedes')height+=.029}
    const notch=name==='Williams'&&k===2?.034*Math.sqrt(Math.max(0,1-((f-.90)/.10)**2)):0;
    const ring=[[x,base+notch],[x+.012,base+.004+notch],[x+.017+ang,base+height],[x+.006+ang,base+height+.002]];
    if(sign<0)ring.reverse();rows.push(ring.map(([u,y])=>[sign*(u+(topShape||0)),y,z]));
   }solid(rows);
  }
  for(let k=0;k<3;k++){
   if(k===2&&family.startsWith('split')){blade(k,0,.25,-.016);blade(k,.27,1,0)}
   else blade(k,0,name==='Audi'?1-k*.067:1,0);
  }
  for(const f of [.15,.79]){
   const z=.855-.70*f,x=width-.068+.048*Math.sin(Math.PI*f*.8)-.054*(1-f)**3;
   solid([z+.011,z-.011].map(q=>{const points=[[x-.03,.103],[x-.002,.103],[x+.019,.35],[x+.003,.35]];if(sign<0)points.reverse();return points.map(([u,y])=>[sign*u,y,q])}),name==='Red Bull Racing'?15:10);
  }
 }
}
