// Small directional environments for the car's clear coat and exposed composite.
function carReflectionMaps(T,renderer){
 const pmrem=new T.PMREMGenerator(renderer),maps={};
 for(const mode of ['day','dusk','garage']){
  const c=document.createElement('canvas');c.width=512;c.height=256;const b=c.getContext('2d');
  const garage=mode==='garage',dusk=mode==='dusk',sky=b.createLinearGradient(0,0,0,256);
  const stops=garage?['#424850','#a3aaae','#242930','#5a5f61']:dusk?['#435777','#f4c49c','#58534f','#303439']:['#79a7cc','#e8eff0','#635f5a','#383c40'];
  for(let i=0;i<4;i++)sky.addColorStop([0,.49,.52,1][i],stops[i]);b.fillStyle=sky;b.fillRect(0,0,512,256);
  if(garage){for(let i=0;i<8;i++){b.fillStyle='#fafcfa';b.fillRect(i*64+7,48,40,9);b.fillRect(i*64+8,64,38,4)}b.fillStyle='#252a2e';b.fillRect(0,102,512,33);b.fillStyle='#cbdfe5';b.fillRect(149,80,92,55)}
  else {for(let i=0;i<20;i++){let x=i*27;b.fillStyle=i%4?'#899295':'#596368';b.fillRect(x,121-i%4*2,23,14);b.fillStyle=dusk?'#efc79a':'#dbe1dd';b.fillRect(x-1,119-i%4*2,25,2)}b.fillStyle='#909798';b.fillRect(0,142,512,2)}
  const input=new T.CanvasTexture(c);input.mapping=T.EquirectangularReflectionMapping;input.colorSpace=T.SRGBColorSpace;
  const target=pmrem.fromEquirectangular(input);maps[mode]=target.texture;input.dispose()
 }
 pmrem.dispose();return maps
}
