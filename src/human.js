// Derived geometry and pose attribution are included in the in-game credits.
function makeHumanLibrary(T){
 const raw=s=>Uint8Array.from(atob(s),ch=>ch.charCodeAt(0)).buffer,unpack=s=>Float32Array.from(new Int16Array(raw(s)),v=>v*.0005);
 function model(position,regions,indices){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(unpack(position),3));g.setIndex(new T.BufferAttribute(new Uint16Array(raw(indices)),1));
  g.setAttribute('region',new T.BufferAttribute(new Uint8Array(raw(regions)),1));g.computeVertexNormals();g.computeBoundingSphere();return g
 }
 const crowd={};for(const name of ['stand','sit']){const a=peopleArt[name];crowd[name]=model(a.p,a.r,a.i)}
 function fabric(instances=false,teamMark=null){
  const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.88});
  mat.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float region;varying float garment;').replace('#include <begin_vertex>','#include <begin_vertex>\ngarment=region;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float garment;').replace('#include <color_fragment>',`#include <color_fragment>
     vec3 shirt=diffuseColor.rgb;diffuseColor.rgb=mix(shirt,vec3(.025,.032,.041),smoothstep(.45,.95,garment));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.32,.205),smoothstep(1.35,1.85,garment)*(1.-smoothstep(2.26,2.76,garment)));
     diffuseColor.rgb=mix(diffuseColor.rgb,shirt*.19+vec3(.021,.026,.032),smoothstep(2.5,3.,garment));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.057,.037,.026),smoothstep(3.5,4.,garment));`);
    if(teamMark){shader.uniforms.uniformMark={value:teamMark};shader.vertexShader=shader.vertexShader.replace('attribute float region;','attribute vec3 bindPoint;varying vec3 tailoring;attribute float region;').replace('garment=region;','garment=region;tailoring=bindPoint;');
    shader.fragmentShader=shader.fragmentShader.replace('varying float garment;', 'varying float garment;varying vec3 tailoring;uniform sampler2D uniformMark;')
     .replace('vec3 shirt=diffuseColor.rgb;',`vec3 shirt=diffuseColor.rgb;
      float y=tailoring.y,x=abs(tailoring.x);
      float sidePanel=smoothstep(.095,.145,x)*(1.-smoothstep(.95,1.16,y));
      shirt=mix(shirt,vec3(.035,.046,.055),sidePanel*.76);
      float shoulder=smoothstep(1.20,1.26,y)*smoothstep(.070,.13,x);shirt=mix(shirt,vec3(.72,.75,.78),shoulder*.68);
      float belt=1.-smoothstep(.011,.019,abs(y-.87));shirt=mix(shirt,vec3(.033,.038,.044),belt);
      float zip=(1.-smoothstep(.002,.005,x))*step(.87,y)*step(0.,tailoring.z);shirt=mix(shirt,vec3(.39),zip*.75);
      if(y>1.07&&y<1.215&&x<.131){vec2 uv=vec2(.5+tailoring.x*(tailoring.z<0.?-3.78:3.78),(y-1.07)/.145);vec4 badge=texture2D(uniformMark,uv);shirt=mix(shirt,badge.rgb,badge.a);}
      diffuseColor.rgb=shirt;`);
   }
  };mat.customProgramCacheKey=()=>teamMark?'crew-uniform-2':'spectators-2';return mat
 }
 const forms={};
 for(const [base,to] of [['kneel','reach'],['carry','reach']]){
  const g=model(peopleArt.poses[base],peopleArt.regions,peopleArt.crewIndex);
  const target=model(peopleArt.poses[to],peopleArt.regions,peopleArt.crewIndex);
  g.setAttribute('bindPoint',new T.BufferAttribute(unpack(peopleArt.bind),3));g.morphAttributes.position=[target.attributes.position];g.morphAttributes.normal=[target.attributes.normal];// Two stride extrema share the worker's bind vertices and clothing.
  for(const sign of [-1,1]){
   const walk=model(peopleArt.poses.carry,peopleArt.regions,peopleArt.crewIndex);
   const p=walk.attributes.position,bind=g.attributes.bindPoint;
   for(let i=0;i<p.count;i++){
    const leg=Math.sign(bind.getX(i))*sign;
    const weight=Math.max(0,1-bind.getY(i)/.86);
    p.setZ(i,p.getZ(i)+leg*.33*weight);
    p.setY(i,p.getY(i)+weight*(leg<0?.12:.005));
   }
   walk.computeVertexNormals();
   g.morphAttributes.position.push(p);g.morphAttributes.normal.push(walk.attributes.normal)
  }
  forms[base]=g
 }
 return {crowd,forms,fabric,technician:model(peopleArt.poses.stand,peopleArt.regions,peopleArt.index)}
}

