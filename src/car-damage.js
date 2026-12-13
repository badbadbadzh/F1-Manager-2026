// Piece IDs come from carAssets and the front flap bands in world.js.
// All cuts use chassis-local metres (+Z forward). Keep each donor unmodified:
// team mates share its buffers, and a replay can cross the impact both ways.
function createCarDamage(T,models){
 const state=models.map(({userData})=>({
  source:userData.levels.map(m=>m.geometry),paint:userData.paint,
  damage:null,axlePaint:null,tether:null
 }));
 const cache=new Map();
 const valid=kind=>kind==='wing'||kind==='endplate'||kind==='axle';
 const vec=(x,y,z)=>new T.Vector3(x,y,z);
 // A signed distance for each edge. The short ripples make the carbon
 // fracture irregular but give both halves exactly the same boundary.
 function split(source,kind,side,extract){
  const hub=kind==='axle',limit=kind==='endplate'?.641:.236;
  const {position:p,piece}=source.attributes,idx=source.index.array;
  const retained=[],chips=[];
  const vertices=[],cuts=[new Map(),new Map()];
  function point(i){
   if(vertices[i])return vertices[i];
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const tear=(kind==='endplate'?.31:1)*(.013*Math.sin(95*z+56*y)+.01*Math.sin(173*y-72*z));
   const a=side*x-(hub?.343:limit+.095*(z-2.25)-.097*(y-.2))-tear;
   const b=side*x-.549+tear*.77;
   return vertices[i]={i,x,y,z,a,b};
  }
  // Positions and normals at the plane are shared across adjacent triangles.
  const extras=[];
  function intersection(u,v,plane){
   const table=cuts[plane==='a'?0:1],key=Math.min(u.i,v.i)*100000+Math.max(u.i,v.i);
   let q=table.get(key);
   if(!q){
    const t=u[plane]/(u[plane]-v[plane]),mix=(a,b)=>a+(b-a)*t;
    q={i:p.count+extras.length,x:mix(u.x,v.x),y:mix(u.y,v.y),z:mix(u.z,v.z),
     a:mix(u.a,v.a),b:mix(u.b,v.b),u:u.i,v:v.i,t};
    table.set(key,q);extras.push(q);
   }
   return q;
  }
  function slice(poly,plane){
   const inside=[],outside=[];
   let a=poly[poly.length-1];
   for(const b of poly){
    if((a[plane]>0)!==(b[plane]>0)){
     const q=intersection(a,b,plane);
     inside.push(q);outside.push(q);
    }
    (b[plane]>0?outside:inside).push(b);a=b;
   }
   return [inside,outside];
  }
  function append(dest,poly){
   for(let k=2;k<poly.length;k++)dest.push(poly[0].i,poly[k-1].i,poly[k].i);
  }
  // Give the open ends a thin, uneven carbon lip instead of leaving a
  // transparent razor edge. Avoid the mobile flaps, which have their own hinge.
  function fray(poly){
   const ends=poly.filter(e=>e.i>=p.count);
   if(ends.length!==2)return;
   const [a,b]=ends;
   const len=Math.hypot(a.y-b.y,a.z-b.z);
   if(len<.002)return;
   const x=(a.x+b.x)*.5+side*(.008+.018*Math.abs(Math.sin(a.y*129+a.z*79)));
   const y=(a.y+b.y)*.5-.009,z=(a.z+b.z)*.5;
   const i=p.count+extras.length;
   extras.push({i,x,y,z,u:a.i,v:b.i,t:.5,carbon:true});
   for(const q of ends)extras.push({...q,i:p.count+extras.length,carbon:true});
   retained.push(i+1,i+2,i);
  }
  // Small stay tabs above the wing belong to the nose and remain attached.
  for(let k=0;k<idx.length;k+=3){
   const a=idx[k],b=idx[k+1],c=idx[k+2],id=piece.getX(a);
   const target=hub?id===4&&p.getZ(a)>=.95:(id===0||id===17||id===18)&&p.getY(a)<=.42;
   if(!target){
    retained.push(a,b,c);continue;
   }
   const [body,removed]=slice([point(a),point(b),point(c)],'a');
   append(retained,body);
   if(removed.length<3)continue;
   if(extract&&(id===0||id===4))fray(body);
   if(hub){
    const [arm,knuckle]=slice(removed,'b');
    append(retained,knuckle);
    if(extract)append(chips,arm);
   }else if(extract)append(chips,removed);
  }
  // Preserve the original normal, piece, rim and normalised colour formats.
  const shell=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(source.attributes)){
   const n=attr.itemSize,values=new attr.array.constructor((p.count+extras.length)*n);
   values.set(attr.array);
   for(const e of extras)for(let j=0;j<n;j++){
    const a=values[e.u*n+j],b=values[e.v*n+j];
    let value=a+(b-a)*e.t;
    if(e.carbon){
     if(name==='position')value=j===0?e.x:j===1?e.y:e.z;
     if(name==='color')value=16;
     if(name==='piece')value=4;
    }
    values[e.i*n+j]=value;
   }
   shell.setAttribute(name,new T.BufferAttribute(values,n,attr.normalized));
  }
  const pieces=extract&&hub?suspensionParts(shell,chips,retained):[chips];
  shell.setIndex(retained);
  const debris=extract?pieces.map(list=>detach(shell,list)):[];
  if(hub)collapse(shell,side);
  return {shell,debris};
 }

 // The inboard and outboard cuts leave four connected carbon members.
 // Separate by shared edges so each fragment can have its own trajectory.
 function suspensionParts(geometry,list,retained){
  const parent=new Map(),groups=new Map(),p=geometry.attributes.position;
  function root(i){
   const up=parent.get(i);
   if(up===undefined||up===i)return i;
   const index=root(up);parent.set(i,index);return index;
  }
  for(let k=0;k<list.length;k+=3){
   const a=root(list[k]);parent.set(root(list[k+1]),a);parent.set(root(list[k+2]),a);
  }
  for(let k=0;k<list.length;k+=3){
   const id=root(list[k]);
   if(!groups.has(id))groups.set(id,{triangles:[],y:0,z:0});
   const group=groups.get(id);
   for(let j=k;j<k+3;j++){
    const v=list[j];group.triangles.push(v);
    group.y=Math.max(group.y,p.getY(v));group.z=Math.max(group.z,p.getZ(v));
   }
  }
  // Short mounting tabs remain captive on the hub. Order the four arms
  // upper leading / trailing, lower leading / trailing on both sides.
  const arms=[...groups.values()].sort((a,b)=>b.triangles.length-a.triangles.length);
  for(const tab of arms.splice(4))retained.push(...tab.triangles);
  arms.sort((a,b)=>Number(b.y>.38)-Number(a.y>.38)||b.z-a.z);
  return arms.map(({triangles})=>triangles);
 }

 // Reindex only the removed triangles. Recentring preserves a stable rotation
 // pivot for the airborne piece while origin retains its location at impact.
 function detach(source,list){
  const geometry=new T.BufferGeometry(),lookup=new Map(),ids=[];
  for(const i of list)if(!lookup.has(i)){lookup.set(i,ids.length);ids.push(i)}
  for(const [name,attr] of Object.entries(source.attributes)){
   const n=attr.itemSize,values=new attr.array.constructor(ids.length*n);
   for(let i=0;i<ids.length;i++)for(let j=0;j<n;j++)values[i*n+j]=attr.array[ids[i]*n+j];
   geometry.setAttribute(name,new T.BufferAttribute(values,n,attr.normalized));
  }
  geometry.setIndex(list.map(i=>lookup.get(i)));
  geometry.computeBoundingBox();
  const origin=geometry.boundingBox.getCenter(vec()),halfSize=geometry.boundingBox.getSize(vec()).multiplyScalar(.5);
  geometry.translate(-origin.x,-origin.y,-origin.z);
  return {geometry,origin,halfSize,material:null};
 }
 // Fold the wheel onto its side, still captive on the outboard upright.
 // Rest the lowest point of this LOD's tyre on the same road plane as before.
 function collapse(geometry,side){
  const {position,normal,piece}=geometry.attributes;
  const before=new T.BufferAttribute(new Float32Array(position.count*3),3);
  const basis=new T.BufferAttribute(new Float32Array(position.count*3),3);
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(0,side*.37,-side*1.28,'YXZ'));
  const pivot=vec(side*.77,.36,1.453),offset=vec(side*.901,0,1.324),q=vec();
  const wheel=side>0?2:3;
  let lowest=Infinity;
  for(let i=0;i<position.count;i++){
   const id=piece.getX(i);
   if(id!==wheel&&!(id===4&&position.getX(i)*side>.47&&position.getZ(i)>.95))continue;
   before.copyAt(i,position,i);basis.copyAt(i,normal,i);
   q.fromBufferAttribute(position,i).sub(pivot).applyQuaternion(rotation).add(offset);
   position.setXYZ(i,q.x,q.y,q.z);
   if(id===wheel)lowest=Math.min(lowest,q.y);
   q.fromBufferAttribute(normal,i).applyQuaternion(rotation);
   normal.setXYZ(i,q.x,q.y,q.z);
  }
  for(let i=0;i<position.count;i++)if(before.getZ(i)>0)position.setY(i,position.getY(i)-lowest);
  geometry.setAttribute('hubRest',before);geometry.setAttribute('hubBasis',basis);
 }
 // The upright is retained by two loose, braided restraints after the
 // structural arms snap. One continuous curve loops inside the displaced rim.
 function wheelTether(){
  const path=new T.CatmullRomCurve3([
   vec(.22,.464,1.09),vec(.39,.39,1.145),vec(.56,.304,1.209),
   vec(.78,.356,1.291),vec(.911,.359,1.335),vec(.794,.371,1.45),
   vec(.61,.289,1.539),vec(.4,.277,1.56),vec(.217,.339,1.553)
  ]);
  const mesh=new T.Mesh(new T.TubeGeometry(path,32,.012,6),
   new T.MeshStandardMaterial({color:0x292a2c,roughness:.63}));
  mesh.name='Front wheel restraints';
  return mesh;
 }
 function brokenMaterial(paint){
  const mat=paint.clone();
  mat.onBeforeCompile=shader=>{
   paint.onBeforeCompile(shader);
   // Keep the tyre lettering in its original local coordinates. Skip steering
   // and spin on this upright only, leaving the other three wheels animated.
   shader.vertexShader='attribute vec3 hubRest,hubBasis;\n'+shader.vertexShader
    .replace('#include <defaultnormal_vertex>',`if(hubRest.z>0.)objectNormal=normal;
     #include <defaultnormal_vertex>`)
    .replace('#include <project_vertex>',`if(hubRest.z>0.){transformed=position;shellPos=hubRest;shellNormal=hubBasis;}
     #include <project_vertex>`);
  };
  return mat;
 }
 function fragmentMaterial(paint,origin){
  const mat=paint.clone();
  mat.onBeforeCompile=shader=>{
   paint.onBeforeCompile(shader);
   shader.uniforms.frontFlap={value:0};
   shader.uniforms.fragmentOrigin={value:origin};
   shader.vertexShader='uniform vec3 fragmentOrigin;\n'+shader.vertexShader
    .replace('shellPos=position;','shellPos=position+fragmentOrigin;');
  };
  return mat;
 }
 function lookup(i,kind,side){
  const key=(i>>1)+'/'+kind+'/'+side;
  let entry=cache.get(key);
  if(!entry){
   const levels=state[i].source.map((source,lod)=>split(source,kind,side,lod===0));
   entry={levels:levels.map(m=>m.shell),debris:levels[0].debris};
   cache.set(key,entry);
  }
  return entry;
 }
 function apply(i,kind,side){
  const car=state[i],hub=kind==='axle';
  if(hub&&car.axlePaint)car.axlePaint.envMap=car.paint.envMap;
  const damage=valid(kind)?lookup(i,kind,side<0?-1:1):null;
  if(damage===car.damage)return;
  car.damage=damage;
  if(hub&&!car.axlePaint){
   car.axlePaint=brokenMaterial(car.paint);
   car.tether=wheelTether();models[i].add(car.tether);
  }
  if(car.tether){
   car.tether.visible=hub;
   car.tether.scale.x=side<0?-1:1;
  }
  const levels=damage?damage.levels:car.source;
  models[i].userData.levels.forEach((mesh,lod)=>{
   mesh.geometry=levels[lod];
   mesh.material=hub?car.axlePaint:car.paint;
  });
 }
 function fragment(i,kind,side,k=0){
  if(!valid(kind))return null;
  const part=lookup(i,kind,side<0?-1:1).debris[k];
  if(!part)return null;
  if(!part.material)part.material=fragmentMaterial(state[i].paint,part.origin);
  const mesh=new T.Mesh(part.geometry,part.material);
  mesh.name='Detached '+kind;
  mesh.userData.origin=part.origin.clone();
  mesh.userData.halfSize=part.halfSize.clone();
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
 }
 return {apply,fragment};
}
