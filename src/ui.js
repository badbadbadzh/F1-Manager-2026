const $=id=>document.getElementById(id);
let tab='laps',archDriver=s.id,archive=s.stage,fast=false,sound=null,sounding=false,lastFrame=performance.now(),uiAt=0,saveAt=0;
const fresh=()=>s.status==='ready',live=()=>s.status==='running'||s.status==='paused';
$('audio').onclick=()=>audioToggle().catch(()=>{$('audio').textContent='Audio unavailable'});
let mini=document.createElement('canvas');mini.id='mini';mini.width=480;mini.height=238;mini.setAttribute('aria-label','Circuit overview. Click a car to follow it.');Object.assign(mini.style,{position:'absolute',right:'12px',top:'46px',width:'clamp(130px,20%,230px)',height:'auto',background:'#111923cf',border:'1px solid #71818b88',borderRadius:'5px',cursor:'crosshair',touchAction:'manipulation'});stage.append(mini);
let overlayTools=document.createElement('div');overlayTools.className='bar';overlayTools.style.cssText='padding:6px 12px;background:#1b222a;gap:5px';stage.after(overlayTools);
function tool(text,cb){let b=document.createElement('button');b.textContent=text;b.onclick=cb;overlayTools.append(b);return b}
let mbtn=tool('Map · On',()=>{showMap=!showMap;mini.hidden=!showMap;mbtn.textContent='Map · '+(showMap?'On':'Off')});
let lbtn=tool('Labels · On',()=>{showLabels=!showLabels;lbtn.textContent='Labels · '+(showLabels?'On':'Off')});
tool('−',()=>zoom=clamp(zoom/1.2,.6,3));tool('+',()=>zoom=clamp(zoom*1.2,.6,3));tool('Other side',()=>{if(camMode!=='Cooling inlets')camMode='Livery view';$('camera').value=camMode;orbit+=Math.PI});tool('Reset view',()=>{zoom=1;orbit=camMode==='Cooling inlets'?.81:.04});
let next=tool('Next car →',()=>{let f=order();selectFocus(f[(f.findIndex(c=>c.i===focus)+1)%f.length].i)});
let sceneStatus=document.createElement('small');sceneStatus.style.marginLeft='auto';sceneStatus.textContent='Click a driver to follow';overlayTools.append(sceneStatus);
// Derive bounds once from the road and pit splines. Pick a common orientation
// for all timing views, without changing the scale between the two axes.
function mapBounds(){
 const path=points.slice();
 for(let d=pitStart;d<L+pitEnd;d+=4)path.push(pitRoad(d));
 let best;
 for(let degrees=-75;degrees<=75;degrees+=3){
  const angle=(isShanghai?77.7:degrees)*Math.PI/180,a=Math.cos(angle),b=Math.sin(angle);
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const p of path){
   const x=p.x*a-p.z*b,y=p.x*b+p.z*a;
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const width=right-left,height=bottom-top;
  const score=Math.max(width/2,height)*(1+Math.abs(degrees)*.0006);
  if(!best||best.score>score)best={a,b,width,height,cx:(left+right)/2,cy:(top+bottom)/2,score};
  if(isShanghai)break;
 }
 return best;
}
const routeBounds=mapBounds();
function makeMapProjection(width,height,padX,padY,scale=1,x0=0,y0=0){
 const {a,b,cx,cy,width:w,height:h}=routeBounds;
 const ratio=Math.min((width-2*padX)/w,(height-2*padY)/h)*scale;
 return p=>[x0+width*.5+(p.x*a-p.z*b-cx)*ratio,y0+height*.5+(p.x*b+p.z*a-cy)*ratio];
}
const miniXY=makeMapProjection(480,238,27,22);
const sectorPositions=splits.map((end,i)=>mix(i?splits[i-1]:0,end,.5));
const miniBase=document.createElement('canvas');miniBase.width=480;miniBase.height=238;
function paintMini(ctx){ctx.clearRect(0,0,480,238);let cs=['#fc776d','#69c9ea','#ffcf6f'];for(let n=0;n<3;n++){let a=n?splits[n-1]:0,b=splits[n];ctx.beginPath();for(let i=0;i<=150;i++){let [x,y]=miniXY(road(mix(a,b,i/150)));i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.strokeStyle=cs[n];ctx.lineWidth=4;ctx.stroke()}ctx.beginPath();for(let d=pitStart;d<=L+pitEnd;d+=8){let [x,y]=miniXY(pitRoad(d));d===pitStart?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.strokeStyle='#b7babc';ctx.lineWidth=1.7;ctx.stroke();
 for(let [i,d] of sectorPositions.entries()){let [x,y]=miniXY(road(d));ctx.fillStyle=cs[i];ctx.font='bold 17px Consolas';ctx.lineWidth=4;ctx.strokeStyle='#10141a';ctx.strokeText('S'+(i+1),x+6,y-5);ctx.fillText('S'+(i+1),x+6,y-5)}}
paintMini(miniBase.getContext('2d'));
function minimap(){if(!showMap)return;let ctx=mini.getContext('2d');ctx.clearRect(0,0,480,238);ctx.drawImage(miniBase,0,0);for(let c of [...s.cars.filter(c=>c.i!==focus),s.cars[focus]]){if(c.excluded||clearedFromTrack(c))continue;let [x,y]=miniXY(pose(c));ctx.fillStyle=c.out?'#829097':drivers[c.i].color;ctx.beginPath();ctx.arc(x,y,c.i===focus?6.5:3.4,0,tau);ctx.fill();if(c.i===focus){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()}}}
mini.onclick=e=>{let r=mini.getBoundingClientRect(),x=(e.clientX-r.left)*480/r.width,y=(e.clientY-r.top)*238/r.height;let f=order().filter(c=>!clearedFromTrack(c)).map(c=>{let [u,v]=miniXY(pose(c));return [Math.hypot(x-u,y-v),c.i]}).sort((a,b)=>a[0]-b[0]);if(f[0]?.[0]<26)selectFocus(f[0][1])};
function selectFocus(i){if(s.cars[s.id].out&&camMode==='Garage'&&i!==s.id&&!s.cars[i].out){camMode='Broadcast';$('camera').value=camMode}focus=i;if(s.cars[i].out&&clearedFromTrack(s.cars[i])){camMode='Garage';$('camera').value=camMode}render()}
function bindChoice(el,values){el.replaceChildren(...values.map(([v,label])=>new Option(label,v)))}
bindChoice($('camera'),modeNames.map(v=>[v,v]));$('camera').value=camMode;$('camera').onchange=e=>{camMode=e.target.value;zoom=1;if(camMode==='Free camera')canvas.focus({preventScroll:true});else flight.suspend();if(camMode==='Livery view')orbit=.19;if(camMode==='Cooling inlets')orbit=.81;if(camMode==='Safety car')orbit=.04};$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.requestFullscreen()}catch{}};
canvas.onwheel=e=>{e.preventDefault();if(camMode==='Free camera'){flight.adjust(e.deltaY);return}zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.6,3)};let drag=null;canvas.onpointerdown=e=>{if(camMode==='Free camera'){flight.start(e);return}drag=e.clientX;canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(camMode==='Free camera'){flight.look(e);return}if(drag===null)return;if(stage.classList.contains('touring')&&camMode!=='Circuit map')return;if(camMode==='Cockpit'||camMode==='Helmet'){visorLook=clamp(visorLook+(e.clientX-drag)*.003,-.68,.68);drag=e.clientX;return}if(!['Helicopter','Circuit map','Livery view','Cooling inlets','Safety car'].includes(camMode)){camMode='Helicopter';$('camera').value=camMode}orbit+=(e.clientX-drag)*.008;drag=e.clientX};canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{flight.end(e);drag=null;visorLook=0};
function field(label,key,values,disabled){let l=document.createElement('label');l.textContent=label;let e=document.createElement('select');bindChoice(e,values);e.value=s[key];e.disabled=!!disabled;e.onchange=()=>{s[key]=typeof s[key]==='number'?+e.value:e.value;if(key==='id'){focus=s.id}if(key==='weatherMode')applyGridWeather();if(['tyre','id'].includes(key)&&fresh())s.cars.forEach(c=>fitTyres(c,c.i===s.id?s.tyre:(weatherTyre(s.weatherWet||0)??(isQ()?0:c.i%3))));if(key==='tyre'&&!fresh()&&s.cars[s.id].road==='garage')fitTyres(s.cars[s.id],s.tyre);persist();render()};l.append(e);$('fields').append(l)}
const names=a=>a.map(v=>[v,v]),indexed=a=>a.map((v,i)=>[i,v]);
function command(text,cb,disabled=false){let b=document.createElement('button');b.textContent=text;b.disabled=disabled;b.onclick=()=>{cb();persist();render()};$('fields').append(b)}

