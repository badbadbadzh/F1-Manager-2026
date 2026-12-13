// All positions are local metres, facing +Z. A single skinned draw per marshal
// combines the articulated overalls, helmet, headset, gloves, boots and tools.
function createMarshalCrew(T,people){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Y=V(0,1),X=V(1),tau=Math.PI*2;
 const mix=(a,b,t)=>a+(b-a)*t,sat=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>sat(x)**2*(3-2*sat(x));
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,metalness:.08});
 const dark=0x212634,rubber=0x171a20,sole=0x282b30,slate=0x4b5056;
 const white=0xfaf7eb,silver=0xc6d2cd,lemon=0xecf59a,metal=0x939a9a;
 const orange=0xf95b10,shadow=0xcb3809,amber=0xff7416,red=0xce1f1f;
 const geometries=new Map();
 function build(role){
  const vertices=[],normals=[],colors=[],faces=[],skin=[],weights=[];
  let bone=0;
  const tint=new T.Color(),q=V();
  function part(geo,c,x=0,y=0,z=0,rotation=null){
   const n=vertices.length/3,attr=geo.attributes;
   tint.set(c);
   for(let i=0;i<attr.position.count;i++){
    q.fromBufferAttribute(attr.position,i);
    if(rotation)q.applyQuaternion(rotation);
    vertices.push(q.x+x,q.y+y,q.z+z);
    q.fromBufferAttribute(attr.normal,i);
    if(rotation)q.applyQuaternion(rotation);
    normals.push(q.x,q.y,q.z);
    colors.push(tint.r,tint.g,tint.b);skin.push(bone,0,0,0);weights.push(1,0,0,0);
   }
   for(const i of geo.index.array)faces.push(i+n);
   geo.dispose();
  }
  const box=(c,x,y,z,w,h,d)=>part(new T.BoxGeometry(w,h,d),c,x,y,z);
  const oval=(c,x,y,z,w,h,d)=>part(new T.SphereGeometry(1,12,8).scale(w,h,d),c,x,y,z);
  function rod(c,a,b,r,count=8){
   const start=V(...a),end=V(...b),dir=end.clone().sub(start);
   const rot=new T.Quaternion().setFromUnitVectors(Y,dir.clone().normalize());
   const p=start.lerp(end,.5);
   part(new T.CylinderGeometry(r,r,dir.length(),count),c,p.x,p.y,p.z,rot);
  }
  // Ring profiles include the forward offset of the toe, chin and helmet brim.
  function profile(c,rows,rib=0,n=16){
   const pts=[],indices=[];
   rows.forEach(([y,w,d,z=0],j)=>{
    for(let k=0;k<n;k++){
     const a=k*tau/n,f=1+rib*(Math.sin(3*a+j*1.78)+.53*Math.cos(6*a-j));
     pts.push(w*Math.sin(a)*f,y,z+d*Math.cos(a)*f);
     if(j){
      const i=j*n+k,b=j*n+(k+1)%n;
      indices.push(i-n,b-n,i,i,b-n,b);
     }
    }
   });
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(indices);
   geo.computeVertexNormals();part(geo,c);
  }
  function band(y,w,d,z=0,h=.039){
   profile(lemon,[[y-h*.7,w,d,z],[y+h*.7,w,d,z]]);
   profile(silver,[[y-h*.5,w+.001,d+.001,z],[y+h*.5,w+.001,d+.001,z]]);
  }
  // Hip pad, zip, belt hardware, cargo pockets, identification and radio.
  oval(shadow,0,.008,-.009,.194,.132,.146);
  bone=1;
  profile(orange,[[-.021,.183,.138],[.035,.18,.14],[.077,.171,.129],
   [.12,.19,.145],[.154,.178,.139],[.192,.194,.153],[.235,.179,.148],
   [.325,.197,.153],[.397,.222,.15],[.447,.217,.144],[.482,.178,.118],
   [.513,.096,.095],[.538,.086,.086]],.019,20);
  profile(dark,[[.045,.19,.151],[.094,.19,.151]]);
  box(metal,0,.071,.153,.076,.047,.015);
  box(rubber,0,.071,.164,.059,.022,.013);
  band(.218,.199,.159);band(.297,.203,.16);
  rod(shadow,[0,.095,.153],[0,.471,.145],.009);
  rod(metal,[0,.11,.161],[0,.464,.153],.003);
  for(const s of [-1,1]){
   for(const a of [-1,1]){
    rod(silver,[.112*s,.289,.129*a],[.142*s,.463,.119*a],.019);
    rod(silver,[.142*s,.463,.119*a],[.15*s,.486,0],.018);
   }
   box(shadow,s*.073,.389,.142,.089,.08,.016);
   box(amber,s*.073,.414,.152,.094,.03,.014);
   box(orange,s*.082,.072,.135,.018,.063,.019);
  }
  box(dark,-.139,.384,.126,.053,.086,.041);
  for(let k=0;k<5;k++)box(slate,-.139,.371+.008*k,.149,.04,.003,.004);
  rod(dark,[-.154,.412,.13],[-.169,.538,.092],.004);
  box(0x66dd76,-.13,.415,.149,.009,.006,.004);
  box(dark,0,.396,-.145,.199,.083,.028);
  for(const s of [-1,1])box(white,s*.066,.395,-.162,.019,.051,.008);
  box(red,0,.396,-.163,.062,.031,.007);box(white,0,.378,-.163,.062,.016,.008);
  if(role==='rescue'){
   box(red,0,.171,-.164,.229,.15,.08);
   box(white,0,.171,-.208,.098,.03,.01);box(white,0,.171,-.208,.03,.098,.01);
   for(const s of [-1,1])box(rubber,s*.092,.17,-.207,.017,.149,.015);
  }
  profile(dark,[[.466,.094,.104],[.54,.083,.085],[.585,.073,.074]]);
  // Sculpted jaw and neck, wrap-around goggles, helmet shell and ear protection.
  bone=2;
  const face=role==='rescue'?0x95624a:role==='fire'?0xb87a5c:0xd69773;
  profile(face,[[-.064,.06,.054],[.003,.063,.061],[.018,.039,.044,.069],
   [.043,.067,.074,.042],[.091,.081,.094,.026],[.132,.088,.103,.013],
   [.196,.081,.08],[.214,.047,.058]],0,20);
  oval(face,0,.086,.116,.014,.019,.015);
  oval(0x803e35,0,.056,.117,.021,.004,.005);
  profile(rubber,[[.096,.092,.116,.008],[.145,.096,.114,.009]]);
  for(const s of [-1,1]){
   oval(0x324553,s*.041,.119,.111,.048,.026,.023);
   rod(0x9ebcbf,[s*.018,.13,.132],[s*.054,.13,.131],.002);
   rod(dark,[s*.042,.011,.076],[s*.088,.099,.015],.012);
   oval(dark,s*.093,.103,.003,.029,.058,.042);
   oval(0x343d41,s*.113,.103,.003,.024,.049,.034);
   oval(role==='fire'?red:amber,s*.132,.103,.003,.008,.029,.023);
   rod(slate,[s*.124,.125,.008],[s*.107,.196,-.014],.008);
  }
  rod(rubber,[-.122,.083,.012],[-.086,.05,.132],.005);
  rod(rubber,[-.086,.05,.132],[-.034,.05,.145],.005);
  oval(dark,-.03,.05,.146,.017,.011,.01);
  profile(white,[[.14,.106,.123],[.152,.113,.132],[.185,.109,.123],
   [.221,.094,.106],[.242,.073,.082],[.259,.033,.047],[.261,0,0]],0,24);
  profile(white,[[.14,.117,.148,.014],[.15,.119,.15,.014],[.153,.103,.127]],0,24);
  profile(role==='fire'?red:orange,[[.16,.113,.132],[.174,.112,.13]],0,24);
  for(const s of [-1,1]){
   rod(white,[.039*s,.237,.065],[.039*s,.253,.002],.008);
   for(let k=0;k<3;k++)box(slate,s*.099,.204,.018*k-.019,.008,.006,.012);
  }
  box(white,0,.193,.122,.047,.034,.006);box(red,0,.202,.126,.047,.016,.006);
  for(const s of [-1,1]){
   bone=s<0?3:9;
   profile(orange,[[-.468,.071,.073],[-.432,.089,.088],[-.391,.078,.084],
    [-.358,.086,.092],[-.332,.079,.083],[-.257,.091,.103],[-.143,.102,.113],
    [-.08,.106,.119],[.034,.096,.115],[.057,.074,.093]],.032);
   box(shadow,s*.087,-.211,0,.045,.163,.136);
   box(amber,s*.112,-.154,0,.015,.047,.137);
   oval(slate,0,-.416,.069,.081,.091,.042);
   bone++;
   profile(orange,[[-.449,.057,.057],[-.382,.058,.061],[-.354,.081,.082],
    [-.327,.073,.074],[-.283,.081,.077],[-.19,.085,.092,-.009],
    [-.126,.08,.093,-.012],[-.069,.077,.079],[.041,.083,.088]],.031);
   oval(orange,0,0,0,.085,.084,.084);
   band(-.292,.09,.092);band(-.21,.093,.101,-.009);
   bone++;
   profile(rubber,[[-.067,.068,.144,.059],[-.043,.069,.143,.058],
    [.004,.068,.138,.053],[.034,.062,.092,.014],[.092,.066,.079],[.115,.069,.079]],0);
   profile(sole,[[-.086,.066,.145,.06],[-.063,.071,.149,.06]],0);
   oval(rubber,0,-.074,.06,.067,.012,.142);
   box(dark,0,-.08,.06,.1,.009,.23);
   for(let i=0;i<5;i++)box(sole,0,-.083,-.049+.049*i,.101,.006,.017);
   for(let k=0;k<4;k++)box(metal,0,.02+k*.012,.122-k*.013,.076,.006,.011);
   bone++;
   oval(orange,0,-.004,0,.084,.093,.091);
   profile(orange,[[-.314,.063,.069],[-.256,.064,.068],[-.219,.071,.08],[-.19,.066,.076],
    [-.089,.081,.083],[-.035,.086,.089],[.019,.075,.081]],.02);
   band(-.172,.077,.084);
   box(red,s*.08,-.075,0,.009,.033,.068);
   box(white,s*.08,-.101,0,.009,.022,.068);
   bone++;
   oval(shadow,0,0,0,.066,.07,.066);
   profile(orange,[[-.273,.044,.045],[-.229,.059,.056],[-.201,.054,.058],
    [-.157,.065,.067],[-.108,.068,.068],[-.059,.065,.071],[.022,.059,.062]],.029);
   band(-.163,.07,.071);
   profile(dark,[[-.286,.049,.051],[-.241,.056,.055]]);
   oval(dark,0,-.273,0,.049,.042,.051);
   bone++;
   oval(dark,0,0,0,.05,.072,.052);
   oval(sole,-s*.039,.004,.017,.024,.047,.023);
   for(let k=0;k<4;k++)oval(0x3a3c3b,(k-1.5)*.021,-.038,.034,.014,.029,.022);
   box(silver,0,.018,-.049,.051,.019,.007);
  }
  if(role==='fire'){
   bone=15;
   profile(red,[[-.449,.065,.065],[-.429,.075,.075],[-.141,.075,.075],[-.115,.07,.07],
    [-.09,.052,.052],[-.083,.023,.023]],0,20);
   rod(rubber,[0,-.455,0],[0,-.426,0],.077,20);
   rod(metal,[0,-.09,0],[0,-.032,0],.019);
   rod(white,[0,-.346,0],[0,-.192,0],.076,18);
   box(red,0,-.222,.075,.069,.019,.006);
   for(let k=0;k<4;k++)box(dark,0,-.267-k*.012,.076,.056,.005,.005);
   box(rubber,0,-.015,0,.024,.027,.168);
   rod(red,[0,-.03,-.067],[0,.021,.079],.009);
   rod(metal,[0,-.06,0],[.037,-.06,0],.021);
   rod(white,[.036,-.06,0],[.042,-.06,0],.018);
   rod(dark,[0,-.067,.017],[0,-.104,.12],.012);
   rod(dark,[0,-.104,.12],[0,-.246,.119],.012);
   rod(rubber,[0,-.236,.119],[0,-.347,.1],.019);
  }
  const result=new T.BufferGeometry();
  result.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  result.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  result.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  result.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));
  result.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  result.setIndex(faces);
  return result;
 }
 // A two-link solve keeps the boot in contact throughout the stance
 // phase and directs the elbows outwards as the hands reach the ground.
 const axis=V(),direction=V(),middle=V(),up=V(),right=V(),front=V(),basis=new T.Matrix4();
 function aim(bone,a,b,restLength){
  up.subVectors(a,b);
  bone.position.copy(a);bone.scale.y=up.length()/restLength;
  up.normalize();front.crossVectors(X,up).normalize();right.crossVectors(up,front);
  bone.quaternion.setFromRotationMatrix(basis.makeBasis(right,up,front));
 }
 function solve(a,b,pole,start,end,l1,l2){
  direction.subVectors(end,start);
  const d=Math.max(.001,direction.length());direction.normalize();
  const along=(d*d+l1*l1-l2*l2)/(2*d);
  const bend=Math.sqrt(Math.max(0,l1*l1-along*along));
  axis.copy(pole).addScaledVector(direction,-pole.dot(direction)).normalize();
  middle.copy(start).addScaledVector(direction,along).addScaledVector(axis,bend);
  aim(a,start,middle,l1);aim(b,middle,end,l2);
 }
 return function spawn(role){
  if(!geometries.has(role))geometries.set(role,build(role));
  const group=new T.Group(),mesh=new T.SkinnedMesh(geometries.get(role),cloth);
  group.name='Marshal '+role;group.add(mesh);
  const bones=Array.from({length:16},()=>new T.Bone());
  mesh.add(...bones);
  mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;
  mesh.castShadow=mesh.receiveShadow=true;
  const grip=V(),pelvis=bones[0],chest=bones[1],head=bones[2],can=bones[15];
  const hip=V(),shoulder=V(),wrist=V(),pole=V(),handTarget=V();
  group.userData.grip=grip;group.userData.carrying=false;
  const offset=role==='rescue'?.32:role==='fire'?.65:0;
  let last=NaN,cycle=offset;
  group.userData.animate=(time,speed,crouch)=>{
   const low=sat(crouch),move=smooth(speed/.86)*(1-low),run=smooth((speed-1.5)/3.1);
   const delta=time-last;last=time;
   if(delta<0)cycle=offset;
   if(delta>0)cycle=(cycle+Math.min(.19,delta)*(.78+.154*speed))%1;
   const bob=Math.cos((cycle-.08)*tau*2),roll=Math.sin(cycle*tau);
   const y=.943+move*(-.082-.069*run-.018*bob)+.004*Math.sin(time*3)*(1-move);
   const lean=.035+.21*run*move;
   pelvis.position.set(.026*roll*move,mix(y,.496,low),-.154*low);
   pelvis.rotation.y=.08*roll*move;
   chest.position.copy(pelvis.position);
   chest.rotation.set(mix(lean,role==='debris'?1.124:role==='rescue'?.83:.64,low),-.145*roll*move,-.038*roll*move,'YXZ');
   head.position.set(0,.524,.023).applyQuaternion(chest.quaternion).add(chest.position);
   head.rotation.set(.086+.075*run*move+.67*low,.08*Math.sin(time*1.68),-.021*roll*move);
   const carrying=group.userData.carrying;
   grip.set(0,0,0);
   for(let limb=0;limb<2;limb++){
    const s=limb*2-1,k=3+limb*6,boot=bones[k+2],hand=bones[k+5];
    const phase=(cycle+limb*.5)%1,stance=.594-.303*run;
    const swing=sat((phase-stance)/(1-stance));
    const arch=Math.sin(Math.PI*swing),early=Math.cos(Math.PI*swing);
    const stride=Math.min(.91,speed*stance/(.78+.154*speed));
    const z=phase<stance?stride*(.5-phase/stance):
      stride*(smooth(swing)-.5)-run*.12*Math.sin(swing*tau)*arch;
    const fold=s>0;
    const angle=mix(move*arch*(.19+.66*run)*early,fold?1.18:0,low);
    const floor=.086*Math.cos(angle)+(angle>0?.205:-.085)*Math.sin(angle);
    boot.rotation.set(angle,.079*s,0,'YXZ');
    boot.position.set(s*mix(.134-.05*move,fold?.16:.336,low),
     floor+move*arch*(.082+.192*run)*(1+.46*early),mix(z*move,fold?-.404:.208,low));
    hip.set(.102*s,0,0).applyQuaternion(pelvis.quaternion).add(pelvis.position);
    pole.set(s*mix(.094,fold?.042:.664,low),0,1);
    solve(bones[k],bones[k+1],pole,hip,boot.position,.434,.435);
    shoulder.set(s*.213,.424,.001).applyQuaternion(chest.quaternion).add(chest.position);
    const wave=-Math.cos(tau*(phase+.115)),sweep=wave*move;
    hand.position.set(s*(.245+.021*move),y-.137+move*(.068+.252*run+.211*run*wave),
     .119+move*(run*.14+wave*(.24+.154*run)));
    if(carrying)hand.position.set(s*.113,y+.113,.411+move*.028);
    if(role==='fire'&&s>0){
     hand.position.set(.329,y-.029,.082+sweep*.135);
     handTarget.set(.398,.497,.348);
    }else if(role==='fire'){
     handTarget.set(-.117,.486,.598);
    }else if(role==='rescue'){
     handTarget.set(s*.156,.329,.568+.026*Math.sin(time*4+s));
    }else handTarget.set(s*.105,.11,.5);
    hand.position.lerp(handTarget,low);
    wrist.subVectors(shoulder,hand.position).setLength(.069).add(hand.position);
    pole.set(s*mix(.46,role==='debris'?-.11:.16,low),-.27,-1);
    solve(bones[k+3],bones[k+4],pole,shoulder,wrist,.302,.269);
    hand.quaternion.setFromUnitVectors(Y,direction.subVectors(wrist,hand.position).normalize());
    grip.addScaledVector(hand.position,.5);
    if(role==='fire'&&s>0){
     can.position.copy(hand.position);can.rotation.x=-.145*sweep;
    }
   }
  };
  group.userData.animate(0,0,0);
  return group;
 };
}
