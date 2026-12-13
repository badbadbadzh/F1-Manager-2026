// One repeatable tile drives cloud detail, patchy wet asphalt and the spray mask.
// Multiple octaves give the larger cloud banks small, irregular edges.
function weatherTexture(T){
 const size=256,data=new Uint8Array(size*size*4);
 for(let octave=0;octave<6;octave++){
  const cells=4<<octave;
  const noise=Float32Array.from({length:cells*cells},(_,i)=>weatherRandom(9814+octave,i));
  const weight=109*Math.pow(.61,octave);
  for(let y=0;y<size;y++){
   const gy=y*cells/size,j=Math.floor(gy),fy=tunnelSmooth(j,j+1,gy);
   const row0=j*cells,row1=((j+1)%cells)*cells;
   for(let x=0;x<size;x++){
    const gx=x*cells/size,i=Math.floor(gx),k=(i+1)%cells,fx=tunnelSmooth(i,i+1,gx);
    const n=mix(mix(noise[row0+i],noise[row0+k],fx),mix(noise[row1+i],noise[row1+k],fx),fy);
    const offset=(y*size+x)*4;
    data[offset]=Math.min(255,data[offset]+weight*n);
    data[offset+1]=Math.min(255,data[offset+1]+weight*(1-n));
    data[offset+2]=255;data[offset+3]=255;
   }
  }
 }
 const texture=new T.DataTexture(data,size,size,T.RGBAFormat);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.generateMipmaps=true;
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
 texture.needsUpdate=true;
 return texture;
}