const normalName=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const teamKey=t=>t==='Haas'?'haasf1team':t.toLowerCase().replaceAll(' ','');
const imageOf=i=>photos[normalName(drivers[i].name)];
function openRoster(){
 const dlg=$('chooser');$('query').value='';function list(){let q=normalName($('query').value.toLowerCase()),html='';teams.forEach(([team,color],ti)=>{let ids=[ti*2,ti*2+1].filter(i=>normalName((drivers[i].name+' '+team+' '+nums[i]).toLowerCase()).includes(q));if(!ids.length)return;
 html+='<section class="rosterTeam" style="--team:'+color+'"><h3><img src="'+logos[teamKey(team)]+'" alt="">'+team+'</h3><div class="seats">'+ids.map(i=>'<button class="seat '+(i===s.id?'picked':'')+'" data-seat="'+i+'"><span class="portrait"><img src="'+imageOf(i)+'" alt="'+drivers[i].name+'"></span><span class="seatName"><small>'+drivers[i].name.split(' ')[0]+'</small><strong>'+drivers[i].name.split(' ').slice(1).join(' ')+'</strong><em>'+team+'</em></span><span class="seatNo">'+nums[i]+'</span></button>').join('')+'</div></section>'});$('list').innerHTML=html||'<p class="empty">No matching driver.</p>'}
 $('query').oninput=list;list();dlg.showModal();dlg.scrollTop=0;$('query').focus()
}
$('list').onclick=e=>{let b=e.target.closest('[data-seat]');if(!b||s.stage!==0||!fresh())return;s.id=+b.dataset.seat;focus=archDriver=s.id;s.driverChosen=true;s.cars.forEach(c=>fitTyres(c,c.i===s.id?s.tyre:(weatherTyre(s.weatherWet||0)??c.i%3)));$('chooser').close();note(drivers[s.id].name+' selected. Set up the car for FP1.');persist();render()};
$('closeRoster').onclick=()=>$('chooser').close();$('chooser').onclick=e=>{if(e.target===$('chooser')){let r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}};
function driverButton(locked){let l=document.createElement('label');l.textContent='Managed driver';let b=document.createElement('button');b.className='driverButton';b.disabled=locked;b.onclick=openRoster;b.innerHTML='<img src="'+imageOf(s.id)+'" alt=""><span>'+drivers[s.id].name+(locked?'':' ▾')+'</span>';l.append(b);$('fields').append(l)}

