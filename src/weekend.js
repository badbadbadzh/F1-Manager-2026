// The pre-session screen drives the same controls as the in-session pit wall.
function circuitPicker(){
 return '<div class="circuitPicker" role="group" aria-label="Choose circuit">'+circuits.map(item=>
  '<button type="button" data-circuit="'+item.id+'" aria-pressed="'+(circuit===item)+'" title="'+item.venue+'"><i aria-hidden="true"></i>'+item.name+'</button>'
 ).join('')+'</div>';
}
function switchCircuit(id){
 if(!circuits.some(item=>item.id===id)||circuit.id===id)return;
 closeClip();
 fast=false;
 if(s.status==='running')s.status='paused';
 persist();
 // A navigation creates a fresh renderer and simulation. Keep URL switches
 // compatible with an offline file as well as a Pages project subfolder.
 const dest=new URL(location.href);
 dest.searchParams.set('circuit',id);
 location.assign(dest.href);
}
function weekendSessionTime(i){
 const t=circuit.minutes[i];
 return ['Fri','Sat','Sun'][Math.floor(t/1440)]+' '+weatherTime(t);
}
// The tour uses the same renderer and cameras as the race. The simulation
// stays in 'ready' state, so no timing, fuel or strategy data is changed.
function circuitOutline(){
 const path=Array.from({length:500},(_,i)=>{
  const [x,y]=miniXY(road(i*L/500));
  return (i?'L':'M')+Math.round(x)+' '+Math.round(y);
 }).join('')+' Z';
 const [x,y]=miniXY(road(0));
 return '<svg viewBox="0 0 480 238" aria-hidden="true"><path d="'+path+'"/><circle cx="'+x+'" cy="'+y+'" r="15"/></svg>';
}
function installTour(){
 const landmarks=circuit.tour;
 const modes=[...landmarks,'Finish line','Pit wall','Garage','Circuit map'].filter(mode=>modeNames.includes(mode));
 const tour=makeDock('trackTour',`
  <button type="button" id="tourBack">${interfaceIcon('back')}Back to weekend</button>
  <button type="button" id="tourIncident">Recovery demo</button>
  <div class="tourBar">
   <button type="button" id="tourPrev" aria-label="Previous camera">${interfaceIcon('back')}</button>
   <label><small>${circuit.venue}</small><select id="tourCamera" aria-label="Choose circuit view"></select></label>
   <button type="button" id="tourNext" aria-label="Next camera">${interfaceIcon('next')}</button>
   <button type="button" id="tourFree" aria-pressed="false">${interfaceIcon('camera')}Free camera</button>
  </div>`);
 tour.hidden=true;
 let saved=null,index=0;
 const pick=$('tourCamera');
 for(const name of modes)pick.add(new Option(name,name));
 function useCamera(i,free=false){
  index=mod(i,modes.length);
  pick.selectedIndex=index;
  $('tourFree').setAttribute('aria-pressed',String(free));
  $('camera').value=free?'Free camera':modes[index];
  $('camera').dispatchEvent(new Event('change'));
  orbit=.04;
 }
 $('tourIncident').onclick=()=>{if(!replay)openClip(0,0,'axle')};
 $('tourFree').onclick=()=>useCamera(index,camMode!=='Free camera');
 $('tourPrev').onclick=()=>useCamera(index-1);
 $('tourNext').onclick=()=>useCamera(index+1);
 pick.onchange=()=>useCamera(pick.selectedIndex);
 $('explore').onclick=()=>{
  if(!fresh()||$('camera').disabled)return;
  mgr.drawer=null;applyPanel();
  saved={camMode,zoom,orbit};
  $('weekend').hidden=true;
  stage.classList.remove('preSession');
  stage.classList.add('clean','touring');
  tour.hidden=false;
  useCamera(0);
  $('tourBack').focus({preventScroll:true});
 };
 $('tourBack').onclick=()=>{
  if(!saved)return;
  flight.suspend();
  ({camMode,zoom,orbit}=saved);saved=null;
  $('camera').value=camMode;
  tour.hidden=true;
  stage.classList.remove('clean','touring');
  updateWeekend();
  $('explore').focus({preventScroll:true});
 };
 document.addEventListener('keydown',e=>{
  if(replay||stage.classList.contains('replaying')||e.defaultPrevented)return;
  if(!saved||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='Escape')$('tourBack').click();
  if(e.target===pick)return;
  if(e.key==='ArrowLeft')useCamera(index-1);
  if(e.key==='ArrowRight')useCamera(index+1);
 });
}
function installWeekend(){
 document.title='Pitwall GP • '+circuit.name;
 document.body.dataset.circuit=circuit.id;
 $('rosterEvent').textContent='2026 · '+circuit.name.toUpperCase()+' GRAND PRIX';
 const hero=document.querySelector('.hero');
 hero.querySelector('small').textContent=circuit.country.toUpperCase();
 hero.querySelector('h1').textContent=circuit.name+' Grand Prix';
 hero.querySelector('.sub').textContent=[circuit.venue,(circuit.length/1000).toFixed(3)+' km',circuit.laps+' race laps'].join(' · ');
 $('page-options').insertAdjacentHTML('afterbegin','<div class="circuitChoice"><small>CHOOSE CIRCUIT</small>'+circuitPicker()+'<p>Each circuit saves its weekend separately.</p></div>');
 stage.addEventListener('click',e=>{
  const target=e.target.closest('.circuitPicker button');
  if(target)switchCircuit(target.dataset.circuit);
 });
 const venue=$('venueBug');
 venue.setAttribute('role','button');venue.tabIndex=0;
 venue.title='Change circuit';
 venue.onclick=()=>panel('options');
 venue.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();venue.click()}};
 const brand = '<span class="pwMark" aria-hidden="true"><i></i><i></i><i></i></span><span>PITWALL</span>';
 const intro=makeDock('weekend',`
  <div class="meetTop">
   <div class="pwBrand">${brand}<b>26</b></div>
   ${circuitPicker()}
   <nav>
    <button id="meetAudio" aria-label="Toggle engine audio" title="Engine sound"></button>
    <button id="meetFull" aria-label="Fullscreen" title="Fullscreen"><svg viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg></button>
    <button id="meetSettings" aria-label="View settings" title="Settings">${interfaceIcon('settings')}</button>
   </nav>
  </div>
  <div class="meetBody">
   <div class="meetLocation"><i></i> ${circuit.venue}</div>
   <h1>${circuit.title||circuit.name}<br>Grand Prix</h1>
   <div class="meetStats"><span>${(circuit.length/1000).toFixed(3)} <small>km</small></span><span>${circuit.turns} <small>turns</small></span><span>${circuit.laps} <small>laps</small></span></div>
   <button id="explore" type="button">${circuitOutline()}<span>Explore circuit</span>${interfaceIcon('next')}</button>
   <button id="meetSeat">
    <span class="meetPortrait"><img id="meetFace" alt=""></span>
    <span class="meetPerson"><strong id="meetName"></strong><span><img id="meetTeamMark" alt=""><span id="meetTeam"></span></span></span>
    <span id="meetNumber"></span>${interfaceIcon('next')}
   </button>
   <div class="meetActions">
    <button id="meetStart"><span></span><svg viewBox="0 0 24 24"><path d="M2 12h19m-7-7 7 7-7 7"/></svg></button>
    <button id="meetSetup">${interfaceIcon('strategy')}Session setup</button>
   </div>
  </div>
  <div class="meetFoot">
   <div class="meetFootTitle"><strong>Race weekend</strong><span></span><button id="meetWeather" title="Choose weather or view forecast"></button></div>
   <ol>${['Practice 1','Practice 2','Practice 3','Q1','Q2','Q3','Race'].map((name,i)=>`
    <li><strong>${name}</strong><small>${weekendSessionTime(i)}</small></li>`).join('')}</ol>
  </div>`);
 intro.hidden=true;installTour();
 $('meetSeat').onclick=openRoster;
 $('meetStart').onclick=()=>{mgr.drawer=null;applyPanel();$('go').click()};
 $('meetSetup').onclick=()=>panel('strategy');
 $('meetWeather').onclick=()=>panel('weather');
 $('meetSettings').onclick=()=>panel('options');
 $('meetFull').onclick=()=>$('full').click();
 $('meetAudio').innerHTML=$('soundQuick').innerHTML;
 $('meetAudio').onclick=()=>$('audio').click();
 document.querySelector('.towerHeader strong').innerHTML=brand;
 const clean=document.createElement('button');
 clean.id='cleanView';clean.type='button';
 clean.innerHTML='<svg viewBox="0 0 24 24"><path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
 clean.title='Toggle overlay (H)';clean.setAttribute('aria-label',clean.title);
 clean.onclick=()=>{stage.classList.toggle('clean');clean.setAttribute('aria-pressed',String(stage.classList.contains('clean')))};
 stage.append(clean);
 document.addEventListener('keydown',event=>{
  if(event.code==='KeyH'&&!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!fresh()&&!mgr.drawer&&!replay&&!document.querySelector('dialog[open]')&&!event.target.matches('input,select,textarea'))clean.click();
 });
}
function updateWeekend(){
 if(stage.classList.contains('touring'))return;
 $('explore').hidden=$('camera').disabled;
 const opened=fresh()&&!replay;
 const screen=$('weekend');
 if(screen.hidden===opened){screen.hidden=!opened;stage.classList.toggle('preSession',opened)}
 if(fresh()||s.status==='finished'||s.cars[s.id].out||replay||s.flag==='Red')stage.classList.remove('clean');
 if(!opened)return;
 const seat=$('meetSeat'),d=drivers[s.id];
 if(seat.dataset.driver!==String(s.id)){
  seat.dataset.driver=s.id;seat.style.setProperty('--team',d.color);
  $('meetFace').src=imageOf(s.id);$('meetTeamMark').src=managerBadges[s.id>>1];
  $('meetTeam').textContent=d.team;$('meetNumber').textContent=nums[s.id];$('meetName').textContent=d.name;
 }
 seat.disabled=s.stage!==0;seat.title=s.stage===0?'Choose driver':'Managed driver';
 seat.setAttribute('aria-label',seat.title+' · '+d.name);
 const state=[s.stage,s.weatherMode,s.weatherSeed,s.cars[s.id].excluded,raceWeather().air,sounding].join('/');
 if(screen.dataset.state===state)return;
 screen.dataset.state=state;
 $('meetAudio').setAttribute('aria-pressed',String(sounding));
 $('meetAudio').title=sounding?'Mute engine audio':'Enable engine audio';
 const run=s.cars[s.id].excluded?'Watch ':'Start ';
 $('meetStart').firstElementChild.textContent=run+['Practice 1','Practice 2','Practice 3','Q1','Q2','Q3','Race'][s.stage];
 const w=raceWeather();
 $('meetWeather').innerHTML=interfaceIcon('weather')+(s.weatherMode==='clear'?'Clear skies':s.weatherMode==='storm'?'Heavy rain':s.weatherMode==='random'?weatherOutlook().now+' / '+weatherOutlook().short:Math.round(w.air)+'°C <span>·</span> '+w.surface+' track')+interfaceIcon('next');
 screen.querySelectorAll('li').forEach((li,i)=>{
  li.className=i===s.stage?'current':i<s.stage?'completed':'';
  if(i===s.stage)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
 });
}
