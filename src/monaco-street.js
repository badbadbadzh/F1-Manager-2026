// Monaco street furniture, drawn once into a shared atlas. The locations
// suggest the public roads between race weekends and are not survey data.
function buildMonacoStreet({T,roadXYZ,quad,material,white,vermilion,shade,boundary,inRunoff,gate}){
 let seed=16031929;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const atlas=document.createElement('canvas');
 atlas.width=atlas.height=1024;
 const ctx=atlas.getContext('2d');
 function rect(x,y,w,h,color){
  ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
 }
 function disk(x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
 }
 function bolt(x,y){
  disk(x,y,5,'#27282a');disk(x+.5,y+.7,3.4,'#797978');
  rect(x-2,y,4,1,'#323436');
 }
 // Recessed gully and paired utility lids. A narrow bright edge opposite
 // the dark lip suggests a shallow inset without raising the driving plane.
 for(const cell of [0,3]){
  ctx.save();ctx.translate(cell*256,0);
  rect(13,13,230,230,'rgba(39,36,32,.42)');
  rect(18,18,220,220,'#262728');rect(21,22,214,213,'#878784');
  rect(23,24,212,211,'#505150');rect(31,31,194,194,'#252627');
  for(const x of [26,230])for(const y of [26,128,230])bolt(x,y);
  if(!cell){
   rect(35,35,186,186,'#555657');
   for(let x=42;x<216;x+=16)for(const y of [41,101,161]){
    rect(x,y,10,55,'#8d8d8b');rect(x,y,10,52,'#181a1b');
    rect(x+2,y+3,8,43,'#212223');
   }
  }else{
   for(const x of [35,130]){
    rect(x,35,91,186,'#666666');
    for(let y=43;y<216;y+=13)for(let i=0;i<5;i++){
     const u=x+4+i*16,v=y+(i%2)*4;
     rect(u,v,12,4,'#494a4c');rect(u,v+3,12,2,'#7c7c79');
    }
    rect(x+27,121,36,14,'#39393a');rect(x+29,132,32,3,'#838482');
   }
  }
  ctx.restore();
 }
 for(const cell of [1,2]){
  ctx.save();ctx.translate(cell*256+128,128);
  for(const [r,c] of [[116,'rgba(32,30,26,.34)'],[111,'#252525'],[108,'#7a7a76'],[106,'#4b4a48'],[96,'#232527'],[91,'#8c8d88'],[89,'#606060']])disk(0,0,r,c);
  for(let k=0;k<8;k++){
   ctx.rotate(Math.PI/4);bolt(0,101);
   if(k%2)rect(-10,88,20,7,'#737370');
  }
  if(cell===1){
   for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
    const x=i*11,y=j*11;
    if(x*x+y*y>6400)continue;
    ctx.save();ctx.translate(x,y);ctx.rotate((i+j)%2?Math.PI/4:-Math.PI/4);
    rect(-5,-1,10,4,'#404043');rect(-5,1,10,2,'#888985');ctx.restore();
   }
  }else{
   for(let r=79;r>24;r-=13){
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
    ctx.lineWidth=4;ctx.strokeStyle='#414342';ctx.stroke();
   }
   for(let k=0;k<12;k++){
    ctx.rotate(Math.PI/6);rect(-3,27,6,56,'#646664');
   }
  }
  disk(0,0,27,'#494c4b');disk(0,0,24,'#666764');
  ctx.font='bold 21px Arial';ctx.textAlign='center';ctx.fillStyle='#393c3b';ctx.fillText('MC',0,7);
  for(const y of [-73,73])rect(-9,y-4,18,8,'#2b2b2b');
  ctx.restore();
 }
 // Two saw-cut repair strips and a narrower ribbon of crack sealant.
 for(let row=1;row<=3;row++){
  ctx.save();ctx.translate(0,256*row);
  const seam=row===3;
  ctx.beginPath();
  let drift=0;
  for(let x=18;x<=1006;x+=4){
   drift=drift*.97+(rand()-.5)*(seam?13:2);
   const y=(seam?128:26)+drift+rand()*3;
   if(x===18)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  if(!seam){
   for(let x=1006;x>=18;x-=4)ctx.lineTo(x,226+Math.sin(x/69)*3+rand()*5);
   ctx.closePath();ctx.fillStyle=row===1?'rgba(23,26,31,.17)':'rgba(74,73,69,.15)';ctx.fill();
  }
  ctx.lineJoin='round';ctx.lineWidth=seam?10:6;ctx.strokeStyle='rgba(29,29,28,.13)';ctx.stroke();
  ctx.lineWidth=seam?5:2.6;ctx.strokeStyle='rgba(21,23,26,.24)';ctx.stroke();ctx.restore();
 }
 const map=new T.CanvasTexture(atlas);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const detail=material(0xffffff,{map,roughness:.78,metalness:.08,transparent:true,depthWrite:false,forceSinglePass:true,
  polygonOffset:true,polygonOffsetFactor:-.4,polygonOffsetUnits:-1});
 detail.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
   '#include <map_fragment>\n diffuseColor.a *= 1.0-smoothstep(28.0,72.0,length(vViewPosition));');
 };
 // Interpolate along the one-metre chords of the road mesh itself. Splitting
 // the atlas strip at each chord keeps it flush on the climb to Casino.
 function stamp(cell,d,u,length,width){
  const iron=cell<4;
  const row=iron?0:cell-3;
  const left=(iron?cell*256+6:6)/1024,span=(iron?244:1012)/1024;
  const low=1-(row*256+250)/1024,high=low+244/1024;
  const start=d-length/2,end=d+length/2;
  for(let k=Math.floor(start);k<end;k++){
   const a=Math.max(k,start),b=Math.min(k+1,end);
   const at=(station,side)=>{
    const x=u+width*side*.5,y=iron?.046:.043;
    return roadXYZ(k,x,y).lerp(roadXYZ(k+1,x,y),station-k);
   };
   quad(detail,at(a,-1),at(b,-1),at(b,1),at(a,1),
    left+span*(a-start)/length,left+span*(b-start)/length,low,high);
  }
 }
 const [mouth,exit]=monacoRoute.tunnel;
 const skip=(d,s)=>gate(d,s)||inRunoff(d,s)||(d>=mouth-4&&d<=exit+4);
 const crossings=[99,379,675,920,1063,1281,1400,2230,2871,3075];
 for(const s of [-1,1]){
  for(let k=s===1?16:36;k<L-2;k+=25+Math.floor(rand()*17)){
   const d=k+.5;
   if(skip(d,s)||crossings.some(c=>Math.abs(d-c-1.42)<2.5))continue;
   if(cornerData.some(c=>c.dir===s&&Math.abs(d-c.d)<28))continue;
   stamp(0,d,s*(trackHalfWidth(d)-.59),.84,.51);
  }
 }
 for(let k=33;k<L-182;k+=39+Math.floor(rand()*49)){
  const s=rand()<.5?-1:1,d=k+.5;
  if(skip(d,s)||crossings.some(c=>Math.abs(d-c-1.42)<5))continue;
  const u=s*trackHalfWidth(d)*(.34+.33*rand());
  const cell=rand()<.2?3:rand()<.5?2:1;
  if(rand()<.36)stamp(4,d,u,3.7,1.28);
  stamp(cell,d,u,cell===3?.98:.85,cell===3?.69:.85);
 }
 for(let d=19;d<L-190;d+=19+Math.floor(rand()*34)){
  const s=rand()<.5?-1:1,cell=4+Math.floor(rand()*3);
  if(skip(d,s)||skip(d-5,s)||skip(d+5,s)||crossings.some(c=>Math.abs(d-c-1.42)<7))continue;
  const u=s*trackHalfWidth(d)*(.23+.47*rand());
  stamp(cell,d,u,3+rand()*5,cell===6?.62:.71+rand()*.82);
 }
 // Modular protective pads on selected inside rails. Keep the complete
 // depth outside the raised kerb and leave all access openings untouched.
 for(const i of [0,3,5,6,7,9,10,14,15,17,18]){
  const {d,dir:s}=cornerData[i];
  const allowed=k=>k>=d-6&&k<d+6&&!skip(k,s)&&!skip(k+.5,s)&&!skip(k+1,s);
  for(let k=d-6;k<d+6;k++){
   if(!allowed(k))continue;
   const face=Math.floor(k/2)%2?white:vermilion;
   const point=(a,x,h)=>roadXYZ(a,boundary(a,s,x),h);
   const panel=(m,x,y,X,Y)=>quad(m,point(k,x,y),point(k+1,x,y),point(k+1,X,Y),point(k,X,Y));
   panel(shade,-.17,.03,-.17,.19);
   panel(face,-.17,.19,-.17,.9);
   panel(face,-.17,.9,-.13,.97);
   panel(shade,-.13,.97,-.04,.97);
   for(const y of [.26,.76])panel(shade,-.174,y,-.174,y+.022);
   const cap=a=>quad(shade,point(a,-.17,.03),point(a,-.04,.03),point(a,-.04,.97),point(a,-.17,.9));
   if(!allowed(k-1))cap(k);
   if(!allowed(k+1))cap(k+1);
  }
 }
}
