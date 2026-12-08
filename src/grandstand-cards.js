// A card uses the seated/standing pose, bearing and elevation nearest the viewer.
function makeSpectatorCards(T,ready){
 const atlas=new T.TextureLoader().load(spectatorPortraits,ready);atlas.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshLambertMaterial({map:atlas,alphaTest:.36,side:T.DoubleSide});
 mat.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
   attribute float fanStyle; attribute float fanPose;`)
   .replace('#include <project_vertex>',`
    float personScale=length(instanceMatrix[1].xyz);
    vec3 centre=(instanceMatrix*vec4(0.,mix(.69,.87,fanPose),mix(.12,.015,fanPose),1.)).xyz;
    vec3 gaze=normalize(cameraPosition-centre);
    vec3 axisX=normalize(instanceMatrix[0].xyz),axisZ=normalize(instanceMatrix[2].xyz);
    vec3 right=vec3(gaze.z,0.,-gaze.x);
    if(dot(right,right)<.00001)right=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
    right=normalize(right);
    vec3 up=normalize(cross(gaze,right));
    vec4 mvPosition=viewMatrix*vec4(centre+personScale*(right*position.x+up*position.y),1.);
    gl_Position=projectionMatrix*mvPosition;
    float bearing=mod(floor(atan(dot(gaze,axisX),dot(gaze,axisZ))*1.27323954+.5),8.);
    float elevationBand=step(.309,gaze.y)+step(.818,gaze.y);
    vec2 cell=vec2(bearing+mod(fanStyle,4.)*8.,11.-(fanPose*6.+elevationBand*2.+floor(fanStyle/4.)));
    vMapUv=(cell+uv)/vec2(32.,12.);`)
   .replace('#include <defaultnormal_vertex>',`vec3 transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);`);
 };
 return function makeBatch(entries,standing){
  const g=new T.PlaneGeometry(1.38,1.94),styles=[],poses=[];
  for(const [matrix] of entries){const m=matrix.elements;styles.push(Math.abs(Math.round(m[12]*13.61+m[14]*21.77))%8);poses.push(standing?1:0)}
  g.setAttribute('fanStyle',new T.InstancedBufferAttribute(new Float32Array(styles),1));g.setAttribute('fanPose',new T.InstancedBufferAttribute(new Float32Array(poses),1));
  g.boundingSphere=new T.Sphere(new T.Vector3(0,.81,0),1.45);
  const mesh=new T.InstancedMesh(g,mat,entries.length);entries.forEach(([matrix],i)=>mesh.setMatrixAt(i,matrix));
  mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.userData.range=Infinity;return mesh
 }
}