function controls(){let c=s.cars[s.id],locked=!fresh(),dead=c.excluded||c.out||c.finish||s.status==='finished'||s.flag==='Red'||!!s.formation;$('fields').replaceChildren();driverButton(s.stage>0||locked);field('Weekend weather','weatherMode',weatherModes);field('Aero setup','setup',names(['Balanced','Low drag','High downforce']),locked);field(isRace()?'Starting tyre':'Run compound','tyre',indexed(compounds),isRace()?locked:dead||c.road!=='garage');if(!isRace()){field('Run programme','program',names(isQ()?['Single flyer','Two attempts']:['Race pace','Long run','Qualifying pace']),dead||c.road!=='garage');command('Release from garage',()=>{c.release=s.elapsed;fitTyres(c,s.tyre);note(drivers[c.i].code+' cleared for pit exit.')},dead||!live()||c.road!=='garage');command(c.box?'Cancel box':'Return to garage',()=>{c.box=!c.box;note(c.box?'Return to the pits at next entry.':'Continue this stint.')},dead||!live()||c.road!=='track')}
 else{field('Pit control','auto',names(['Pit plan','Manual','Engineer']),dead);field('Planned stop','stop',Array.from({length:circuit.laps-2},(_,i)=>[i+2,'Lap '+(i+2)]),dead||s.auto!=='Pit plan');field('Next compound','target',indexed(compounds),dead);field('Race pace','pace',names(['Conserve','Balanced','Attack']),dead||s.auto==='Engineer');command(c.box?'Cancel box':'Box this lap',()=>{c.box=!c.box;note(c.box?'Box confirmed at the next pit entry.':'Pit call cancelled.')},dead||!live()||c.road!=='track'||c.d>=(circuit.laps-1)*L+pitStart)}}
const posState=c=>c.recovery?(c.recovery.parked?'Restart queue':'Return to pits'):c.excluded?'Eliminated':c.out?'Retired':c.finish?'Finished':c.road==='garage'?'In garage':c.service>0?'Pit stop':c.road==='pit'?'Pit lane':c.outLap?'Out lap':'On track';
let ctrlSig='';
function render(){$('pickTop').hidden=s.stage!==0||!fresh();if(!s.cars[focus]||s.cars[focus].excluded)focus=order()[0].i;
 $('week').innerHTML=['FP1','FP2','FP3','Q1','Q2','Q3','RACE'].map((v,i)=>'<span class="'+(i===s.stage?'current':i<s.stage?'done':'')+'">'+v+'</span>').join('');
 $('go').textContent=fast?'Stop simulation':s.status==='ready'?'Start '+sessions[s.stage]:s.status==='running'?'Pause':s.status==='paused'?'Resume':isRace()?'Weekend complete':'Next · '+sessions[s.stage+1];$('go').disabled=s.status==='finished'&&isRace();$('sim').disabled=fast||s.status==='finished';$('metric').textContent=isRace()?'Gap':'Best lap';$('teamName').textContent=drivers[s.id].team;$('laps').className=tab==='laps'?'on':'';$('events').className=tab==='events'?'on':'';$('rubber').className=tab==='rubber'?'on':'';bindChoice($('archive'),sessions.slice(0,s.stage+1).map((n,i)=>[i,n]));$('archive').value=archive;controls();updatePanel()}
