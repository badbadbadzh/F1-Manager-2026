// Visual profiles based on the Suzuka 2026 wheel photographs. Cover radius is the
// inner edge of the annular fairing. The front and rear need not share a cover.
const wheelProfiles=[
 [[6,.163],[5,.135],'#353a3d','',0],       // Mercedes
 [[7,.149],[7,.143],'#323237','#435a9b',0], // Red Bull
 [[6,.050],[6,.048],'#434147','',0],       // Ferrari
 [[9,.095],[9,.100],'#232831','spectrum',0],// McLaren
 [[8,.053],[8,.050],'#bcb9ce','#5468a5',1],// Racing Bulls
 [[12,.164],[10,.145],'#35383c','',0],     // Haas
 [[9,.153],[8,.065],'#45484c','',0],       // Audi
 [[7,.057],[7,.156],'#303137','',0],       // Alpine
 [[8,.074],[8,.093],'#434044','#8e483c',0],// Williams
 [[6,.099],[6,.080],'#37393b','',2],       // Aston Martin
 [[7,.153],[7,.151],'#383a3d','',0]        // Cadillac
];
function wheelFaceMap(T,ti){
 const tile=384,c=document.createElement('canvas');c.width=tile*2;c.height=tile*2;
 const ctx=c.getContext('2d'),spec=wheelProfiles[ti];
 function arcText(text,radius,angle,size,ink){
  ctx.save();ctx.fillStyle=ink;ctx.font='bold '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  const widths=Array.from(text,l=>ctx.measureText(l).width+.65),span=widths.reduce((a,b)=>a+b,0)/radius;
  let a=angle-span/2;Array.from(text).forEach((ch,i)=>{const step=widths[i]/radius;a+=step/2;ctx.save();ctx.rotate(a);ctx.translate(0,-radius);ctx.fillText(ch,0,0);ctx.restore();a+=step/2});ctx.restore()
 }
 for(let axle=0;axle<2;axle++){
  const [spokes,opening]=spec[axle],scale=tile/.72,rr=r=>r*scale;
  ctx.save();ctx.translate(tile*(axle+.5),tile*.5);
  function disc(radius,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,rr(radius),0,Math.PI*2);ctx.fill()}
  function ring(r,width,color){ctx.strokeStyle=color;ctx.lineWidth=rr(width);ctx.beginPath();ctx.arc(0,0,rr(r),0,Math.PI*2);ctx.stroke()}
  disc(.36,'#252629');disc(.226,'#151719');ring(.221,.005,'#706d69');disc(.211,spec[2]);disc(opening,'#15171a');
  for(let j=0;j<spokes;j++){ctx.save();ctx.rotate(j*Math.PI*2/spokes);ctx.fillStyle=ti===6?'#5a5859':'#45474b';
   ctx.beginPath();ctx.moveTo(-rr(.013),-rr(.036));ctx.lineTo(-rr(.014),-rr(opening+.002));ctx.lineTo(rr(.009),-rr(opening+.002));ctx.lineTo(rr(.013),-rr(.04));ctx.fill();ctx.restore()}
  if(spec[3]==='spectrum'){for(let j=0;j<120;j++){ctx.strokeStyle='hsl('+j*3+' 77% 54%)';ctx.lineWidth=rr(.021);ctx.beginPath();ctx.arc(0,0,rr(.161),j*Math.PI/60,(j+1.1)*Math.PI/60);ctx.stroke()}}
  else if(spec[3])ring(.203,.0036,spec[3]);
  if(spec[4])for(let j=0;j<2;j++)arcText(spec[4]===1?'RACING BULLS':'CELSIUS',rr(.134),j*Math.PI,rr(.022),'#d7d7d9');
  if(ti===8)for(let j=0;j<2;j++)arcText('betway',rr(.155),j*Math.PI,rr(.021),'#d0d1d2');
  for(let j=0;j<6;j++){const a=j*Math.PI/3+.16;ctx.fillStyle='#16171a';ctx.beginPath();ctx.arc(rr(.195)*Math.sin(a),rr(.195)*Math.cos(a),1.45,0,7);ctx.fill()}
  disc(.041,'#686565');disc(.029,'#292a2d');disc(.015,'#141517');
  ctx.restore();
  // Average the rotating markings at each radius before mipmapping. No flashing
  // spoke patterns when a frame spans several revolutions.
  const src=ctx.getImageData(axle*tile,0,tile,tile),blur=ctx.createImageData(tile,tile),profile=[];
  for(let r=0;r<=tile*.72;r++){let rgb=[0,0,0];for(let k=0;k<96;k++){let a=k*Math.PI/48,x=Math.max(0,Math.min(tile-1,Math.round(tile/2+r*Math.cos(a)))),y=Math.max(0,Math.min(tile-1,Math.round(tile/2+r*Math.sin(a)))),n=(y*tile+x)*4;for(let j=0;j<3;j++)rgb[j]+=src.data[n+j]/96}profile.push(rgb)}
  for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){let n=(y*tile+x)*4,avg=profile[Math.round(Math.hypot(x-tile/2,y-tile/2))];blur.data.set([...avg,255],n)}
  ctx.putImageData(blur,axle*tile,tile);
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
function wheelLettering(T){
 const c=document.createElement('canvas');c.width=c.height=512;const b=c.getContext('2d');b.translate(256,256);b.textAlign='center';b.font='italic bold 27px Arial';b.fillStyle='white';
 for(const [word,angle] of [['PIRELLI',0],['P ZERO',Math.PI]]){let w=Array.from(word,ch=>b.measureText(ch).width+1.1),p=angle-w.reduce((a,v)=>a+v,0)/408;Array.from(word).forEach((ch,i)=>{let a=w[i]/204;p+=a/2;b.save();b.rotate(p);b.fillText(ch,0,-205);b.restore();p+=a/2})}
 const tex=new T.CanvasTexture(c);return tex
}
function wheelShellGeometry(T,base,ti,level){
 const old=base.g,positions=Array.from(old.attributes.position.array),ids=base.part.slice(),indices=Array.from(old.index.array);
 const first=ids.length,profile=wheelProfiles[ti];
 for(let i=0;i<first;i++){let k=ids[i];if(![2,3,11,12].includes(k))continue;const z=k<4?1.453:-1.947,x=positions[i*3];if(Math.abs(x)>.83&&Math.hypot(positions[i*3+2]-z,positions[i*3+1]-.36)<.231)positions[i*3]=Math.sign(x)*(Math.abs(x)-.063)}
 for(let axle=0;axle<2;axle++)for(const side of [-1,1]){
  const z=axle?-1.947:1.453,edge=axle?.938:.929,[spokes,opening]=profile[axle],k=axle?(side>0?11:12):(side>0?2:3);
  const fullProfile=[[.001,.004],[.024,.005],[.033,.013],[.043,.009],[.046,-.021],[opening-.002,-.028],[opening,-.012],[opening+.005,-.006],[.194,.002],[.209,-.002],[.215,.002],[.223,.002],[.228,-.002]];
  const rings=level===2?[fullProfile[0],fullProfile[3],fullProfile[5],fullProfile[7],fullProfile[11]]:fullProfile;
  const n=level===0?spokes*12:level===1?spokes*6:24,start=ids.length;
  for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++){
   const [r,h]=rings[j],a=i*Math.PI*2/n,spoke=j===4||j===5?Math.max(0,Math.cos(a*spokes))**4*.015:0;
   positions.push(side*(edge+h+spoke),.36+r*Math.sin(a),z+r*Math.cos(a));ids.push(k);
   if(j){let a0=start+(j-1)*n+i,b0=start+(j-1)*n+(i+1)%n,c0=a0+n,d0=b0+n;
   if(side>0)indices.push(a0,b0,c0,b0,d0,c0);else indices.push(a0,c0,b0,b0,c0,d0)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();g.attributes.normal.array.set(old.attributes.normal.array);return {g,part:ids,first}
}
