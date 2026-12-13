// Project the actual low-LOD shell onto an atlas once. The two closest light
// directions blend on the ground as the car turns. All cars share one atlas.
function carShadowLibrary(T,geometry){
 const size=160,cols=3,worldW=5.6,worldL=8.0,atlas=document.createElement('canvas');
 atlas.width=atlas.height=size*cols;
 const ctx=atlas.getContext('2d'),tile=document.createElement('canvas');tile.width=tile.height=size;
 const b=tile.getContext('2d'),p=geometry.attributes.position,ix=geometry.index.array;
 for(let slot=0;slot<9;slot++){
  const a=slot*Math.PI/4,dx=slot===8?0:Math.sin(a)*.94,dz=slot===8?0:Math.cos(a)*.94;
  const pixels=[];
  for(let i=0;i<p.count;i++)pixels.push([(p.getX(i)+dx*p.getY(i))/worldW*size+size/2,(p.getZ(i)+dz*p.getY(i))/worldL*size+size/2]);
  b.clearRect(0,0,size,size);b.fillStyle='white';b.beginPath();
  for(let j=0;j<ix.length;j+=3){
   const [x,y]=pixels[ix[j]],[xx,yy]=pixels[ix[j+1]],[xxx,yyy]=pixels[ix[j+2]];
   if((xx-x)*(yyy-y)-(yy-y)*(xxx-x)<=0)continue;
   b.moveTo(x,y);b.lineTo(xx,yy);b.lineTo(xxx,yyy);b.closePath()
  }b.fill();ctx.filter=slot===8?'blur(3px)':'blur(1.6px)';ctx.drawImage(tile,(slot%3)*size,Math.floor(slot/3)*size)
 }
 const tex=new T.CanvasTexture(atlas),plane=new T.PlaneGeometry(worldW,worldL);plane.rotateX(-Math.PI/2);
 function create(){
  const mat=new T.ShaderMaterial({uniforms:{atlas:{value:tex},angle:{value:0},sunWeight:{value:1},grounding:{value:1}},
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D atlas;uniform float angle,sunWeight,grounding;varying vec2 coord;
   float stamp(float i){return texture2D(atlas,(vec2(mod(i,3.),2.-floor(i/3.))+coord)/3.).a;}
   void main(){float a=mod(angle*1.27323954,8.);
    float sun=mix(stamp(floor(a)),stamp(mod(floor(a)+1.,8.)),fract(a));
    float ao=stamp(8.);
    vec2 p=vec2(5.6,8.)*(coord-.5);
    float nose=length((p-vec2(0.,-1.5))/vec2(.40,.95));
    float pan=length((p-vec2(0.,.40))/vec2(1.10,2.58));
    float rubber=min(length((vec2(abs(p.x),p.y)-vec2(.77,1.95))/vec2(.30,.40)),length((vec2(abs(p.x),p.y)-vec2(.785,-1.45))/vec2(.27,.36)));
    float contact=max(1.-smoothstep(.25,1.06,rubber),.78*(1.-smoothstep(.35,1.1,min(nose,pan))));
    float shade=1.-(1.-.48*ao)*(1.-.73*contact)*(1.-.47*sun*sunWeight);
    gl_FragColor=vec4(.012,.014,.019,shade*grounding);}`});
  const m=new T.Mesh(plane,mat);m.position.y=.012;m.renderOrder=1;return m
 }
 return {create}
}
