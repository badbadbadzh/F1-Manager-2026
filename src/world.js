const V=vec, tau=Math.PI*2, mat4=new T.Matrix4(), dummy=new T.Object3D();
let seed=2604;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const stage=document.getElementById('stage'), canvas=document.getElementById('canvas');
let visorLook=0,focus=s.id,camMode='Broadcast',zoom=1,orbit=.04,showMap=true,showLabels=true,worldUpdate;
const modeNames=['Broadcast','Helicopter','Circuit map','Chase','Cockpit','Airbox onboard','Rear wing','Helmet','Helmet detail','Safety car','Pit box','Garage','Pit wall','Marina hotel','Hotel aerial','Finish line','Harbour','Abu Dhabi Hill','Trackside','Free camera','Livery view','Cooling inlets','Timing map'];
// Broad elevation in the early sequence plus a locally banked T9 approach.
const elevation=(x,z)=>9.5*Math.exp(-((x-306)**2/23000+(z-327)**2/9500))+2.3*Math.exp(-((x-925)**2/26000+(z-260)**2/12000));
const flight=createFreeCamera(canvas);
function makeWorld(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});let gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info'),gpu=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'',soft=/swiftshader|llvmpipe|software|basic render/i.test(gpu);let quality=soft?.73:Math.min(devicePixelRatio,1.5);renderer.setPixelRatio(quality);renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=!soft;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const scene=new T.Scene(), cam=new T.PerspectiveCamera(49,1,.28,3500),mapCam=new T.OrthographicCamera(-1,1,1,-1,.1,6500);
 scene.fog=new T.FogExp2(0xe4b4a8,.00038);
 function photoTexture(key,repeatX=1,repeatY=1){let tex=new T.TextureLoader().load(venuePhotos[key]);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeatX,repeatY);return tex}
 const daySky=photoTexture('day'),duskSky=photoTexture('evening');daySky.mapping=T.EquirectangularReflectionMapping;scene.environment=soft?null:daySky;
 duskSky.mapping=T.EquirectangularReflectionMapping;
 const nightProbe=document.createElement('canvas');nightProbe.width=128;nightProbe.height=64;const np=nightProbe.getContext('2d'),ng=np.createLinearGradient(0,0,0,64);ng.addColorStop(0,'#17243b');ng.addColorStop(.47,'#52657b');ng.addColorStop(.54,'#282e38');ng.addColorStop(1,'#171a20');np.fillStyle=ng;np.fillRect(0,0,128,64);for(let j=0;j<9;j++){np.fillStyle='#ccd6df';np.fillRect(j*14,25+(j%3),3,1)}const nightMap=new T.CanvasTexture(nightProbe);nightMap.mapping=T.EquirectangularReflectionMapping;nightMap.colorSpace=T.SRGBColorSpace;
 const sky=new T.Mesh(new T.SphereGeometry(6000,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{cloudiness:{value:0},skyDay:{value:daySky},skyEvening:{value:duskSky},dusk:{value:0},night:{value:0},top:{value:new T.Color(0x617fa8)},horizon:{value:new T.Color(0xffc6a5)},sun:{value:V(-.76,.09,-.64).normalize()}},vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=.999999*gl_Position.w;}',fragmentShader:'varying vec3 p; uniform vec3 top,horizon,sun;uniform sampler2D skyDay,skyEvening;uniform float dusk,night,cloudiness;void main(){vec3 n=normalize(p);vec2 uv=vec2(atan(n.z,n.x)/6.283185+.5,asin(clamp(n.y,-1.,1.))/3.141593+.5);vec3 cloud=mix(texture2D(skyDay,uv).rgb,texture2D(skyEvening,uv).rgb,dusk);vec3 duskSkyColor=mix(horizon,cloud,smoothstep(-.075,.28,n.y));vec3 nightSkyColor=mix(vec3(.029,.043,.073),vec3(.004,.009,.027),smoothstep(-.045,.50,n.y));float solar=max(dot(n,sun),0.);  vec3 gold=mix(vec3(.79,.235,.102),vec3(.97,.47,.16),pow(solar,5.));  vec3 high=mix(vec3(.28,.156,.283),vec3(.048,.087,.199),smoothstep(.055,.54,n.y));  vec3 afterglow=mix(gold,high,smoothstep(-.035,.22,n.y));  duskSkyColor=mix(duskSkyColor,duskSkyColor*.24+afterglow*.85,dusk*dusk);  vec3 c=mix(duskSkyColor,nightSkyColor,night);float a=max(dot(n,sun),0.);c+=(1.-night)*(vec3(1.,.54,.17)*pow(a,65.)*.6+vec3(1.,.85,.54)*smoothstep(.99977,.99994,a));c=mix(c,vec3(dot(c,vec3(.24,.59,.17))*.72+.09)*(1.-.32*night),cloudiness*.83);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));scene.add(sky);
 const skyFill=new T.HemisphereLight(0xffeee4,0xa0a6ae,1.22);scene.add(skyFill);let light=new T.DirectionalLight(0xffd2a1,2.0);light.position.set(-750,1040,-850);light.castShadow=true;Object.assign(light.shadow.camera,{left:-1020,right:1020,top:790,bottom:-790,near:200,far:2900});light.shadow.mapSize.set(4096,4096);light.shadow.normalBias=.085;light.shadow.bias=-.000044;scene.add(light);
 const staticBatch=new Map(), scenery=[], geo={block:new T.BoxGeometry(1,1,1),round:new T.CylinderGeometry(.5,.5,1,12),cone:new T.ConeGeometry(.5,1,8),ball:new T.SphereGeometry(.5,12,8),leaf:new T.SphereGeometry(.5,5,3),spectator:new T.IcosahedronGeometry(.5,0)};
 const people=makeHumanLibrary(T);geo.pitOperator=people.crowd.sit;geo.technician=people.technician;const crowdFabric=people.fabric(true);
 function put(shape,color,x,y,z,w,h,l,yaw=0,pitch=0,roll=0){
  y+=elevation(x,z);let bucket=staticBatch.get(shape);if(!bucket){bucket=[];staticBatch.set(shape,bucket)}
  dummy.position.set(x,y,z);dummy.rotation.set(pitch,yaw,roll,'YXZ');dummy.scale.set(w,h,l);dummy.updateMatrix();bucket.push([dummy.matrix.clone(),color])
 }
 function beam(a,b,r,color,shape='round'){let diff=b.clone().sub(a),mid=a.clone().lerp(b,.5);mid.y+=elevation(mid.x,mid.z);dummy.position.copy(mid);dummy.quaternion.setFromUnitVectors(V(0,1,0),diff.clone().normalize());dummy.scale.set(r,diff.length(),r);dummy.updateMatrix();if(!staticBatch.has(shape))staticBatch.set(shape,[]);staticBatch.get(shape).push([dummy.matrix.clone(),color])}
 const material=(c,extra={})=>new T.MeshStandardMaterial({color:c,roughness:.75,...extra});
 function surface(v,ix,material,uv){for(let i=0;i<v.length;i+=3)v[i+1]+=elevation(v[i],v[i+2]);let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));if(uv)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();let m=new T.Mesh(geo,material);m.receiveShadow=true;scene.add(m);return m}
 function strip(start,stop,left,right,y,material,sampler=road,step=5){
  const v=[],uv=[],ix=[],n=Math.ceil((stop-start)/step),across=Math.max(1,Math.ceil(Math.abs(right-left)/4)),stride=across+1;
  for(let i=0;i<=n;i++){
   const d=mix(start,stop,i/n);
   for(let j=0;j<=across;j++){
    const side=mix(left,right,j/across),p=sampler(d,side);v.push(p.x,p.y+y,p.z);uv.push(side/12,d/12);
    if(i&&j){const k=i*stride+j;ix.push(k-stride-1,k-1,k-stride,k-stride,k-1,k)}
   }
  }
  material.side=T.DoubleSide;return surface(v,ix,material,uv)
 }
 function texture(){let can=document.createElement('canvas');can.width=can.height=256;let ctx=can.getContext('2d'),img=ctx.createImageData(256,256);for(let j=0;j<img.data.length;j+=4){let a=205+rand()*43;img.data.set([a,a,a,255],j)}ctx.putImageData(img,0,0);let tex=new T.CanvasTexture(can);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex}
 const grain=texture(),asphalt=material(0xc8cbd0,{map:photoTexture('asphalt',2.4,2.4),roughness:.91}),paint=material(0xe4e3d9),teal=material(0x36a4aa,{map:grain,roughness:.91}),grass=material(0x889674),sand=material(0xe5d6b2,{map:photoTexture('sand',.83,.83)}),dark=material(0x3e414a,{transparent:true,opacity:.25});
 function edge(d,l){return road(d,l*trackHalfWidth(d)/7.05)}
 function barrierOffset(d,side){
  let depth=0;
  for(const [i,width,span] of [[0,16,110],[4,35,150],[5,44,140],[8,39,160],[11,15,95]]){
   if(side===cornerData[i].dir)continue;let delta=mod(d-turns[i]+L/2,L)-L/2,q=clamp(1-Math.abs(delta)/span,0,1);
   depth=Math.max(depth,width*q*q*(3-2*q));
  }
  return side*(trackHalfWidth(d)+(side>0?5.95:7.95)+depth);
 }
 const pitSurface=material(0xc1c3c6,{map:photoTexture('pit',2.2,2.2)}),slab=material(0xd2d4d3,{map:photoTexture('concrete',1.4,1.4)});
 // Millimetre-to-centimetre aggregate is mipmapped, so fine stones merge with distance.
 const stones=document.createElement('canvas');stones.width=stones.height=256;
 const gx=stones.getContext('2d'),gr=gx.createImageData(256,256);let stoneSeed=179;
 for(let j=0;j<gr.data.length;j+=4){stoneSeed=(Math.imul(1664525,stoneSeed)+1013904223)>>>0;const n=stoneSeed/4294967296,level=n>.965?211:n>.86?157:n<.06?62:95+37*n;gr.data.set([level,level,level,255],j)}
 gx.putImageData(gr,0,0);const mineral=new T.CanvasTexture(stones);mineral.wrapS=mineral.wrapT=T.RepeatWrapping;mineral.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const rainFrame=makeWeatherFX({T,scene,sky,mapCam,asphalt,pitSurface,mineral,elevation});

 const protectedPaths=[];
 for(let d=0;d<L;d+=2)protectedPaths.push({...road(d),radius:trackHalfWidth(d)+4.75});
 for(let d=pitStart;d<L+pitEnd;d+=2)protectedPaths.push({...pitRoad(d),radius:5.8});
 function blocked(x,z,w,l,yaw){let cos=Math.cos(yaw),sin=Math.sin(yaw);return protectedPaths.some(p=>{let dx=p.x-x,dz=p.z-z;if(Math.abs(dx)+Math.abs(dz)>w+l+24)return false;let ax=Math.max(0,Math.abs(dx*cos-dz*sin)-w/2),az=Math.max(0,Math.abs(dx*sin+dz*cos)-l/2);return ax*ax+az*az<p.radius*p.radius})}
 function clearSite(x,z,w,l,yaw){if(!blocked(x,z,w,l,yaw))return [x,z];for(let r=4;r<500;r+=4)for(let k=0;k<16;k++){let a=k*tau/16,xx=x+r*Math.cos(a),zz=z+r*Math.sin(a);if(!blocked(xx,zz,w,l,yaw))return [xx,zz]}throw Error('No trackside site')}
 // A common excavation mask cuts every landscape layer down to the pit floor.
 const trenchCanvas=document.createElement('canvas');trenchCanvas.width=trenchCanvas.height=1024;
 const trenchCtx=trenchCanvas.getContext('2d'),trenchOrigin=[-90,200],span=450;
 trenchCtx.fillStyle='black';trenchCtx.fillRect(0,0,1024,1024);trenchCtx.strokeStyle='white';trenchCtx.lineWidth=12.1*1024/span;trenchCtx.lineCap='round';trenchCtx.beginPath();
 for(let d=287;d<=568;d+=1){let p=pitRoad(d),u=(p.x-trenchOrigin[0])*1024/span,v=(p.z-trenchOrigin[1])*1024/span;d===287?trenchCtx.moveTo(u,v):trenchCtx.lineTo(u,v)}trenchCtx.stroke();
 const trenchMap=new T.CanvasTexture(trenchCanvas);trenchMap.flipY=false;
 function excavate(mat){mat.onBeforeCompile=shader=>{shader.uniforms.trenchMask={value:trenchMap};shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 soilXZ;').replace('#include <begin_vertex>','#include <begin_vertex>\nsoilXZ=(modelMatrix*vec4(position,1.)).xz;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 soilXZ;uniform sampler2D trenchMask;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nvec2 uvTrench=(soilXZ-vec2(-90.,200.))/450.;if(all(greaterThanEqual(uvTrench,vec2(0.)))&&all(lessThanEqual(uvTrench,vec2(1.)))&&texture2D(trenchMask,uvTrench).r>.35)discard;')};return mat}

 const islandPhoto=new T.TextureLoader().load(islandSurface);islandPhoto.colorSpace=T.SRGBColorSpace;islandPhoto.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const terrainMat=material(0xc8c6bc,{map:islandPhoto,roughness:1,side:T.DoubleSide});
 function geographicUV(geom,isFlatShape){
  const verts=geom.attributes.position,uv=geom.attributes.uv;
  for(let i=0;i<verts.count;i++){const z=isFlatShape?-verts.getY(i):verts.getZ(i);uv.setXY(i,.5+verts.getX(i)/9000,.5-z/9000)}
 }
 // Ground uses an opening for the pit-exit underpass and a lower tunnel floor.
 let hill=new T.PlaneGeometry(1320,560,90,44);hill.rotateX(-Math.PI/2);hill.translate(650,-.58,340);for(let i=0;i<hill.attributes.position.count;i++){let pos=hill.attributes.position;pos.setY(i,elevation(pos.getX(i),pos.getZ(i))-.57)}hill.computeVertexNormals();geographicUV(hill,false);let groundHill=new T.Mesh(hill,terrainMat);excavate(groundHill.material);groundHill.receiveShadow=true;scene.add(groundHill);
 const groundShape=new T.Shape();groundShape.moveTo(-4500,-4500);groundShape.lineTo(4500,-4500);groundShape.lineTo(4500,4500);groundShape.lineTo(-4500,4500);groundShape.closePath();
 const hole=new T.Path();for(let [i,[x,z]] of [[-34,310],[-34,420],[64,420],[132,377],[124,359],[48,371],[2,387],[-10,305]].entries())i?hole.lineTo(x,-z):hole.moveTo(x,-z);hole.closePath();groundShape.holes.push(hole);
 const islandGround=new T.ShapeGeometry(groundShape);geographicUV(islandGround,true);let land=new T.Mesh(islandGround,terrainMat);land.rotation.x=-Math.PI/2;excavate(land.material);land.receiveShadow=true;excavate(sand);excavate(teal);land.position.y=-.56;scene.add(land);
 // Sample a local ground atlas in metres, shared by the island and its raised slopes.
 // Keep the pit-exit mask in the same world coordinates as the surface details.
 const atlas=new T.TextureLoader().load(venueGroundAtlas,()=>{settle=0});atlas.colorSpace=T.SRGBColorSpace;
 atlas.anisotropy=Math.min(12,renderer.capabilities.getMaxAnisotropy());
 const soilDetail=sand.map,paverDetail=slab.map,cutTerrain=terrainMat.onBeforeCompile;
 terrainMat.onBeforeCompile=shader=>{
  cutTerrain(shader);Object.assign(shader.uniforms,{venueAtlas:{value:atlas},soilDetail:{value:soilDetail},paverDetail:{value:paverDetail}});
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D venueAtlas,soilDetail,paverDetail;').replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 groundUV=(soilXZ+vec2(1616.,1180.))/vec2(3276.8,2457.6);
   vec2 margin=min(groundUV,1.-groundUV);float localBlend=smoothstep(0.,.025,min(margin.x,margin.y));
   vec3 base=texture2D(venueAtlas,vec2(groundUV.x,1.-groundUV.y)).rgb;
   float soil=dot(texture2D(soilDetail,soilXZ/7.6).rgb,vec3(.30,.51,.19));
   float pore=dot(texture2D(paverDetail,mat2(.857,.515,-.515,.857)*soilXZ/4.4).rgb,vec3(.30,.51,.19));
   float damp=smoothstep(.012,.060,base.b-base.r);
   float relief=mix(.86+soil*.24+pore*.21,1.,damp);
   diffuseColor.rgb=mix(diffuseColor.rgb,base*diffuse*relief,localBlend);
  `);
 };terrainMat.customProgramCacheKey=()=>'island-local-ground-v12';
 // Shaped run-off aprons are different at the hairpin, chicane and banked marina turn.
 for(let [j,depth,length] of [[4,36,104],[5,31,82],[8,35,142],[11,21,70]]){let d=turns[j],out=-Math.sign(Math.sin(road(d+28).yaw-road(d-28).yaw));
 let apron=(q,l)=>road(q,out*(trackHalfWidth(q)+.35+l*(.14+.86*Math.sin(Math.PI*clamp((q-d+length)/(2*length),0,1))**.8)));
 // Overlap the shoulder and close the exposed outside edge down to the terrain.
 strip(d-length,d+length,j===8?-1:0,depth,-.055,teal,apron,2.3);
 if(j===8){
  const v=[],ix=[];for(let n=0;n<=160;n++){const q=d-length+2*length*n/160,p=apron(q,depth);
   v.push(p.x,p.y-.056,p.z,p.x,-.75,p.z);if(n){const k=n*2;ix.push(k-2,k,k+1,k-2,k+1,k-1)}
  }surface(v,ix,material(0x9d9e91,{side:T.DoubleSide}));
 }
 for(let k=0;k<4;k++)strip(d-length+3,d+length-3,depth*(.63+k*.092),depth*(.645+k*.092),-.03,excavate(paint.clone()),apron,3)}
 for(const side of [-1,1])strip(0,L,side*9,side*23,-.25,sand);strip(0,L,-11.7,11.7,-.12,teal,edge);for(const side of [-1,1]){const gap=side<0?[pitStart,pitStart+46]:[619,pitEnd+1];for(const [a,b] of [[0,gap[0]],[gap[1],L]])strip(a,b,side*6.83,side*7.1,.055,paint,edge,2.6)}strip(0,L,-6.87,6.87,.04,asphalt,edge,2.6);
 // Faded rubber ribbons blend into the aggregate instead of a solid rail down the centre.
 const rubberMat=material(0x24262a,{transparent:true,opacity:.095,depthWrite:false});
 for(const [l,r,alpha] of [[-1.65,1.65,.045],[-1.12,-.56,.085],[.53,1.12,.08],[-.93,-.71,.05],[.74,.96,.05]]){
  const mat=rubberMat.clone();mat.opacity=alpha;strip(0,L,l,r,.055,mat,(d,k)=>road(d,raceLane(d,0)+k+.18*Math.sin(d*.028)),2.8);
 }
 for(let j of [0,4,5,8,11,15]){let d=turns[j],sgn=Math.sign(Math.sin(road(d+24).yaw-road(d-24).yaw));for(let n of [50,100,150]){let p=road(d-n,-sgn*(trackHalfWidth(d-n)+3.15));put('block',0x717a79,p.x,.65,p.z,.11,1.3,.12,p.yaw);letter(String(n),'#183e4e','#fffff7',1.7,1.1,V(p.x,1.7+elevation(p.x,p.z),p.z),p.yaw+Math.PI)}
 for(let k=0;k<13;k++){let start=d-35+k*5;strip(start,start+1.2,-sgn*8.2,-sgn*(10.5+2*Math.sin(k/12*Math.PI)),.012,excavate(paint.clone()))}}
 const kerbSets=[{v:[],i:[]},{v:[],i:[]}],channelV=[],channelI=[],rutV=[],rutI=[];
 function quadTo(v,ix,points){const n=v.length/3;points.forEach(p=>v.push(p.x,p.y,p.z));ix.push(n,n+1,n+2,n,n+2,n+3)}
 for(let j=0;j<turns.length;j++){
  const d=turns[j],side=cornerData[j].dir,wide=[4,5,8].includes(j),width=wide?1.52:1.1;
  function at(dist,off,height){let p=road(dist,side*(trackHalfWidth(dist)-.11+off));p.y+=height;return p}
  let parity=0,exit=d+(wide?59:44);
  for(let start=d-(wide?48:31);start<exit;start+=2.66,parity++){
   const end=Math.min(start+2.66,exit),group=kerbSets[parity%2];
   for(let [u,v,h,k] of [[0,.2,.05,.095],[.2,.65,.095,.128],[.65,1,.128,.052]])
    quadTo(group.v,group.i,[at(start,u*width,h),at(end,u*width,h),at(end,v*width,k),at(start,v*width,k)]);
   quadTo(channelV,channelI,[at(start,width+.11,.054),at(end,width+.11,.054),at(end,width+.31,.054),at(start,width+.31,.054)]);
   for(let n=0;n<5;n++){const off=start+n*.52;if(off+.12>end)continue;
    quadTo(rutV,rutI,[at(off,width+.13,.061),at(off+.11,width+.13,.061),at(off+.11,width+.28,.061),at(off,width+.28,.061)])}
  }
  strip(d-52,d+65,side*8.4,side*(j%3===0?21:14),-.09,teal,edge);
 }
 for(let [k,batch] of kerbSets.entries())surface(batch.v,batch.i,material(k?0xb32730:0xdeddd4,{side:T.DoubleSide}));
 surface(channelV,channelI,material(0x6e7977,{side:T.DoubleSide}));surface(rutV,rutI,material(0x30393c,{side:T.DoubleSide}));
 const brakingMarks=material(0x282a2a,{opacity:.17,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
 for(let j of [0,4,5,8,11,15])for(let n=0;n<4;n++){
  let apex=turns[j],start=apex-100+n*11,end=start+31+n*3,side=(n%2?1:-1)*(.75+.10*n);
  const mark=(d,u)=>road(d,raceLane(d,n)+side+u*Math.sin(Math.PI*clamp((d-start)/(end-start),0,1)));
  strip(start,end,-.115,.115,.062,brakingMarks,mark,1.8);
 }
 const marshalPanels=[];
 for(let j of [0,2,4,5,7,8,10,12,14,15]){
  const d=turns[j]-55,side=-cornerData[j].dir,p=road(d,barrierOffset(d,side)+side*1.1),h=p.y+3.05;
  put('round',0x697478,p.x,h*.47,p.z,.12,h,.12,p.yaw);put('block',0x273039,p.x,h,p.z,1.45,.94,.21,p.yaw);
  const lamp=new T.Mesh(new T.PlaneGeometry(1.22,.71),new T.MeshBasicMaterial({color:0x193d32}));
  let pos=local(p.x,p.z,p.yaw,0,h,-.12);lamp.position.copy(pos);lamp.position.y+=elevation(p.x,p.z);lamp.rotation.y=p.yaw+Math.PI;scene.add(lamp);marshalPanels.push({sector:sector(turns[j]),lamp});
 }

 for(let k=0;k<22;k++){let d=-3-k*8,l=k%2?2.65:-2.65;for(let off of [-1.3,1.3]){let p=road(d,l+off);put('block',0xf5f5ee,p.x,p.y+.054,p.z,.109,.009,3.8,p.yaw)}let p=road(d+1.9,l);put('block',0xffffff,p.x,p.y+.054,p.z,2.7,.009,.139,p.yaw)}
 for(let j=0;j<24;j++)for(let k=0;k<2;k++){let p=road(k*.58,(j-11.5)*.58);put('block',(j+k)%2?0xf6f6ef:0x242833,p.x,p.y+.055,p.z,.58,.01,.58,p.yaw)}
 // FIA straight-mode panels face the approaching cars.
 for(let i=0;i<zones.length;i++){let p=edge(zones[i][0],8.6);letter('SM  A'+(i+1),'#182736','#f4f2f1',1.55,.66,V(p.x,elevation(p.x,p.z)+1.05,p.z),p.yaw+Math.PI)}

 function place(d,l,y,shape,c,w,h,len){let p=road(d,l);put(shape,c,p.x,y,p.z,w,h,len,p.yaw)}
 // Roadside barriers and catch fencing. The pit gates and tunnel mouth remain open.
 const gates=(d,side)=>side<0&&(d<435||d>pitStart-20)||side>0&&d>475&&d<pitEnd+20;
 for(let side of [-1,1])for(let d=0;d<L;d+=6){if(gates(d,side))continue;
  let a=road(d,barrierOffset(d,side)),b=road(d+6,barrierOffset(d+6,side)),length=Math.hypot(b.x-a.x,b.z-a.z),yaw=Math.atan2(b.x-a.x,b.z-a.z),x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=(a.y+b.y)/2;
  put('block',Math.floor(d/6)%6===0?0xc1c5bd:0xcdd0c8,x,y+.63,z,.46,1.26,length+.04,yaw);
  if(d%12===0){put('round',0x8c9799,a.x,a.y+2.1,a.z,.11,2.0,.11);beam(V(a.x,a.y+3.08,a.z),V(a.x-side*.32*Math.cos(yaw),a.y+3.54,a.z+side*.32*Math.sin(yaw)),.075,0x8d979b)}
  for(let height of [2.1,3.1])put('block',0x758386,x,y+height,z,.038,.038,length+.04,yaw);
 }

 // Printing follows the concrete faces through the bends. Keep service gaps and pit access clear.
 function wallPrint(text,bg,fg,side,ranges){
  const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d');
  ctx.fillStyle=bg;ctx.fillRect(0,0,1024,128);ctx.fillStyle=fg;ctx.font='italic bold 80px Arial';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,68,882);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const v=[],uv=[],ind=[];
  for(const [begin,end] of ranges){for(let d=Math.ceil(begin/6)*6;d+6<=end;d+=6){
    if(gates(d,side)||gates(d+6,side))continue;
    let a=road(d,barrierOffset(d,side)),b=road(d+6,barrierOffset(d+6,side)),yaw=Math.atan2(b.x-a.x,b.z-a.z);
    for(const [at,p] of [[d,a],[d+6,b]])for(const y of [.07,1.19]){
     v.push(p.x-side*.245*Math.cos(yaw),p.y+y,p.z+side*.245*Math.sin(yaw));uv.push(side*(at-begin)/11,(y-.07)/1.12)}
    const n=v.length/3-4;ind.push(n,n+1,n+2,n+1,n+3,n+2);
  }}
  surface(v,ind,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}),uv)
 }
 wallPrint('YAS MARINA CIRCUIT','#163b52','#f9f8ed',1,[[turns[0]-130,turns[0]+65],[turns[4]-115,turns[4]+120],[turns[11]-55,turns[13]+55]]);
 wallPrint('ABU DHABI','#205852','#f7f7ed',-1,[[turns[4]+180,turns[5]-30],[turns[8]-65,turns[8]+125]]);
 wallPrint('ETIHAD AIRWAYS','#292735','#f7ead5',1,[[turns[5]-180,turns[6]+60],[turns[8]-190,turns[8]+30],[turns[15]+25,L]]);
 // Merge asphalt stops at the white edge of the main track. At the grade-separated
 // crossing both surfaces are kept, with the pit lane running below the deck.
 const pitL=-5.15,pitR=5.15;
 function nearestStation(p,guess){
  let station=guess;
  for(let j=0;j<5;j++){const q=road(station),dx=p.x-q.x,dz=p.z-q.z;
   station+=clamp(dx*Math.sin(q.yaw)+dz*Math.cos(q.yaw),-26,26)}
  const q=road(station);return {station,offset:(p.x-q.x)*Math.cos(q.yaw)-(p.z-q.z)*Math.sin(q.yaw)};
 }
 function edgeCut(d){
  const rel=d-L,entry=d<L-75,exit=rel>555;
  if(!entry&&!exit)return [pitL,pitR];
  const side=entry?-1:1;
  const clearance=u=>{const hit=nearestStation(pitRoad(d,u),d);return side*hit.offset-trackHalfWidth(hit.station)*6.86/7.05};
  let a=pitL,b=pitR,aa=clearance(a),bb=clearance(b);
  if(aa>=0&&bb>=0)return [a,b];if(aa<=0&&bb<=0)return [side*pitR,side*pitR];
  for(let i=0;i<12;i++){let mid=(a+b)/2;if((clearance(mid)>0)===(aa>0))a=mid;else b=mid}
  return side>0?[(a+b)*.5,pitR]:[pitL,(a+b)*.5];
 }
 const pitVerts=[],pitIdx=[],pitUv=[],lineV=[],lineI=[];
 for(let d=pitStart,n=0;;d=Math.min(L+pitEnd,d+1),n++){
  const [left,right]=edgeCut(d);
  for(const lateral of [left,right]){const q=pitRoad(d,lateral);pitVerts.push(q.x,q.y+.04,q.z);pitUv.push(lateral/12,d/12)}
  if(n){const k=n*2;pitIdx.push(k-2,k,k-1,k-1,k,k+1)}
  if(d>=L+pitEnd)break;
 }
 surface(pitVerts,pitIdx,pitSurface,pitUv);
 for(let sign of [-1,1]){strip(pitStart+(sign<0?17:47),L+(sign<0?623:pitEnd-6),sign*4.89,sign*5.04,.056,paint,pitRoad,1.5)}
 strip(L-25,L+305,-13,-4,.075,slab,pitRoad);strip(L-25,L+305,-4,-3.7,.1,material(0xf4c55c),pitRoad);
 // Inner wall faces, coping, ceiling and portal tops share their edge vertices.
 const concrete=photoTexture('concrete',1,1),wall=material(0xa6a9a4,{map:concrete,roughness:.93,side:T.DoubleSide}),soffit=material(0x686d70,{map:concrete,roughness:.96,side:T.DoubleSide}),trim=material(0x35787b,{side:T.DoubleSide});
 function sweep(start,end,section,mat){
  const v=[],ii=[],uv=[];let rows=0;
  for(let d=start;;d=Math.min(end,d+1)){
   for(const [u,h] of section(d)){const q=pitRoad(d,u);v.push(q.x,q.y+h,q.z);uv.push((d-start)/4.8,(h+u*.20)/3.5)}
   if(rows++){let n=rows*2-2;ii.push(n-2,n,n-1,n,n+1,n-1)}
   if(d>=end)break
  }
  return surface(v,ii,mat,uv);
 }
 const portalStart=389,portalEnd=455;
 const soffitHeight=d=>4.28+.15*Math.cos((d-420)/37);
 const wallH=d=>mix(Math.max(.28,1.02-pitRoad(d).y),soffitHeight(d)+.46,tunnelSmooth(376,389,d)*(1-tunnelSmooth(455,471,d)))*tunnelSmooth(300,318,d)*(1-tunnelSmooth(530,558,d));
 for(let sign of [-1,1]){
  sweep(300,558,d=>[[sign*5.33,-.16],[sign*5.33,wallH(d)]],wall);
  sweep(300,558,d=>[[sign*5.33,wallH(d)],[sign*6.31,wallH(d)]],slab);
  sweep(300,558,d=>[[sign*6.31,wallH(d)],[sign*6.31,-.19]],wall);
  sweep(317,535,d=>[[sign*5.317,.51],[sign*5.317,.76]],trim);
 }
 sweep(portalStart,portalEnd,d=>[[-5.34,soffitHeight(d)],[5.34,soffitHeight(d)]],soffit);
 sweep(portalStart,portalEnd,d=>[[-6.3,soffitHeight(d)+.45],[6.3,soffitHeight(d)+.45]],wall);
 for(const d of [portalStart,portalEnd]){const a=pitRoad(d,-6.31),b=pitRoad(d,6.31),h=soffitHeight(d);quadTo(lineV,lineI,[{...a,y:a.y+h},{...a,y:a.y+h+.46},{...b,y:b.y+h+.46},{...b,y:b.y+h}])}
 surface(lineV,lineI,wall);
 const wallJoints=[],jointIndex=[];
 for(let side of [-1,1])for(let d=311;d<546;d+=4.7){
  const h=wallH(d);if(h<.46)continue;const sample=(k,y)=>{const p=pitRoad(k,side*5.322);p.y+=y;return p};
  quadTo(wallJoints,jointIndex,[sample(d,.02),sample(d+.029,.02),sample(d+.029,h-.08),sample(d,h-.08)]);
  for(let y=.55;y<h-.26;y+=1.45)quadTo(wallJoints,jointIndex,[sample(d+.28,y),sample(d+.34,y),sample(d+.34,y+.056),sample(d+.28,y+.056)]);
 }
 surface(wallJoints,jointIndex,material(0x80898a,{side:T.DoubleSide}));
 const lightStrip=new T.MeshBasicMaterial({color:0xffe3b2,side:T.DoubleSide});
 for(let d=portalStart+1;d<portalEnd-3;d+=7)for(const side of [-1,1])sweep(d,d+3,k=>[[side*3.40,soffitHeight(k)-.022],[side*3.60,soffitHeight(k)-.022]],lightStrip);

 function local(x,z,yaw,u,h,v){return V(x+u*Math.cos(yaw)+v*Math.sin(yaw),h,z-u*Math.sin(yaw)+v*Math.cos(yaw))}
 function letter(text,bg,fg,w,h,p,yaw=0){let c=document.createElement('canvas');c.width=Math.max(128,Math.min(2048,Math.round(128*w/h)));c.height=128;let cx=c.getContext('2d');cx.fillStyle=bg;cx.fillRect(0,0,c.width,c.height);cx.fillStyle=fg;cx.font='bold 86px Arial';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(text,c.width/2,67,c.width*.94);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;let board=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));board.position.copy(p);board.rotation.y=yaw;scene.add(board)}

 const venueLamps=[];
 const suiteLamp=material(0xf5dfba,{emissive:0xffcf8e,emissiveIntensity:0,side:T.DoubleSide});venueLamps.push(suiteLamp);
 strip(L-15,L+290,5.1,9.7,.065,slab,pitRoad);
 const pitComplex=makePitComplex({scene,cam,put,beam,material,local,surface,suiteLamp,people});
 function refreshConsoles(){pitComplex.refresh()}

 // Grandstand: raked seating, suites and tensile canopies.
 const standSites=buildGrandstands({T,geo,put,beam,surface,material,local,blocked,clearSite,venueLamps});
 scene.userData.standSites=standSites;

 // Marina basin, piers, craft and the two glazed hotel wings.
 let basin=new T.Shape();const shore=[[-596,320],[-576,233],[-515,128],[-466,82],[-400,83],[-398,169],[-368,190],[-259,200],[-205,192],[-169,182],[-129,219],[-118,297],[-70,346],[-87,456],[-403,470]];shore.forEach(([x,z],i)=>i?basin.lineTo(x,-z):basin.moveTo(x,-z));basin.closePath();let water=new T.Mesh(new T.ShapeGeometry(basin),material(0x448e99,{metalness:.34,roughness:.35}));water.rotation.x=-Math.PI/2;water.position.y=-.16;scene.add(water);
 const district=circuitArchitecture({put,beam,local,material,surface,blocked,standSites,venueLamps,shore});
 const quayVerts=[],quayIndices=[],quayUV=[];
 function quayFace(corners,coords){const start=quayVerts.length/3;for(const [x,y,z] of corners)quayVerts.push(x,y,z);quayUV.push(...coords);quayIndices.push(start,start+1,start+2,start,start+2,start+3)}
 const quayM=material(0xdbd1bc,{map:slab.map,roughness:.94,side:T.DoubleSide});
 for(let j=0;j<shore.length;j++){
  const [x,z]=shore[j],[xx,zz]=shore[(j+1)%shore.length],len=Math.hypot(xx-x,zz-z);
  const dx=(xx-x)/len,dz=(zz-z)/len,segments=Math.ceil(len/3.3);
  for(let k=0;k<segments;k++){
   const a=len*k/segments,b=len*(k+1)/segments-.045,m=(a+b)*.5;
   if(blocked(x+dx*m,z+dz*m,3.8,2,0))continue;
   const q=(u,y,v)=>[x+dx*u-dz*v,y,z+dz*u+dx*v];
   quayFace([q(a,-.41,0),q(b,-.41,0),q(b,.32,0),q(a,.32,0)],[0,0,1,0,1,.3,0,.3]);
   quayFace([q(a,.32,-.68),q(b,.32,-.68),q(b,.32,.19),q(a,.32,.19)],[0,0,1,0,1,.4,0,.4]);
  }
 }surface(quayVerts,quayIndices,quayM,quayUV);
 // Ripples reflect the sky, with short wind bands breaking the sun's reflection.
 const harbourSurface=harbourMirror({T,scene,water,renderer,soft});
 // A shared V-section hull, rounded foredeck and raked, dark-glazed deckhouses.
 function hullSections(rows,kind){
  const points=[],tri=[];let ringSize=0;
  rows.forEach(([z,width,sheer],j)=>{
   const section=kind==='hull'?[[-width*.52,sheer],[-width*.48,-.07],[-width*.30,-.36],[0,-.50],[width*.30,-.36],[width*.48,-.07],[width*.52,sheer]]:
    [[-width*.51,-.50],[-width*.48,.16],[-width*.37,.50],[width*.37,.50],[width*.48,.16],[width*.51,-.50]];
   ringSize=section.length;for(let k=0;k<ringSize;k++){const [x,y]=section[k];points.push(x,y,z);if(j){const n=j*ringSize+k,m=j*ringSize+(k+1)%ringSize;tri.push(n-ringSize,m-ringSize,m,n-ringSize,m,n)}}
  });
  for(let k=1;k<ringSize-1;k++){const l=(rows.length-1)*ringSize;tri.push(0,k+1,k,l,l+k,l+k+1)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(tri);geo.computeVertexNormals();return geo
 }
 geo.hull=hullSections([[-.5,.77,.28],[-.42,.96,.34],[-.20,1,.36],[.12,.99,.38],[.30,.85,.42],[.43,.50,.47],[.50,.04,.53]],'hull');
 geo.cabin=hullSections([[-.50,.71,0],[-.42,1,0],[.22,.98,0],[.37,.85,0],[.5,.18,0]],'deck');
 
 function yacht(x,z,length,heading,n){
  const beamWidth=length*(length>26?.213:.29),height=beamWidth*.43;
  const bridge=road(turns[12]+41),dx=x-bridge.x,dz=z-bridge.z,u=dx*Math.cos(bridge.yaw)-dz*Math.sin(bridge.yaw),v=dx*Math.sin(bridge.yaw)+dz*Math.cos(bridge.yaw);
  if([-56,58].some(c=>((u-c)/(48+length*.35))**2+((v-c*.13)/(39+length*.30))**2<1)||blocked(x,z,beamWidth+1,length+2,heading))return false;
  const pt=(u,y,v)=>local(x,z,heading,u,y,v);
  function part(shape,colour,u,y,v,w,h,l){const p=pt(u,y,v);put(shape,colour,p.x,y,p.z,w,h,l,heading)}
  const hullTone=[0xdfe3e1,0xf0eee4,0x3d5464,0xc3c9c7][n%4];
  part('hull',hullTone,0,-.31+height*.30,0,beamWidth,height,length);
  const deckH=-.31+height*.69;
  part('cabin',0xba9a70,0,deckH,.01*length,beamWidth*.91,.19,length*.90);
  let decks=length>30?3:length>19?2:1;
  for(let j=0;j<decks;j++){const wid=beamWidth*(.86-j*.15),len=length*(.67-j*.16),h=length>25?1.72:1.12;
   const y=deckH+j*(h+.24),fore=-length*(.035-j*.012);
   district.yachtWindows(pt,wid,h,y,fore,len);
   part('cabin',0xf6f3e9,0,y+h*.28,fore,wid,h*.55,len);
   part('cabin',n%3===0?0x304951:0x27404b,0,y+h*.71,fore,wid*.986,h*.62,len*.99);
   part('cabin',0xe4e4dd,0,y+h+.08,fore-.15,wid*1.06,.24,len*1.04);
   for(let k=-2;k<=2;k++)for(const sign of [-1,1])part('block',0xdee0d9,sign*wid*.477,y+h*.71,fore+k*len*.122,.055,h*.58,.07);
  }
  const peak=deckH+decks*((length>25?1.72:1.12)+.24);
  for(let side of [-1,1]){
   // Cabin sidelights and the luminous terrace edge are visible from the quay.
   for(let k=0;k<7;k++){
    const fore=(k*.08-.34)*length;
    district.lightLine(pt(side*beamWidth*.52,deckH-.31,fore),pt(side*beamWidth*.52,deckH-.31,fore+.044*length),.165)
   }
   district.lightLine(pt(side*beamWidth*.516,deckH+.12,-length*.39),pt(side*beamWidth*.516,deckH+.12,length*.13),.074);
   for(const f of [-.38,-.19,.03,.22,.37]){let u=side*beamWidth*(f>.22?.35:.47);part('round',0xb5c0be,u,deckH+.39,f*length,.047,.75,.047)}
   const rails=[[-.38,.46],[-.18,.48],[.02,.48],[.22,.46],[.37,.35],[.465,.09]].map(([f,w])=>pt(side*beamWidth*w,deckH+.69,f*length));
   for(let k=1;k<rails.length;k++)beam(rails[k-1],rails[k],.055,0xd1d4cb);
   part('ball',0xdcdcd3,side*beamWidth*.51,deckH-.12,-.18*length,.28,.61,.29);
  }
  part('round',0xaeb7b8,0,peak+1.35,-.02*length,.14,2.6,.14);
  part('block',0xd9dcd8,0,peak+2.46,-.02*length,2.2,.15,.18);
  part('ball',0xf1ede2,-beamWidth*.18,peak+.39,-.07*length,.76,.77,.76);
  if(length>25)part('ball',0xe4e5df,beamWidth*.17,peak+.5,.04*length,.97,.97,.97);return true;
 }
 for(let j=0;j<5;j++){
  const x=-478+j*60,z=221+Math.abs(j-2)*7;
  put('block',0x474e50,x,.08,z+53,3.0,.53,109);
  put('block',0xb9a78e,x,.39,z+53,2.83,.17,109);
  for(const side of [-1,1])district.lightLine(V(x+side*1.45,.36,z-1),V(x+side*1.45,.36,z+107));
  for(let n=0;n<4;n++){const bz=z+10+n*24;
   for(const sgn of [-1,1]){const length=14+((7*j+11*n+(sgn+1)*2)%12);
    const bx=x+sgn*(length*.5+3.0),heading=sgn>0?Math.PI*.5:-Math.PI*.5;
    if(!yacht(bx,bz,length,heading,j*9+n*2+(sgn+1)/2))continue;
    const moor=local(bx,bz,heading,1.6,1.02,-length*.42);beam(moor,V(x+sgn*1.3,.58,bz+2.6),.07,0x6a6356);
    put('block',0x8b9391,x+sgn*3.8,.32,bz-6.5,6.0,.28,.94);
   }
   put('round',0x566164,x+1.7,.66,bz-6.3,.32,2.2,.32);
   put('round',0xf7edda,x+1.7,1.8,bz-6.3,.32,.14,.32);
  }
 }
 for(let k=0;k<4;k++)yacht(-435+k*65,360+(k%2)*13,34+k%3*7,.22+k*.10,k+5);
 // Quayside promenade and the white clubhouse with a tapered glass harbour tower.
 for(let j=0;j<shore.length;j++){
  const [x,z]=shore[j],[xx,zz]=shore[(j+1)%shore.length],a=V(x,.16,z),b=V(xx,.16,zz);
  let len=a.distanceTo(b);if(len>217)continue;const steps=Math.ceil(len/8);
  for(let k=0;k<steps;k++){const q=a.clone().lerp(b,(k+.5)/steps),yaw=Math.atan2(xx-x,zz-z);
   if(blocked(q.x,q.z,4.4,len/steps+1,yaw))continue;
   const span=len/steps,at=(u,h,v)=>local(q.x,q.z,yaw,u,h,v);
   put('block',0xbab09c,q.x,.13,q.z,3.0,.78,span+.04,yaw);
   for(let plank=0;plank<6;plank++){
    const p=at(0,.541,(plank/6-5/12)*span);
    put('block',[0xa89178,0xb09a7d,0xa88f74][(plank+k)%3],p.x,p.y,p.z,2.92,.044,span/6-.025,yaw)
   }
   // Mooring access periodically interrupts the waterside railing.
   if(k%5!==1){for(let v of [-span*.47,0,span*.47]){
    const p=at(-1.27,1.06,v);put('round',0x929a9b,p.x,p.y,p.z,.072,1.04,.072)
   }for(let h of [.91,1.23,1.56])beam(at(-1.27,h,-span*.49),at(-1.27,h,span*.49),h===1.56?.073:.027,0xb3bec0)}
   if(k%4===2){for(let side of [-1,1]){let p=at(1.01,.76,side*.78);put('block',0x38464b,p.x,p.y,p.z,.40,.43,.10,yaw)}
    for(let u of [.83,1.02,1.21]){let p=at(u,.99,0);put('block',0x987354,p.x,p.y,p.z,.16,.08,2.05,yaw)}
   }else if(k%4===0){let p=at(.99,1.04,0);put('round',0x40484a,p.x,p.y,p.z,.22,.92,.22);put('round',0xffe4ad,p.x,1.54,p.z,.24,.13,.24)}
  }
 }
 let cy=clearSite(-369,432,44,32,-.14),cx=cy[0],cz=cy[1];
 put('cabin',0xf2f2e7,cx,2.8,cz,39,5.4,27,.34);put('cabin',0x668c96,cx,4.38,cz,39.8,2.8,27.8,.34);
 put('cabin',0xedeedc,cx,6.10,cz,41,.72,29,.34);
 for(let k=0;k<9;k++){const h=6.3+k*1.2,r=k<5?4.7-k*.32:3.28+(k-4)*.52;put('round',k>=6?0x315c6a:0xe0e3d8,cx,h,cz,r,1.25,r)}
 put('round',0xd7e2de,cx,17.2,cz,6.7,.6,6.7);
 // The marina clubhouse's shaded waterfront terrace with staggered fabric peaks,
 // tapered masts, rafters, glass balustrades and mullioned windows.
 {
  const verts=[],indices=[],yaw=.34,pt=(u,h,v)=>local(cx,cz,yaw,u,h,v);
  const terrace=pt(0,.76,-17);
  if(!blocked(terrace.x,terrace.z,40,9,yaw)){
   put('block',0xb9a18a,terrace.x,.66,terrace.z,39,.95,8.2,yaw);
   for(let j=0;j<5;j++){const u=-15.6+7.8*j,apex=pt(u,6.95+(j%2)*.55,-16.9);
    beam(pt(u,1.08,-16.9),apex,.16,0xc4c5b8);
    for(let side of [-1,1]){let end=pt(u+side*3.9,4.47,-20.8);
     beam(end,apex,.065,0xb5bbba);beam(pt(u+side*3.9,1.14,-20.8),end,.10,0xc8c5b6)}
    const corners=[[-3.9,-3.9],[3.9,-3.9],[3.9,3.9],[-3.9,3.9]];
    for(let e=0;e<4;e++)for(let a=0;a<5;a++)for(let b=0;b<4;b++){
     const edge=(i,k)=>{const t=i/5,f=k/4,[x,z]=corners[e],[xx,zz]=corners[(e+1)%4];
      return pt(u+mix(x,xx,t)*f,apex.y*(1-f)+(4.47-.43*Math.sin(t*Math.PI))*f-.42*Math.sin(f*Math.PI),-16.9+mix(z,zz,t)*f)};
     quadTo(verts,indices,[edge(a,b),edge(a+1,b),edge(a+1,b+1),edge(a,b+1)])
    }
    let table=pt(u,1.90,-18.9);put('round',0x8f785e,table.x,1.90,table.z,1.35,.11,1.35);put('round',0x4b5555,table.x,1.52,table.z,.12,.76,.12);
    for(let n of [-1,1]){const chair=pt(u+n*.98,1.57,-18.9);put('block',0x8c8279,chair.x,chair.y,chair.z,.46,.55,.49,yaw)}
   }
   surface(verts,indices,material(0xf1e9d5,{side:T.DoubleSide,roughness:.86}));
   for(let j=-18;j<=18;j+=2){const p=pt(j,4.35,-13.97);put('block',0xa9b3ae,p.x,p.y,p.z,.12,2.54,.14,yaw)}
   beam(pt(-19.4,2.13,-21),pt(19.4,2.13,-21),.07,0xc0c5be);
   for(let j=-18;j<19;j+=3){const p=pt(j,1.65,-21);put('block',0x88a3a3,p.x,p.y,p.z,2.92,.88,.041,yaw)}
  }
 }

 // One continuous saddle-shaped canopy spans the link between the two buildings.
 const hotelLights=[];
 function marinaHotel(){
  const bridge=road(turns[12]+41),yaw=bridge.yaw;
  const wp=(u,y,v)=>local(bridge.x,bridge.z,yaw,u,y,v);
  const point=(u,t)=>{
   const end=Math.sqrt(Math.max(.0001,1-(u/109)**4)),w=(13+38*(1-Math.exp(-((u/32)**2))))*end;
   const zMid=.13*u+7*Math.sin(u/69),saddle=Math.exp(-((u/28)**2));
   const eave=5.6+9.8*saddle,crest=(30+5*Math.sin((u+30)/92)-12*saddle)*end;
   return wp(u,eave+crest*Math.cos(t),zMid+w*Math.sin(t));
  };
  const pv=[],pi=[],pc=[],uv=[];const frame=[],fi=[];
  // A diagonal structural grid carries individually inset glass lozenges.
  const col=new T.Color();const tile=(arr,idx,p)=>{let n=arr.length/3;p.forEach(v=>arr.push(v.x,v.y,v.z));idx.push(n,n+1,n+2,n,n+2,n+3)};
  const columns=176,arcs=64;
  for(let i=0;i<columns;i++)for(let j=0;j<arcs;j++){
   if((i+j)%2)continue;const du=214/(columns-1),dt=3.04/(arcs-1),u=-107+i*du,t=-1.52+j*dt;
   if(((u+57)/16)**2+((t+.04)/.29)**2<1||((u-59)/12)**2+((t-.12)/.25)**2<1)continue;
   const rim=[[u-du,t],[u,t+dt],[u+du,t],[u,t-dt]].map(([a,b])=>point(clamp(a,-109,109),clamp(b,-1.57,1.57)));
   const c=rim.reduce((m,p)=>m.add(p),V(0,0,0)).multiplyScalar(.25);for(let k=0;k<4;k++){let v=rim[k],w=rim[(k+1)%4];tile(frame,fi,[v,w,w.clone().lerp(c,.046),v.clone().lerp(c,.046)])}
   const glass=rim.map(v=>v.clone().lerp(c,.085));
   // Each pane tips slightly on its long axis, catching a separate sky reflection.
   const hinge=glass[2].clone().sub(glass[0]).normalize(),angle=.08+.06*Math.sin(i*.12+j*.16);
   for(const v of glass){v.sub(c).applyAxisAngle(hinge,angle).add(c);v.y+=.065}tile(pv,pi,glass);
   col.setHSL(.555+.018*Math.sin(i*.1+j*.34),.12+.04*Math.cos(j*.6),.51+.10*Math.cos(j*.38)+.050*Math.sin(i*1.66+j*4.11));
   for(let k=0;k<4;k++){pc.push(col.r,col.g,col.b);uv.push(i/(columns-1),j/(arcs-1))}
  }
  for(const [mid,rt,ru,ct] of [[-57,.29,16,-.04],[59,.25,12,.12]]){
   for(let j=0;j<72;j++){const a=j*tau/72,b=(j+1)*tau/72;const outline=(k,scale)=>point(mid+ru*Math.cos(k)*scale,ct+rt*Math.sin(k)*scale);
    tile(frame,fi,[outline(a,1.12),outline(b,1.12),outline(b,.96),outline(a,.96)])}
  }
  const frameMat=material(0xcac9c1,{side:T.DoubleSide,metalness:.27,roughness:.42});
  surface(frame,fi,frameMat).castShadow=true;
  // Double-sided roof is visible from the racing surface beneath the bridge.
  const glass=material(0xffffff,{side:T.DoubleSide,vertexColors:true,metalness:.38,roughness:.235,transparent:true,opacity:.55,depthWrite:false,emissive:0xffffff,emissiveIntensity:0});
  glass.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 shellCell;').replace('#include <begin_vertex>','#include <begin_vertex>\nshellCell=uv;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 shellCell;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float wave=.5+.5*cos(9.0*shellCell.x+5.2*shellCell.y);
    totalEmissiveRadiance*=.53+.47*pow(abs(cos(shellCell.y*39.+shellCell.x*44.)),3.);
    totalEmissiveRadiance*=mix(vec3(.075,.16,.74),vec3(.80,.075,.54),smoothstep(.1,.9,wave));`)
  };
  // Recessed tubular perimeter beams carry the free edges of the veil.
  for(let side of [-1,1]){
   for(let j=0;j<110;j++){
    const u=-108+j*216/110;
    const a=point(u,side*1.54),b=point(u+216/110,side*1.54);
    beam(a,b,.235,0xb8c3ca);
    if(j%9===0&&Math.abs(u)>37){
     const foot=wp(u*.88,.05,(side*21+u*.17));
     if(!blocked(foot.x,foot.z,4,4,0))beam(foot,a,.34,0xc0c6c5);
    }
   }
  }
  const mesh=surface(pv,pi,glass,uv);mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(pc,3));hotelLights.push(glass);
  for(let u of [-56,58]){
   let o=wp(u,0,u*.13),w=37,h=28;
   while(w>24&&blocked(o.x,o.z,w*2,h*2,yaw)){w-=1.5;h-=1}
   const loc=clearSite(o.x,o.z,w*2,h*2,yaw);
   const facadePoint=(a,elev,r)=>{const taper=1+.045*Math.cos(2*a+.45)-.037*Math.sin(3*a);return local(loc[0],loc[1],yaw,w*r*Math.cos(a)*taper,elev,h*r*Math.sin(a)*taper+.11*w*r*Math.cos(a))};
   district.hotelRooms(facadePoint);
   const verts=[],inds=[],colors=[];for(let level=0;level<8;level++)for(let k=0;k<72;k++){
    let a=k*tau/72,b=(k+1)*tau/72,r=1-.003*level;
    for(let [low,high,size,tone] of [[level*2.77,level*2.77+.31,r*1.012,0xdad9cf],[level*2.77+.31,(level+1)*2.77,r,k%6===0?0x384b57:k%3===0?0x597989:0x45616f]]){
     const q=[facadePoint(a,low,size),facadePoint(b,low,size),facadePoint(b,high,size),facadePoint(a,high,size)];tile(verts,inds,q);col.set(tone);for(let n=0;n<4;n++)colors.push(col.r,col.g,col.b);
    }
   }
   // Solid floorplates close the volumes underneath the free-standing gridshell.
   const deck=(x,h,z)=>local(loc[0],loc[1],yaw,x,h,z);
   const part=(x,y,z,sx,sy,sz,c,angle=0)=>{const q=deck(x,y,z);put('block',c,q.x,y,q.z,sx,sy,sz,yaw+angle)};
   const topY=22.16,rad=.978;
   const top=[],ti=[],tc=[];
   function face(q,shade){tile(top,ti,q);col.set(shade);for(let i=0;i<4;i++)tc.push(col.r,col.g,col.b)}
   for(let k=0;k<72;k++){
    const a=k*tau/72,b=(k+1)*tau/72;
    face([deck(0,topY,0),facadePoint(a,topY,rad),facadePoint(b,topY,rad),deck(0,topY,0)],k%9===0?0xb8b6a9:0xbfbdaf);
    face([facadePoint(a,topY,rad),facadePoint(a,topY+.49,rad),facadePoint(b,topY+.49,rad),facadePoint(b,topY,rad)],0xe5ded0);
    for(let j=0;j<8;j++){const floor=j*2.77;
     face([facadePoint(a,floor,rad*.97),facadePoint(b,floor,rad*.97),facadePoint(b,floor,rad*.47),facadePoint(a,floor,rad*.47)],0xa69d92);
     face([facadePoint(a,floor+.29,1-.003*j+.002),facadePoint(a+.011,floor+.29,1-.003*j+.002),facadePoint(a+.011,floor+2.76,1-.003*j+.002),facadePoint(a,floor+2.76,1-.003*j+.002)],0xabada9)
    }
   }
   const quayEdge=a=>{
    let r=1.26,p=facadePoint(a,0,r);
    while(r>1.004&&blocked(p.x,p.z,1.8,1.8,0)){r-=.025;p=facadePoint(a,0,r)}
    return r
   };
   for(let k=0;k<72;k++){
    const a=k*tau/72,b=(k+1)*tau/72,ra=quayEdge(a),rb=quayEdge(b);
    face([facadePoint(a,.21,1),facadePoint(a,.21,ra),facadePoint(b,.21,rb),facadePoint(b,.21,1)],k%7===0?0xb9b3a0:0xcac3b1);
    face([facadePoint(a,-1.7,ra),facadePoint(b,-1.7,rb),facadePoint(b,.21,rb),facadePoint(a,.21,ra)],0x857f75);
    if(ra>1.12&&rb>1.12){
     const A=facadePoint(a,.90,ra-.012),B=facadePoint(b,.90,rb-.012);beam(A,B,.067,0x9da8aa);
     if(k%2===0)beam(facadePoint(a,.23,ra-.012),A,.080,0x9da8aa);
    }
   }
   const roofMesh=surface(top,ti,material(0xffffff,{side:T.DoubleSide,vertexColors:true,roughness:.77}));roofMesh.geometry.setAttribute('color',new T.Float32BufferAttribute(tc,3));
   const poolZ=u<0?-3:4,px=u<0?-4:3,pw=w*.80,pl=h*.39;
   part(px,topY+.11,poolZ,pw+1.6,.22,pl+1.6,0xcdb796);
   part(px,topY+.24,poolZ,pw+.42,.06,pl+.42,0x428d99);
   const waterV=[],waterI=[];tile(waterV,waterI,[deck(px-pw/2,topY+.279,poolZ-pl/2),deck(px+pw/2,topY+.279,poolZ-pl/2),deck(px+pw/2,topY+.279,poolZ+pl/2),deck(px-pw/2,topY+.279,poolZ+pl/2)]);
   surface(waterV,waterI,material(0x4eb7c1,{side:T.DoubleSide,roughness:.18,metalness:.32}));
   for(let k=0;k<4;k++)part(px-pw/2+1.05+k*.43,topY+.286,poolZ, .14,.008,pl-.45,0x8dc7c7);
   for(let k=-7;k<=7;k++)part(px+k*1.92,topY+.029,poolZ+pl*.50+4.2,.057,.018,4.0,0x9e9889);
   for(let k=-1;k<=1;k++)for(const back of [-1,1]){const xx=px+k*5,zz=poolZ+back*(pl*.5+6.1);
    for(const side of [-1,1])part(xx+side*1.72,topY+1.36,zz,.09,2.72,.10,0xa89c88);
    for(let l=-4;l<=4;l++)part(xx+l*.42,topY+2.75,zz,.28,.14,2.72,0xdcd2b9);
   }
   for(const side of [-1,1])for(let j=-3;j<=3;j++){
    const x=px+j*2.40,z=poolZ+side*(pl*.5+2.05);
    part(x,topY+.23,z,.88,.25,2.02,0xb3a58e);part(x,topY+.41,z,.79,.14,1.87,0xf3e8d3);
    const back=deck(x,topY+.62,z+side*.66);put('block',0xe2d3ba,back.x,back.y,back.z,.79,.14,.72,yaw,-side*.48);
   }
   const sx=-Math.sign(u)*w*.42,sz=h*.31;
   part(sx,topY+1.72,sz,w*.49,3.44,h*.47,0x5e7883);part(sx,topY+3.49,sz,w*.55,.28,h*.51,0xf1eada);
   for(let k=-2;k<=2;k++)part(sx+k*w*.096,topY+1.7,sz+h*.236,.105,3.3,.12,0xd6d8ce);
   for(let j=0;j<4;j++){const x=w*.25+j*1.55,z=-h*.60;part(x,topY+.53,z,1.28,.97,2.12,0xa3a8a4);for(let l=-2;l<=2;l++)part(x,topY+1.04,z+l*.32,1.07,.04,.10,0x485458)}


   const m=surface(verts,inds,material(0xffffff,{side:T.DoubleSide,vertexColors:true,metalness:.20}));m.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  }
  venueLamps.push(buildHotelLink({wp,surface,material,beam}));
  for(const u of [-71,70])for(const k of [-1,1]){const a=wp(u,2,k*23),b=point(u,k*1.14);beam(a,b,.79,0xb4b9b5)}

 }
 marinaHotel();
 // The safety fence has tension cables, galvanized mesh and inward-facing top extensions.
 const meshCanvas=document.createElement('canvas');meshCanvas.width=meshCanvas.height=64;let ctxFence=meshCanvas.getContext('2d');
 ctxFence.strokeStyle='#67787a';ctxFence.lineWidth=1.8;ctxFence.beginPath();for(let k=-64;k<=128;k+=16){ctxFence.moveTo(k,0);ctxFence.lineTo(k+64,64);ctxFence.moveTo(k,0);ctxFence.lineTo(k-64,64)}ctxFence.stroke();let wire=new T.CanvasTexture(meshCanvas);wire.wrapS=wire.wrapT=T.RepeatWrapping;wire.repeat.set(1,1);let fenceMat=new T.MeshBasicMaterial({map:wire,transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide});
 for(let side of [-1,1]){let vertices=[],uv=[],ix=[];for(let d=0;d<L;d+=6){if(side<0&&(d<435||d>pitStart-20)||side>0&&d>475&&d<pitEnd+20)continue;let off=barrierOffset(d,side);
 for(let d1 of [d,d+6]){let p=road(d1,barrierOffset(d1,side));for(let y of [1.28,3.13]){vertices.push(p.x,y+p.y,p.z);uv.push(d1/2,y/2)}}let n=vertices.length/3-4;ix.push(n,n+1,n+2,n+1,n+3,n+2)}surface(vertices,ix,fenceMat,uv)}
 // Track lighting, palms and skyline.
 // A single instanced mesh per frond contains the arching rachis and two rows of folded leaflets.
 function makeFrond(){
  const xyz=[],ix=[];function patch(a,b,c,d){const k=xyz.length/3;xyz.push(...a,...b,...c,...d);ix.push(k,k+1,k+2,k,k+2,k+3,k+2,k+1,k,k+3,k+2,k)}
  const rise=f=>.43*Math.sin(Math.PI*f)-.23*f*f;
  for(let j=0;j<16;j++){const f=j/16,g=(j+1)/16;patch([-.013,rise(f),f],[.013,rise(f),f],[.009,rise(g),g],[-.009,rise(g),g])}
  for(let j=0;j<30;j++){const f=.035+.91*j/30,span=.20*Math.sin(Math.PI*f)**.68+.014;
   for(const side of [-1,1]){const base=[0,rise(f),f],ridge=[side*span*.48,rise(f)+.015,f+.025],tip=[side*span,rise(f)-span*.44,f+.09],heel=[0,rise(f+.018),f+.018];patch(base,ridge,tip,heel)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ix);g.computeVertexNormals();return g
 }
 geo.frond=makeFrond();
 // A folded, tapered blade keeps the crown silhouette readable in distant and overhead views.
 const leafFarVertices=[],leafFarIndices=[];
 for(let j=0;j<=5;j++){const f=j/5,span=.14*Math.sin(Math.PI*f),y=.43*Math.sin(Math.PI*f)-.23*f*f;
  leafFarVertices.push(-span,y-span*.36,f,0,y,f,span,y-span*.36,f);
  if(j){const a=(j-1)*3;for(let k=0;k<2;k++){const i=a+k;leafFarIndices.push(i,i+3,i+1,i+1,i+3,i+4,i+1,i+3,i,i+4,i+3,i+1)}}
 }
 const farLeaf=new T.BufferGeometry();farLeaf.setAttribute('position',new T.Float32BufferAttribute(leafFarVertices,3));farLeaf.setIndex(leafFarIndices);farLeaf.computeVertexNormals();
 function palm(x,z,h){if(blocked(x,z,9,9,0))return;
  const lean=rand()*.48,az=rand()*tau,tip=local(x,z,az,lean,h,0);
  beam(V(x,0,z),tip,.45+h*.022,0x8c775b);
  for(let j=1;j<11;j++){const f=j/11;put('round',j%2?0x8e806a:0x726953,mix(x,tip.x,f),h*f,mix(z,tip.z,f),.60,.14,.60,az)}
  put('ball',0x756847,tip.x,h-.21,tip.z,.96,1.28,.95,az);
  for(let j=0;j<22;j++){const tier=j%3,angle=az+j*2.39996,length=h*(.40+.12*rand())*(1-tier*.10);
   put('frond',[0x526940,0x748858,0x839965][tier],tip.x,h-.13+tier*.13,tip.z,length,length,length,angle,.24-tier*.34)}
 }

 const mastLights=[],emitters=[],emitterIx=[];
 const floodLens=material(0x9babb2,{emissive:0xffefdb,emissiveIntensity:0,side:T.DoubleSide});
 for(let d=14;d<L;d+=51){let side=Math.floor(d/51)%2?1:-1,p=road(d,barrierOffset(d,side)+side*3);
 if(blocked(p.x,p.z,4,4,0))continue;let shoulder=V(p.x,15.2,p.z),tip=local(p.x,p.z,p.yaw,-side*2.5,17.1,0);
 mastLights.push(V(tip.x,16.9+elevation(tip.x,tip.z),tip.z));
 put('round',0xc2c6c4,p.x,7.5,p.z,.30,15,.30);beam(shoulder,tip,.24,0xafb7b8);
 for(let u of [-.64,0,.64])for(let v of [-.45,.45]){let q=local(tip.x,tip.z,p.yaw,u,17.1,v);put('block',0x485961,q.x,17.1,q.z,.61,.42,.86,p.yaw,0,side*.24);quadTo(emitters,emitterIx,[[-.27,-.39],[.27,-.39],[.27,.39],[-.27,.39]].map(([x,z])=>local(q.x,q.z,p.yaw,x,16.80+x*side*.24,z)))}}

 surface(emitters,emitterIx,floodLens);
 const floodPower={value:0},localFloods=Array.from({length:4},()=>{const bulb=new T.PointLight(0xfff3e4,.01,110,2);scene.add(bulb);return bulb});
 // Bake the overlapping pools from every real mast onto the circuit. Nearby
 // point lights add the changing highlights on bodywork and barriers.
 for(const mesh of scene.children.filter(o=>o.material===asphalt)){
  const pos=mesh.geometry.attributes.position,illum=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);
   for(const lamp of mastLights){const ds=(x-lamp.x)**2+(z-lamp.z)**2;if(ds<140*140)illum[i]+=1.8/(1+ds/1050)**1.5}
  }
  mesh.geometry.setAttribute('mastPool',new T.BufferAttribute(illum,1))
 }
 const pavementFinish=asphalt.onBeforeCompile;
 asphalt.onBeforeCompile=sh=>{
  pavementFinish(sh);sh.uniforms.floodStrength=floodPower;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float mastPool; varying float poolLux;').replace('#include <begin_vertex>','#include <begin_vertex>\npoolLux=mastPool;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float floodStrength;varying float poolLux;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.50,.57,.66)*poolLux*floodStrength;')
 };
 asphalt.customProgramCacheKey=()=>'road-floodlights-1';
 const glowMap=document.createElement('canvas');glowMap.width=glowMap.height=64;const gc=glowMap.getContext('2d'),halo=gc.createRadialGradient(32,32,0,32,32,31);
 halo.addColorStop(0,'rgba(255,255,255,1)');halo.addColorStop(.10,'rgba(255,246,224,.84)');halo.addColorStop(.33,'rgba(236,233,226,.15)');halo.addColorStop(1,'rgba(225,232,255,0)');gc.fillStyle=halo;gc.fillRect(0,0,64,64);
 const lampsGeo=new T.BufferGeometry();lampsGeo.setAttribute('position',new T.Float32BufferAttribute(mastLights.flatMap(p=>p.toArray()),3));
 const glows=new T.Points(lampsGeo,new T.PointsMaterial({size:5,map:new T.CanvasTexture(glowMap),transparent:true,blending:T.AdditiveBlending,depthWrite:false}));scene.add(glows);
 function lightTrack(camera){
  const nearest=mastLights.map((p,i)=>({p,i,d:p.distanceToSquared(camera.position)})).sort((a,b)=>a.d-b.d);
  localFloods.forEach((lamp,i)=>{lamp.position.copy(nearest[i].p);lamp.intensity=floodPower.value*1450});
 }
 for(let i=0;i<45;i++){palm(62+(i%2)*14,-105+i*9,6+rand()*3);palm(-62,-110+i*10,7+rand()*2)}
 const towerAnchor=road(turns[0]+9,-46),towerSite=clearSite(towerAnchor.x,towerAnchor.z,32,32,0);
 venueLamps.push(buildShamsPavilion({T,V,site:towerSite,surface,material,put,beam,elevation,scene}));


 const gridLights=[];
 const gantry=road(2),bridgeAt=(x,y,z)=>local(gantry.x,gantry.z,gantry.yaw,x,y,z);
 const bridgeSign=bridgeAt(0,9,-.88);
 put('block',0x11394a,gantry.x,9,gantry.z,25.4,2.92,1.6,gantry.yaw);
 letter('YAS MARINA CIRCUIT    /    ABU DHABI','#103748','#f1f7f8',24.9,2.66,bridgeSign,gantry.yaw+Math.PI);
 for(const x of [-11.65,11.65]){
  for(const z of [-.48,.48])beam(bridgeAt(x,0,z),bridgeAt(x,7.75,z),.42,0x5c737f);
  for(let i=0;i<7;i++)beam(bridgeAt(x,i,i%2?.48:-.48),bridgeAt(x,i+1,i%2?-.48:.48),.13,0xb5c4cb);
  for(const h of [7.48,10.51])beam(bridgeAt(x,h,-.87),bridgeAt(0,h,-.87),.115,0xb7cac9);
 }
 for(let i=-10;i<=10;i+=2){
  beam(bridgeAt(i,10.5,.48),bridgeAt(i,11.55,.48),.053,0x96a4af);
  if(i<10)for(const h of [11,11.54])beam(bridgeAt(i,h,.48),bridgeAt(i+2,h,.48),.041,0xacb8bd);
 }
 for(let i=0;i<5;i++){
  const offset=(i-2)*.57;place(1.04,offset,7.25,'block',0x171e24,.49,1.06,.58);
  const lens=new T.MeshBasicMaterial({color:0x461922});
  gridLights.push(lens);
  for(let h of [6.98,7.39]){
   const p=road(.705,offset),y=h+elevation(p.x,p.z);
   put('round',0x06090e,p.x,h,p.z,.395,.085,.395,p.yaw,Math.PI/2);
   const face=new T.Mesh(new T.CircleGeometry(.169,18),lens);
   face.position.copy(local(p.x,p.z,p.yaw,0,y,-.052));face.rotation.y=p.yaw+Math.PI;scene.add(face);
  }
 }
 // Project the venue plan into the same coordinate frame as the lap trace.
 const A=road(turns[0]),B=road(turns[4]),C=road(turns[15]);
 function venue(u,v){let du=u-568,dv=v-680,k=(du*(-259)-dv*(-134))/(450*(-259)-(-286)*(-134)),l=(450*dv+286*du)/(450*(-259)-(-286)*(-134));return V(A.x+k*(B.x-A.x)+l*(C.x-A.x),0,A.z+k*(B.z-A.z)+l*(C.z-A.z))}
 // The FIA venue plan locates the open grass bank between T2–T4 and the back straight.
 function hillPoint(u,v){return venue(u*1.532,v*1.532)}
 const grassBoundary=[[395,259],[416,259],[438,251],[456,255],[470,272],[483,299],[476,309],[459,315],[449,329],[441,356],[436,375],[412,377],[401,366],[406,342],[416,317],[414,299],[398,279]].map(p=>hillPoint(...p));
 const hillCenter=hillPoint(435,306);
 function hillSide(f,j){
  const index=(j%grassBoundary.length+grassBoundary.length)%grassBoundary.length,k=Math.floor(index),t=index-k;
  let end=grassBoundary[k].clone().lerp(grassBoundary[(k+1)%grassBoundary.length],t);
  const p=hillCenter.clone().lerp(end,f);p.y=-.28+9.3*(1-f*f)*(1-f*f);return p;
 }
 {
  const verts=[],ix=[],color=[],c=new T.Color(),segs=grassBoundary.length*3;
  for(let h=0;h<=14;h++)for(let k=0;k<=segs;k++){
   const p=hillSide(h/14,k/3);verts.push(p.x,p.y,p.z);
   c.setHSL(.218+.012*Math.sin(k*.42),.24,.37+.017*Math.sin(k*.57+h*.56));color.push(c.r,c.g,c.b);
   if(k&&h){let n=h*(segs+1)+k;ix.push(n-segs-2,n-1,n,n-segs-2,n,n-segs-1)}
  }
  const turf=material(0xffffff,{vertexColors:true,side:T.DoubleSide});turf.onBeforeCompile=shader=>{
   shader.uniforms.grassGrain={value:soilDetail};shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 turfXZ;').replace('#include <begin_vertex>','#include <begin_vertex>\nturfXZ=position.xz;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 turfXZ;uniform sampler2D grassGrain;').replace('#include <color_fragment>',`#include <color_fragment>
    float ribs=sin(dot(turfXZ,vec2(.42,.30)));float fibre=texture2D(grassGrain,turfXZ/4.7).r;
    diffuseColor.rgb*=.81+.29*fibre+.055*ribs*(1.-smoothstep(.6,2.6,fwidth(dot(turfXZ,vec2(.42,.30)))));`);
  };let lawn=surface(verts,ix,turf);lawn.geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));
  const cap=[0x344959,0xb65740,0xbd9e75,0x608382,0xede7cf,0x7c6987,0xa33732,0x5d7088];
  for(let k=0;k<560;k++){const r=.24+.67*Math.sqrt(rand()),a=rand()*grassBoundary.length,p=hillSide(r,a);
   if(blocked(p.x,p.z,2.0,2.0,0)||Math.abs(a-4.2)<.22||Math.abs(a-9.8)<.23)continue;
   const tee=cap[Math.floor(rand()*cap.length)],sit=k%4!==0;
   if(k%6===0)put('block',k%12?0x9e8d76:0x757c85,p.x,p.y+.07,p.z,1.55,.08,1.32,a);
   put(sit?'seated':'standing',tee,p.x,p.y,p.z,.90,.90,.90,Math.atan2(hillCenter.x-p.x,hillCenter.z-p.z)+Math.PI);
  }
  for(let a of [4.2,9.8])for(let n=2;n<=30;n++){
   let p=hillSide(n/32,a),q=hillSide((n-1)/32,a),diff=q.clone().sub(p);if(blocked(p.x,p.z,4,6,0))continue;
   put('block',0xbcb29b,(p.x+q.x)/2,(p.y+q.y)/2+.10,(p.z+q.z)/2,2.9,.20,diff.length()+.12,Math.atan2(diff.x,diff.z));
  }
 }
 // The three-point red roof seen beyond the north end of the circuit.
 function islandRoof(){
  const x=1450,z=507,N=144,R=12,v=[],ix=[],cols=[],c=new T.Color();
  function point(i,j){const a=i/N*tau,r=j/R;
   const peak=Math.pow(.5+.5*Math.cos(3*(a-.02)),3.0),radius=(108+245*peak)*r;
   return V(x+Math.sin(a)*radius,12+(1-r)*17+12*Math.exp(-((r-.4)**2)/.05)-5*r*r*peak,z+Math.cos(a)*radius)}
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){let p=point(i,j);v.push(p.x,p.y,p.z);c.setHSL(.008,.71,.37+.048*Math.cos(i/N*tau-.75)-.03*j/R);cols.push(c.r,c.g,c.b);
   if(i&&j){let n=j*(N+1)+i;ix.push(n-N-2,n-1,n,n-N-2,n,n-N-1)}}
  const roof=surface(v,ix,material(0xffffff,{side:T.DoubleSide,vertexColors:true,roughness:.55}));roof.geometry.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  for(let i=0;i<N;i++){let p=point(i,R),q=point(i+1,R);beam(p,q,.93,0xc6c0ad);if(i%4===0)beam(V(p.x,0,p.z),p,.60,0xaaa49a)}
  put('round',0x6b5552,x,29.3,z,44,.55,44);put('round',0x9f342d,x,29.8,z,32,.45,32);
 }
 islandRoof();

 function pavement(poly,color,height=-.37){let shape=new T.Shape();poly.forEach(([u,v],i)=>{let p=venue(u,v);i?shape.lineTo(p.x,-p.z):shape.moveTo(p.x,-p.z)});shape.closePath();const geom=new T.ShapeGeometry(shape),pos=geom.attributes.position,uv=geom.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/5,pos.getY(i)/5);
 let m=new T.Mesh(geom,excavate(material(color,{map:paverDetail,side:T.DoubleSide,roughness:.93})));m.rotation.x=-Math.PI/2;m.position.y=height;m.receiveShadow=true;scene.add(m)}
 function serviceRoad(nodes,width,color,alt=-.30){let g=new T.CatmullRomCurve3(nodes.map(([u,v])=>venue(u,v)));let len=g.getLength();function at(d,off){let f=clamp(d/len,0,1),p=g.getPointAt(f),t=g.getTangentAt(f);return {x:p.x+t.z*off,y:0,z:p.z-t.x*off}}strip(0,len,-width/2,width/2,alt,excavate(material(color,{map:width>2?paverDetail:null,roughness:.92})),at,7)}
 // Behind the racing surface are service roads, paddock paving, parking and a coastal inlet.
 pavement([[494,462],[560,425],[646,595],[603,665]],0xb6bab1);
 pavement([[289,328],[434,328],[453,347],[322,347],[292,421],[268,447],[245,425]],0xa8aa9b);
 const serviceNetworks=[
 [[40,932],[94,755],[178,499],[229,346],[281,275],[424,280],[785,290],[1012,284],[1140,261],[1267,133]],
 [[53,984],[149,970],[257,931],[378,873],[478,814],[695,693],[936,575],[1124,478],[1253,480],[1376,537],[1500,725]],
 [[87,910],[97,681],[135,535],[220,421],[244,389],[295,305],[500,310],[782,309],[1034,311],[1093,416],[1268,465]],
 [[285,413],[347,401],[403,384],[484,363],[624,359],[644,397],[611,459],[607,499],[650,581],[639,628],[614,654]],
 [[343,546],[379,576],[416,637],[437,653],[510,683],[542,713],[459,776],[415,803]],
 [[598,683],[642,656],[678,634],[755,602],[859,563],[939,531],[1041,482]],
 [[233,893],[315,881],[398,849],[445,824],[509,799],[552,769],[595,746]],
 [[103,873],[136,760],[173,613],[213,490],[272,442],[303,475],[304,538],[283,565],[246,595]]
 ];serviceNetworks.forEach((nodes,i)=>{serviceRoad(nodes,i<3?17:8,0xc9c9b8,-.33);serviceRoad(nodes,i<3?12:5.3,0x888d8a,-.30);if(i<3)serviceRoad(nodes,.23,0xe1d8c4,-.28)});
 function lot(u,v,cols,rows,yaw){let o=venue(u,v),w=cols*3.2,d=rows*9+10;[o.x,o.z]=clearSite(o.x,o.z,w,d,yaw);put('block',0x929599,o.x,-.37,o.z,w,.22,d,yaw);for(let i=0;i<cols;i++){for(let j=0;j<rows;j++){let q=local(o.x,o.z,yaw,(i-cols/2)*3.0,.12,(j-(rows-1)/2)*9);put('block',0xe1ded1,q.x,.045,q.z,.13,.02,5.4,yaw);if(rand()<.24)continue;q=local(q.x,q.z,yaw,1.5,.43,0);let col=[0xdddbcd,0x535f68,0x959b9c,0xa05e57,0x5b7482][Math.floor(rand()*5)];put('block',col,q.x,.48,q.z,1.83,.78,4.45,yaw);put('ball',0x62727e,q.x,.94,q.z,1.65,1.0,2.72,yaw)}}}
 lot(580,548,30,9,-.12);lot(810,605,24,6,-.52);lot(894,560,31,7,-.47);lot(1065,718,42,12,-.5);lot(1098,758,34,7,-.5);lot(820,347,22,6,1.16);lot(136,659,20,6,-.2);
 district.districts(venue);
 district.finish();
 // Service-area planting, olive scrub and low hedge islands.
 for(let cluster of [[643,468,54],[621,408,23],[594,626,19],[509,718,20],[129,854,30],[800,335,17],[969,340,30],[392,542,15],[1048,492,35]]){
 let p=venue(cluster[0],cluster[1]);for(let j=0;j<cluster[2];j++){let a=rand()*tau,r=Math.sqrt(rand())*22,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r,h=2+rand()*2.8;
 if(blocked(x,z,5,5,0)||!district.dry(x,z))continue;
 put('round',0x83765f,x,h*.35,z,.38,h*.7,.38);put('leaf',rand()<.5?0x7a8d63:0x657f65,x,h*.9,z,3+rand()*2.5,h*.78,3+rand()*2.5)}}

 // Batch the repeated details into a small number of GPU draw calls.
 const repeatMat=material(0xffffff),makeFanBatch=makeSpectatorCards(T,()=>{settle=0});
 for(let [shape,bucket] of staticBatch){let tiles=new Map();for(let item of bucket){let e=item[0].elements,cell=Math.floor(e[12]/100)+','+Math.floor(e[14]/100),small=Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]))<2.55;let key=cell+'/'+small;if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push(item)}
 for(let [key,list] of tiles){
  if(shape==='seated'||shape==='standing'){const fans=makeFanBatch(list,shape==='standing');scenery.push(fans);scene.add(fans);continue}
  let m=new T.InstancedMesh(geo[shape],shape==='pitOperator'||shape==='technician'?crowdFabric:repeatMat,list.length);list.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(c))});m.computeBoundingSphere();m.userData.range=shape==='frond'?(soft?210:440):key.endsWith('true')?(soft?(shape==='seated'||shape==='standing'?85:150):320):Infinity;m.castShadow=true;m.receiveShadow=true;scenery.push(m);scene.add(m);
  if(shape==='frond'){const distant=new T.InstancedMesh(farLeaf,repeatMat,list.length);distant.instanceMatrix=m.instanceMatrix;distant.instanceColor=m.instanceColor;distant.boundingSphere=m.boundingSphere.clone();distant.userData.nearCrown=m;distant.receiveShadow=true;scenery.push(distant);scene.add(distant)}
 }}
 staticBatch.clear();
 const decode64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
 const detailedGeometry=carAssets.map((asset,level)=>{
  const bytes=decode64(asset.v),packed=new DataView(bytes.buffer),src=new Uint16Array(decode64(asset.i).buffer),bands=decode64(aeroBands[level]);
  const points=[],normals=[],parts=[],indices=[],lookup=new Map();
  for(let j=0;j<src.length;j++){
   const original=src[j],band=bands[(j/3)|0],key=original*4+band;let out=lookup.get(key);
   if(out==null){out=parts.length;lookup.set(key,out);const i=original*10;
    for(let k=0;k<3;k++){points.push(packed.getInt16(i+k*2,true)/1000);normals.push(packed.getInt8(i+6+k)/127)}
    parts.push(band?15+band:packed.getUint8(i+9))}
   indices.push(out);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setIndex(indices);g.computeBoundingSphere();return {g,part:parts}
 });
 const palette=[
 ['#b7c5c5','#131f25','#00d2ad'],['#242a47','#181c29','#ef2c39'],['#d62334','#fdede5','#f6d345'],['#ff870f','#1a202a','#72c5db'],['#e9edf8','#354cc3','#d14640'],['#e3e6e8','#454b54','#e23d39'],['#c8c9c9','#1c2023','#ef493d'],['#ea91c4','#28568e','#1a436e'],['#1e58ba','#191f33','#65b9ec'],['#087b65','#1b3e36','#c4df50'],['#c5c7c5','#33363c','#c0ac93']
 ].map(row=>row.map(c=>new T.Color(c)));
 const tireInk=[0xfd4c47,0xffcf38,0xf2eee9], baseCarbon=new T.Color(0x24282e), rubberCol=new T.Color(0x26272c),hubCol=new T.Color(0x464951),alloy=new T.Color(0x777b7b),inner=new T.Color(0x121721);
 const reflectionMaps=carReflectionMaps(T,renderer),letterMap=wheelLettering(T);
 const bodyMaterials=teams.map(([team],ti)=>{
  const faceMap=wheelFaceMap(T,ti);faceMap.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy());
  const tex=new T.TextureLoader().load(paintSheets[teamKey(team)],()=>{settle=0});tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy());
  const finish=new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.30,metalness:.25,clearcoat:.83,clearcoatRoughness:.17,envMap:reflectionMaps.day,envMapIntensity:1.04,side:T.DoubleSide});
  finish.onBeforeCompile=shader=>{
   shader.uniforms.livery={value:tex};shader.uniforms.wheelArt={value:faceMap};shader.uniforms.wallInk={value:letterMap};shader.uniforms.paintFinish={value:[.29,.44,.27,.38,.27,.31,.27,.31,.32,.25,.37][ti]};
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float piece; varying float pieceId; varying vec3 shellPos; varying vec3 shellNormal; varying float eyeSide;').replace('#include <begin_vertex>','#include <begin_vertex>\npieceId=piece; shellPos=position;eyeSide=sign(position.x)*dot(cameraPosition-(modelMatrix*vec4(position,1.)).xyz,normalize(modelMatrix[0].xyz)); shellNormal=normal;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D livery; varying float pieceId; varying vec3 shellPos; varying vec3 shellNormal; varying float eyeSide;').replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=shellPos,n=normalize(shellNormal);
    float component=floor(pieceId+.5);if(component==16.)component=13.;else if(component>16.)component=0.;
    bool wheel=component==2.||component==3.||component==11.||component==12.;
    bool carbonPanel=component==4.||component==7.||component==10.||((component==0.||component==13.)&&max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)<.055);
    float fibre=0.;
    if(carbonPanel){
     vec2 uv=vec2(p.z,mix(p.y,p.x,abs(n.y)));
     vec2 weave=vec2(uv.x+uv.y,uv.x-uv.y)*470.;
     vec2 fade=1.-smoothstep(vec2(.85),vec2(2.9),fwidth(weave));
     float towBundles=sin(weave.x*.47+sin(weave.y*.46))*(1.-smoothstep(.65,2.8,fwidth(weave.x*.47)));
     fibre=.72*fade.x*fade.y*(cos(weave.x)*cos(weave.y)+.38*sin(weave.x*.5+weave.y*.5))+.63*towBundles;
     diffuseColor.rgb=vec3(.024,.028,.033)*(1.+.42*fibre);
    }
    if(component<0.){diffuseColor.rgb=vec3(.012,.016,.020);
     if(component< -1.5){vec2 grid=p.xy*vec2(148.,228.);vec2 aa=max(fwidth(grid),vec2(.001));vec2 fins=(1.-smoothstep(vec2(.06),vec2(.12)+aa,abs(fract(grid+.5)-.5)))*(1.-smoothstep(vec2(.34),vec2(.88),aa));diffuseColor.rgb+=vec3(.040,.044,.045)*max(fins.x*.65,fins.y);}
    }
    bool painted=component==1.||component==5.||component==6.||component==8.||component==9.||component==13.||component==14.||component==0.;
    if(painted){
     float u=p.z < -1.947?mix(.008,.139,clamp((p.z+2.697)/.750,0.,1.)):p.z<1.453?mix(.139,.814,(p.z+1.947)/3.4):mix(.814,.992,clamp((p.z-1.453)/1.244,0.,1.));
     bool leftSide=p.x>0.;float py=clamp(.981-p.y*.867,.01,.985);
     vec4 side=texture2D(livery,vec2(leftSide?1.-u:u,1.-((leftSide?.25:0.)+py*.25)));
     float sideMix=smoothstep(.15,.65,abs(n.x));if(component==13.&&abs(p.x)>.535&&abs(n.x)>.55&&eyeSide<0.){sideMix=0.;diffuseColor.rgb=vec3(.038,.047,.053);}
     if(wheel){sideMix=smoothstep(.73,.96,abs(n.x))*smoothstep(.7,.87,abs(p.x));}
     else if(component==5.||component==6.||component==9.)sideMix=max(sideMix,.48);
     diffuseColor.rgb=mix(diffuseColor.rgb,side.rgb*1.23,sideMix*smoothstep(.25,.9,side.a));
     if(component==1.&&p.z>.56&&n.y>.25){
      float along=clamp((p.z-.56)/1.94,0.,1.);float fx=.5+p.x*mix(.29,.47,along);float fy=mix(.32,.86,along);
      vec4 nose=texture2D(livery,vec2(fx,.5-.5*fy));diffuseColor.rgb=mix(diffuseColor.rgb,nose.rgb*1.22,nose.a*smoothstep(.25,.7,n.y));
     }
     if(component==0.&&n.y>.28){float fx=clamp(.5+p.x*.51,.02,.98);float fy=clamp(.92-p.y*.51+(p.z-2.2)*.16,.67,.97);vec4 wing=texture2D(livery,vec2(fx,.5-.5*fy));diffuseColor.rgb=mix(diffuseColor.rgb,wing.rgb*1.2,wing.a*.86);}
    }`); 
   shader.fragmentShader=shader.fragmentShader.replace('uniform sampler2D livery;', 'uniform float paintFinish;uniform sampler2D wheelArt,wallInk;uniform sampler2D livery;')
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     float wheelRadius=length(p.zy-vec2(component<4.?1.453:-1.947,.36));
     bool rimMetal=wheel&&wheelRadius<.225&&abs(p.x)>.82;
     roughnessFactor=wheel?(rimMetal?.32:.87):carbonPanel?.40+.048*fibre:painted?paintFinish:.57;`)
    .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
     metalnessFactor=rimMetal?.78:wheel?.015:carbonPanel?.18:painted?.27:.17;`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     if(carbonPanel){
      vec3 strand=normalize(dFdx(vViewPosition)+.65*dFdy(vViewPosition)+vec3(.000001));
      normal=normalize(normal+(strand-normal*dot(normal,strand))*(.055*fibre));
     }`)
    .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
     material.clearcoat=wheel?(rimMetal?.18:.015):carbonPanel?.33:painted?.88:.12;
     material.clearcoatRoughness=carbonPanel?.30+.035*fibre:painted?paintFinish*.58:.4;`);
  };return finish
 });

 function dressedMesh(level,team){
 let {g,part,first}=wheelShellGeometry(T,coolingGeometry(T,detailedGeometry[level],teams[team][0],level),team,level),geometry=new T.BufferGeometry(),pos=g.attributes.position,vcols=new Uint8Array(pos.count*3),[main,second,accent]=palette[team];
 geometry.setAttribute('rimFace',new T.BufferAttribute(Uint8Array.from({length:pos.count},(_,n)=>n>=first?1:0),1));geometry.setAttribute('position',pos);geometry.setAttribute('normal',g.attributes.normal);geometry.setIndex(g.index);
 for(let i=0;i<pos.count;i++){let z=pos.getZ(i),x=Math.abs(pos.getX(i)),y=pos.getY(i),id=part[i]===16?13:part[i]>16?0:part[i],color=main;
  if([2,3,11,12].includes(id)){let axle=id===2||id===3?1.453:-1.947,r=Math.hypot(z-axle,y-.36);color=r<.135?alloy:r<.238?hubCol:rubberCol}
  else if(id===4||id===10||id===15)color=id===15?alloy:baseCarbon;
  else if(id===7||id===0||id===13){color=baseCarbon;if(id===0&&(x>.79||z>2.52)||id===13&&(x>.52||y>.81))color=team===1?accent:main}
  else if(id===5||id===6){color=y<.40+.07*Math.sin(z*3)?second:main;if(Math.abs(y-.44-.065*Math.sin(z*3))<.042)color=accent}
  else if(id===1){if(y<.31)color=second;if(z>1.15&&x<.074)color=accent;if(team===1&&z>2.03)color=new T.Color(0xffc433);if(Math.abs(z)<.43&&x<.23&&y>.4)color=inner}
  else if(id===8)color=team===0?inner:main;
  else if(id===9){if(x>.28&&y<.76)color=second;if(x>.23&&Math.abs(y-.76+.11*z)<.035)color=accent}
  if([1,5,6,8,9,14].includes(id)){
   if(team===0)color=id===1&&z>.6?alloy:inner;
   if(team===1)color=id===1&&z>1.68?accent:main;
   if(team===2)color=id===9&&y>.71?new T.Color(0xf5f4ed):main;
   if(team===3)color=id===9&&z<-.55?inner:main;
   if(team===4)color=(id===5||id===6)&&y<.48?second:main;
   if(team===5)color=id===9&&z<-.9?new T.Color(0xd73332):main;
   if(team===6)color=z<-1.05?inner:z<-.12?accent:main;
   if(team===7)color=id===9?new T.Color(0x2683c4):id===8?main:second;
   if(team===9)color=main;
   if(team===10)color=pos.getX(i)>0?new T.Color(0xe4e2e3):inner;
  }
  vcols[i*3]=Math.round(color.r*255);vcols[i*3+1]=Math.round(color.g*255);vcols[i*3+2]=Math.round(color.b*255)
 }geometry.setAttribute('color',new T.BufferAttribute(vcols,3,true));geometry.setAttribute('piece',new T.BufferAttribute(new Float32Array(part),1));let mesh=new T.Mesh(geometry,bodyMaterials[team]);mesh.receiveShadow=true;return mesh
 }
 const prepared=teams.map((_,ti)=>detailedGeometry.map((_,level)=>dressedMesh(level,ti)));
 const carShadows=carShadowLibrary(T,prepared[0][2].geometry);
 function tube(group,coords,r,mat){let path=new T.CatmullRomCurve3(coords.map(a=>V(...a)));let obj=new T.Mesh(new T.TubeGeometry(path,Math.max(12,coords.length*4),r,9,false),mat);group.add(obj);return obj}
 function solid(group,geom,mat,x,y,z){let obj=new T.Mesh(geom,mat);obj.position.set(x,y,z);group.add(obj);return obj}
 function paintedHelmet(id){
  const group=new T.Group(),loader=new T.TextureLoader(),map=loader.load(helmetSkins[id]);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const seal=material(0x171a20,{roughness:.63}),alloy=material(0x99a0a6,{metalness:.52,roughness:.31});
  // A wider rear skull, recessed eye port and elongated chin avoid a revolved sphere silhouette.
  const outline=[[.093,-.148,.073],[.135,-.13,.093],[.149,-.103,.13],[.16,-.064,.163],[.164,-.032,.160],[.165,.005,.154],[.162,.047,.151],[.153,.086,.147],[.134,.118,.127],[.105,.142,.099],[.066,.154,.060],[.018,.161,.018],[.001,.162,.001]];
  function shell(phi,row){const [w,y,front]=row,z=Math.cos(phi),x=Math.sin(phi),lower=clamp((-y-.035)/.095,0,1);
   return [w*x,y-.018*Math.max(0,z)*lower,(z>=0?front:.171*w/.164)*z+.034*lower*Math.max(0,z)-.007]}
  let vertices=[],uv=[],ix=[];
  for(let j=0;j<outline.length;j++)for(let n=0;n<=64;n++){vertices.push(...shell(n*tau/64,outline[j]));uv.push(n/64,(outline[j][1]+.148)/.310);if(n&&j){let k=j*65+n;ix.push(k-66,k-65,k,k-66,k,k-1)}}
  let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(ix);geom.computeVertexNormals();group.add(new T.Mesh(geom,material(0xffffff,{map,roughness:.31,side:T.DoubleSide})));
  const visorTones=[0x46638e,0x6380a8,0x5b6687,0xe08e3d,0x775c73,0xb38253,0x76834c,0x8e5564,0x85748d,0x636e9a,0x706e6c,0x926077,0x617580,0x647c68,0x586384,0x67668b,0x6b5471,0x556582,0x55889a,0x54616c,0x697c62,0x556881];
  const lensMat=material(visorTones[id],{metalness:.72,roughness:.115,side:T.DoubleSide});
  lensMat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray=reflect(-normalize(vViewPosition),normal);
    vec3 viewDir=inverseTransformDirection(ray,viewMatrix);
    float stripe=smoothstep(-.13,.23,viewDir.y);
    float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    vec3 coat=mix(vec3(.026,.020,.042),diffuseColor.rgb*1.18,stripe);
    coat+=vec3(.068,.13,.19)*rim+vec3(.21,.143,.085)*exp(-abs(viewDir.y-.10)*38.);
    outgoingLight=.59*outgoingLight+coat;
    #include <opaque_fragment>`);
  };
  function visor(phi,t){let crown=.0045*Math.sin(t*Math.PI);return [(.166+crown)*Math.sin(phi),.008+t*.055-.009*Math.cos(phi*t),(.165+crown)*Math.cos(phi)+.002]}
  let vs=[],ii=[];for(let j=0;j<5;j++)for(let k=0;k<=40;k++){vs.push(...visor((k/40-.5)*2.9,j/4));if(j&&k){let n=j*41+k;ii.push(n-42,n-41,n,n-42,n,n-1)}}
  let lens=new T.BufferGeometry();lens.setAttribute('position',new T.Float32BufferAttribute(vs,3));lens.setIndex(ii);lens.computeVertexNormals();group.add(new T.Mesh(lens,lensMat));
  for(const t of [0,1])tube(group,Array.from({length:15},(_,k)=>visor((k/14-.5)*2.9,t)),.0024,seal);
  for(let side of [-1,1]){const hinge=solid(group,new T.CylinderGeometry(.012,.012,.006,16),alloy,side*.165,.030,.031);hinge.rotation.z=Math.PI*.5;
   tube(group,[[side*.032,.132,.089],[side*.043,.123,.111],[side*.055,.108,.125]],.004,seal);
   tube(group,[[side*.044,-.075,.151],[side*.061,-.080,.15],[side*.081,-.072,.143]],.003,seal)}
  const neck=solid(group,new T.CylinderGeometry(.087,.094,.085,24),seal,0,-.162,-.007);
  // Moulded crown vents, cheek inlets, tear-off posts and the lower rubber lip.
  for(const side of [-1,1]){
   const vent=solid(group,new T.SphereGeometry(1,16,10),seal,side*.056,.135,.067);vent.scale.set(.016,.005,.039);vent.rotation.x=.46;
   const intake=solid(group,new T.SphereGeometry(1,14,8),seal,side*.048,-.061,.164);intake.scale.set(.031,.006,.004);intake.rotation.y=side*.31;
   const button=solid(group,new T.CylinderGeometry(.005,.005,.006,12),alloy,side*.115,.031,.125);button.rotation.x=Math.PI/2;button.rotation.z=-side*.74;
  }
  tube(group,Array.from({length:33},(_,i)=>shell(i*tau/32,outline[1])),.0045,seal);
  const spoiler=solid(group,new T.SphereGeometry(1,26,8),material(0x384556,{transparent:true,opacity:.66,roughness:.2}),0,.061,-.147);
  spoiler.scale.set(.128,.012,.051);spoiler.rotation.x=.18;
  group.position.set(0,.774,.09);return group;
 }
 function aeroAssembly(g,i,wing){
  // The adjustable aerofoils are tagged triangles of the livery mesh. Hardware
  // terminates at the same hinge used by the vertex and normal transforms.
  const team=i>>1,group=new T.Group();g.add(group);
  const carbon=material(0x252b2d,{roughness:.43}),steel=material(0xa9b3b8,{metalness:.72,roughness:.28}),links=[];
  for(const x of team===2?[-.47,.47]:[0]){
   tube(group,[[x,.737,-2.232],[x,.81,-2.275],[x,.858,-2.325]],.010,carbon);
   const cyl=solid(group,new T.CylinderGeometry(.009,.011,1,10),steel,x,0,0);
   links.push({x,cyl,base:V(x,.852,-2.322)});
  }
  let stamp='',spec;
  return {group,apply(value){
   const u=value*value*(3-2*value),tag=s.stage+'/'+u.toFixed(4);
   if(stamp===tag)return;stamp=tag;spec=wingSpec(team,i,s.stage);
   const angle=(spec.openAngle-.47)*u,hingeZ=-2.343-.214*spec.hinge,hingeY=.807+.082*spec.hinge;
   wing.value.set(angle,hingeY,hingeZ,spec.lift*u);
   const c=Math.cos(angle),sn=Math.sin(angle),dy=.858-hingeY,dz=-2.504-hingeZ;
   for(const {x,cyl,base} of links){const tip=V(x,hingeY+dy*c-dz*sn+wing.value.w,hingeZ+dy*sn+dz*c),dir=tip.clone().sub(base);cyl.scale.y=dir.length();cyl.position.copy(base).lerp(tip,.5);cyl.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize())}
  }};
 }
 function driverStation(){
  const g=new T.Group(),carbon=material(0x202429,{roughness:.5}),rim=material(0x353a3f),rubber=material(0x101318),metal=material(0x93989a);
  // Structural cockpit surround: painted sill, carbon return, padded inner walls and footwell.
  const weave=document.createElement('canvas');weave.width=weave.height=64;let wc=weave.getContext('2d');
  wc.fillStyle='#414449';wc.fillRect(0,0,64,64);for(let j=0;j<16;j++)for(let i=0;i<16;i++){wc.fillStyle=(i+j)%4<2?'#54575a':'#35393c';wc.fillRect(i*4,j*4,4,3)}
  const fiber=new T.CanvasTexture(weave);fiber.colorSpace=T.SRGBColorSpace;fiber.wrapS=fiber.wrapT=T.RepeatWrapping;fiber.repeat.set(6,4);
  const inner=material(0x676969,{map:fiber,roughness:.78,side:T.DoubleSide}),bodywork=material(0xb33536,{roughness:.36,metalness:.24,side:T.DoubleSide});
  function skin(rings,mat){let v=[],idx=[],uv=[];rings.forEach((row,i)=>row.forEach(([x,y,z],j)=>{v.push(x,y,z);uv.push(j/(row.length-1),i/(rings.length-1));if(i&&j){let k=i*row.length+j;idx.push(k-row.length-1,k-1,k,k-row.length-1,k,k-row.length)}}));let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();g.add(new T.Mesh(geo,mat))}
  const sections=[[-.22,.295,.74],[.06,.311,.73],[.28,.292,.74],[.47,.267,.747],[.59,.23,.756],[.67,.16,.757],[.72,.09,.746],[.74,.003,.74]];
  for(let sign of [-1,1]){
    skin(sections.map(([z,w,y])=>[[sign*(w+.11),y-.093,z],[sign*(w+.078),y-.012,z],[sign*(w+.035),y+.012,z],[sign*w,y,z]]),bodywork);
    skin(sections.map(([z,w,y])=>[[sign*w,y,z],[sign*(w-.013),y-.026,z],[sign*(w-.02),y-.067,z],[sign*w*.82,.355,z]]),inner);
    skin(sections.map(([z,w])=>[[0,.35,z],[sign*w*.82,.355,z]]),inner);
  }
  skin([[[-.23,.37,.64],[.23,.37,.64]],[[-.23,.727,.64],[.23,.727,.64]]],inner);

  // Padded knee restraint and bellows close the bottom of the footwell.
  solid(g,new T.BoxGeometry(.478,.335,.79),inner,0,.311,.324);
  for(const side of [-1,1]){
   const knee=solid(g,new T.SphereGeometry(1,24,16),rubber,side*.128,.456,.402);
   knee.scale.set(.114,.103,.31);
   tube(g,[[side*.193,.562,.32],[side*.175,.59,.48],[side*.15,.58,.65]],.007,carbon);
  }
  for(let i=0;i<7;i++){
   const ring=solid(g,new T.TorusGeometry(.042+i*.003,.004,6,20),rubber,0,.579-i*.013,.552+i*.006);
   ring.rotation.x=1.24;
  }
  const shoulders=new T.Group(),suit=material(0x23344c,{roughness:.91}),strap=material(0x242728,{roughness:.86});g.add(shoulders);
  for(const side of [-1,1]){
   const shoulder=solid(shoulders,new T.SphereGeometry(1,22,14),suit,side*.145,.608,.075);
   shoulder.scale.set(.13,.113,.15);
   tube(shoulders,[[side*.155,.706,.016],[side*.15,.709,.085],[side*.136,.686,.173],[side*.115,.638,.21]],.024,strap);
  }
  const hoop=[[-.36,.64,-.17],[-.395,1.03,-.025],[-.34,1.104,.24],[-.19,1.11,.46],[0,1.075,.545],[.19,1.11,.46],[.34,1.104,.24],[.395,1.03,-.025],[.36,.64,-.17]];
  const haloPaint=new T.MeshPhysicalMaterial({color:0x20242e,roughness:.35,metalness:.26,clearcoat:.65,clearcoatRoughness:.21});
  tube(g,hoop,.031,haloPaint);
  tube(g,hoop.map(([x,y,z])=>[x,y-.014,z-.005]),.023,carbon);
  tube(g,[[0,.65,.765],[0,.82,.68],[0,1.075,.545]],.015,carbon);
  for(const side of [-1,1]){
   tube(g,[[0,1.032,.566],[side*.026,1.064,.55],[side*.102,1.084,.51]],.0155,carbon);
   tube(g,sections.slice(0,-1).map(([z,w,y])=>[side*w,y+.001,z]),.007,rubber);
   tube(g,[[side*.32,.718,.12],[side*.306,.739,.32],[side*.277,.739,.49],[side*.182,.748,.65]],.005,metal);
   const stanchion=solid(g,new T.BoxGeometry(.041,.078,.046),carbon,side*.289,.721,.388);
   stanchion.rotation.x=.27;
   for(const z of [.26,.43,.56]){
    const bolt=solid(g,new T.CylinderGeometry(.006,.006,.006,6),metal,side*(.327-.2*(z-.26)),.757,z);
    bolt.rotation.x=.05;
   }
  }
  const brow=new T.MeshPhysicalMaterial({color:0xc2d9ea,transparent:true,opacity:.21,roughness:.12,metalness:.45,side:T.DoubleSide,depthWrite:false});
  const browEdge=[];
  skin(Array.from({length:31},(_,i)=>{
   const a=(i/30-.5)*Math.PI,x=.24*Math.sin(a),z=.54+.187*Math.cos(a),height=.774+.01*Math.cos(a);
   browEdge.push([x,height,z]);return [[x,.729,z+.012],[x,height,z]];
  }),brow);
  tube(g,browEdge,.0021,rim);
  // Apply the team name to the upper face of the curved halo crossbar.
  const label=document.createElement('canvas');label.width=512;label.height=48;
  const ink=label.getContext('2d'),print=new T.CanvasTexture(label);print.colorSpace=T.SRGBColorSpace;let labelTeam='';
  const arc=new T.CatmullRomCurve3(hoop.slice(2,7).map(p=>V(...p))),verts=[],coords=[],ix=[];
  for(let i=0;i<=48;i++){const f=i/48,q=arc.getPointAt(f),t=arc.getTangentAt(f);
   for(const side of [-1,1]){verts.push(q.x-t.z*side*.018,q.y+.032,q.z+t.x*side*.018);coords.push(1-f,side>0?1:0)}
   if(i){const j=2*i;ix.push(j-2,j,j-1,j-1,j,j+1)}
  }
  const band=new T.BufferGeometry();band.setAttribute('position',new T.Float32BufferAttribute(verts,3));band.setAttribute('uv',new T.Float32BufferAttribute(coords,2));band.setIndex(ix);
  g.add(new T.Mesh(band,new T.MeshBasicMaterial({map:print,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})));
  for(let sign of [-1,1])tube(g,[[sign*.32,.56,-.18],[sign*.32,.61,.21],[sign*.28,.65,.49],[sign*.16,.66,.73],[0,.65,.765]],.036,rim);
  solid(g,new T.BoxGeometry(.68,.24,.94),rubber,0,.43,.34);
 solid(g,new T.CylinderGeometry(.027,.029,.33,12),carbon,0,.60,.57).rotation.x=1.23;
 const wheel=new T.Group();wheel.position.set(0,.678,.466);wheel.rotation.x=-.12;g.add(wheel);
  const display=cockpitControls({wheel,material,solid,tube});
  return {g,update(c){
   const [primary,secondary]=palette[c.i>>1];
   bodywork.color.copy(primary);haloPaint.color.copy(primary).lerp(secondary,.25);
   shoulders.visible=camMode==='Airbox onboard'||camMode==='Helmet detail';
   if(labelTeam!==drivers[c.i].team){
    labelTeam=drivers[c.i].team;suit.color.copy(primary).multiplyScalar(.60);
    ink.clearRect(0,0,512,48);ink.fillStyle=haloPaint.color.getHSL({}).l>.52?'#161a26':'#fafafa';
    ink.font='italic 900 30px Arial';ink.textAlign='center';ink.fillText(labelTeam.toUpperCase(),256,36,376);print.needsUpdate=true;
   }
   wheel.rotation.z=clamp(-steerAngle(c)*6.2,-1.9,1.9);display(c);
  }}
 }

 function buildCar(i){
  let g=new T.Group(),ti=Math.floor(i/2),models=prepared[ti].map(m=>m.clone());
  const paint=bodyMaterials[ti].clone(),spin={value:0},steer={value:0},wing={value:new T.Vector4(0,.84,-2.44,0)},frontFlap={value:0},wheelBlur={value:0},wheelOff={value:0},tyreColor={value:new T.Color()},eyeMask={value:0},wetTread={value:0};
  Object.assign(g.userData,{spin,steer,eyeMask,frontFlap,wheelBlur,wheelOff,tyreColor,wetTread,paint});
  paint.onBeforeCompile=shader=>{
   bodyMaterials[ti].onBeforeCompile(shader);Object.assign(shader.uniforms,{wheelAngle:spin,wetTread,frontSteer:steer,wing,frontFlap,wheelBlur,wheelOff,tyreColor,driverEyeMask:eyeMask});
   shader.vertexShader=shader.vertexShader.replace('attribute float piece;',`attribute float rimFace;varying float raisedFace;uniform float frontSteer,frontFlap,wheelAngle,wheelBlur;uniform vec4 wing;attribute float piece;
   vec2 frontPin(float x){float f=clamp(abs(x),.155,.62);return vec2(.11+.10*sin(f*2.9),2.463-.48*f+.15*max(0.,f-.46));}
   mat2 rotation2(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
   float steerFor(float part,vec3 p){return (part==2.||part==3.)?frontSteer*(1.+.1*sign(p.x)*sign(frontSteer)):0.;}`)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    if(rimFace>.5)objectNormal.zy=rotation2(wheelAngle)*objectNormal.zy;
    if(piece==16.)objectNormal.yz=rotation2(wing.x)*objectNormal.yz;
    if(piece>=17.)objectNormal.yz=rotation2(-.39*frontFlap)*objectNormal.yz;
    objectNormal.xz=rotation2(-steerFor(piece,position))*objectNormal.xz;`)
   .replace('shellNormal=normal;',`shellNormal=normal;
    raisedFace=rimFace;
    if(rimFace>.5){vec2 axle=vec2(piece<4.?1.453:-1.947,.36);transformed.zy=axle+rotation2(wheelAngle)*(transformed.zy-axle);}
    if(piece==16.){transformed.yz=wing.yz+rotation2(wing.x)*(transformed.yz-wing.yz);transformed.y+=wing.w;}
    if(piece>=17.){vec2 pin=frontPin(position.x);transformed.yz=pin+rotation2(-.39*frontFlap)*(transformed.yz-pin);}
    if(piece==2.||piece==3.){vec2 axle=vec2(sign(position.x)*.811,1.453);transformed.xz=axle+rotation2(-steerFor(piece,position))*(transformed.xz-axle);}`);
   shader.fragmentShader=shader.fragmentShader.replace('uniform sampler2D livery;', 'varying float raisedFace;uniform float driverEyeMask,wheelAngle,wheelBlur,wheelOff,wetTread;uniform vec3 tyreColor;uniform sampler2D livery;')
   .replace('if(painted){',`if(driverEyeMask>.5&&(component==8.||(component==1.&&p.z<.82)))discard;
    if(wheel){
     if(wheelOff>.5)discard;
     vec2 w=p.zy-vec2(component<4.?1.453:-1.947,.36);float radius=length(w);
     float outside=smoothstep(.84,.908,abs(p.x))*smoothstep(.52,.86,abs(n.x));
     float aa=max(fwidth(radius),.0015),band=smoothstep(.272-aa,.278+aa,radius)*(1.-smoothstep(.289-aa,.295+aa,radius));
     float rim=1.-smoothstep(.215-aa,.232+aa,radius),theta=atan(w.y,w.x)-wheelAngle;
     float rt=raisedFace>.5?atan(w.y,w.x):theta;
     vec2 circle=vec2(-cos(rt)*sign(p.x),sin(rt))*radius/.72+vec2(.5);
     vec2 atlas=vec2((circle.x+(component<4.?0.:1.))*.5,.5+circle.y*.5);
     float blur=max(wheelBlur,smoothstep(.009,.033,aa));
     vec3 hub=mix(texture2D(wheelArt,atlas).rgb,texture2D(wheelArt,atlas-vec2(0.,.5)).rgb,blur);
     float ink=texture2D(wallInk,circle).a*(1.-blur)*smoothstep(.25,.27,radius);
     vec3 side=mix(vec3(.028,.030,.032),hub,rim);
     side=mix(side,tyreColor*.82,max(band*.72,ink));
     float tread=(1.-outside)*smoothstep(.30,.34,radius);
     if(wetTread>.5){float grooves=theta*(wetTread>1.5?37.:29.)+abs(abs(p.x)-(component<4.?.761:.727))*102.;
      float detail=(1.-blur)*(1.-smoothstep(.5,2.,fwidth(grooves)));
      diffuseColor.rgb*=1.-tread*(.07+.42*detail*smoothstep(.40,.83,cos(grooves)));}
     diffuseColor.rgb=mix(diffuseColor.rgb,side,max(outside,raisedFace));
    }
    if(painted){`);
  };
  models.forEach(m=>{m.material=paint;g.add(m)});g.userData.levels=models;
  let details=new T.Group();g.add(details);g.userData.details=details;
  let helmet=paintedHelmet(i);details.add(helmet);g.userData.helmet=helmet;
  let smallCanvas=document.createElement('canvas');smallCanvas.width=128;smallCanvas.height=96;let ctx=smallCanvas.getContext('2d');ctx.font='italic bold 78px Arial';ctx.fillStyle='#f9f7ec';ctx.strokeStyle='#141923';ctx.lineWidth=5;ctx.textAlign='center';ctx.strokeText(nums[i],64,77);ctx.fillText(nums[i],64,77);let tex=new T.CanvasTexture(smallCanvas);tex.colorSpace=T.SRGBColorSpace;let number=new T.Mesh(new T.PlaneGeometry(.30,.32),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));let ray=new T.Raycaster(V(0,3,1.1),V(0,-1,0));let hit=ray.intersectObject(models[0])[0];number.rotation.x=-Math.PI/2;number.position.set(0,(hit?.point.y||.5)+.026,1.1);details.add(number);g.userData.number=number;
  g.userData.aero=aeroAssembly(g,i,wing);
  const duct=solid(details,new T.SphereGeometry(1,20,12),new T.MeshBasicMaterial({color:0x080a0e}),0,.902,-.406);duct.scale.set(.092,.078,.025);
  const shadow=carShadows.create();g.userData.groundShadow=shadow;g.add(shadow);
  scene.add(g);return g
 }
 let models=drivers.map((d,i)=>buildCar(i));
 const updateSignals=rearSignals(T,scene);
 const handlers=new Map();
 const {sc,beacon}=buildSafetyCar(T,renderer,scene),station=driverStation();
 let particles=new T.InstancedMesh(geo.ball,new T.MeshBasicMaterial({color:0x777c80,transparent:true,opacity:.23,depthWrite:false}),22*5);scene.add(particles);particles.frustumCulled=false;
 let lights=new T.InstancedMesh(geo.block,new T.MeshBasicMaterial({color:0xffffff}),36);scene.add(lights);
 for(let i=0;i<36;i++){let d=i*L/36,p=road(d,-14);dummy.position.set(p.x,3.8+elevation(p.x,p.z),p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.set(.82,.82,.25);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix)}
 function buildCrew(){return makePitCrew({scene,people,pitComplex,material})}

 const crewRigs=[];
 function animateCrew(viewed){
  let n=0;
  for(const c of s.cars){
   if(c.out||c.excluded||c.finish)continue;
   let p,t,approach=1,withdraw=0;
   if(c.recovery){const r=c.recovery,age=s.elapsed-(r.fitAt??-Infinity);if(!r.parked||age<0||age>=4.0)continue;
    p=pose(c);if(c.i!==viewed.i&&Math.hypot(p.x-cam.position.x,p.z-cam.position.z)>24)continue;
    t=pitServiceProgress(c);approach=tunnelSmooth(0,.30,age);withdraw=tunnelSmooth(3.0,4.0,age)
   }else if(c.service>0){p=pose(c);t=pitServiceProgress(c)}
   else if(c.serviceExit&&s.elapsed>=c.serviceExit.at&&s.elapsed-c.serviceExit.at<1.35){
    withdraw=(s.elapsed-c.serviceExit.at)/1.35;p=pitRoad(mod(c.serviceExit.d,L),-3);t=1;
   }else if(c.road==='pit'&&!c.garageMove&&!c.served&&(isRace()||c.returning)){
    const d=mod(c.d,L),rel=d>=pitStart?d-L:d,box=stall(c.i)+(isRace()?0:c.i%2?7.70:3.70),remaining=box-rel;
    if(remaining<0||remaining>45)continue;approach=1-tunnelSmooth(.5,9,remaining);p=pitRoad(box,-3);t=0;
   }else continue;
   if(c.i!==viewed.i&&Math.hypot(p.x-cam.position.x,p.z-cam.position.z)>64)continue;
   if(n===crewRigs.length)crewRigs.push(buildCrew());crewRigs[n++].update(c,p,t,approach,withdraw);
  }
  while(n<crewRigs.length)crewRigs[n++].update(null);
 }
 let lightPhase='',sunStep=-1;
 function updateDaylight(){
  const met=raceWeather();let bucket=[Math.floor(sessionHour()*120),Math.round(met.cloud/3),Math.round(met.wet*20),Math.round(met.rain*2),Math.round(met.humidity/4)].join('/');if(lightPhase===bucket)return;lightPhase=bucket;
  const hour=sessionHour(),sunset=17+33/60;
  let twilight=tunnelSmooth(sunset-1.85,sunset-.08,hour),night=tunnelSmooth(sunset-.02,sunset+.56,hour);
  floodPower.value=tunnelSmooth(sunset-.90,sunset+.09,hour);floodLens.emissiveIntensity=2.6*floodPower.value;glows.material.opacity=floodPower.value*.95;glows.visible=floodPower.value>.04;
  const tint=(day,dusk,late)=>new T.Color(day).lerp(new T.Color(dusk),twilight).lerp(new T.Color(late),night);
  sky.material.uniforms.top.value.copy(tint(0x6399c0,0x584d76,0x223457));
  sky.material.uniforms.horizon.value.copy(tint(0xd5e4e6,0xfac5ac,0x17243c));
  sky.material.uniforms.sun.value.set(-.76,mix(.88,.04,twilight),-.64).normalize();
  // Keep shadows aligned with the low evening sun, updating the static map only
  // at discrete sun angles. Retain ambient visibility once the floodlights take over.
  scene.environment=soft?null:night>.45?nightMap:twilight>.65?duskSky:daySky;
  const step=Math.round(twilight*16);
  if(step!==sunStep){
   sunStep=step;light.position.set(-.76,mix(.88,.10,step/16),-.64).normalize().multiplyScalar(1500);
   renderer.shadowMap.needsUpdate=true
  }
  skyFill.color.copy(tint(0xffeee4,0xe2d5d2,0xa6b9d1));skyFill.groundColor.copy(tint(0xa0a6ae,0x98969b,0x697583));skyFill.intensity=1.16-night*.72;
  const cloudCover=tunnelSmooth(6,99,met.cloud);
  sky.material.uniforms.cloudiness.value=cloudCover;
  light.intensity=(2-1.50*cloudCover)*(1-night*.90);
  scene.fog.density=.00034+cloudCover*.00011+met.rain*.000105+Math.max(0,met.humidity-69)*.000012;
  sky.material.uniforms.dusk.value=twilight;sky.material.uniforms.night.value=night;harbourSurface.uniforms.daylight.value=(1-night)*(1-twilight*.24);venueLamps.forEach(m=>m.emissiveIntensity=.06+.86*twilight+night*.6);hotelLights.forEach(m=>m.emissiveIntensity=twilight*.48+night*.75);light.color.copy(tint(0xfff6e5,0xffaf74,0xd8e7ff));scene.fog.color.copy(tint(0xd8ddd5,0xb48584,0x1b263b)).lerp(tint(0xadbaca,0x8696a6,0x232f40),cloudCover*.82);
 }
 // Finish-line display. All sparks share one buffer and one additive draw call.
 const starCount=16*88,stars=new Float32Array(starCount*3),starColors=new Float32Array(starCount*3),starGeometry=new T.BufferGeometry();
 starGeometry.setAttribute('position',new T.BufferAttribute(stars,3).setUsage(T.DynamicDrawUsage));starGeometry.setAttribute('color',new T.BufferAttribute(starColors,3).setUsage(T.DynamicDrawUsage));
 const starMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
  vertexShader:'varying vec3 tint;void main(){tint=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(1050./max(1.,-p.z),1.4,7.);}',
  fragmentShader:'varying vec3 tint;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(tint,(1.-d*d)*.96);}'});
 const show=new T.Points(starGeometry,starMaterial);show.visible=false;show.frustumCulled=false;scene.add(show);
 const gate=road(0),finishPoint=(u,h,v)=>local(gate.x,gate.z,gate.yaw,u,h,v);
 const bursts=Array.from({length:16},(_,i)=>({at:.28+i*.57,base:finishPoint(45+(i%3)*18,0,-98+(i*67)%187),height:51+16*Math.sin(i*2.37),tone:new T.Color([0xffca68,0x83cfff,0xf78bbd,0xffe4a1][i%4])}));
 const streaks=new Float32Array(starCount*6),streakTint=new Float32Array(starCount*6),streakGeo=new T.BufferGeometry();streakGeo.setAttribute('position',new T.BufferAttribute(streaks,3).setUsage(T.DynamicDrawUsage));streakGeo.setAttribute('color',new T.BufferAttribute(streakTint,3).setUsage(T.DynamicDrawUsage));
 const trails=new T.LineSegments(streakGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending}));trails.frustumCulled=false;show.add(trails);
 let winnerStamp=null,showTime=20,closeShow=false,returnCamera='Broadcast';
 function finishDisplay(dt){
  if(!isRace()||!s.winTime){winnerStamp=null;showTime=20;show.visible=false;return}
  if(winnerStamp!==s.winTime){winnerStamp=s.winTime;if(s.finishShowSeen){showTime=20;closeShow=false;show.visible=false;return}s.finishShowSeen=true;showTime=0;closeShow=true;returnCamera=camMode;camMode='Finish line';$('camera').value=camMode}
  if(s.status!=='paused')showTime+=Math.min(dt,.12);
  show.visible=showTime<14;
  if(!show.visible){if(closeShow&&camMode==='Finish line'&&returnCamera!=='Finish line'){camMode=returnCamera;$('camera').value=camMode}closeShow=false;return}
  let n=0;
  for(let i=0;i<bursts.length;i++){
   const b=bursts[i],age=showTime-b.at;if(age<0||age>3.2)continue;
   for(let k=0;k<88;k++){
    const u=k/87,angle=k*2.39996+i*1.73,vertical=1-2*u,rr=Math.sqrt(1-vertical*vertical),f=Math.max(0,age-.55),r=(1-Math.exp(-f*.85))*(27+7*Math.sin(k*13.7));
    if(age<.55&&k>7)break;
    const launch=age<.55,h=launch?b.height*Math.max(0,age/.55-k*.015):b.height+r*vertical-3.65*f*f;
    const j=3*n++;stars[j]=b.base.x+r*rr*Math.cos(angle);stars[j+1]=h;stars[j+2]=b.base.z+r*rr*Math.sin(angle);
    const fade=launch?1:Math.max(0,1-f/2.65)*(.82+.18*Math.sin(k+showTime*15));starColors[j]=b.tone.r*fade;starColors[j+1]=b.tone.g*fade;starColors[j+2]=b.tone.b*fade;
    const tail=launch?0:Math.min(r,.12*31*Math.exp(-f*.82)),q=j*2;
    streaks[q]=stars[j]-tail*rr*Math.cos(angle);streaks[q+1]=stars[j+1]-(launch?2.6:tail*vertical-.7*f);streaks[q+2]=stars[j+2]-tail*rr*Math.sin(angle);
    for(let axis=0;axis<3;axis++){streaks[q+3+axis]=stars[j+axis];streakTint[q+axis]=starColors[j+axis]*.07;streakTint[q+3+axis]=starColors[j+axis]}
   }
  }
  streakGeo.setDrawRange(0,2*n);streakGeo.attributes.position.needsUpdate=streakGeo.attributes.color.needsUpdate=true;starGeometry.setDrawRange(0,n);starGeometry.attributes.position.needsUpdate=starGeometry.attributes.color.needsUpdate=true;
 }


 let lastFlag='';
 let labels=drivers.map(d=>{let c=document.createElement('canvas');c.width=160;c.height=54;let x=c.getContext('2d');x.fillStyle='#121a24';x.fillRect(0,0,160,54);x.fillStyle=d.color;x.fillRect(0,0,9,54);x.fillStyle='#fff';x.font='bold 34px Arial';x.fillText(d.code,25,39);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;let sprite=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));scene.add(sprite);return sprite});
 let chaseYaw=0;
 const helmetLens=visorAssembly(cam,scene),driverMount=headMount();let lastKey='',settle=0;let aim=V(0,0,0),from=V(0,0,0),lastMode='',lastFocus=-1,lastW=0,lastH=0;
 const draw=(dt)=>{let w=stage.clientWidth,h=stage.clientHeight;if(lastW!==w||lastH!==h){renderer.setSize(w,h,false);lastW=w;lastH=h;cam.aspect=w/h;cam.updateProjectionMatrix()}
 const ratio=soft&&s.status==='running'?.49:quality;if(ratio!==renderer.getPixelRatio())renderer.setPixelRatio(ratio);
 finishDisplay(dt);if(camMode==='Free camera'){flight.enter(cam);flight.move(dt)}else flight.suspend();let key=[show.visible?showTime:0,s.stage,s.status,s.elapsed,focus,s.id,camMode,zoom,orbit,visorLook,flight.revision,w,h,stage.classList.contains('clean'),showLabels,s.weatherMode,s.weatherSeed,frameBlend,raceWeather().source].join('|');if(key===lastKey){if(++settle>5)return}else{settle=0;lastKey=key}
 const viewed=s.cars[focus],p=displayPose(viewed),forward=V(Math.sin(p.yaw),0,Math.cos(p.yaw)),side=V(forward.z,0,-forward.x),base=V(p.x,p.y+.10+elevation(p.x,p.z),p.z);
 updateDaylight();animateCrew(viewed);refreshConsoles();let map=camMode==='Circuit map',heli=camMode==='Helicopter',cockpit=camMode==='Cockpit'||camMode==='Helmet',chase=camMode==='Chase';let frameCam=map?mapCam:cam;
 for(const rig of handlers.values())rig.visible=false;
 for(let c of s.cars){let m=models[c.i];
 const recovery=roadsideLift(c);if(recovery&&!c.excluded&&!c.finish){let rig=handlers.get(c.i);if(!rig){rig=makeTrackHandler(T);handlers.set(c.i,rig);scene.add(rig)}rig.visible=true;rig.position.set(recovery.x,elevation(recovery.x,recovery.z)+recovery.y,recovery.z);rig.rotation.y=recovery.yaw;rig.userData.operate(recovery,s.elapsed)}
 if(c.excluded||c.finish||clearedFromTrack(c)){m.visible=false;labels[c.i].visible=false;continue}const p=displayPose(c);m.position.set(p.x,p.y+.071+elevation(p.x,p.z),p.z);let dist=m.position.distanceTo(frameCam.position);let lv=map||dist>115?2:dist>34?1:0;m.userData.levels.forEach((o,k)=>o.visible=k===lv);m.userData.details.visible=dist<100&&!map;m.userData.eyeMask.value=c.i===focus&&(cockpit||camMode==='Airbox onboard'||camMode==='Helmet detail')?1:0;m.userData.number.visible=m.userData.helmet.visible=!(c.i===focus&&cockpit);const steering=dist<100&&!map?steerAngle(c):0;m.userData.steer.value=steering;const serviceT=pitServiceProgress(c);
 m.position.y+=.115*tunnelSmooth(.035,.15,serviceT)*(1-tunnelSmooth(.84,.96,serviceT));
 m.userData.wheelOff.value=serviceT>=.31&&serviceT<.68?1:0;
 const fittedTyre=pitServiceCompound(c,serviceT>=.68);m.userData.wetTread.value=Math.max(0,fittedTyre-2);m.userData.tyreColor.value.set(colors[fittedTyre]);m.userData.paint.envMap=c.road==='garage'?reflectionMaps.garage:sessionHour()>17.85?nightMap:sessionHour()>17?reflectionMaps.dusk:reflectionMaps.day;m.userData.wheelBlur.value=tunnelSmooth(16,95,c.v);
 const isOnTrack=c.recovery?!c.recovery.pit:c.road==='track',stationD=c.recovery?.d??c.gridRun?.d??c.d,stationLane=c.recovery?.lane??c.lane;const sampler=isOnTrack?road:(d,u)=>pitRoad(mod(d,L),u),ahead=sampler(stationD+2,stationLane),here=sampler(stationD,stationLane);let rise=ahead.y+elevation(ahead.x,ahead.z)-here.y-elevation(here.x,here.z);let drift=c.slide==null?0:clamp((s.elapsed-c.slide)/2,0,1);m.rotation.set(c.road==='garage'?0:-Math.atan2(rise,2),p.yaw+Math.sin(drift*Math.PI)*(c.slideDir||0)*.5,c.road==='track'?Math.atan(road(c.d,1).y-road(c.d,0).y):0,'YXZ');const shadow=m.userData.groundShadow,shadowUniform=shadow.material.uniforms;
 let shadowAngle=Math.atan2(-light.position.x,-light.position.z);
 if(floodPower.value>.5&&dist<100){
  let nearest=mastLights[0],best=Infinity;for(const source of mastLights){const ds=source.distanceToSquared(m.position);if(ds<best){best=ds;nearest=source}}
  shadowAngle=Math.atan2(m.position.x-nearest.x,m.position.z-nearest.z)
 }
 shadowUniform.angle.value=shadowAngle-m.rotation.y;
 shadowUniform.sunWeight.value=c.road==='garage'?.09:Math.max(floodPower.value*.83,clamp(light.intensity*.5,.30,.98));
 shadowUniform.grounding.value=(1-(recovery?.lift||0)*.34)*(1-tunnelSmooth(10,48,dist)*Math.min(1,raceWeather().rain*.13));
 shadow.position.y=.012-(recovery?.lift||0)*.95;
 m.userData.spin.value=mod((c.tyreTravel??(c.d+(c.garageRoll||0)))/.36,tau);let aero=m.userData.aero;aero.group.visible=dist<46&&!map;m.userData.frontFlap.value=c.aeroTravel??(c.zone?1:0);aero.apply(m.userData.frontFlap.value);m.visible=!c.excluded&&!c.finish;let label=labels[c.i];label.visible=camMode!=='Livery view'&&camMode!=='Cooling inlets'&&!stage.classList.contains('clean')&&(!cockpit||c.i!==focus)&&showLabels&&m.visible&&(map||c.i===focus&&!cockpit&&!chase||!chase&&!heli&&viewed.road==='track'&&Math.hypot(p.x-base.x,p.z-base.z)<32);label.position.set(p.x,p.y+elevation(p.x,p.z)+(map?10:c.i===focus?3.5:3.1),p.z);let scale=map?clamp(36/zoom,15,45):clamp(m.position.distanceTo(cam.position)*Math.tan(cam.fov*Math.PI/360)*95/h,.8,13);label.scale.set(scale,scale*.34,1)}
 beacon.visible=!!s.safety?.lights;const flash=s.elapsed%1.02;for(let light of beacon.children){const phase=(flash+(light.userData.bank===1?.51:0))%1.02;light.visible=phase<.15||phase>.22&&phase<.35;light.material.color.set(s.safety?.greenLamp?0x39f795:0xffbe35)}sc.visible=safetyCarOnCourse()&&s.status!=='replay';
 let flagKey=s.flag+s.sector;if(flagKey!==lastFlag){lastFlag=flagKey;for(let i=0;i<36;i++){let col=s.flag==='Red'?0xff332c:s.flag==='Safety car'||s.flag==='Yellow'&&sector(i*L/36)===s.sector?0xffcc00:0x164938;lights.setColorAt(i,new T.Color(col))}lights.instanceColor.needsUpdate=true}
 let puff=0;
 for(const c of s.cars){
  if(!c.out||c.excluded||recoveryAge(c)>14)continue;
  const p=pose(c);
  for(let j=0;j<5;j++){
   const t=mod(s.elapsed*.4+j*.2,1),radius=.65+t*2;
   dummy.position.set(p.x+t*2.6,p.y+elevation(p.x,p.z)+.6+t*4.8,p.z-t);
   dummy.rotation.set(0,t,0);dummy.scale.set(radius,radius*.84,radius);dummy.updateMatrix();
   particles.setMatrixAt(puff++,dummy.matrix);
  }
 }
 particles.count=puff;if(puff)particles.instanceMatrix.needsUpdate=true;
 if(sc.visible){let p=safetyPose();sc.position.set(p.x,p.y+.068+elevation(p.x,p.z),p.z);sc.rotation.y=p.yaw;for(const wheel of sc.userData.wheels)wheel.rotation.x=mod(s.safety.d/.36,tau)}
 const airbox=camMode==='Airbox onboard';station.g.visible=cockpit||airbox||camMode==='Helmet detail';if(station.g.visible){if(station.g.parent!==models[focus])models[focus].add(station.g);station.update(viewed)}
 if(map){let span=Math.max(470,1010*w**-1*h)/zoom;mapCam.left=-span*w/h;mapCam.right=span*w/h;mapCam.top=span;mapCam.bottom=-span;mapCam.position.set(75+Math.sin(orbit)*50,1600,80);mapCam.up.set(Math.sin(orbit),0,-Math.cos(orbit));mapCam.lookAt(75,0,67);mapCam.updateProjectionMatrix()}
 else{cam.up.set(0,1,0);let to=base.clone().add(V(0,.65,0)),eye;let fov=48;
 const pitView=viewed.recovery?viewed.recovery.pit:viewed.road==='pit',pitLocation=mod(viewed.recovery?.d??viewed.gridRun?.d??viewed.d,L),pitOffset=viewed.recovery?.lane??viewed.lane;
 if(camMode==='Free camera'){({eye,to}=flight.view());fov=65}
 else if(camMode==='Finish line'){eye=finishPoint(-61,24,-101);to=finishPoint(32,30,0);fov=59}
 else if(pitView&&pitLocation>305&&pitLocation<548&&['Chase','Broadcast','Trackside'].includes(camMode)){
  const d=pitLocation,q=pitRoad(d-5.4,clamp(pitOffset,-3,2)),r=pitRoad(d+8,pitOffset);
  eye=V(q.x,q.y+elevation(q.x,q.z)+1.42,q.z);to=V(r.x,r.y+elevation(r.x,r.z)+.74,r.z);fov=67
 }else if(camMode==='Cooling inlets'){eye=base.clone().addScaledVector(side,3.35*Math.cos(orbit)).addScaledVector(forward,3.35*Math.sin(orbit));eye.y+=1.41;to=base.clone().addScaledVector(forward,-.21);to.y+=.57;fov=32}
 else if(camMode==='Livery view'){eye=base.clone().addScaledVector(side,6.7*Math.cos(orbit)).addScaledVector(forward,6.7*Math.sin(orbit));eye.y+=1.35;to.y+=.05;fov=42}
 else if(camMode==='Incident'){let other=s.cars.find(c=>!c.excluded&&c!==viewed);if(other){let q=pose(other);to=V((p.x+q.x)/2,base.y+.65,(p.z+q.z)/2)}eye=base.clone().addScaledVector(side,8.5).addScaledVector(forward,-8).add(V(0,3.2,0));fov=55}
 else if(heli){eye=base.clone().add(V(Math.cos(orbit)*112,94,Math.sin(orbit)*112));to.addScaledVector(forward,16)}
 else if(airbox){
  const chassis=models[focus];chassis.updateMatrixWorld(true);
  eye=chassis.localToWorld(V(.008,1.295,-.24));to=chassis.localToWorld(V(.008,.76,.54));
  cam.up.copy(V(0,1,0).applyQuaternion(chassis.quaternion));fov=72
 }
 else if(cockpit){
  ({eye,to,fov}=driverMount(models[focus],viewed,camMode==='Helmet',lastMode!==camMode||lastFocus!==focus,dt,cam));
 }
 else if(camMode==='Broadcast'&&viewed.out&&viewed.runoff&&!viewed.replayPose){
  const inside=viewed.runoff.edge>0?-1:1;
  eye=base.clone().addScaledVector(side,inside*7.9).addScaledVector(forward,6.8).add(V(0,2.18,0));
  to=base.clone().addScaledVector(forward,2.15).add(V(0,.92,0));fov=54
 }
 else if(camMode==='Broadcast'&&viewed.recovery?.pit){const inside=viewed.recovery.garage||viewed.garageMove;eye=base.clone().addScaledVector(forward,inside?4.8:6.1).addScaledVector(side,inside?1.5:4.1).add(V(0,inside?1.3:2.2,0));to=base.clone().add(V(0,.63,0));fov=52}
 else if(camMode==='Rear wing'){eye=base.clone().addScaledVector(side,1.42).addScaledVector(forward,-3.60).add(V(0,1.12,0));to=base.clone().addScaledVector(forward,-2.40).add(V(0,.80,0));fov=40}
 else if(camMode==='Helmet detail'){
  const chassis=models[focus];chassis.updateMatrixWorld(true);
  eye=chassis.localToWorld(V(-.245,.949,.528));to=chassis.localToWorld(V(0,.79,.09));
  cam.up.copy(V(0,1,0).applyQuaternion(chassis.quaternion));fov=48
 }
 else if(camMode==='Safety car'&&sc.visible){let f=V(Math.sin(sc.rotation.y),0,Math.cos(sc.rotation.y));let a=orbit+.53,sideOffset=6.9*Math.sin(a);eye=sc.position.clone().addScaledVector(f,6.9*Math.cos(a)).add(V(f.z*sideOffset,1.52,-f.x*sideOffset));to=sc.position.clone().add(V(0,.65,0));fov=44}
 else if(chase){
  const low=viewed.road==='pit'&&p.y<-1;if(lastMode!==camMode||lastFocus!==focus||low)chaseYaw=p.yaw;else chaseYaw+=Math.atan2(Math.sin(p.yaw-chaseYaw),Math.cos(p.yaw-chaseYaw))*(1-Math.exp(-dt*13));const boom=V(Math.sin(chaseYaw),0,Math.cos(chaseYaw));eye=base.clone().addScaledVector(boom,low?-3.8:-7.1).add(V(0,low?1.22:1.82,0));
  to.addScaledVector(forward,3.4);fov=56
 }
 else if(camMode==='Garage'||(viewed.road==='garage'||viewed.garageMove)&&camMode==='Broadcast'){let q=pitRoad(stall(viewed.i)-(viewed.i%2?1.25:4.5));eye=local(q.x,q.z,q.yaw,-10.0,1.57,viewed.i%2?1.55:-1.55);to=local(q.x,q.z,q.yaw,-17.60,.86,.05);if(viewed.garageMove){eye=local(q.x,q.z,q.yaw,-2.0,1.7,5.8);to=base.clone().add(V(0,.58,0))}fov=58}
 else if(camMode==='Pit box'||viewed.service>0&&camMode==='Broadcast'){let q=pitRoad(stall(viewed.i),6.5);eye=V(q.x+1.3,3.1,q.z+3.8);let box=pitRoad(stall(viewed.i),-3);to=V(box.x,1,box.z);fov=42}
 else if(camMode==='Pit wall'){let q=road(stall(viewed.i)-(viewed.i%2)*6,-12.2);eye=local(q.x,q.z,q.yaw,-4.4,2.55,-4.75);to=local(q.x,q.z,q.yaw,.10,1.78,1.5);fov=66}
 else if(camMode==='Harbour'){eye=V(-500+Math.sin(orbit+.24)*58,8.5,360+Math.cos(orbit)*20);to=V(-331,10.8,192);fov=52}
 else if(camMode==='Abu Dhabi Hill'){eye=V(hillCenter.x+42,29,hillCenter.z-45);const q=road(turns[2]);to=V(q.x,6,q.z);fov=64}
 else if(camMode==='Hotel aerial'){const bridge=road(turns[12]+41);eye=local(bridge.x,bridge.z,bridge.yaw,60+Math.sin(orbit)*85,115,-122);to=local(bridge.x,bridge.z,bridge.yaw,0,12,0);fov=61}
 else if(camMode==='Marina hotel'){const bridge=road(turns[12]+41);eye=local(bridge.x,bridge.z,bridge.yaw,57+Math.sin(orbit)*24,21,-111);to=mod(viewed.d,L)>turns[11]&&mod(viewed.d,L)<turns[13]+65?base.clone():local(bridge.x,bridge.z,bridge.yaw,0,8,0);fov=55}
 else if(viewed.road==='pit'&&p.y<-.45){eye=base.clone().addScaledVector(forward,-2.6).add(V(0,1.3,0));to=base.clone().addScaledVector(forward,10);fov=76}
 else if(viewed.road!=='track'){eye=base.clone().addScaledVector(side,6.6).addScaledVector(forward,7.2).add(V(0,2.1,0));to.y-=.1;fov=44}
 else{let spacing=camMode==='Trackside'?125:185,anchor=Math.floor((viewed.d+spacing*.70)/spacing)*spacing+spacing*.22,sgn=camMode==='Trackside'?-1:1;let q=road(anchor,sgn*(camMode==='Trackside'?13:21));eye=V(q.x,elevation(q.x,q.z)+(camMode==='Trackside'?2.1:8.4),q.z);fov=clamp(52-Math.hypot(q.x-p.x,q.z-p.z)*.20,18,51)}
 let snap=airbox||camMode==='Free camera'||pitView&&pitLocation>305&&pitLocation<548||chase||camMode==='Safety car'||camMode==='Livery view'||lastMode!==camMode||lastFocus!==focus||cockpit||camMode==='Rear wing'||camMode==='Helmet detail'||from.distanceTo(eye)>65,alpha=snap?1:1-Math.exp(-Math.max(.01,dt)*11);from.lerp(eye,alpha);aim.lerp(to,cockpit||chase||snap?1:Math.min(1,alpha*2));cam.near=airbox?.025:camMode==='Free camera'?.06:cockpit?.025:heli?2.2:chase?.38:camMode==='Helmet detail'||camMode==='Rear wing'?.065:.32;cam.position.copy(from);cam.lookAt(aim);cam.fov=clamp(fov/zoom,15,95);cam.updateProjectionMatrix()
 }helmetLens(camMode==='Helmet');lastMode=camMode;lastFocus=focus;for(let m of scenery){if(m.userData.nearCrown){m.visible=!m.userData.nearCrown.visible;continue}let range=m.userData.range;m.visible=!Number.isFinite(range)||!map&&m.boundingSphere.center.distanceToSquared(frameCam.position)<(range+m.boundingSphere.radius)**2}
 const redCount=s.status==='ready'?0:startLampCount();
 gridLights.forEach((lens,index)=>lens.color.setHex(index<redCount?0xff1414:0x421a20));
 for(const {sector:sec,lamp} of marshalPanels){
  const caution=s.flag==='Safety car'||(s.flag==='Yellow'&&s.sector===sec);
  lamp.material.color.setHex(s.flag==='Red'?0xe93237:caution?(Math.floor(s.elapsed*2)%2?0xffc733:0x705515):0x193d32)
 }
 rainFrame(raceWeather(),frameCam);harbourSurface.uniforms.waterTime.value=s.elapsed%400;frameCam.updateMatrixWorld();const axis=frameCam.matrixWorld.elements;draw.listener={x:frameCam.position.x,y:frameCam.position.y,z:frameCam.position.z,rightX:axis[0],rightZ:axis[2]};lightTrack(frameCam);harbourSurface.update(frameCam);updateSignals(frameCam,models);renderer.render(scene,frameCam);draw.stats={triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,ratio:renderer.getPixelRatio()}
 };draw.standSites=standSites;draw.buildingSites=district.sites;return draw
}
