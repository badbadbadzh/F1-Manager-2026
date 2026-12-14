// A single stream of rear lamp quads across the field. The central LED panel
// sits on the impact structure, with one narrow strip on each rear wing tip.
function rearSignals(T,scene){
 const count=22*3*6,pos=new Float32Array(count*3),coords=new Float32Array(count*2);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('uv',new T.BufferAttribute(coords,2));
 const corners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
 for(let i=0;i<count;i++)coords.set(corners[i%6],i*2);
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 vST;
   void main(){vST=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vST;
   void main(){
    vec2 uv=vST*3.7;
    vec2 cell=fract(uv*vec2(2.,3.))-.5;
    float dotMask=1.-smoothstep(.08,.43,length(cell));
    float aa=clamp(length(fwidth(uv))*.85,0.,1.);
    float panel=1.-smoothstep(.9,1.+aa*.65,max(abs(uv.x),abs(uv.y)));
    float bloom=exp(-.42*dot(uv,uv));
    gl_FragColor=vec4(vec3(1.,.008,.0005)*bloom*.55+panel*mix(vec3(1.,.036,.02),vec3(1.,.66,.33),mix(dotMask,.55,aa)),1.);
    #include <colorspace_fragment>
   }`
 });
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=3;scene.add(mesh);
 const point=new T.Vector3(),toLens=new T.Vector3();
 return function updateSignals(camera,models){
  let n=0;
  for(const c of s.cars){
   const model=models[c.i];
   if(!model.visible||c.road==='garage'||model.position.distanceToSquared(camera.position)>150*150)continue;
   const delta=toLens.subVectors(camera.position,model.position);
   if(delta.x*Math.sin(model.rotation.y)+delta.z*Math.cos(model.rotation.y)>-2.4)continue;
   const reduced=s.rainLock||c.road==='pit'||s.flag==='Safety car'||s.flag==='Red'||c.t>=3||c.out;
   const harvest=c.brake>.18||(c.i===s.id&&s.ersMode==='Harvest')||c.throttle<.14;
   const phase=(s.elapsed+c.i*.071)%1.08;
   const lit=reduced?phase%.54<.32:harvest?phase<.16||phase>.26&&phase<.42||phase>.52&&phase<.68:
    c.v>150&&(c.i!==s.id||s.ersMode==='Neutral')&&phase<.15;
   if(!lit)continue;
   for(const sign of [0,-1,1])for(const [u,v] of corners){
    point.set(sign*.566+u*(sign?.056:.186),(sign?.798:.311)+v*(sign?.362:.309),-2.709);
    point.applyQuaternion(model.quaternion).add(model.position);point.toArray(pos,n);n+=3;
   }
  }
  mesh.visible=!!n;geo.setDrawRange(0,n/3);geo.attributes.position.needsUpdate=true;
 };
}
