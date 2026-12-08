function buildSafetyCar(T,renderer,scene){
 const body=new T.Group(), beacon=new T.Group(), wheels=[];
 const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const panorama=makeCanvas(512,256), sky=panorama.getContext('2d');
 const gradient=sky.createLinearGradient(0,0,0,256);
 for(const [t,c] of [[0,'#708aa7'],[.40,'#c9d5df'],[.48,'#f4eee2'],[.51,'#535960'],[.57,'#242c31'],[.68,'#85878a'],[1,'#4e5054']])gradient.addColorStop(t,c);
 sky.fillStyle=gradient;sky.fillRect(0,0,512,256);
 for(let j=0;j<14;j++){let x=j*37;sky.fillStyle='#626a6d';sky.fillRect(x,125-5*Math.sin(j*1.9),27,13);sky.fillStyle='#f4f3e8';sky.fillRect(x,124-5*Math.sin(j*1.9),27,2)}
 sky.fillStyle='#fff8e2';sky.fillRect(69,70,46,7);sky.fillRect(319,85,81,3);
 const panoramaTexture=new T.CanvasTexture(panorama);panoramaTexture.mapping=T.EquirectangularReflectionMapping;panoramaTexture.colorSpace=T.SRGBColorSpace;
 const filter=new T.PMREMGenerator(renderer), reflections=filter.fromEquirectangular(panoramaTexture);filter.dispose();panoramaTexture.dispose();
 const finish=(color,metalness,roughness,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,envMap:reflections.texture,envMapIntensity:.85,...extra});
 const side=makeCanvas(2048,560), ink=side.getContext('2d');
 // Both projections use car coordinates; the lettering follows the sculpted door skin.
 ink.fillStyle='#cc1928';ink.fillRect(0,0,2048,560);
 for(let j=0;j<5;j++){ink.fillStyle=['#171b22','#24272b','#34383e','#55585a','#9e9fa0'][j];ink.beginPath();ink.moveTo(40+j*99,408);ink.bezierCurveTo(430+j*67,330,330+j*87,200,655+j*90,152-j*12);ink.bezierCurveTo(490+j*88,261,539+j*66,358,450+j*75,408);ink.fill()}
 const stripes=makeCanvas(2048,560);stripes.getContext('2d').drawImage(side,0,0);ink.clearRect(0,0,2048,560);ink.fillStyle='#f8f7f3';ink.textAlign='center';ink.font='italic 900 56px Arial';ink.fillText('FIA SAFETY CAR',1080,306);
 ink.font='bold 20px Arial';ink.fillText('Mercedes-AMG',1086,339);ink.font='italic bold 26px Arial';ink.fillText('AMG',1438,282);
 const hood=makeCanvas(768,1024), h=hood.getContext('2d');h.fillStyle='#25282b';h.fillRect(0,0,768,1024);
 for(let sign of [-1,1]){h.save();h.translate(384,0);h.scale(sign,1);h.fillStyle='#cb1927';h.beginPath();h.moveTo(384,0);h.lineTo(384,1024);h.lineTo(211,1024);h.bezierCurveTo(315,750,334,395,323,0);h.fill();h.restore()}
 h.textAlign='center';h.fillStyle='#fff';h.font='italic bold 55px Arial';h.fillText('CROWDSTRIKE',384,599);h.font='bold 24px Arial';h.fillText('FIA SAFETY CAR',384,639);
 const texture=canvas=>{const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return t};
 const liveries=[stripes,side,hood].map(texture);
 const paint=finish(0xffffff,.46,.21);
 paint.onBeforeCompile=shader=>{
 shader.uniforms.sideArt={value:liveries[0]};shader.uniforms.doorScript={value:liveries[1]};shader.uniforms.bonnetArt={value:liveries[2]};
 shader.vertexShader='varying vec3 safetyPoint; varying vec3 safetyNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsafetyPoint=position; safetyNormal=normal;');
 shader.fragmentShader='uniform sampler2D sideArt,bonnetArt,doorScript; varying vec3 safetyPoint,safetyNormal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 p=safetyPoint; vec2 suv=vec2(clamp(p.z/4.70+.5,.001,.999),clamp(p.y/1.42,0.,1.));
 vec3 sideColour=texture2D(sideArt,suv).rgb;
 vec4 marks=texture2D(doorScript,vec2(p.x>0.?1.-suv.x:suv.x,suv.y)); sideColour=mix(sideColour,marks.rgb,marks.a*smoothstep(.55,.83,abs(normalize(safetyNormal).x)));
 vec3 hoodColour=texture2D(bonnetArt,vec2(clamp(p.x/1.88+.5,0.,1.),clamp((2.28-p.z)/1.92,0.,1.))).rgb;
 float bonnet=smoothstep(.12,.40,p.z)*smoothstep(.31,.68,normalize(safetyNormal).y)*smoothstep(.45,.72,p.y);
 diffuseColor.rgb=mix(sideColour,hoodColour,bonnet);`)
 };
 const carbon=finish(0x272a2e,.38,.34),metal=finish(0x9b9da3,.77,.25),black=finish(0x1a1f24,.32,.34);
 const rearLens=finish(0xa01620,.25,.17,{emissive:0x7b0810}), headLed=finish(0xdbebfa,.22,.17,{emissive:0xc0d4e7});
 const rim=finish(0x878b91,.75,.26),rubber=finish(0x25282a,.02,.82);
 const transparentLens=finish(0x8f9ba7,.22,.12,{transparent:true,opacity:.16,depthWrite:false});
 const std=[black,rim,finish(0x26343f,.48,.12),carbon,metal,headLed,rearLens,metal,black,black,rearLens,black,paint,carbon,black];
 const buffer=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
 let windows;
 for(const entry of safetyGeometry){
  const source=new Int16Array(buffer(entry.p)),indices=new Uint16Array(buffer(entry.i)),positions=Float32Array.from(source,n=>n/10000),geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(positions,3));geom.setAttribute('normal',new T.BufferAttribute(new Int8Array(buffer(entry.n)),3,true));geom.setIndex(new T.BufferAttribute(indices,1));
  let mat=std[entry.mat];if(entry.part.endsWith('.001')&&entry.mat===0||entry.part.endsWith('.007')&&entry.mat===0)mat=transparentLens;
  if(entry.mat===0&&entry.part.endsWith('.002'))mat=metal;
  if(entry.mat===0&&/00[89]$/.test(entry.part))mat=rearLens;
  if(entry.mat===1){
   const [cx,cy,cz]=entry.center,tyre=[],spokes=[];for(let j=0;j<indices.length;j+=3){
    let rad=0;for(let k=j;k<j+3;k++){let idx=indices[k]*3;rad+=Math.hypot(positions[idx+1]-cy,positions[idx+2]-cz)}
    (rad/3>.282?tyre:spokes).push(indices[j],indices[j+1],indices[j+2]);
   }
   geom.setIndex([...tyre,...spokes]);geom.addGroup(0,tyre.length,0);geom.addGroup(tyre.length,spokes.length,1);
   const wheel=new T.Group(), mesh=new T.Mesh(geom,[rubber,rim]);wheel.position.set(cx,cy,cz);mesh.position.copy(wheel.position).multiplyScalar(-1);wheel.add(mesh);wheels.push(wheel);body.add(wheel);
  }else{const mesh=new T.Mesh(geom,mat);body.add(mesh);if(entry.mat===2)windows=mesh}
 }
 body.add(beacon);
 // Place the two front units directly against the windshield, and the rear units on the wing fascia.
 const ray=new T.Raycaster(), sampleScreen=(x,y)=>{ray.set(new T.Vector3(x,y,1.1),new T.Vector3(0,0,-1));return ray.intersectObject(windows,false)[0]?.point.z??.02};
 const housing=finish(0x161b21,.2,.4),signal=new T.MeshBasicMaterial({color:0xffbf35});
 for(let sign of [-1,1]){
  for(let j=0;j<10;j++){let x=sign*(.29+j*.024),y=1.147-.033*j/9,z=sampleScreen(x,y);
   const backing=new T.Mesh(new T.BoxGeometry(.027,.034,.011),housing);backing.position.set(x,y,z+.009);body.add(backing);
   const led=new T.Mesh(new T.BoxGeometry(.019,.017,.010),signal);led.position.set(x,y,z+.019);beacon.add(led);
   const rear=new T.Mesh(new T.BoxGeometry(.027,.018,.012),signal);rear.position.set(sign*(.29+j*.034),1.234,-2.194+.015*j/9);beacon.add(rear)}
 }
 // Raised, sealed roof bar with an alternating LED bank at each end.
 ray.set(new T.Vector3(0,2.1,-.31),new T.Vector3(0,-1,0));
 const roofHit=ray.intersectObjects(body.children,false).find(h=>h.point.y>1.15),roofY=roofHit?.point.y??1.30;
 const mount=(geometry,mat,x,y,z,parent=body)=>{const m=new T.Mesh(geometry,mat);m.position.set(x,roofY+y,-.31+z);parent.add(m);return m};
 for(const side of [-1,1])mount(new T.BoxGeometry(.13,.077,.19),housing,side*.36,.035,0);
 mount(new T.BoxGeometry(1.10,.049,.235),housing,0,.085,0);
 const cover=new T.MeshStandardMaterial({color:0xe2ae58,transparent:true,opacity:.34,roughness:.2,depthWrite:false});
 mount(new T.BoxGeometry(1.06,.094,.216),cover,0,.149,0);
 for(const side of [-1,1])for(let k=0;k<5;k++){
  const led=mount(new T.BoxGeometry(.082,.066,.204),signal,side*(.074+k*.098),.146,0,beacon);led.userData.bank=side;
 }
 const plate=makeCanvas(384,90),pc=plate.getContext('2d');pc.fillStyle='#155f36';pc.fillRect(0,0,384,90);pc.fillStyle='#fff';pc.textAlign='center';pc.font='italic bold 49px Arial';pc.fillText('SAFETY CAR',192,64);const plateMesh=new T.Mesh(new T.PlaneGeometry(.42,.099),new T.MeshBasicMaterial({map:texture(plate)}));plateMesh.rotation.y=Math.PI;plateMesh.position.set(0,.573,-2.28);body.add(plateMesh);
 const shade=makeCanvas(128,256), sh=shade.getContext('2d');sh.scale(64,128);let radial=sh.createRadialGradient(1,1,.44,1,1,1);radial.addColorStop(0,'rgba(10,12,16,.84)');radial.addColorStop(.72,'rgba(10,12,16,.48)');radial.addColorStop(1,'rgba(10,12,16,0)');sh.fillStyle=radial;sh.fillRect(0,0,2,2);
 const shadow=new T.Mesh(new T.PlaneGeometry(2.76,5.64),new T.MeshBasicMaterial({map:texture(shade),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.002;body.add(shadow);
 body.userData.wheels=wheels;scene.add(body);return {sc:body,beacon};
}
