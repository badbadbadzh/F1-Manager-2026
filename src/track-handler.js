// Shared, feathered ground contact for crew, carbon parts and the handler.
function recoveryShadow(T){
 const pad=document.createElement('canvas');pad.width=pad.height=64;
 const ctx=pad.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'rgba(0,0,0,.65)');fade.addColorStop(.54,'rgba(0,0,0,.37)');fade.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
 return new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
}
// Compact telescopic handler with independent boom, ram and lifting tackle.
function makeTrackHandler(T){
 const g=new T.Group(),part=(color,roughness=.54,metalness=.16)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const yellow=part(0xe6a926),black=part(0x262a2c),rubber=part(0x1c2021,.93,.01),steel=part(0x9ba8ad,.30,.74),glass=new T.MeshPhysicalMaterial({color:0x7ca7b2,roughness:.17,metalness:.16,clearcoat:.75,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide});
 const tyre=new T.CylinderGeometry(.57,.57,.31,28),disk=new T.CylinderGeometry(.31,.31,.34,20),cap=new T.CylinderGeometry(.14,.14,.36,12);
 const cube=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,10),v=(x,y,z)=>new T.Vector3(x,y,z);
 function mesh(parent,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m}
 function box(parent,mat,x,y,z,w,h,l){const m=mesh(parent,cube,mat,x,y,z);m.scale.set(w,h,l);return m}
 function link(parent,mat,a,b,r){const m=mesh(parent,cyl,mat);setLink(m,a,b,r);return m}
 function setLink(m,a,b,r){const d=b.clone().sub(a);m.position.copy(a).lerp(b,.5);m.scale.set(r,d.length(),r);m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize())}
 function profile(parent,outline,width,x,mat){
  const shape=new T.Shape();outline.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelThickness:.044,bevelSize:.055,bevelSegments:3,curveSegments:6});
  geo.rotateY(Math.PI/2);return mesh(parent,geo,mat,x-width/2,0,0)
 }
 profile(g,[[-1.85,.76],[-1.89,1.10],[-1.64,1.39],[-1.28,1.41],[-1.10,1.12],[-1.05,.81]],1.71,0,yellow);
 box(g,black,0,.69,-.1,1.72,.49,3.13);box(g,yellow,0,1.02,-.22,1.82,.41,3.33);
 profile(g,[[-1.49,1.15],[-1.49,1.54],[-1.25,1.74],[-.52,1.76],[.24,1.56],[.34,1.16]],.73,.51,yellow);for(let j=0;j<9;j++)box(g,black,.901,1.43,-1.24+j*.13,.017,.28,.056);
 box(g,black,0,.91,-1.84,1.72,.24,.17);
 const shade=recoveryShadow(T),plane=new T.PlaneGeometry(1,1);
 const contact=(x,z,w,l)=>{
  const p=mesh(g,plane,shade,x,.018,z);p.rotation.x=-Math.PI/2;p.scale.set(w,l,1)
 };
 contact(0,0,3.22,5.17);
 const wheels=[];
 for(let side of [-1,1])for(let z of [-1.13,1.15]){
  const wheel=new T.Group();
  contact(side*.9,z,.78,.92);
  wheel.position.set(side*.9,.57,z);wheels.push(wheel);g.add(wheel);
  for(let [geo,mat] of [[tyre,rubber],[disk,yellow],[cap,black]])mesh(wheel,geo,mat,0,0,0).rotation.z=Math.PI/2;
  box(g,yellow,side*.85,1.17,z,.51,.10,1.01);
  for(let j=0;j<16;j++){const a=j*Math.PI/8,m=box(wheel,rubber,0,.56*Math.cos(a),.56*Math.sin(a),.32,.046,.105);m.rotation.x=a}
 }
 profile(g,[[-.66,1.35],[-.68,2.37],[-.48,2.48],[.58,2.48],[.81,1.76],[.81,1.35]],.77,-.54,glass);
  profile(g,[[-.73,2.40],[-.65,2.49],[-.47,2.54],[.59,2.54],[.69,2.43]],.87,-.54,yellow);
  box(g,black,-.54,1.42,-.12,.51,.11,.49);box(g,black,-.54,1.69,-.36,.49,.48,.13);
  const coat=part(0xe87932),skin=part(0xaa7e60);
  const torso=mesh(g,new T.SphereGeometry(1,12,10),coat,-.53,1.78,-.10);torso.scale.set(.21,.32,.13);
  mesh(g,new T.SphereGeometry(.122,12,10),skin,-.52,2.14,-.06);
  const hat=mesh(g,new T.SphereGeometry(1,12,8),yellow,-.52,2.23,-.06);hat.scale.set(.147,.068,.147);
  for(let side of [-1,1]){link(g,coat,v(-.53+side*.16,1.91,-.08),v(-.53+side*.13,1.75,.25),.063)}
  box(g,black,-.52,1.64,.49,.55,.20,.23);
  const sw=mesh(g,new T.TorusGeometry(.14,.017,8,16),black,-.51,1.79,.26);sw.rotation.x=-.41;
 for(let x of [-.96,-.12]){link(g,black,v(x,1.33,-.65),v(x,2.42,-.65),.039);link(g,black,v(x,1.34,.82),v(x,1.76,.82),.039);link(g,black,v(x,1.76,.82),v(x,2.45,.60),.039);link(g,black,v(x,1.35,.08),v(x,2.43,.08),.021)}
  for(let x of [-.75,.75]){box(g,black,x,1.24,1.59,.25,.17,.15);box(g,part(0xd8e4d8),x,1.25,1.675,.17,.093,.033);box(g,part(0xbe3b24),x,1.16,-1.77,.21,.105,.056)}
  const trim=part(0x555950),bolt=new T.CylinderGeometry(.022,.022,.027,6);
  for(const wheel of wheels){
   for(let j=0;j<8;j++){const a=j*Math.PI/4;const stud=mesh(wheel,bolt,trim,Math.sign(wheel.position.x)*.18,.206*Math.cos(a),.206*Math.sin(a));stud.rotation.z=Math.PI/2}
  }
 box(g,black,-.97,1.62,.12,.04,.055,1.39);box(g,black,-.99,1.51,.39,.045,.045,.17);
 for(let z of [-.5,.55])link(g,steel,v(-1.02,.83,z),v(-1.02,1.27,z),.032);box(g,black,-1.03,.79,.04,.38,.09,1.17);
 const lamp=mesh(g,new T.CylinderGeometry(.10,.12,.16,16),new T.MeshBasicMaterial({color:0xffb835}),-.53,2.64,-.44);
 const a=v(.17,1.49,-1.03),tip=v(.05,2.51,4.55),mid=v(.11,2.02,1.80);
 const main=box(g,yellow,0,0,0,.39,.38,1),extension=box(g,black,0,0,0,.26,.25,1);
 function boom(m,start,end){const d=end.clone().sub(start);m.position.copy(start).lerp(end,.5);m.scale.z=d.length();m.quaternion.setFromUnitVectors(v(0,0,1),d.normalize())}
 const ram=link(g,steel,v(.17,.96,.7),mid,.073);
 const hook=mesh(g,new T.TorusGeometry(.095,.025,8,15,Math.PI*1.7),steel);
 const straps=[0,1,2,3].map(()=>link(g,black,tip,v(0,1.02,4.55),.019));
 const axis=v(1,0,0);
 g.userData.operate=(motion,time)=>{
  const reach=motion.reach??4.55,rise=motion.height||0,tilt=-Math.atan2(rise,reach);
  g.rotation.set(tilt,motion.yaw,0,'YXZ');
  for(const wheel of wheels)wheel.rotation.x=-(motion.travel||0)/.57;
  const height=rise+2.45+.95*motion.lift;
  tip.set(0,height,reach).applyAxisAngle(axis,-tilt);mid.copy(a).lerp(tip,.58);
  boom(main,a,mid);boom(extension,mid,tip);setLink(ram,v(.17,1.03,.67),mid,.072);
  hook.position.copy(tip);hook.position.y-=.10;
  const turn=motion.carYaw-motion.yaw,cs=Math.cos(turn),sn=Math.sin(turn);
  straps.forEach((m,i)=>{
   const h=height-.16-motion.rig*1.53,u=(i%2?1:-1)*.32*motion.rig,z=(i<2?-.56:.56)*motion.rig;
   setLink(m,v(0,height-.15,reach).applyAxisAngle(axis,-tilt),v(u*cs+z*sn,h,reach+z*cs-u*sn).applyAxisAngle(axis,-tilt),.023)
  });
  lamp.material.color.set(time%.85<.38?0xffcd45:0x9b6414)
 };return g
}