function gap(c,leader){if(c===leader)return 'Leader';if(c.finish&&leader.finish){let n=(leader.completed||0)-(c.completed||0);return n>0?'+'+n+'L':'+'+Math.max(0,c.finish-leader.finish).toFixed(1)}let key=Math.floor(c.d/35);return leader.mini[key]!=null&&c.mini[key]!=null?'+'+Math.max(0,c.mini[key]-leader.mini[key]).toFixed(1):'—'}
// Simulate at fixed intervals and render the same interpolated pose for the car and camera.
let simBank=0,frameBlend=1,prevPose=[],lastSessionCars=null;
function displayPose(c){
 const current=pose(c),old=prevPose[c.i];
 if(c.service>0||!old||frameBlend>=1||s.status!=='running'||replay||fast||Math.hypot(current.x-old.x,current.z-old.z)>18)return current;
 const f=frameBlend,dyaw=Math.atan2(Math.sin(current.yaw-old.yaw),Math.cos(current.yaw-old.yaw));
 return {x:mix(old.x,current.x,f),y:mix(old.y,current.y,f),z:mix(old.z,current.z,f),yaw:old.yaw+f*dyaw,pitch:current.pitch}
}
function simulateDisplay(dt){
 const speed=parseFloat($('speed').value),step=speed>8?1/30:portable?1/40:1/60;
 if(lastSessionCars!==s.cars){simBank=0;prevPose=[];lastSessionCars=s.cars}
 simBank+=dt*speed;let n=Math.floor(simBank/step);
 for(let i=0;i<n&&s.status==='running';i++){
  if(i===n-1)prevPose=s.cars.map(pose);
  advance(step);simBank-=step;
 }
 frameBlend=clamp(simBank/step,0,1);
}
function timingRows(field){
 const body=$('rows');if(!timingRows.cache)timingRows.cache=new Map();
 for(let j=0;j<field.length;j++){const r=field[j],driver=drivers[r.i];let row=timingRows.cache.get(r.i);
  if(!row){row=document.createElement('tr');row.tabIndex=0;row.dataset.id=r.i;row.style.setProperty('--stripe',driver.color);row.setAttribute('aria-label','Follow '+driver.name);
   for(let n=0;n<5;n++)row.insertCell();
   const img=document.createElement('img');img.alt='';img.src=managerBadges[r.i>>1];const name=document.createElement('b');name.style.setProperty('--team',driver.color);name.textContent=driver.code;
   const dot=document.createElement('span');dot.className='mark';dot.textContent=' •';row.cells[1].append(img,name,dot);timingRows.cache.set(r.i,row)}
  if(body.rows[j]!==row)body.insertBefore(row,body.rows[j]||null);
  const pos=String(j+1).padStart(2,'0');if(row.cells[0].textContent!==pos)row.cells[0].textContent=pos;
  row.classList.toggle('selected',r.i===focus);row.classList.toggle('cutoff',!!cut()&&j===cut()-1);row.cells[1].lastChild.hidden=r.i!==s.id;
  const speed=String(Math.round(r.v));if(row.cells[3].textContent!==speed)row.cells[3].textContent=speed;
  if(row.cells[4].dataset.tyre!==String(r.t)){row.cells[4].dataset.tyre=r.t;row.cells[4].style.color=colors[r.t];row.cells[4].textContent=compounds[r.t][0]}
 }
 while(body.rows.length>field.length)body.deleteRow(-1);
}


