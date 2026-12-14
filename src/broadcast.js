let replay=null,wingReturn='Broadcast';
const replayPanel=document.createElement('div');
replayPanel.id='replayControls';replayPanel.hidden=true;
replayPanel.innerHTML='<div class="replayTitle"><small>RACE CONTROL &nbsp; / &nbsp; INCIDENT REPLAY</small><strong id="clipTitle"></strong><span id="clipCause"></span></div><div class="replayStrip"><button id="clipPlay">Pause</button><input type="range" id="clipScrub" step=".01" aria-label="Replay timeline"><output id="clipClock"></output><button id="clipNext" hidden>Next scene</button><button id="clipRate">1×</button><button id="clipExit">Back to live</button></div>';
function openClip(stageId,index,demo=null){
 let clip=demo?sampleIncident(demo):(stageId===s.stage?s.clips:s.history[stageId]?.clips)?.[index];if(!clip?.frames?.length)return;
 if(fast){fast=false;s.status='paused';render()}
 replay={clip,stageId,t:clip.frames[0][0],playing:true,rate:1,demo};
 $('clipExit').textContent=demo?'Back to tour':'Back to live';
 $('clipNext').hidden=!demo;
 if(demo)$('trackTour').hidden=true;
 replayPanel.querySelector('small').textContent=demo?'TRACK TOUR   /   RECOVERY DEMO':'RACE CONTROL   /   INCIDENT REPLAY';
 replayPanel.hidden=false;stage.classList.add('replaying');
 $('clipTitle').textContent=clip.ids.map(i=>drivers[i].name).join(' / ');
 $('clipCause').textContent=clip.flag.toUpperCase()+'  ·  '+clip.reason;
 $('clipRate').textContent='1×';$('clipPlay').textContent='Pause';
 $('clipScrub').min=replay.t;$('clipScrub').max=replayEnd(replay);$('clipScrub').value=replay.t;
 if(stage.getBoundingClientRect().bottom<60||stage.getBoundingClientRect().top<0)stage.scrollIntoView({block:'center',behavior:'smooth'});
}
function closeClip(){if(replay?.demo)$('trackTour').hidden=false;replay=null;replayPanel.hidden=true;stage.classList.remove('replaying')}
function renderClip(dt){
 let r=replay,clip=r.clip,frames=clip.frames,lo=frames[0][0],hi=replayEnd(r);
 if(r.playing)r.t=Math.min(hi,r.t+dt*r.rate);
 if(r.t>=hi&&(r.demo||r.stageId!==s.stage||s.status!=='running'||s.elapsed>=clip.at+(clip.length||7))){r.playing=false;$('clipPlay').textContent='Play'}
 let j=frames.findIndex(f=>f[0]>r.t);if(j<0)j=frames.length-1;let b=frames[j],a=frames[Math.max(0,j-1)],k=b[0]===a[0]?1:clamp((r.t-a[0])/(b[0]-a[0]),0,1);
 let liveState=s,heldFocus=focus,heldCam=camMode,ghosts=liveState.cars.map(c=>({...c,excluded:true,finish:0,out:false,runoff:null,replayPose:null,broken:null,damageType:null,contactX:0,contactZ:0,gridRun:null,formation:null,garageMove:null,recovery:null,service:0,slide:null})),readings=[];
 for(let [n,id] of clip.ids.entries()){
   let l=a[n+1],h=b[n+1],v=index=>mix(l[index],h[index],k),ang=l[3]+Math.atan2(Math.sin(h[3]-l[3]),Math.cos(h[3]-l[3]))*k;
   let c=ghosts[id];Object.assign(c,{excluded:false,tyreTravel:v(5),aeroTravel:0,v:v(4),d:v(5),lane:v(6),damage:v(7),out:!!(k>=1?h[8]:l[8]),road:'track',zone:0,replayPose:{x:v(0),y:v(1),z:v(2),yaw:ang+v(9)}});
   const item=clip.damage?.[n];
   if(item&&r.t>=clip.at){
    Object.assign(c,item);
    if(c.runoff){
     c.out=true;
     if(r.t>frames.at(-1)[0]-.01)c.replayPose=null;
     c.v=c.runoff.v*clamp(1-(r.t-c.runoff.at)/c.runoff.seconds,0,1);
    }else if(r.t>frames.at(-1)[0]+.1)c.excluded=true
   }
   readings.push(drivers[id].code+' '+(c.out&&c.v<1?'RETIRED':Math.round(c.v)+' KM/H'));
 }
 try{s={...liveState,stage:r.stageId,status:'replay',elapsed:r.t,cars:ghosts,safety:null,formation:null,clips:[clip],flag:r.t<clip.at?'Green':clip.flag,sector:sector(ghosts[clip.ids[0]].d)};focus=clip.ids[0];camMode='Incident';worldUpdate(dt)}finally{s=liveState;focus=heldFocus;camMode=heldCam}
 $('clipScrub').max=hi;$('clipScrub').value=r.t;let offset=r.t-clip.at;$('clipClock').textContent=(offset>=0?'+':'')+offset.toFixed(1)+'s';
 $('clipCause').textContent=clip.flag.toUpperCase()+'  ·  '+clip.reason+'  /  '+(replayStageLabel(clip,r.t)||readings.join(' / '));
}
function installTV(){
 stage.append(replayPanel);
 $('splitCard').addEventListener('click',e=>{if(!e.target.closest('#aeroState')||replay)return;const last=camMode;if(last==='Rear wing')camMode=wingReturn;else{wingReturn=last;camMode='Rear wing'}$('camera').value=camMode;zoom=1;updatePanel()});

 $('clipExit').onclick=closeClip;
 $('clipPlay').onclick=()=>{if(!replay)return;if(!replay.playing&&replay.t>=replayEnd(replay))replay.t=replay.clip.frames[0][0];replay.playing=!replay.playing;$('clipPlay').textContent=replay.playing?'Pause':'Play'};
 $('clipNext').onclick=()=>{if(replay?.demo)openClip(0,0,({axle:'wing',wing:'failure',failure:'axle'})[replay.demo])};
 $('clipRate').onclick=()=>{replay.rate=({1:.5,.5:2,2:4,4:1})[replay.rate]||1;$('clipRate').textContent=replay.rate+'×'};
 $('clipScrub').oninput=e=>{replay.t=+e.target.value;replay.playing=false;$('clipPlay').textContent='Play'};
 $('inspect').addEventListener('click',e=>{let b=e.target.closest('[data-clip]');if(b)openClip(archive,+b.dataset.clip)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&replay){e.preventDefault();closeClip()}});
}
function updateSplitCard(c,position){
 let box=$('splitCard'),driver=drivers[c.i];if(box.dataset.car!==String(c.i)){box.dataset.car=String(c.i);box.style.setProperty('--stripe',driver.color);box.innerHTML='<div class="tvSource" id="tvCorner"></div><button id="aeroState" type="button" title="Inspect live rear wing"></button><div class="tvDriver"><i id="tvPos"></i><img alt="" src="'+logos[teamKey(driver.team)]+'"><b>'+driver.name.split(' ').slice(1).join(' ').toUpperCase()+'</b><strong id="tvTyre"></strong></div><div class="tvSplit"><b id="tvDelta"></b><div><strong id="tvRef"></strong><small id="tvName"></small></div></div><div class="tvSectors"><i>S1</i><i>S2</i><i>S3</i></div>'}
 $('tvCorner').textContent=trackSection(c)+(c.blueFor!=null&&s.flag==='Green'?' · BLUE FLAG':'');$('tvCorner').classList.toggle('blueFlag',c.blueFor!=null&&s.flag==='Green');const wingButton=$('aeroState'),partial=c.aeroTravel>0&&c.aeroTravel<.999;
 wingButton.classList.toggle('rainLock',s.rainLock);
 wingButton.textContent=s.rainLock?'RAIN / AERO OFF':isMonaco?'AERO  ·  HIGH DOWNFORCE':c.zone?'A'+c.zone+'  ·  '+(partial?'OPENING':'STRAIGHT MODE'):'AERO  ·  '+(partial?'CLOSING':'CORNER MODE');
 wingButton.title=(s.rainLock?'Active aero disabled in rain':isMonaco?'Straight Mode disabled in Monaco':wingSpec(c.i>>1,c.i).name)+' · '+(camMode==='Rear wing'?'Return to '+wingReturn:'Inspect live rear wing');if(camMode==='Rear wing')$('tvCorner').textContent=trackSection(c)+'  /  '+wingSpec(c.i>>1,c.i).name.toUpperCase();wingButton.setAttribute('aria-pressed',String(camMode==='Rear wing'));$('aeroState').classList.toggle('open',!!c.zone);$('tvPos').textContent=position;$('tvTyre').textContent=compounds[c.t][0];$('tvTyre').style.color=colors[c.t];
 const prev=c.laps.at(-1),lap=Math.floor(c.d/L),liveKind=c.road==='garage'||s.status==='ready'?null:sectorStatus(c,lap);
 const useLast=!c.parts.length&&prev?.p.length===3&&(s.elapsed-c.cross<7||c.finish)&&!(liveKind==='out'&&prev.tag!=='OUT');
 const parts=useLast?prev.p:c.parts, marks=useLast?prev.marks:c.marks;
 const forced=useLast?(prev.tag==='OUT'?'out':prev.tag?'untimed':null):liveKind;
 const results=parts.map((v,i)=>marks?.[i]??sectorResult(c,i,v,s.elapsed,forced,useLast?prev:null));
 const last=results.at(-1),kind=last?.kind||forced||'waiting',i=parts.length-1,hasRef=last?.ref!=null;
 const delta=hasRef?Math.round(parts[i]*1000)-last.ref:null;
 $('tvDelta').dataset.sector=kind;
 $('tvDelta').textContent=hasRef?(delta<0?'−':'+')+(Math.abs(delta)/1000).toFixed(3):i>=0?parts[i].toFixed(3):kind==='out'?'OUT':'—.———';
 $('tvRef').textContent=i>=0?'S'+(i+1)+'  '+parts[i].toFixed(3):'SECTOR 1';
 $('tvName').textContent=sectorLabels[kind].toUpperCase();
 $('tvDelta').title=hasRef?'Compared with '+drivers[last.id].code+' · '+(last.ref/1000).toFixed(3)+' s':sectorLabels[kind];
 [...box.querySelectorAll('.tvSectors i')].forEach((el,j)=>{
  const status=results[j]?.kind||(forced==='out'?'out':'waiting');
  el.dataset.sector=status;el.title='S'+(j+1)+' · '+sectorLabels[status]+(parts[j]?' · '+parts[j].toFixed(3)+' s':'');
 });

}
