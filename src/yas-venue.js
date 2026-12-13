function buildYasVenue({geo,put,beam,local,material,surface,strip,letter,people,cam,scene,renderer,soft,photoTexture,asphalt,pitSurface,slab,sand,teal,paint,grass,dark,grain,edge,barrierOffset,venueLamps,suiteLamp,makeYachts,refresh}){
 const protectedPaths=[];
 for(let d=0;d<L;d+=2)protectedPaths.push({...road(d),radius:trackHalfWidth(d)+4.75});
 for(let d=pitStart;d<L+pitEnd;d+=2)protectedPaths.push({...pitRoad(d),radius:5.8});
 function blocked(x,z,w,l,yaw){let cos=Math.cos(yaw),sin=Math.sin(yaw);return protectedPaths.some(p=>{let dx=p.x-x,dz=p.z-z;if(Math.abs(dx)+Math.abs(dz)>w+l+24)return false;let ax=Math.max(0,Math.abs(dx*cos-dz*sin)-w/2),az=Math.max(0,Math.abs(dx*sin+dz*cos)-l/2);return ax*ax+az*az<p.radius*p.radius})}
 buildRecoveryAccess({T,scene,put,beam,protectedPaths});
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
 const atlas=new T.TextureLoader().load(venueGroundAtlas,refresh);atlas.colorSpace=T.SRGBColorSpace;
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
 const gates=(d,side)=>recoveryGate(d+3,side)||side<0&&(d<435||d>pitStart-20)||side>0&&d>475&&d<pitEnd+20;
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

 strip(L-15,L+290,5.1,9.7,.065,slab,pitRoad);
 const pitComplex=makePitComplex({scene,cam,put,beam,material,local,surface,suiteLamp,people});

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
 const yacht=makeYachts(district,blocked);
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
 for(let side of [-1,1]){let vertices=[],uv=[],ix=[];for(let d=0;d<L;d+=6){if(gates(d,side))continue;let off=barrierOffset(d,side);
 for(let d1 of [d,d+6]){let p=road(d1,barrierOffset(d1,side));for(let y of [1.28,3.13]){vertices.push(p.x,y+p.y,p.z);uv.push(d1/2,y/2)}}let n=vertices.length/3-4;ix.push(n,n+1,n+2,n+1,n+3,n+2)}surface(vertices,ix,fenceMat,uv)}
 // Track lighting, palms and skyline.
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

 return {mastLights,floodLens,gridLights,harbourSurface,marshalPanels,hotelLights,standSites,district,pitComplex,hillCenter};
}
