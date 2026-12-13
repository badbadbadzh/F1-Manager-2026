// Shams Tower: oval glazed lounge floors below a shaded panoramic terrace.
function buildShamsPavilion({T,V,site,surface,material,put,beam,elevation,scene}){
 const [x,z]=site,N=80,rim=(r,h,a)=>V(x+r*Math.sin(a),h,z+r*.82*Math.cos(a));
 const metal=material(0xd0c8b6,{metalness:.48,roughness:.35,side:T.DoubleSide});
 const window=material(0x355360,{metalness:.45,roughness:.22,side:T.DoubleSide});
 const stone=material(0xc7c3b8,{side:T.DoubleSide,roughness:.81});
 const dark=material(0x354048,{side:T.DoubleSide,roughness:.61});
 const roof=material(0xefe4cb,{side:T.DoubleSide,roughness:.74});
 const lamp=material(0xf0d2a0,{emissive:0xffbc71,emissiveIntensity:0,side:T.DoubleSide});
 const groups=new Map();
 function quad(mat,a,b,c,d){
  if(!groups.has(mat))groups.set(mat,{v:[],ix:[]});
  const {v,ix}=groups.get(mat),n=v.length/3;for(const p of [a,b,c,d])v.push(p.x,p.y,p.z);
  ix.push(n,n+1,n+2,n,n+2,n+3)
 }
 function band(mat,r0,y0,r1,y1){for(let i=0;i<N;i++){const a=i*2*Math.PI/N,b=(i+1)*2*Math.PI/N;quad(mat,rim(r0,y0,a),rim(r0,y0,b),rim(r1,y1,b),rim(r1,y1,a))}}
 function deck(r,h){band(dark,.01,h-.42,r-.13,h-.42);band(metal,r-.13,h-.42,r,h);band(stone,r,h,.01,h);band(lamp,r-.05,h-.18,r-.03,h-.09)}
 // A low, stepped elliptical drum sits below the lounges. Continue it into
 // the terrain, including the downhill side of the bank behind turn one.
 band(stone,15.4,-3.6,15.4,.20);
 for(let i=0;i<5;i++){
  const r=15.4-.58*i,h=.20+i*.145;
  band(stone,r,h,r-.58,h);band(metal,r-.58,h,r-.58,h+.145)
 }
 band(stone,12.5,.925,4.25,.925);
 band(window,10.45,.925,10.45,4.21);band(dark,10.5,1.02,10.5,1.27);
 deck(12.23,4.57);band(lamp,12.23,4.36,12.23,4.48);
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,b=a+Math.PI/16;
  beam(rim(10.54,.94,a),rim(10.54,4.20,a),.116,0x8a979a);
  if(i%2===0)beam(rim(11.27,.92,a),rim(11.73,4.21,a),.26,0xd9d4c6);
  if(i%4===0)bandSegment(lamp,10.53,3.57,4.05,a+.014,b-.014);
 }
 function bandSegment(mat,r,y0,y1,a,b){
  quad(mat,rim(r,y0,a),rim(r,y0,b),rim(r,y1,b),rim(r,y1,a))
 }
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24,b=a+Math.PI/24;
  if((i*13)%17>7)bandSegment(lamp,9.99,21.56,22.30,a+.01,b-.01);
  if((i*17)%23>8)bandSegment(lamp,11.36,26.07,26.79,a+.01,b-.01);
 }
 band(stone,5.8,0,6.3,3);band(window,6.3,3,7.9,11);band(window,7.9,11,9.3,18.7);
 for(const [h,r] of [[3,6.5],[7,7.3],[11,8.1],[15,8.9]])band(metal,r,h,r,h+.16);
 for(let j=0;j<3;j++)for(let k=0;k<20;k++)for(let sign of [-1,1]){
  let a=(k+(j%2)*.5)*2*Math.PI/20;
  beam(rim(6.5+j*1.01,3+j*5.18,a),rim(7.51+j*1.01,8.18+j*5.18,a+sign*Math.PI/20),.126,0xd9d5c6)
 }
 for(const [h,r] of [[18.7,10.25],[23.1,11.72],[27.55,13.0]]){
  deck(r,h);const terrace=h>27;
  band(window,terrace?6.2:r-.80,h+.08,terrace?6.3:r-.55,h+(terrace?2.8:4.15));
  for(let j=0;j<32;j++){const a=j*Math.PI/16,b=(j+1)*Math.PI/16;
   if(!terrace)beam(rim(r-.72,h+.1,a),rim(r-.46,h+4.14,a),.085,0x938f82);
   beam(rim(r-.14,h+.08,a),rim(r-.14,h+1.12,a),.057,0x9eabad);
   beam(rim(r-.14,h+1.12,a),rim(r-.14,h+1.12,b),.087,0xcad0c5)
  }
 }
 function sail(a,f){const flute=Math.cos(16*a),radius=13.88*f*(1+.014*flute*f);
  return rim(radius,36.65-4.65*Math.pow(f,.61)+.48*flute*f*f,a)}
 for(let i=0;i<128;i++){const a=i*Math.PI/64,b=(i+1)*Math.PI/64;
  for(let j=0;j<12;j++){const f=j/12,g=(j+1)/12;quad(roof,sail(a,f),sail(b,f),sail(b,g),sail(a,g))}
  if(i%8===0){beam(rim(12.28,27.6,a),sail(a,.93),.13,0xd4cfbd);
   for(let j=0;j<6;j++)beam(sail(a,j/6),sail(a,(j+1)/6),.065,0xbeb9ab)}
 }
 // Furniture and planting make the open roof deck legible from above.
 for(let i=0;i<16;i++){const a=i*Math.PI/8,p=rim(10.1,28.34,a);
  put('round',0xb0a38c,p.x,27.93,p.z,.13,.69,.13);put('round',0xe9dfca,p.x,28.31,p.z,.94,.09,.94);
  for(const offset of [-.09,.09]){const seat=rim(10.25,27.9,a+offset);put('block',0xe6e1d4,seat.x,27.90,seat.z,.63,.58,.64,-a)}
 }
 for(const [mat,{v,ix}] of groups){const m=surface(v,ix,mat);m.castShadow=true}
 put('round',0xb4b7b6,x,38.35,z,.15,4.2,.15);
 const flagGeo=new T.PlaneGeometry(3.1,1.38,15,8),pos=flagGeo.attributes.position,colors=[];
 for(let i=0;i<pos.count;i++){const u=pos.getX(i),v=pos.getY(i);pos.setZ(i,.17*Math.sin((u+1.55)*2.9));const c=new T.Color(u<-.76?0xc8313e:v>.23?0x16734c:v<-.23?0x202629:0xf5f2e6);colors.push(c.r,c.g,c.b)}
 flagGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));const flag=new T.Mesh(flagGeo,material(0xffffff,{vertexColors:true,side:T.DoubleSide}));flag.position.set(x+1.55,39.7+elevation(x,z),z);scene.add(flag);return lamp
}
function buildHotelLink({wp,surface,material,beam}){
 // Elliptical steel shell, recessed observation windows and ribs connecting the hotel wings.
 const structure=material(0xb9c0bd,{metalness:.52,roughness:.32,side:T.DoubleSide});
 const glass=material(0x385665,{metalness:.52,roughness:.20,side:T.DoubleSide});
 const soffit=material(0x64747b,{metalness:.43,roughness:.43,side:T.DoubleSide});
 const light=material(0xe7d6c3,{emissive:0xffcca0,emissiveIntensity:0,side:T.DoubleSide});
 function point(x,a){const widen=1+.12*Math.cos(x/38*Math.PI);return wp(x,16.8+2.96*Math.sin(a)*widen,.058*x+4.72*Math.cos(a)*widen)}
 const batches=new Map();
 for(let j=0;j<28;j++)for(let k=0;k<40;k++){const x=-35+j*2.5,a=k*Math.PI/20,b=(k+1)*Math.PI/20,high=Math.sin((a+b)*.5);
  const mat=(k===3||k===16)?light:high>-.28&&high<.55?glass:high<-.45?soffit:structure;
  if(!batches.has(mat))batches.set(mat,{v:[],ix:[]});const {v,ix}=batches.get(mat),n=v.length/3;
  for(const p of [point(x,a),point(x+2.5,a),point(x+2.5,b),point(x,b)])v.push(p.x,p.y,p.z);ix.push(n,n+1,n+2,n,n+2,n+3);
  if(j%2===0&&mat===glass)beam(point(x,a),point(x,b),.12,0x9aa9ac)
 }
 for(const [mat,{v,ix}] of batches){const m=surface(v,ix,mat);m.castShadow=true}
 return light
}
