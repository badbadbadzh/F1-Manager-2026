// One working steering assembly, attached to the selected chassis. The driver's
// left corresponds to local +X, since the cars travel along local +Z.
function cockpitControls({wheel,material,solid,tube}){
 const metal=material(0x777f88,{metalness:.72,roughness:.29});
 const rubber=material(0x101116,{roughness:.83});
 const bezel=material(0x161922,{roughness:.35,metalness:.22});
 const composite=material(0x24262d,{roughness:.47,metalness:.21});
 const shape=new T.Shape();
 shape.moveTo(-.144,.024);shape.quadraticCurveTo(-.16,.102,-.117,.102);
 shape.lineTo(.117,.102);shape.quadraticCurveTo(.16,.102,.144,.024);
 shape.lineTo(.122,-.079);shape.lineTo(.083,-.085);shape.lineTo(.047,-.070);
 shape.lineTo(-.047,-.070);shape.lineTo(-.083,-.085);shape.lineTo(-.122,-.079);shape.closePath();
 solid(wheel,new T.ExtrudeGeometry(shape,{depth:.029,bevelSize:.003,bevelThickness:.003,bevelSegments:3}),composite,0,0,0);
 function canvasMap(w,h){
  const img=document.createElement('canvas');img.width=w;img.height=h;
  const tex=new T.CanvasTexture(img);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return [tex,img.getContext('2d')];
 }
 const [plate,ink]=canvasMap(1200,800),[screen,ctx]=canvasMap(512,256);
 const face=new T.ShapeGeometry(shape,18),attr=face.attributes;
 for(let i=0;i<attr.position.count;i++)attr.uv.setXY(i,.5-attr.position.getX(i)/.30,(attr.position.getY(i)+.09)/.20);
 ink.fillStyle='#171b20';ink.fillRect(0,0,1200,800);
 for(let i=0;i<150;i++)for(let j=0;j<100;j++){
  ink.fillStyle=(i+j)%4<2?'#343940':'#242830';ink.fillRect(i*8,j*8,7,6)
 }
 function legend(x,y,label,size=21,col='#eef2ef'){
  ink.fillStyle=col;ink.font='bold '+size+'px Arial';ink.textAlign='center';
  ink.fillText(label,600-x*4000,440-y*4000)
 }
 solid(wheel,face,material(0xffffff,{map:plate,roughness:.53,side:T.DoubleSide}),0,0,-.0034);
 solid(wheel,new T.BoxGeometry(.187,.095,.009),bezel,0,.025,-.006);
 const display=solid(wheel,new T.PlaneGeometry(.177,.086),new T.MeshBasicMaterial({map:screen}),0,.025,-.011);
 display.rotation.y=Math.PI;
 const buttons=[[0x40cfa3,0x489cfb,0xffad36,0xf64553],[0xff4348,0xbc7cef,0x22b2dc,0x8fcc57]];
 const keyLabels=[['N','RAD','+10','PL'],['P','OT','+1','OK']];
 function knob(x,y,r,h,mat,z=-.009,n=20){
  const item=solid(wheel,new T.CylinderGeometry(r*.95,r,h,n),mat,x,y,z);item.rotation.x=-Math.PI/2;return item
 }
 function rotary(x,y,color,caption){
  const paint=material(color,{roughness:.28,metalness:.4});
  knob(x,y,.019,.006,metal);knob(x,y,.017,.010,paint,-.014);
  knob(x,y,.014,.005,rubber,-.021,12);
  const lever=solid(wheel,new T.BoxGeometry(.006,.026,.006),paint,x,y,-.026);
  lever.rotation.z=.45+31*x;
  for(let k=0;k<12;k++){
   const a=k*tau/12;
   legend(x+.022*Math.sin(a),y+.022*Math.cos(a)-.0018,String(k+1),16);
  }
  legend(x,y+.027,caption,18,'#cbdaeb');
 }
 rotary(.071,-.052,0x2f88ff,'ENTRY');rotary(0,-.045,0xe8bf38,'STRAT');rotary(-.071,-.052,0xf14750,'HPP');
 for(const sign of [-1,1]){
  tube(wheel,[[sign*.116,.075,.01],[sign*.154,.066,-.003],[sign*.167,.024,-.01],[sign*.152,-.041,-.012],[sign*.121,-.063,.006]],.019,rubber);
  const paddle=solid(wheel,new T.BoxGeometry(.055,.124,.006),composite,sign*.134,.012,.047);
  paddle.rotation.z=-sign*.16;
  for(let j=0;j<4;j++){
   const x=sign*(.119-.003*j),y=.075-j*.032;
   const bank=sign>0?0:1;
   knob(x,y,.011,.006,metal);knob(x,y,.0089,.009,material(buttons[bank][j],{roughness:.24}),-.014);
   legend(x-.015*sign,y-.002,keyLabels[bank][j],20);
  }
  for(const x of [.095,.039]){
   knob(sign*x,-.046,.0037,.002,metal,-.006,6);
   knob(sign*x,-.046,.0016,.002,rubber,-.007,6);
  }
  for(let j=0;j<2;j++){
   const x=sign*(.124-.009*j),y=-.045-.019*j;
   solid(wheel,new T.BoxGeometry(.020,.012,.008),metal,x,y,-.011).rotation.z=-sign*.12;
   for(let i=-2;i<=2;i++)solid(wheel,new T.BoxGeometry(.0018,.011,.003),bezel,x+i*.004,y,-.016);
  }
  legend(sign*.035,-.046,sign===1?'BB':'DIFF',20);
 }
 const lamps=[];
 for(let j=0;j<15;j++){
  const x=(7-j)*.0119;
  knob(x,.085,.0058,.005,bezel);
  const light=new T.MeshBasicMaterial({color:0x343a43});
  knob(x,.085,.0047,.003,light,-.012,12);lamps.push(light);
 }
 let last='';
 function draw(car){
  const speed=Math.round(car.v),{rpm,gear}=engineNumbers(car);
  const lit=Math.round(clamp((rpm-9620)/3060,0,1)*15),energy=Math.round(car.energy||0);
  const lap=Math.max(1,1+Math.floor(car.d/L)),fuel=(car.fuel||0).toFixed(1);
  const stamp=[car.i,speed,gear,lit,car.zone,s.rainLock,energy,lap,car.t,fuel,s.flag,car.road].join('|');
  if(last===stamp)return;last=stamp;
  lamps.forEach((m,i)=>m.color.setHex(i>=lit?0x30353d:i<5?0x48fa72:i<10?0xff2d38:0x4cb6ff));
  ctx.fillStyle='#070d12';ctx.fillRect(0,0,512,256);
  function lcd(x,y,val,sz,c='#f3f5f1'){
   ctx.fillStyle=c;ctx.textAlign='center';ctx.font='bold '+sz+'px Arial';ctx.fillText(val,x,y)
  }
  const strip=car.road==='pit'?'PIT LIMIT':s.flag==='Green'?(s.rainLock?'RAIN / OFF':car.zone?'STRAIGHT  '+car.zone:'CORNER'):s.flag.toUpperCase();
  const col=s.flag==='Red'?'#ff4c44':s.flag!=='Green'?'#ffd63e':car.zone?'#46ffaa':'#b8cbe1';
  ctx.fillStyle='#283344';ctx.fillRect(0,0,512,44);
  lcd(72,33,'L '+lap,30);lcd(256,33,strip,29,col);lcd(440,33,drivers[car.i].code,30);
  lcd(256,180,speed>1?gear:'N',146);
  lcd(73,87,'FUEL',25,'#94b9db');lcd(73,139,fuel,45);
  lcd(436,88,'SOC',25,'#94b9db');lcd(436,139,energy+'%',43,'#77efbc');
  lcd(73,187,compounds[car.t].toUpperCase(),23,colors[car.t]);
  lcd(436,185,Math.round(rpm/100)*100,28);
  ctx.fillStyle='#142a32';ctx.fillRect(0,206,512,50);
  lcd(256,244,speed+' KM/H',40,'#e4fafb');
  screen.needsUpdate=true;
 }
 return draw;
}