function makeWeatherFX({T,scene,sky,mapCam,asphalt,pitSurface,mineral,elevation}){
 const texture=weatherTexture(T);
 const windUV=new T.Vector2(),time={value:0};
 const clouds=sky.material;
 Object.assign(clouds.uniforms,{vapour:{value:texture},windUV:{value:windUV}});
 clouds.fragmentShader='uniform sampler2D vapour; uniform vec2 windUV;\n'+clouds.fragmentShader
  .replace('gl_FragColor=vec4(c,1.);',`
    vec2 projected=n.xz/(.13+max(n.y,0.))*.105;
    float vapourA=texture2D(vapour,projected-windUV).r;
    float vapourB=texture2D(vapour,projected*2.68-windUV*1.82).r;
    float field=.68*vapourA+.32*vapourB;
    float amount=smoothstep(.83-cloudiness*.70,.99-cloudiness*.70,field);
    float shadow=clamp(.23+field*.52-cloudiness*.19,0.,1.);
    vec3 shade=mix(vec3(.39,.48,.61),vec3(.94,.95,.97),shadow);
    shade=mix(shade,vec3(.98,.64,.46),dusk*.42*(1.-cloudiness));
    shade=mix(shade,vec3(.018,.027,.053),night);
    float horizonFade=smoothstep(-.025,.14,n.y);
    c=mix(c,shade*(1.18-cloudiness*.66)*(.54+field*.82),amount*horizonFade);
    gl_FragColor=vec4(c,1.);`);

 // Encoded lap coordinate: RG = line and off-line water, B = dry corridor position,
 // A = local rain. A 1-D strip keeps all stations in one lookup, including T16–T1.
 const resolution=1024;
 const pixels=new Uint8Array(resolution*4);
 const lapWater=new T.DataTexture(pixels,resolution,1,T.RGBAFormat);
 lapWater.wrapS=T.RepeatWrapping;
 lapWater.magFilter=lapWater.minFilter=T.LinearFilter;
 for(let i=0;i<resolution;i++){
  const d=L*(i+.5)/resolution;
  pixels[4*i+2]=Math.round(255*(.5+raceLane(d,0)*7.05/(16*trackHalfWidth(d))));
 }
 lapWater.needsUpdate=true;
 // Blend around each portal to avoid a hard seam in the asphalt.
 const [inlet,outlet]=isMonaco?monacoRoute.tunnel:[389,455];
 const shelter=isMonaco?
  `(1.-pitPaving)*smoothstep(${inlet-4}.,${inlet}.,paving.w)*(1.-smoothstep(${outlet}.,${outlet+4}.,paving.w))`:
  'pitPaving*smoothstep(377.,391.,pitDistance)*(1.-smoothstep(452.,465.,pitDistance))';
 for(const mat of [asphalt,pitSurface]){
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{
    pitPaving:{value:mat===pitSurface?1:0},aggregate:{value:mineral},
    wetStrip:{value:lapWater},wetPatches:{value:texture},rainTime:time
   });
   shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nvarying vec4 paving;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\npaving=vec4((modelMatrix*vec4(position,1.)).xz,uv*12.);');
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>',`#include <common>
     uniform sampler2D aggregate,wetStrip,wetPatches;
     uniform float pitPaving,rainTime;
     varying vec4 paving;`)
    .replace('#include <map_fragment>',`#include <map_fragment>
     float aggregateTone=texture2D(aggregate,paving.xy*.73).r-.435;
     float coarse=texture2D(aggregate,paving.xy*.091).r-.435;
     diffuseColor.rgb*=1.+aggregateTone*.91+coarse*.25;
     float pitDistance=paving.w-${L}.;
     float shelter=${shelter};
     diffuseColor.rgb*=1.-.26*shelter;
     vec4 wet=texture2D(wetStrip,vec2(paving.w/${L}.,.5));
     // The path recorded in the 1-D weather texture is also the rubbered line.
     // Line, wheel grooves, aggregate and paving joints have independent scales.
     float offsetFromLine=abs(paving.z-(wet.b-.5)*16.);
     float rubberBand=1.-smoothstep(.65,2.35,offsetFromLine);
     float tyrePair=1.-smoothstep(.12,.52,abs(offsetFromLine-.80));
     float fineDust=texture2D(wetPatches,vec2(paving.z*.57,paving.w*.032)).r;
     float seam=abs(fract((paving.z+.21)*.29)-.5);
     float footprint=fwidth(paving.z);
     float join=(1.-smoothstep(.002,.005+footprint*.4,seam))*(1.-smoothstep(.022,.19,footprint));
     float gutter=smoothstep(4.9,6.96,abs(paving.z));
     float deposit=clamp(.105*rubberBand+.095*tyrePair+(fineDust-.45)*.19-.087*gutter, -.14,.3);
     diffuseColor.rgb*=1.-.23*join-(1.-pitPaving)*deposit;
     float wetFilm=0.;
     float pools=0.;
     if(wet.g>.001){
      float patchNoise=texture2D(wetPatches,paving.xy*.04).r;
      float lateral=abs(paving.z-(wet.b-.5)*16.);
      float corridor=smoothstep(.99,3.13,lateral+patchNoise*.55-.25);
      float amount=mix(wet.r,wet.g,max(corridor,pitPaving))*(1.-shelter);
      float wake=exp(-pow(abs(lateral-.78)*4.5,2.))*(1.-pitPaving);
      wetFilm=clamp(amount*(.98+patchNoise*.5-.21*wake),0.,1.);
      pools=smoothstep(.68,.90,wetFilm*.73+patchNoise*.51+coarse*.5)*wetFilm;
      diffuseColor.rgb*=mix(1.,.44,wetFilm);
      diffuseColor.rgb*=mix(1.,.57,pools);
     }`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor-=.09*rubberBand*(1.-pitPaving);
     roughnessFactor=mix(roughnessFactor,.31,wetFilm);
     roughnessFactor=mix(roughnessFactor,.105,pools);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
     if(pools>.01 && wet.a>.01){
      vec2 ripple=texture2D(aggregate,paving.xy*.121+vec2(.021,-.06)*rainTime).rg-.44;
      normal=normalize(normal+vec3(ripple,0.)*wet.a*pools*.092);
     }`);
  };
 }
 // A raindrop streak is a short exposure of a falling particle, carried by wind.
 const count=1250,lines=new Float32Array(count*6),geometry=new T.BufferGeometry();
 const origin=Array.from({length:count},(_,i)=>[weatherRandom(20,i),weatherRandom(48,i),weatherRandom(95,i)]);
 geometry.setAttribute('position',new T.BufferAttribute(lines,3).setUsage(T.DynamicDrawUsage));
 const drops=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xcee0ef,transparent:true,opacity:.29,depthWrite:false}));
 drops.frustumCulled=false;scene.add(drops);
 const windOffset=new T.Vector2();
 let lastWeather,lastTime=0;
 const visor=makeVisorRain(T,scene);
 const spray=makeTyreSpray(T,scene,texture,elevation);
 return function rainFrame(w,camera){
  if(w!==lastWeather){
   if(w.hasWater||lastWeather?.hasWater||w.rain>.01||lastWeather?.rain>.01){
    for(let i=0;i<resolution;i++){
     const d=(i+.5)*L/resolution;
     pixels[4*i]=Math.round(255*filmWetness(weatherAtDistance(w.line,d)));
     pixels[4*i+1]=Math.round(255*filmWetness(weatherAtDistance(w.edge,d)));
     pixels[4*i+3]=Math.round(255*clamp(weatherAtDistance(w.rainfall,d)/10,0,1));
    }
    lapWater.needsUpdate=true;
   }
   lastWeather=w;
  }
  const dt=clamp(s.elapsed-lastTime,0,2);
  lastTime=s.elapsed;time.value=s.elapsed;
  const wx=w.vector.x/3.6,wz=w.vector.z/3.6;
  windOffset.x+=dt*wx;windOffset.y+=dt*wz;
  windUV.copy(windOffset).multiplyScalar(1/6500);
  spray(camera,w,camera===mapCam);
  const viewed=s.cars[focus],d=mod(viewed.d,L);
  const attached=['Broadcast','Chase','Cockpit','Airbox onboard','Rear wing','Helmet','Helmet detail','Livery view','Cooling inlets'].includes(camMode);
  const sheltered=camMode==='Garage'||camMode==='Tunnel'||(attached&&camera.position.y<displayPose(viewed).y+7&&
   shelteredSection(viewed.road,d));
  const rain=w.showers.length?weatherRainAt({...w,rain:0},camera.position.x,camera.position.z):w.rain;
  visor(sheltered?0:rain,viewed,camera);
  drops.visible=rain>.08&&camera!==mapCam&&!sheltered;
  if(!drops.visible)return;
  const intensity=clamp(rain/10,.03,1);
  const active=Math.round(count*intensity**.70);
  drops.material.opacity=.15+.19*intensity;
  drops.position.copy(camera.position);
  geometry.setDrawRange(0,active*2);
  const onboard=['Helmet','Cockpit','Chase','Airbox onboard','Rear wing'].includes(camMode);
  const v=onboard?viewed.v/3.6:0;
  const vx=wx-Math.sin(viewed.bodyYaw||0)*v,vz=wz-Math.cos(viewed.bodyYaw||0)*v;
  for(let i=0;i<active;i++){
   const [a,b,c]=origin[i],j=i*6,span=21+11*b;
   const exposure=(.017+.012*a)/(1+v*.036);
   const x=mod((a-.5)*span+windOffset.x-camera.position.x,span)-span/2;
   const z=mod((c-.5)*span+windOffset.y-camera.position.z,span)-span/2;
   const fall=7.8+3.9*b;
   const y=mod(b*14-s.elapsed*fall-camera.position.y,14)-5;
   lines[j]=x;lines[j+1]=y;lines[j+2]=z;
   lines[j+3]=x-vx*exposure;lines[j+4]=y+fall*exposure;lines[j+5]=z-vz*exposure;
  }
  geometry.attributes.position.needsUpdate=true;
 };
}