const retirementBox=makeDock('retirementBox','<small>TEAM GARAGE</small><strong id="retireDriver"></strong><span id="retireCause"></span><div class="retireActions"><button id="retireWatch">Watch recovery</button><button id="retireSkip">Skip to session end</button></div>');
retirementBox.hidden=true;retirementBox.setAttribute('aria-live','polite');
$('retireSkip').onclick=()=>$('sim').click();
$('retireWatch').onclick=()=>{const back=focus===s.id&&camMode==='Broadcast';focus=s.id;camMode=back?'Garage':'Broadcast';zoom=1;$('camera').value=camMode;render()};
let retiredDriverView=null;
function updateRetirement(){
 const mine=s.cars[s.id];
 if(s.safety&&!safetyCarOnCourse()&&camMode==='Safety car'){camMode='Broadcast';$('camera').value=camMode}
 retirementBox.hidden=!mine.out||s.status==='finished'||!!replay;
 if(!mine.out){if(retiredDriverView&&camMode==='Garage'){camMode='Broadcast';$('camera').value=camMode}retiredDriverView=null;return}
 if(focus===s.id&&camMode==='Broadcast'&&clearedFromTrack(mine)){camMode='Garage';$('camera').value=camMode}
 $('retireWatch').hidden=clearedFromTrack(mine)||mine.runoff?.pit||fast||$('camera').disabled;
 $('retireWatch').textContent=focus===s.id&&camMode==='Broadcast'?'Back to garage':'Watch recovery';
 if(retiredDriverView!==mine&&!replay){retiredDriverView=mine;focus=s.id;camMode='Garage';zoom=1;$('camera').value=camMode}
 if(retirementBox.hidden)return;
 $('retireDriver').textContent=drivers[s.id].name+' retired';
 $('retireCause').textContent=(mine.damageType||'Retirement')+' · Driver back in the garage';
 $('retireSkip').disabled=fast;$('retireSkip').textContent=fast?'Simulating remaining session…':'Skip to session end';
}
function updatePanel(){
 updateRetirement();
 let field=order(),c=s.cars[focus],d=drivers[focus],gear=engineNumbers(c).gear;
 $('flag').textContent=s.flag==='Green'?(s.checkered||s.status==='finished'?'▦ CHEQUERED FLAG':'● GREEN TRACK'):(s.flag==='Safety car'?s.safety?.notice||'SAFETY CAR':s.flag.toUpperCase())+(s.flag==='Yellow'?' · S'+(s.sector+1):'');$('flag').style.color=({Green:'#88e6bb',Red:'#ff725f',Yellow:'#ffcf4e','Safety car':'#ffc25d'})[s.flag];
 if($('caption').dataset.focus!==String(focus)){$('caption').dataset.focus=focus;$('caption').style.setProperty('--team',d.color);$('caption').innerHTML='<small id="sessionCaption"></small><div class="captionDriver"><img src="'+imageOf(focus)+'" alt=""><div><b>'+d.name+'</b><small id="carCaption"></small></div></div><div class="gridLights" id="lights"></div>'}
 $('sessionCaption').textContent=sessions[s.stage]+'  /  '+(isRace()?'Lap '+Math.min(circuit.laps,Math.max(1,Math.floor(c.d/L)+1))+' of '+circuit.laps:clock(Math.max(0,duration()-s.sessionTime))+' remaining');$('carCaption').textContent=d.team+'  ·  '+posState(c)+(c.damageType?'  ·  '+c.damageType:'');updateSplitCard(c,field.findIndex(o=>o.i===c.i)+1);
 $('hud').innerHTML='<span><strong>'+Math.round(c.v)+'</strong> <em>KM/H</em></span><span><small>GEAR</small> '+(c.v<2?'N':gear)+'</span><span class="'+(c.zone?'aero':'')+'"><small>AERO</small> '+(s.rainLock?'RAIN OFF':c.zone?'STRAIGHT A'+c.zone:'CORNER')+'</span>';
 if(camMode==='Safety car'&&safetyCarOnCourse()){$('hud').innerHTML='<span><strong>'+Math.round(s.safety.speed)+'</strong> <em>KM/H</em></span><span>SAFETY CAR</span>'}
 else if(c.tow>.035&&c.road==='track'&&!c.finish&&!c.out&&!c.recovery&&s.flag!=='Safety car'&&!s.formation){const badge=document.createElement('em');badge.className='towBadge';badge.textContent='SLIPSTREAM '+Math.round(c.tow*100)+'%';badge.title='Strength of the tow from the car ahead';$('hud').firstElementChild.append(badge)}

 $('time').textContent=clock(s.elapsed)+' · '+s.status.toUpperCase();timingRows(field);
 const lampCount=startLampCount();$('lights').innerHTML=lampCount&&s.status==='running'?[1,2,3,4,5].map(n=>'<i class="'+(n<=lampCount?'lit':'')+'"></i>').join(''):'';
 $('radio').textContent=s.msg;$('watch').textContent=d.code+' · '+d.team;
 updateManager(field,c);updateWeekend();let history=s.history[archive],rows=archive===s.stage?c.laps:history?.laps?.[archDriver]||[],log=archive===s.stage?s.log:history?.log||[];
 $('historyDriver').hidden=archive===s.stage||tab!=='laps';$('archive').hidden=tab==='rubber';$('own').hidden=archive!==s.stage&&tab==='laps';
 const inspectOpen=mgr.drawer==='data'||s.status!=='running'&&!fast;
 if(inspectOpen&&tab==='rubber'){let remaining=c.wear.map(w=>Math.round((1-w)*100));$('histLabel').textContent='Stint '+c.stint;$('inspect').innerHTML='<div class="compoundHead" style="color:'+colors[c.t]+'">'+compounds[c.t]+' <small>'+c.age.toFixed(1)+' LAPS ON SET</small></div><div class="rubberChart">'+remaining.map((value,i)=>'<div class="wheel"><small>'+['Front left','Front right','Rear left','Rear right'][i]+'</small><strong>'+value+'%</strong><i><span style="width:'+value+'%;background:'+(value<25?'#ff705d':value<50?'#e7ba55':'#73cfac')+'"></span></i><em>'+Math.round(c.temp[i])+' °C</em></div>').join('')+'</div>'}
 else if(inspectOpen&&tab==='events'){$('histLabel').textContent=log.length+' messages';$('inspect').innerHTML=log.map(m=>'<div class="log"><span>'+clock(m.t)+'</span>'+(m.clip!=null?'<button data-clip="'+m.clip+'">▶ Replay</button>':'')+m.text+'</div>').join('')}
 else if(inspectOpen){let showCurrent=archive===s.stage&&!c.finish&&!c.out&&!c.excluded&&c.road!=='garage';let records=rows.slice().reverse();if(showCurrent)records.unshift({n:Math.max(1,Math.floor(c.d/L)+1),p:c.parts,marks:c.marks,t:0,tag:'LIVE'});$('histLabel').textContent=rows.length+' laps';let totals=(archive===s.stage?s.cars.map(x=>x.laps):history?.laps||[]);let absolute=[0,1,2].map(i=>Math.min(...totals.flatMap(records=>records.filter(r=>!r.tag).map(r=>r.p[i]||Infinity))));function historicalKind(r,i){if(!r.p[i])return 'waiting';if(r.tag==='OUT')return 'out';if(r.tag==='DEL'||r.tag==='RED')return 'untimed';
 if(r.marks?.[i]?.kind)return r.marks[i].kind;if(r.tag&&r.tag!=='LIVE')return 'untimed';
 if(r.tag==='LIVE')return sectorResult(c,i,r.p[i],s.elapsed,sectorStatus(c,Math.floor(c.d/L)),null).kind;
 const ms=Math.round(r.p[i]*1000);if(ms===Math.round(absolute[i]*1000))return 'overall';
 for(const earlier of rows){if(earlier===r)break;if(!earlier.tag&&Math.round(earlier.p[i]*1000)<=ms)return 'slower'}return 'personal'
 }$('inspect').innerHTML='<table><thead><tr><th>Lap</th><th>S1</th><th>S2</th><th>S3</th><th>Time</th></tr></thead><tbody>'+records.map(r=>'<tr><td>'+r.n+'</td>'+[0,1,2].map(i=>'<td data-sector="'+historicalKind(r,i)+'">'+(r.p[i]?r.p[i].toFixed(3):r.tag==='LIVE'&&i===r.p.length&&s.status!=='ready'&&!c.recovery?'<span class="splitLive">'+Math.max(0,s.elapsed-c.lastSplit).toFixed(1)+'</span>':'—')+'</td>').join('')+'<td>'+lapTime(r.t)+' <small>'+r.tag+'</small></td></tr>').join('')+'</tbody></table>'+(!records.length?'<div class="empty">Sector times appear as the car crosses each timing line.</div>':'')}
 let mine=s.cars[s.id],sig=[mine.road,mine.box,mine.out,mine.finish,s.status,s.checkered,s.flag,!!s.formation].join('/');if(sig!==ctrlSig){ctrlSig=sig;controls()}
}
$('pickTop').onclick=openRoster;bindChoice($('historyDriver'),drivers.map((d,i)=>[i,d.name]));$('historyDriver').value=archDriver;$('historyDriver').onchange=e=>{archDriver=+e.target.value;updatePanel()};$('rubber').onclick=()=>{tab='rubber';render()};$('archive').onchange=e=>{archive=+e.target.value;archDriver=focus;$('historyDriver').value=archDriver;updatePanel()};$('events').onclick=()=>{tab='events';render()};$('laps').onclick=()=>{tab='laps';render()};$('own').onclick=()=>selectFocus(s.id);
$('rows').onclick=e=>{let r=e.target.closest('tr');if(r)selectFocus(+r.dataset.id)};$('rows').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.click()}};
$('go').onclick=()=>{closeClip();if(fast){fast=false;s.status='paused'}else if(s.status==='finished'){if(isRace())return;s.stage++;s.program=isQ()?'Two attempts':'Race pace';if(isQ())s.tyre=0;if(isRace())s.tyre=1;prepare();focus=s.id;archive=s.stage}else s.status=s.status==='running'?'paused':'running';persist();render()};
$('sim').onclick=()=>{if(fast)return;closeClip();fast=true;s.status='running';render();function batch(){if(!fast)return;let start=performance.now();while(s.status==='running'&&performance.now()-start<24)advance(.20);if(performance.now()-uiAt>160){updatePanel();uiAt=performance.now()}if(s.status==='finished'){fast=false;render();return}setTimeout(batch,0)}batch()};
$('reset').onclick=()=>{if(confirm('Replace this weekend with a fresh start?')){closeClip();mgr.drawer=null;applyPanel();fast=false;flight.suspend();camMode='Broadcast';$('camera').value=camMode;zoom=1;visorLook=0;orbit=.04;s=init();prepare();focus=s.id;archive=0;persist();render();openRoster()}};
const fullMap=document.createElement('canvas');fullMap.style.cssText='position:absolute;inset:0;display:none';canvas.after(fullMap);
const trackMapCtx=fullMap.getContext('2d');let mapProjection=null;
// Monaco doubles back several times. Choose a readable side for each turn
// number, avoiding the other branch, the pit lane and prior labels. Rebuild
// only when the scale or the available screen rectangle changes.
let cornerLayout;
function tacticalCorners(project,left,top,right,bottom){
 const key=[left,top,right,bottom,zoom].join(':');
 if(cornerLayout?.key===key)return cornerLayout.labels;
 const labels=[],avoid=[];
 for(let d=0;d<L;d+=5)avoid.push(project(road(d)));
 for(let d=pitStart;d<L+pitEnd;d+=5)avoid.push(project(pitRoad(d)));
 turns.forEach((d,i)=>{
  const [x,y]=project(road(d)),[u,v]=project(road(d,-cornerData[i].dir));
  const angle=Math.atan2(v-y,u-x);
  let best;
  for(const radius of [20,15,25,31,38])for(const turn of [0,1,-1,2,-2,3,-3,8,7,-7,6,-6,5,-5,4,-4]){
   const a=angle+turn*Math.PI/8,X=x+radius*Math.cos(a),Y=y+radius*Math.sin(a);
   if(X<left+10||X>right-10||Y<top+8||Y>bottom-8)continue;
   if(labels.some(([,p,q])=>Math.abs(p-X)<22&&Math.abs(q-Y)<13))continue;
   let margin=28;
   for(const [p,q] of avoid){
    const dx=Math.abs(p-X),dy=Math.abs(q-Y);
    if(dx<28&&dy<28)margin=Math.min(margin,Math.max(dx-5,dy));
   }
   if(margin<10)continue;
   const score=Math.min(19,margin)-.5*Math.abs(20-radius)-2*Math.abs(Math.sin(a-angle))-Math.abs(turn)*.05;
   if(!best||score>best.score)best={score,X,Y};
  }
  if(best)labels.push(['T'+(i+1),best.X,best.Y]);
 });
 cornerLayout={key,labels};
 return labels;
}
function tacticalMap(){
 let w=stage.clientWidth,h=stage.clientHeight,ratio=Math.min(2,devicePixelRatio);if(fullMap.width!==Math.round(w*ratio)||fullMap.height!==Math.round(h*ratio)){fullMap.width=Math.round(w*ratio);fullMap.height=Math.round(h*ratio)}
 let ctx=trackMapCtx;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle='#172833';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#233742';ctx.lineWidth=.65;ctx.beginPath();for(let x=0;x<w;x+=25){ctx.moveTo(x,0);ctx.lineTo(x,h)}for(let y=0;y<h;y+=25){ctx.moveTo(0,y);ctx.lineTo(w,y)}ctx.stroke();
 const clear=stage.classList.contains('clean');
 const left=clear||w<740?0:$('mgrTower').offsetWidth+34;
 const right=clear||w<740?0:$('mgrRight').offsetWidth+34;
 const top=clear?0:w<740?Math.min(h*.34,255):40,bottom=clear?0:w<740?Math.min(h*.3,203):80;
 const project=makeMapProjection(w-left-right,h-top-bottom,30,32,zoom,left,top);
 mapProjection=project;
 function line(from,to,fn,color,width){ctx.beginPath();for(let n=0;n<=480;n++){let q=project(fn(mix(from,to,n/480)));n?ctx.lineTo(...q):ctx.moveTo(...q)}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
 line(0,L,road,'#0e1821',12);for(let j=0;j<3;j++)line(j?splits[j-1]:0,splits[j],road,['#f16a68','#4ab8d4','#efbd5d'][j],5);
 if(!s.rainLock)for(let [a,b] of zones){let fn=d=>road(d,22);line(a,b<a?b+L:b,fn,'#79cbac',1.5)}
 line(pitStart,L+pitEnd,pitRoad,'#b2bdc3',2);
 ctx.font='bold 11px Consolas';ctx.textAlign='center';ctx.fillStyle='#cee0e2';
 for(const [text,x,y] of tacticalCorners(project,left,top,w-right,h-bottom))ctx.fillText(text,x,y+4);
 for(let c of [...order().filter(c=>c.i!==focus),s.cars[focus]]){let q=project(pose(c));if(c.excluded||clearedFromTrack(c))continue;ctx.beginPath();ctx.arc(...q,c.i===focus?5:3.4,0,tau);ctx.fillStyle=c.out?'#81919a':drivers[c.i].color;ctx.fill();if(c.i===focus){ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='white';ctx.fillText(drivers[c.i].code,q[0],q[1]-11)}}
}
fullMap.onclick=e=>{if(!mapProjection)return;let r=fullMap.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let nearest=order().filter(c=>!clearedFromTrack(c)).map(c=>{let p=mapProjection(pose(c));return [Math.hypot(x-p[0],y-p[1]),c.i]}).sort((a,b)=>a[0]-b[0])[0];if(nearest?.[0]<15)selectFocus(nearest[1])};

function fallback(){let firstBurst=null,lastWinner=0;let alt=document.createElement('canvas');canvas.replaceWith(alt);let ctx=alt.getContext('2d');$('camera').disabled=true;sceneStatus.textContent='2D fallback · WebGL unavailable';return ()=>{let w=stage.clientWidth,h=stage.clientHeight;alt.width=w;alt.height=h;ctx.fillStyle='#25434a';ctx.fillRect(0,0,w,h);ctx.drawImage(miniBase,w*.04,h*.05,w*.92,h*.9);for(let c of order()){if(clearedFromTrack(c))continue;let [x,y]=miniXY(pose(c));ctx.fillStyle=drivers[c.i].color;ctx.beginPath();ctx.arc(w*.04+w*.92*x/480,h*.05+h*.9*y/238,c.i===focus?4.5:2.5,0,tau);ctx.fill()}
 if(!s.winTime){lastWinner=0;firstBurst=null;return}const now=performance.now()/1000;
 if(lastWinner!==s.winTime){lastWinner=s.winTime;firstBurst=s.finishShowSeen?null:now;s.finishShowSeen=true}
 if(firstBurst===null||now-firstBurst>14)return;
 const elapsed=now-firstBurst;
 ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<13;i++){const age=elapsed-i*.78;if(age<0||age>2.2)continue;
  const r=(1-Math.exp(-1.1*age))*h*.12,cx=w*(.23+.54*((i*.618)%1)),cy=h*(.18+.26*((i*.381)%1));
  ctx.strokeStyle=['#ffd687','#8fe4df','#ffabd1','#bdd2ff'][i%4];ctx.globalAlpha=1-age/2.2;
  ctx.beginPath();for(let k=0;k<34;k++){const a=k*tau/34+i*.76,dx=r*Math.cos(a),dy=r*Math.sin(a);ctx.moveTo(cx+dx*.88,cy+dy*.88+age*age*5);ctx.lineTo(cx+dx,cy+dy+age*age*5)}ctx.stroke()
 }ctx.restore()}}
