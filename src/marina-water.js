// Project the lit skyline, shells and moorings onto the harbour. The texture
// remains world-anchored between updates, so it is safe to refresh below FPS.
function harbourMirror({T,scene,water,renderer,soft}){
 const target=new T.WebGLRenderTarget(soft?352:640,soft?198:360,{depthBuffer:true});
 const camera=new T.PerspectiveCamera(),projection=new T.Matrix4();
 const direction=new T.Vector3(),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4();
 const level=water.position.y,mirrorReady={value:0},normal=new T.Vector3(0,1,0);
 const skyBox=isMonaco?new T.Box3(new T.Vector3(145,level,-220),new T.Vector3(865,level,545)):new T.Box3(new T.Vector3(-597,level,81),new T.Vector3(-69,level,471));
 const view=new T.Frustum(),matrix=new T.Matrix4();
 const mat=new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{waterTime:{value:0},daylight:{value:1},reflectedScene:{value:target.texture},mirrorReady,waterMatrix:{value:projection}},
  vertexShader:`
   uniform mat4 waterMatrix;
   varying vec4 projected;
   varying vec3 pos;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    pos=p.xyz;projected=waterMatrix*p;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   varying vec4 projected;
   varying vec3 pos;
   uniform sampler2D reflectedScene;
   uniform float waterTime,daylight,mirrorReady;
   float wave(vec2 q,vec2 k,float time,float phase){
    float r=dot(q,k);
    return sin(r+time+phase)*(1.-smoothstep(.35,2.85,fwidth(r)));
   }
   void main(){
    vec2 q=pos.xz;
    float t=waterTime;
    float longChop=wave(q,vec2(.091,.14),t*.24,0.)+.56*wave(q,vec2(-.12,.086),-t*.27,0.);
    float a=wave(q,vec2(.46,1.25),t*1.6,longChop*1.7)+.46*wave(q,vec2(-2.3,1.4),t*2.6,longChop);
    float b=wave(q,vec2(-1.38,3.9),-t*2.15,a)+.51*wave(q,vec2(5.71,8.5),t*3.8,longChop);
    float c=wave(q,vec2(7.7,17.2),t*5.1,b);
    vec2 wind=vec2(a*.51+longChop*.38+c*.13,b*.68+a*.47+longChop*.32+c*.18);
    vec3 n=normalize(vec3(wind.x*.063,1.,wind.y*.062));
    vec3 eye=normalize(cameraPosition-pos);
    float fresnel=pow(1.-clamp(dot(eye,n),0.,1.),3.);
    vec3 deep=mix(vec3(.004,.020,.036),vec3(.014,.108,.119),daylight);
    vec3 horizon=mix(vec3(.023,.036,.073),vec3(.34,.35,.44),daylight);
    vec3 col=mix(deep,horizon,fresnel*.75);
    if(mirrorReady>.5 && projected.w>0.){
     vec2 coord=.5+.5*projected.xy/projected.w+wind*vec2(.004,.015);
     vec2 edge=min(coord,1.-coord);
     float fade=smoothstep(0.,.045,min(edge.x,edge.y));
     vec3 reflected=texture2D(reflectedScene,coord).rgb;
     col=mix(col,reflected*vec3(.82,.95,1.),(.40+.39*fresnel)*fade);
     col+=max(reflected-vec3(.33),vec3(0.))*fade*(.36+.38*fresnel);
    }
    float sun=pow(max(0.,dot(reflect(-normalize(vec3(-.76,.26,-.64)),n),eye)),160.);
    col*=1.+.045*a+.055*b+.021*longChop;
    col+=sun*vec3(.95,.51,.27)*daylight;
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 });
 water.material.dispose();water.material=mat;
 let last=-1,refreshAt=0;
 function update(cam){
  const now=performance.now();
  if(isMonaco&&cam.position.y<13&&camMode!=='Harbour'||!cam.isPerspectiveCamera||cam.position.y<2.1||skyBox.distanceToPoint(cam.position)>480||
     !view.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)).intersectsBox(skyBox)){
   mirrorReady.value=0;return;
  }
  if(mirrorReady.value && last===camMode && now<refreshAt)return;
  last=camMode;refreshAt=now+(soft?450:isMonaco?260:115);
  camera.position.copy(cam.position);camera.position.y=2*level-camera.position.y;
  cam.getWorldDirection(direction);direction.y*=-1;
  camera.up.set(0,1,0).applyQuaternion(cam.quaternion);camera.up.y*=-1;
  camera.lookAt(direction.add(camera.position));camera.updateMatrixWorld();
  camera.near=cam.near;camera.far=cam.far;camera.aspect=cam.aspect;
  camera.fov=Math.min(cam.fov*1.12,114);camera.updateProjectionMatrix();
  // Move the near plane to the surface so the terrain does not obscure
  // the reflected buildings. Use the same projection for water UVs.
  plane.set(normal,-level).applyMatrix4(camera.matrixWorldInverse);
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const p=camera.projectionMatrix.elements;
  q.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
  clip.multiplyScalar(2/clip.dot(q));p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1-.0001;p[14]=clip.w;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const previous=renderer.getRenderTarget(),refresh=renderer.shadowMap.needsUpdate;
  const hidden=scene.children.filter(obj=>obj.visible&&(obj.isSprite||obj===water||obj.isPoints||obj.isLineSegments));
  try{
   hidden.forEach(obj=>obj.visible=false);
   renderer.shadowMap.needsUpdate=false;
   renderer.setRenderTarget(target);renderer.render(scene,camera);mirrorReady.value=1;
  }finally{
   renderer.setRenderTarget(previous);renderer.shadowMap.needsUpdate=refresh;
   hidden.forEach(obj=>obj.visible=true);
  }
 }
 return {uniforms:mat.uniforms,update};
}