function makeTyreSpray(T,scene,noise,elevation){
 const capacity=22*24;
 const positions=new Float32Array(capacity*3),sprayInfo=new Float32Array(capacity*3);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('sprayInfo',new T.BufferAttribute(sprayInfo,3).setUsage(T.DynamicDrawUsage));
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{mist:{value:noise},projectionScale:{value:550},night:{value:0}},
  vertexShader:`
   attribute vec3 sprayInfo;
   varying vec2 plume;
   uniform float projectionScale;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*eye;
    plume=sprayInfo.yz;
    gl_PointSize=clamp(sprayInfo.x*projectionScale/max(1.,-eye.z),1.,320.);
   }`,
  fragmentShader:`
   varying vec2 plume;
   uniform sampler2D mist;
   uniform float night;
   void main(){
    vec2 local=gl_PointCoord-.5;
    float n=texture2D(mist,gl_PointCoord*.41+plume.y).r;
    float fade=(1.-smoothstep(.05,.5,length(local)))*n;
    gl_FragColor=vec4(mix(vec3(.57,.64,.69),vec3(.17,.21,.27),night),fade*plume.x);
    #include <colorspace_fragment>
   }`
 });
 const points=new T.Points(geo,material);points.frustumCulled=false;
 scene.add(points);
 return function updateSpray(camera,w,map){
  points.visible=!map&&w.hasWater;
  if(!points.visible)return;
  let count=0;
  material.uniforms.projectionScale.value=canvas.height*.5*camera.projectionMatrix.elements[5];
  material.uniforms.night.value=tunnelSmooth(circuit.sunset-.03,circuit.sunset+.75,sessionHour());
  for(const car of s.cars){
   if(car.excluded||car.out||car.finish||car.road!=='track'||car.v<40)continue;
   const film=localWetness(car);
   if(film<.055)continue;
   const p=displayPose(car);
   const distance=(p.x-camera.position.x)**2+(p.z-camera.position.z)**2;
   if(distance>420**2)continue;
   const speed=tunnelSmooth(40,245,car.v),sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
   const base=p.y+elevation(p.x,p.z);
   const total=distance<120**2?24:10;
   for(let j=0;j<total;j++){
    const phase=mod(s.elapsed*(1.8+.7*speed)+(j>>1)*2/total+car.i*.13,1);
    const aft=2+phase*(5+21*speed),side=(j%2?1:-1)*(.74+phase*1.45);
    const offset=count++*3;
    positions[offset]=p.x-sin*aft+cos*side+w.vector.x*.043*phase;
    positions[offset+1]=base+.26+phase*(.5+1.2*speed);
    positions[offset+2]=p.z-cos*aft-sin*side+w.vector.z*.043*phase;
    sprayInfo[offset]=.7+phase*(3+4.5*speed);
    sprayInfo[offset+1]=film*(1-phase)**.8*(.09+.53*speed);
    sprayInfo[offset+2]=car.i*.33+j*.075+phase*.15;
   }
  }
  geo.setDrawRange(0,count);
  if(count){
   geo.attributes.position.needsUpdate=true;
   geo.attributes.sprayInfo.needsUpdate=true;
  }
 };
}