// A shallow curved aperture sits on the helmet-mounted lens, independent of
// the halo. Its inside edge, visor tint and tear-off tabs stay with the head.
function visorAssembly(camera,scene){
 const visor=new T.Group();camera.add(visor);scene.add(camera);
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=832;
 const ctx=canvas.getContext('2d');
 const tint=ctx.createLinearGradient(0,0,0,832);
 for(const [p,c] of [[0,'#0a111bec'],[.13,'#3a3d5429'],[.38,'#7f95c008'],[.79,'#d9863907'],[1,'#090d18ba']])tint.addColorStop(p,c);
 ctx.fillStyle=tint;ctx.fillRect(0,0,1536,832);
 for(const bottom of [false,true]){
  ctx.save();
  if(bottom){ctx.translate(0,832);ctx.scale(1,-1)}
  const y=bottom?151:105;
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,y);
  ctx.bezierCurveTo(245,5,425,35,768,bottom?33:24);
  ctx.bezierCurveTo(1111,35,1291,5,1536,y);ctx.lineTo(1536,0);ctx.closePath();
  ctx.shadowColor='#01030a';ctx.shadowBlur=25;ctx.fillStyle='#080b12';ctx.fill();
  ctx.shadowBlur=0;ctx.strokeStyle='#252731';ctx.lineWidth=9;ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle='#737783';ctx.stroke();ctx.restore();
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const lens=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));
 lens.position.z=-.047;lens.renderOrder=90;visor.add(lens);
 return function fit(active){
  visor.visible=active;
  if(active){const height=.047*Math.tan(camera.fov*Math.PI/360);lens.scale.set(height*camera.aspect,height,1)}
 }
}

function headMount(){
 let lean=0,reach=0,yaw=0,roll=0;
 return function frame(chassis,car,driverEye,reset,dt,cam){
  const steer=steerAngle(car),speed=car.v/3.6,braking=car.brake||0;
  const g=clamp(speed*speed*Math.tan(steer)/33.35,-4.5,4.5);
  const factor=reset?1:1-Math.exp(-dt*(driverEye?9:16));
  const input=reset?1:1-Math.exp(-dt*17);
  lean=mix(lean,g*(driverEye?-.0043:-.0013),factor);
  reach=mix(reach,braking*(driverEye?.022:.006),factor);
  yaw=mix(yaw,visorLook+clamp(steer*(driverEye?1.04:.42),-.155,.155),input);
  roll=mix(roll,g*(driverEye?.011:.0022),factor);
  const rumble=Math.min(1,speed/65)*(driverEye?.0016:.0003);
  const bob=rumble*(Math.sin(car.d*.87)+.5*Math.cos(car.d*.48));
  const location=V((driverEye?.050:.003)+lean,(driverEye?.856:.902)+bob,(driverEye?.045:-.065)+reach);
  const pitch=(driverEye?-.082:-.115)-reach*.47+bob;
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(-pitch,yaw,roll,'YXZ')).premultiply(chassis.quaternion);
  chassis.updateMatrixWorld(true);
  const eye=chassis.localToWorld(location);
  const to=eye.clone().addScaledVector(V(0,0,1).applyQuaternion(rotation),12);
  cam.up.copy(V(0,1,0).applyQuaternion(rotation)).lerp(V(0,1,0),driverEye?.12:.65).normalize();
  return {eye,to,fov:driverEye?74:66}
 }
}
