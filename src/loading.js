// This runs while the HTML is still streaming, before the heavy mesh and texture data.
const pitBoot=(()=>{
 const byId=id=>document.getElementById(id);
 const root=byId('pitLoad'),step=byId('loadStep'),bar=byId('loadProgress'),phase=byId('loadPhase');
 let failed=false;
 function fail(){
  if(!root.isConnected||root.hasAttribute('data-done'))return;
  failed=true;
  root.setAttribute('data-failed','');
  step.textContent='Could not load the game';
  phase.textContent='';
  byId('loadRetry').hidden=false;
 }
 window.addEventListener('error',fail);
 byId('loadRetry').onclick=()=>location.reload();
 function progress(n,label){
  if(failed)return;
  step.textContent=label;
  phase.textContent=String(n).padStart(2,'0')+' / 06';
  bar.style.transform='scaleX('+n/6+')'
 }
 // Use the selected circuit's centreline. Fit its long axis to the diagram.
 root.dataset.venue=circuit.id;
 byId('loadVenue').textContent=circuit.venue;
 byId('loadName').append(circuit.title||circuit.name,document.createElement('br'),'Grand Prix');
 for(const [num,label] of [[(circuit.length/1000).toFixed(3),'km'],[circuit.turns,'turns'],[circuit.laps,'laps']]){
  const span=document.createElement('span'),bold=document.createElement('b');
  bold.textContent=num;span.append(bold,label);byId('loadData').append(span)
 }
 const angle=(isShanghai?77.7:isMonaco?36:-12)*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
 const line=circuit.route.centreline.map(([x,z])=>[x*cos-z*sin,z*cos+x*sin]);
 const xs=line.map(p=>p[0]),ys=line.map(p=>p[1]);
 const left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left,h=Math.max(...ys)-top;
 const scale=Math.min(535/w,254/h);
 const coordinates=line.map(([x,y])=>[(300+scale*(x-left-w/2)).toFixed(1),(160+scale*(y-top-h/2)).toFixed(1)]);
 byId('loadLap').setAttribute('d','M'+coordinates.join('L')+'Z');
 byId('loadMarker').setAttribute('transform','translate('+coordinates[0]+')');
 progress(1,'Loading race weekend');
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 // Yield to the compositor before building the scene. On a warm load the
 // parser may have read all assets before the first animation frame.
 async function start(install){
  if(failed)return;
  try{
   progress(5,'Building the circuit');
   await frame();await frame();
   const ready=install();
   progress(6,'Preparing the pit wall');
   await ready;
   await frame();await frame();
   if(failed)return;
   window.removeEventListener('error',fail);
   root.setAttribute('data-done','');
   const remove=()=>{root.remove();document.documentElement.removeAttribute('data-loading')};
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)remove();
   else{
    root.addEventListener('transitionend',e=>{if(e.target===root)remove()});
    setTimeout(remove,285)
   }
  }catch(e){console.error(e);fail()}
 }
 return {progress,start};
})();