// Droplets stick to the visor first, then wick out toward its edges in the slipstream.
// Render in camera coordinates so they stay on the glass when the driver turns.
function makeVisorRain(T,scene){
 const uniforms={elapsed:{value:0},amount:{value:0},speed:{value:0},aspect:{value:1}};
 const material=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,transparent:true,uniforms,
  vertexShader:`
   varying vec2 screenUV;
   void main(){screenUV=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
   varying vec2 screenUV;
   uniform float elapsed,amount,speed,aspect;
   float hash(vec2 p){return fract(sin(dot(p,vec2(117.17,49.38)))*3851.62);}
   vec4 beads(vec2 uv,float count){
    vec2 grid=uv*count;
    vec2 id=floor(grid);
    float a=hash(id);
    float phase=elapsed*(.24+.58*a)+hash(id+7.);
    float life=fract(phase);
    vec2 sequence=id+floor(phase)*vec2(3.,9.);
    if(hash(sequence+21.)>amount*.68)return vec4(0.);
    vec2 offset=(vec2(hash(sequence),hash(sequence+3.))-.5)*.59;
    vec2 slip=vec2(.21*sign(uv.x)*speed,.10*speed-.06)*life*life;
    vec2 d=fract(grid)-.5-offset-slip;
    float radius=.017+.052*pow(hash(sequence+11.),2.);
    d.xy/=radius;
    d.y*=.91;
    d.x*=1.-speed*.32*life;
    float r=length(d);
    float fade=smoothstep(.0,.18,life)*(1.-smoothstep(.66,1.,life));
    float rim=smoothstep(.42,.98,r)*(1.-smoothstep(.92,1.22,r));
    float glint=1.-smoothstep(.02,.39,length(d-vec2(-.28,.48)));
    float shine=clamp(.36-.37*d.y+glint,0.,1.);
    float opacity=(.23*rim+.49*glint+.075*(1.-smoothstep(.5,1.,r)))*fade;
    return vec4(vec3(shine)*vec3(.92,.98,1.),opacity);
   }
   void main(){
    vec2 p=(screenUV-.5)*vec2(aspect,1.);
    vec4 large=beads(p,10.);
    vec4 small=beads(p+.19,19.);
    vec4 droplet=large.a>small.a?large:small;
    droplet.a*=smoothstep(.04,.36,length(p))*(1.-smoothstep(.35,.50,abs(p.y)));
    gl_FragColor=droplet;
   }`
 });
 const visor=new T.Mesh(new T.PlaneGeometry(2,2),material);
 visor.renderOrder=990;visor.frustumCulled=false;scene.add(visor);
 return function updateVisor(rain,driver,camera){
  visor.visible=camMode==='Helmet'&&rain>.1&&!stage.classList.contains('preSession')&&!stage.classList.contains('replaying');
  if(!visor.visible)return;
  uniforms.aspect.value=camera.aspect;
  uniforms.speed.value=clamp(driver.v/260,0,1);
  uniforms.elapsed.value=s.elapsed;
  uniforms.amount.value=clamp(Math.sqrt(rain*.1),.06,1);
 };
}
