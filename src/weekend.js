// The pre-session screen drives the same controls as the in-session pit wall.
function installWeekend(){
 const brand = '<span class="pwMark" aria-hidden="true"><i></i><i></i><i></i></span><span>PITWALL</span>';
 const intro=makeDock('weekend',`
  <div class="meetTop">
   <div class="pwBrand">${brand}<b>26</b></div>
   <nav>
    <button id="meetAudio" aria-label="Toggle engine audio" title="Engine sound"></button>
    <button id="meetFull" aria-label="Fullscreen" title="Fullscreen"><svg viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg></button>
    <button id="meetSettings" aria-label="View settings" title="Settings">${interfaceIcon('settings')}</button>
   </nav>
  </div>
  <div class="meetBody">
   <div class="meetLocation"><i></i> Yas Marina Circuit</div>
   <h1>Abu Dhabi<br>Grand Prix</h1>
   <div class="meetStats"><span>5.281 <small>km</small></span><span>16 <small>turns</small></span><span>58 <small>laps</small></span></div>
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
   <div class="meetFootTitle"><strong>Race weekend</strong><span></span><button id="meetWeather" title="Open weather forecast"></button></div>
   <ol>${['Practice 1','Practice 2','Practice 3','Q1','Q2','Q3','Race'].map((name,i)=>`
    <li><strong>${name}</strong><small>${['Fri 13:30','Fri 17:00','Sat 14:30','Sat 18:00','Sat 18:26','Sat 18:46','Sun 17:00'][i]}</small></li>`).join('')}</ol>
  </div>`);
 intro.hidden=true;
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
 $('meetWeather').innerHTML=interfaceIcon('weather')+Math.round(w.air)+'°C <span>·</span> '+w.surface+' track '+interfaceIcon('next');
 screen.querySelectorAll('li').forEach((li,i)=>{
  li.className=i===s.stage?'current':i<s.stage?'completed':'';
  if(i===s.stage)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
 });
}