const managerBadges=teams.map(([name])=>{let url=logos[teamKey(name)],raw=atob(url.split(",")[1]);return URL.createObjectURL(new Blob([Uint8Array.from(raw,s=>s.charCodeAt(0))],{type:url.slice(5,url.indexOf(";"))}))});
function loop(now){let dt=Math.min(.15,(now-lastFrame)/1000);lastFrame=now;if(s.status==='running'&&!fast){simulateDisplay(dt);if(s.status==='finished')render()}if(s.status!=='running'||fast){frameBlend=1;prevPose=[];simBank=0}if(!fast&&!$('chooser').open&&!$('sources').open&&!stage.classList.contains('preSession')){let tactical=!replay&&camMode==='Timing map'&&!(isRace()&&s.winTime&&!s.finishShowSeen),eye=!replay&&(camMode==='Cockpit'||camMode==='Helmet')&&!$('camera').disabled;stage.classList.toggle('driverEye',eye);if(tactical)flight.suspend();if($('camera').disabled&&s.winTime)tactical=false;fullMap.style.display=tactical?'block':'none';mini.hidden=tactical||!showMap;if(tactical){if(now-uiAt>75)tacticalMap()}else if(replay)renderClip(dt);else{worldUpdate(dt)}}if(now-uiAt>190){minimap();if(!fast&&s.status==='running')updatePanel();uiAt=now}if(now-saveAt>4500&&s.status==='running'){persist();saveAt=now}updateSound();requestAnimationFrame(loop)}
pitBoot.start(async()=>{
 installTV();installManager();installWeekend();
 try{worldUpdate=makeWorld()}catch(error){console.error(error);worldUpdate=fallback()}
 render();
 window.addEventListener('pagehide',persist);
 if(fresh()){
  // Wait for the actual backdrop and driver portrait, even on a cold cache.
  const photo=new Image(),url=getComputedStyle($('weekend'),'::before').backgroundImage;
  const assets=[$('meetFace'),$('meetTeamMark')];
  if(url.startsWith('url(')){photo.src=url.slice(4,-1).replace(/^["']|["']$/g,'');assets.push(photo)}
  await Promise.allSettled(assets.map(img=>img.decode()));
 }else worldUpdate(.016);
 lastFrame=performance.now();
 requestAnimationFrame(loop);
});

$('credits').onclick=()=>$('sources').showModal();