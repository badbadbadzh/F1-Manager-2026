const mgr={mode:'Interval',drawer:null,compact:false};
function interfaceIcon(name){
 let icons={race:'M3 16h7l2-7H5z M12 9h8l-2 7h-8 M4 20l4-16',timing:'M4 20V9h3v11zm6 0V4h3v16zm6 0V12h3v8z',strategy:'M4 18h4v-6h8V6h4 M4 6h5 M6 4v4 M16 17h5 M18.5 14.5v5',settings:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M15 9v6 M10 15v6',pit:'M5 20V5h9v15 M4 20h11 M7 8h5v4H7z M15 7l4 4v5q0 3-3 1v-3',camera:'M3 7h12v11H3z M15 10l6-3v11l-6-3',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',weather:'M5 17h13a4 4 0 000-8 6 6 0 00-11-1 4.5 4.5 0 00-2 9z'};
 return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
}
function makeDock(id,markup){let e=document.createElement('section');e.id=id;e.innerHTML=markup;stage.append(e);return e}
function panel(name){mgr.drawer=mgr.drawer===name?null:name;applyPanel();updatePanel()}
function applyPanel(){
 let view=mgr.drawer,drawer=$('mgrDrawer');drawer.hidden=!view;
 if(view)drawer.scrollTop=0;
 if(view==='weather'){$('forecastOffset').value=0;updateForecast(raceWeather())}
 document.querySelector('.weatherBox').setAttribute('aria-expanded',String(view==='weather'));
 for(let key of ['strategy','data','options','weather'])$('page-'+key).hidden=key!==view;
 $('drawerHeading').textContent=({strategy:'Team strategy',data:'Timing & race control',options:'View settings',weather:'Track weather'})[view]||'';
 for(let b of document.querySelectorAll('[data-pane]'))b.classList.toggle('active',b.dataset.pane===(view||'race'));
}
function tempModel(){const w=raceWeather();return {...w,air:w.air.toFixed(1),track:w.track.toFixed(1),rubber:gripLevel()*(1-w.wet*.8)}}
function gripLevel(){return Math.min(1,(s.stage*.13+Math.min(.27,s.sessionTime/8500)))}
let displayedYellow='',yellowSince=0,dismissedYellow='';
function updateYellowNotice(){
 const box=$('yellowNotice'),event=s.yellowNotice;
 if(!event||s.status==='ready'||s.status==='finished'||replay||s.flag==='Red'||s.flag==='Safety car'){box.hidden=true;return}
 const id=[s.stage,event.at,event.sector,event.driver].join('/');
 if(displayedYellow!==id){displayedYellow=id;yellowSince=performance.now();dismissedYellow=''}
 const cleared=s.flag!=='Yellow',age=performance.now()-yellowSince;
 box.hidden=dismissedYellow===id||age>6500||cleared&&age>3800;
 if(box.hidden)return;
 box.classList.toggle('cleared',cleared);
 $('yellowHeading').textContent=cleared?'SECTOR CLEAR':'YELLOW FLAG';
 $('yellowLocation').textContent='SECTOR '+(event.sector+1)+'  /  '+event.location.replace(/^SECTOR [1-3] · /,'');
 const clip=(s.clips||[]).findLast(x=>Math.abs(x.at-event.at)<.12&&x.flag==='Yellow');
 $('yellowMessage').textContent=cleared?'Green flag. Racing may resume.':(clip?clip.ids.map(i=>drivers[i].code).join(' / ')+' · '+clip.reason+'. ':'')+'Reduce speed. No overtaking.';
}
function installForecast(){
 const weatherCard=document.querySelector('.weatherBox');
 weatherCard.setAttribute('role','button');
 weatherCard.setAttribute('aria-controls','page-weather');
 weatherCard.setAttribute('aria-label','Open track weather and 20-minute forecast');
 weatherCard.title='Track weather and 20-minute forecast';
 weatherCard.tabIndex=0;
 weatherCard.onclick=()=>panel('weather');
 weatherCard.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();weatherCard.click()}
 };
 $('weatherMode').replaceChildren(...weatherModes.map(([value,label])=>new Option(label,value)));
 const pane=document.createElement('div');
 pane.id='page-weather';
 pane.hidden=true;
 pane.innerHTML=`
  <div id="wxModes" role="group" aria-label="Choose weather">
   <button type="button" data-mode="clear"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg>Clear skies</button>
   <button type="button" data-mode="storm"><svg viewBox="0 0 24 24"><path d="M5 14a4 4 0 0 1-1-8A7 7 0 0 1 17 7a4 4 0 0 1 2 7H5ZM8 17l-2 4m7-4-2 4m7-4-2 4"/></svg>Heavy rain</button>
   <button type="button" data-mode="random" title="Select random weather or tap again for a new forecast"><svg viewBox="0 0 24 24"><path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c5 0 7-12 12-12h3m-3-3 3 3-3 3"/></svg>Random</button>
  </div>
  <div id="wxBrief" aria-live="polite"></div>
  <div class="wxHeader"><strong id="wxTime"></strong><span id="wxAdvice"></span></div>
  <div class="wxMain">
   <div class="wxPlot">
    <canvas id="wxMap" width="872" height="326" aria-label="Water depth around ${circuit.venue}"></canvas>
    <div class="wxLegend"><span>Dry</span><i></i><span>Damp</span><i></i><span>Wet</span><i></i><span>Standing water</span></div>
   </div>
   <table id="wxSegments"><thead><tr><th>Sector</th><th>Rain / h</th><th>Racing line</th><th>Off line</th></tr></thead><tbody></tbody></table>
   <div class="wxForecastHeading"><div id="wxTabs"><button data-wx="rain" aria-pressed="true">Rainfall</button><button data-wx="track" aria-pressed="false">Track temp</button><button data-wx="wind" aria-pressed="false">Wind</button></div><span id="wxRate"></span></div>
   <div class="wxTimeline">
    <canvas id="wxGraph" width="872" height="150" aria-label="Rain intensity over the next 20 minutes"></canvas>
    <input id="forecastOffset" type="range" min="0" max="40" step="1" value="0" aria-label="Preview weather over the next 20 minutes">
   </div>
   <div class="wxTicks"><span>Now</span><span>+5 min</span><span>+10 min</span><span>+15 min</span><span>+20 min</span></div>
   <div class="wxTelemetry" id="wxClimate"></div>
   <div class="wxFooter"><small id="wxSource"></small><button id="wxSettings">Weather settings</button></div>
  </div>`;
 $('mgrDrawer').append(pane);
 $('wxModes').onclick=e=>{
  const choice=e.target.closest('button[data-mode]');
  if(!choice)return;
  if(s.weatherMode===choice.dataset.mode){
   if(s.weatherMode==='random')$('weatherRoll').click();
   return
  }
  $('forecastOffset').value=0;
  const input=$('weatherMode');input.value=choice.dataset.mode;
  input.dispatchEvent(new Event('change',{bubbles:true}))
 };
 $('wxSettings').onclick=()=>panel('options');
 $('forecastOffset').oninput=()=>updateForecast(raceWeather());
 $('wxTabs').onclick=event=>{
  const tab=event.target.closest('[data-wx]');
  if(!tab)return;
  for(const button of $('wxTabs').children)button.setAttribute('aria-pressed',String(button===tab));
  $('wxGraph').setAttribute('aria-label',tab.textContent+' over the next 20 minutes');
  lastForecastFrame=null;updateForecast(raceWeather());
 };
}
function drawWeatherGraph(frames,selected){
 const chart=$('wxGraph'),ctx=chart.getContext('2d'),width=chart.width,height=chart.height;
 ctx.clearRect(0,0,width,height);
 const x=i=>i*(width-16)/(frames.length-1)+8;
 const metric=$('wxTabs').querySelector('[aria-pressed="true"]').dataset.wx;
 const values=frames.map(frame=>frame[metric]);
 const low=metric==='track'?Math.floor(Math.min(...values)-.35):0;
 const high=metric==='rain'?12:Math.ceil(Math.max(...values)+.35);
 const y=frame=>height-9-(height-18)*clamp((frame[metric]-low)/(high-low),0,1);
 const labels={rain:' mm/h',track:' °C',wind:' km/h'};
 $('wxRate').textContent=frames[selected][metric].toFixed(1)+labels[metric];
 ctx.strokeStyle='#333b46';ctx.lineWidth=2;
 for(let j=0;j<5;j++){
  ctx.beginPath();ctx.moveTo(x(j*10),0);ctx.lineTo(x(j*10),height);ctx.stroke();
 }
 for(let j=0;j<3;j++){
  ctx.beginPath();ctx.moveTo(0,4+j*(height-8)*.5);ctx.lineTo(width,4+j*(height-8)*.5);ctx.stroke();
 }
 const gradient=ctx.createLinearGradient(0,0,0,height);
 gradient.addColorStop(0,'#3893e6b0');gradient.addColorStop(1,'#338cf216');
 ctx.beginPath();frames.forEach((frame,i)=>ctx.lineTo(x(i),y(frame)));
 ctx.strokeStyle='#63bbff';ctx.lineWidth=4;ctx.stroke();
 ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();
 ctx.fillStyle=gradient;ctx.fill();
 ctx.beginPath();ctx.moveTo(x(selected),0);ctx.lineTo(x(selected),height);
 ctx.strokeStyle='#ff403b';ctx.stroke();
 ctx.beginPath();ctx.arc(x(selected),y(frames[selected]),7,0,Math.PI*2);
 ctx.fillStyle='#fff';ctx.fill();
}
function drawWaterMap(w){
 const chart=$('wxMap'),ctx=chart.getContext('2d'),width=chart.width,height=chart.height;
 const xy=makeMapProjection(width,height,55,40);
 ctx.clearRect(0,0,width,height);
 ctx.strokeStyle='#242a33';ctx.lineWidth=1;
 for(let i=0;i<width;i+=42){
  ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,height);ctx.moveTo(0,i);ctx.lineTo(width,i);ctx.stroke();
 }
 const route=(a,b,color,size)=>{
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=size;ctx.lineJoin=ctx.lineCap='round';
  for(let d=a;d<b;d+=10)ctx.lineTo(...xy(road(d)));
  ctx.lineTo(...xy(road(b)));ctx.stroke();
 };
 route(0,L,'#060a0f',19);
 route(0,L,'#758393',13);
 for(let i=0;i<180;i++){
  const start=L*i/180,wet=shelteredSection('track',start)?0:filmWetness(weatherAtDistance(w.line,start));
  if(wet>.08)route(start,start+L/180,wet>.7?'#3981ff':wet>.45?'#36c7ee':'#9ddee8',13);
 }
 ctx.font='bold 23px Consolas, monospace';ctx.textAlign='center';ctx.textBaseline='middle';
 const labels=sectorPositions.map(d=>[d,0,-21]);
 labels.forEach(([d,dx,dy],i)=>{
  const [x,y]=xy(road(d));
  ctx.lineWidth=5;ctx.strokeStyle='#10141a';ctx.strokeText('S'+(i+1),x+dx,y+dy);
  ctx.fillStyle='#f7f8fa';ctx.fillText('S'+(i+1),x+dx,y+dy);
 });
 const [x,y]=xy(road(0));
 ctx.fillStyle='#fff';ctx.fillRect(x-13,y-3,26,6);
}
let lastForecastFrame,lastForecastIndex;
function updateForecast(current){
 const index=+$('forecastOffset').value;
 if(lastForecastFrame===current&&lastForecastIndex===index)return;
 lastForecastFrame=current;lastForecastIndex=index;
 const frames=forecastWeather(),w=frames[index];
 drawWaterMap(w);drawWeatherGraph(frames,index);
 const tyre=weatherTyre(w.wet);
 $('wxTime').textContent=(index?'+'+(index/2)+' min':'Now')+' · '+w.time+' '+circuit.timezone;
 $('forecastOffset').setAttribute('aria-valuetext',$('wxTime').textContent);
 $('wxAdvice').textContent=tyre===4?'Full wets':tyre===3?'Intermediates':'Slicks';
 $('wxAdvice').style.color=tyre===4?'#61a9ff':tyre===3?'#60e39b':'#ffffff';

 const cells=[[],[],[]];
 weatherSites.forEach((site,i)=>cells[site.sector].push(i));
 $('wxSegments').tBodies[0].innerHTML=cells.map((indices,i)=>{
  const mean=key=>indices.reduce((sum,index)=>sum+w[key][index],0)/indices.length;
  return '<tr><td>S'+(i+1)+'</td><td>'+mean('rainfall').toFixed(1)+' mm</td><td>'+mean('line').toFixed(2)+' mm</td><td>'+mean('edge').toFixed(2)+' mm</td></tr>';
 }).join('');
 const wind=windName(w.heading)+' '+Math.round(w.wind)+' km/h';
 const values=[['Air',w.air.toFixed(1)+' °C'],['Track',w.track.toFixed(1)+' °C'],['Humidity',Math.round(w.humidity)+'%'],['Wind',wind],['Gusts',Math.round(w.gust)+' km/h'],['Pressure',Math.round(w.pressure)+' hPa']];
 $('wxClimate').innerHTML=values.map(([label,value])=>'<div><small>'+label+'</small><b>'+value+'</b></div>').join('');
 $('wxSource').textContent=w.source+' · '+Math.round(w.cloud)+'% cloud cover';
}
let wxLastSample,wxBrief;
function updateWeatherPanel(){
 const t=tempModel();
 $('surfaceState').textContent=t.wet>.7?'Very wet':t.surface;
 const sample=raceWeather();
 if(sample!==wxLastSample){
  wxBrief=weatherOutlook();wxLastSample=sample;
  $('weatherSource').textContent=wxBrief.short;
  $('wxBrief').textContent=wxBrief.now+' now. '+wxBrief.sentence;
  $('weatherSource').classList.toggle('wxWarning',!!wxBrief.sector);
  $('weatherSource').title=$('wxBrief').textContent;
 }
 const alert=$('aeroWeather');
 const notice=!isMonaco&&s.elapsed<s.aeroNoticeUntil;
 const hide=(!notice&&!s.rainLock)||fresh()||s.status==='finished'||!!replay||s.flag==='Red'||!!s.formation;
 alert.hidden=hide;
 if(!hide){
  alert.classList.toggle('restored',!s.rainLock);
  alert.classList.toggle('emphasis',notice);
  const message=s.rainLock?'RAIN  /  ACTIVE AERO DISABLED':'RAIN ENDED  /  ACTIVE AERO AVAILABLE';
  if(alert.textContent!==message)alert.textContent=message
 }
 $('weatherMode').value=s.weatherMode;
 for(const button of $('wxModes').children){const active=String(button.dataset.mode===s.weatherMode);if(button.getAttribute('aria-pressed')!==active)button.setAttribute('aria-pressed',active)}
 $('weatherRoll').hidden=s.weatherMode!=='random';
 $('weatherRefresh').hidden=s.weatherMode!=='weekend';
 const day=circuit.dates[Math.floor(circuit.minutes[s.stage]/1440)];
 $('weatherDetails').textContent=t.source+' · '+day+' · '+t.time+' '+circuit.timezone+' · Wind '+Math.round(t.wind)+' km/h · Cloud '+Math.round(t.cloud)+'%'+(t.source==='Local forecast'?' · Estimated track temperature':'');
 $('localTime').textContent=t.time+' '+circuit.timezone;
 $('ambientTemp').textContent=t.air+'°C';
 $('trackTemp').textContent=t.track+'°C';
 $('mgrGrip').textContent=t.wet>.48?'Very low':t.wet>.22||t.rubber<.25?'Low':t.rubber<.7?'Normal':'High';
 if(mgr.drawer==='weather')updateForecast(raceWeather());
}

function installManager(){
 let dataCard=$('inspect').closest('section'),stratCard=$('fields').closest('section'),timing=$('rows').closest('.timing'),settings=overlayTools;
 document.body.classList.add('manager');document.body.prepend(stage);stage.classList.add('raceScreen');
 makeDock('venueBug','<span class="trackStripe"></span><b>'+circuit.short.toUpperCase()+'</b><i></i><span>'+(circuit.title||circuit.name).toUpperCase()+' GP</span>');
 const tower=makeDock('mgrTower','<div class="towerHeader"><strong><i>///</i> PITWALL</strong><b id="mgrSession"></b></div><div id="lapRibbon"></div><div class="metricSwitch"><button id="metricPrev" aria-label="Previous timing metric">‹</button><b id="mgrMetric">INTERVAL</b><button id="metricNext" aria-label="Next timing metric">›</button></div>');
 tower.append(timing);
 const aeroWeather=makeDock('aeroWeather','');
 aeroWeather.setAttribute('role','status');aeroWeather.hidden=true;
 const right=makeDock('mgrRight','<nav class="navTabs"><button data-pane="data" title="Timing and race control" aria-label="Timing and race control">'+interfaceIcon('timing')+'</button><button data-pane="race" class="active" title="Race view" aria-label="Race view">'+interfaceIcon('race')+'</button><button data-pane="strategy" title="Team strategy" aria-label="Team strategy">'+interfaceIcon('strategy')+'</button><button data-pane="options" title="Settings" aria-label="View settings">'+interfaceIcon('settings')+'</button></nav><div class="viewSlug">RACE VIEW</div><div class="weatherBox" title="'+circuit.short+' weather"><div><b id="localTime"></b><span>'+interfaceIcon('weather')+' <strong id="ambientTemp"></strong></span></div><div><small>TRACK</small><b id="trackTemp"></b></div><div><small>SURFACE</small><b id="surfaceState"></b></div><div><small>FORECAST <span class="wxOpen" aria-hidden="true" style="display:inline">›</span></small><b id="weatherSource"></b></div><div><small>GRIP</small><b id="mgrGrip"></b></div></div><div id="raceStatus"></div>');
 right.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.pane==='race'){mgr.drawer=null;applyPanel()}else panel(b.dataset.pane)});
 const drawer=makeDock('mgrDrawer','<div class="drawerHead"><div><small>'+circuit.short.toUpperCase()+' &nbsp; / &nbsp; PADDOCK</small><h2 id="drawerHeading"></h2></div><button id="closePane" aria-label="Close panel">×</button></div><div id="page-strategy"></div><div id="page-data"></div><div id="page-options"></div>');
 $('closePane').onclick=()=>{mgr.drawer=null;applyPanel()};$('page-strategy').append($('week'),stratCard);$('page-data').append(dataCard);
 $('page-options').append(settings,$('audio'),$('full'),$('credits'),$('reset'));
 const weather=document.createElement('section');weather.className='weatherControls';
 weather.innerHTML='<label>Weekend weather <select id="weatherMode"></select></label><p id="weatherDetails"></p><button id="weatherRefresh">Update circuit observations</button><button id="weatherRoll">Generate another weekend</button><small id="weatherFeedback" aria-live="polite"></small>';
 const system=document.createElement('p');
 system.className='deviceLabel';
 system.textContent='Detected '+device+' / '+(portable?'Adaptive mobile graphics':'Adaptive desktop graphics');
 $('page-options').append(system);
 $('page-options').prepend(weather);installForecast();
 $('weatherMode').onchange=e=>{s.weatherMode=e.target.value;applyGridWeather();$('weatherFeedback').textContent='';persist();render()};
 $('weatherRoll').onclick=()=>{$('forecastOffset').value=0;s.weatherSeed=(Math.random()*2147483647)|0;applyGridWeather();persist();render()};
 $('weatherRefresh').onclick=async()=>{let b=$('weatherRefresh');b.disabled=true;$('weatherFeedback').textContent='Checking circuit observations…';try{$('weatherFeedback').textContent=await refreshObservations(s.stage)?'Circuit observations updated.':'No observations published for this session yet.'}catch{$('weatherFeedback').textContent='Weather service unavailable. Saved weekend data in use.'}finally{b.disabled=false;render()}};
 const tech=document.createElement('section');tech.id='carSpecification';tech.innerHTML='<small>CAR SPECIFICATION</small><dl><dt>Power unit</dt><dd id="engineMaker"></dd><dt>Active rear wing</dt><dd id="wingMechanism"></dd></dl><p id="wingTrialNote"></p>';$('page-options').append(tech);
$('full').textContent='Fullscreen';$('page-strategy').append($('sim'));
 const console=makeDock('mgrDriver','<button id="driverStrip" title="Follow managed driver"><b id="ownPosition"></b><i></i><strong id="ownName"></strong><span id="ownState"></span></button><div class="commandCells"><button data-cmd="pace"><span><small>TYRE</small><b id="tyreHealth"></b></span><em id="tyreHeat"></em><div id="paceDots"></div><label>PACE</label></button><button data-cmd="fuel"><span><small>FUEL</small><b id="fuelLoad"></b></span><em id="fuelRead"></em><div id="fuelDots"></div><label>FUEL</label></button><button data-cmd="energy"><span><small>ERS</small><b id="energyLoad"></b></span><em id="energyRead"></em><div id="energyDots"></div><label>ERS</label></button><button data-cmd="box"><span><small>PIT WALL</small></span><em id="pitRead"></em><div class="pitIcon">'+interfaceIcon('pit')+'</div><label>STRATEGY</label></button></div><div id="cmdPop" hidden></div>');
 $('driverStrip').onclick=()=>{selectFocus(s.id);if(s.cars[s.id].excluded){mgr.drawer='strategy';applyPanel()}};
 console.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>commandMenu(b.dataset.cmd));
 const transport=makeDock('transport','<div id="transportTools"></div>');$('transportTools').append($('go'),$('speed'));
 let camWrap=document.createElement('label');camWrap.className='camSelector';camWrap.innerHTML=interfaceIcon('camera');camWrap.append($('camera'));$('transportTools').append(camWrap);
 const mute=document.createElement('button');mute.id='soundQuick';mute.type='button';mute.title='Enable engine audio';mute.setAttribute('aria-label','Enable engine audio');mute.setAttribute('aria-pressed','false');
 mute.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><g class="sWaves"><path d="M15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/></g><path class="sMute" d="m16 9 5 6m0-6-5 6"/></svg>';
 mute.onclick=()=>$('audio').click();$('transportTools').append(mute);

 const red=makeDock('redService','<div><small>RACE CONTROL</small><b id="redMessage"></b></div><div id="redActions"><select id="redChoice" aria-label="Red flag tyre compound"></select><button id="redFit">Fit free set</button></div>');
 for(const [i,name] of compounds.entries())$('redChoice').add(new Option(name,i));red.hidden=true;
 $('redFit').onclick=()=>{chooseRedTyres(+$('redChoice').value);persist();updatePanel()};
 const mapCredit=makeDock('groundCredit','<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · <a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a>');mapCredit.hidden=true;
 if(isShanghai)mapCredit.textContent='';
 if(isMonaco)mapCredit.innerHTML='<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>';
 const ready=makeDock('sessionBar','<div class="sessionInfo"><small>2026 SEASON &nbsp; / &nbsp; '+circuit.code+'</small><strong id="sessionName"></strong></div>');ready.append($('pickTop'));let setup=document.createElement('button');setup.textContent='Session setup';setup.onclick=()=>panel('strategy');ready.append(setup);
 const yellow=document.createElement('aside');yellow.id='yellowNotice';yellow.hidden=true;yellow.setAttribute('role','alert');yellow.setAttribute('aria-live','assertive');
 yellow.innerHTML='<div class="flagStripe"></div><div class="flagHead"><span class="flagSignal" aria-hidden="true">⚑</span> RACE CONTROL<button id="dismissYellow" aria-label="Dismiss flag notification">×</button></div><strong id="yellowHeading"></strong><b id="yellowLocation"></b><p id="yellowMessage"></p>';stage.append(yellow);
 $('dismissYellow').onclick=()=>{dismissedYellow=displayedYellow;yellow.hidden=true};
 let alert=document.createElement('button');alert.id='incidentAlert';alert.hidden=true;stage.append(alert);let lights=document.createElement('div');lights.className='startSequence gridLights';lights.id='raceStartLights';stage.append(lights);const status=$('raceStatus');status.append($('flag'));
 function metric(dir){let choices=['Interval','Leader','Last lap','Best lap','Tyres','Speed'];mgr.mode=choices[(choices.indexOf(mgr.mode)+dir+choices.length)%choices.length];updatePanel()}
 $('metricPrev').onclick=()=>metric(-1);$('metricNext').onclick=()=>metric(1);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){mgr.drawer=null;applyPanel();$('cmdPop').hidden=true}});
 $('inspect').addEventListener('click',e=>{if(e.target.closest('[data-clip]')){mgr.drawer=null;applyPanel()}});
 applyPanel();
}
function commandMenu(kind){
 const pop=$('cmdPop');if(kind==='box'){pop.hidden=true;mgr.drawer='strategy';applyPanel();return}
 if(!pop.hidden&&pop.dataset.kind===kind){pop.hidden=true;return}
 const options={pace:['Conserve','Balanced','Attack'],fuel:['Lift & coast','Balanced','Push'],energy:['Harvest','Neutral','Deploy']};
 const key=kind==='energy'?'ersMode':kind==='fuel'?'fuelMode':'pace';
 pop.replaceChildren();pop.hidden=false;pop.dataset.kind=kind;
 let title=document.createElement('small');title.textContent=({pace:'Pace instruction',fuel:'Fuel target',energy:'ERS deployment'})[kind];pop.append(title);
 for(let choice of options[kind]){let b=document.createElement('button');b.textContent=choice;b.className=s[key]===choice?'active':'';b.onclick=()=>{s[key]=choice;note(drivers[s.id].code+' · '+title.textContent+' / '+choice);pop.hidden=true;persist();render()};pop.append(b)}
}
function updateManager(field,c){
 $('groundCredit').hidden=isShanghai||!isMonaco&&(replay||!['Helicopter','Hotel aerial','Circuit map','Finish line'].includes(camMode));
 const r=s.cars[s.id].recovery,bar=$('redService');bar.hidden=s.flag!=='Red'&&!s.formation;
 if(!bar.hidden){const change=s.flag==='Red'&&!!r&&!r.fitted; $('redActions').hidden=!change;
  if(bar.dataset.key!==String(s.stage)+'/'+s.flag+'/'+s.clearAt&&s.flag==='Red'){$('redChoice').value=r?.compound??s.cars[s.id].t;bar.dataset.key=String(s.stage)+'/'+s.flag+'/'+s.clearAt}
  $('redFit').textContent=r?.parked?'Fit free set':r?.compound==null?'Queue free set':'Update tyre call';
  $('redMessage').textContent=s.formation?s.safety?.notice||'FORMATION LAP':(r?.fitted?compounds[s.cars[s.id].t]+' fitted':r?.compound!=null?compounds[r.compound]+' requested':r?.parked?'Pit lane hold':'Return to pit lane')+(s.clearAt?' · Restart in '+Math.max(0,Math.ceil(s.clearAt-s.elapsed))+'s':'');
 }
 updateYellowNotice();const aero=wingSpec(c.i>>1,c.i);$('engineMaker').textContent=powerUnitByTeam[c.i>>1]+' · 1.6L V6 turbo';$('wingMechanism').textContent=aero.name;
 $('wingTrialNote').textContent=s.rainLock?'Rain restriction. Active aero is disabled across the field.':isMonaco?'Straight Mode is disabled at Monaco. Both wings stay in high downforce trim.':aero.trial?'Practice development package. Race trim uses a conventional lift flap.':drivers[c.i].team+' · '+drivers[c.i].name;
 const mine=s.cars[s.id],me=drivers[s.id],pos=field.findIndex(x=>x.i===s.id)+1;
 $('mgrDriver').style.setProperty('--driverTeam',me.color);$('ownPosition').textContent=pos||'—';$('ownName').textContent=me.name.split(' ').slice(1).join(' ').toUpperCase();$('ownState').textContent=mine.damageType||posState(mine);
 const leader=field[0],rLap=Math.min(circuit.laps,Math.max(1,Math.floor(leader.d/L)+1));
 $('mgrSession').textContent=['FP1','FP2','FP3','Q1','Q2','Q3','RACE'][s.stage];$('lapRibbon').textContent=isRace()?'LAP  '+rLap+' / '+circuit.laps:clock(Math.max(0,duration()-s.sessionTime))+'  /  '+sessions[s.stage].toUpperCase();
 $('raceStartLights').innerHTML=$('lights').innerHTML;$('mgrMetric').textContent=mgr.mode.toUpperCase();$('sessionName').textContent=sessions[s.stage]+'  ·  '+circuit.short;$('sessionBar').hidden=s.status!=='ready';
 $('tyreHealth').textContent=compounds[mine.t][0]+'  '+Math.round((1-Math.max(...mine.wear))*100)+'%';$('tyreHealth').style.color=colors[mine.t];$('tyreHeat').textContent=Math.round(mine.temp.reduce((a,b)=>a+b)/4)+' °C';
 $('fuelLoad').textContent=mine.fuel.toFixed(1)+' kg';$('fuelRead').textContent=s.fuelMode;$('energyLoad').textContent=Math.round(mine.energy)+'%';$('energyRead').textContent=s.ersMode;
 $('pitRead').textContent=mine.box?'Box this lap':mine.service>0?'Servicing':isRace()?'Lap '+s.stop:'Run plan';
 for(let [id,selected,choices] of [['paceDots',s.pace,['Conserve','Balanced','Attack']],['fuelDots',s.fuelMode,['Lift & coast','Balanced','Push']],['energyDots',s.ersMode,['Harvest','Neutral','Deploy']]]){
   $(id).dataset.level=choices.indexOf(selected)+1;$(id).innerHTML=choices.map((x,i)=>'<i class="'+(i<=choices.indexOf(selected)?'lit':'')+'"></i>').join('');$(id).title=selected;
 }
 for(let b of document.querySelectorAll('#mgrDriver [data-cmd]'))b.disabled=b.dataset.cmd!=='box'&&(mine.excluded||mine.out||mine.finish||s.status==='finished'||(b.dataset.cmd==='pace'&&s.auto==='Engineer'&&isRace()));
 updateWeatherPanel();
 let towerRows=$('rows').rows;
 for(let j=0;j<field.length;j++){let x=field[j],row=towerRows[j],rival=field[j-1],best=leader.best,txt;
 if(x.out)txt='OUT';else if(isRace()&&x.service>0)txt='PIT';else if(mgr.mode==='Tyres')txt=compounds[x.t][0]+' · '+x.age.toFixed(0)+'L';else if(mgr.mode==='Speed')txt=Math.round(x.v)+' km/h';else if(mgr.mode==='Best lap')txt=lapTime(x.best);else if(mgr.mode==='Last lap')txt=lapTime(x.laps.at(-1)?.t);else if(isRace()){let laps=lapDeficit(x,leader);txt=!j?'Leader':laps?'+'+laps+' Lap'+(laps===1?'':'s'):gap(x,mgr.mode==='Leader'?leader:rival)}else{let ref=mgr.mode==='Leader'?best:rival?.best;txt=!j?lapTime(x.best):x.best&&ref?'+'+(x.best-ref).toFixed(3):'—'}
 row.classList.toggle('blueFlag',isRace()&&x.blueFor!=null&&s.flag==='Green');row.title=x.blueFor!=null?'Blue flag · yield to '+drivers[x.blueFor].code:drivers[x.i].name;if(row.cells[2].textContent!==txt)row.cells[2].textContent=txt;
 }
 const lastClip=s.clips?.at(-1),alert=$('incidentAlert');if(lastClip&&s.elapsed-lastClip.at<90&&!replay){alert.hidden=false;alert.textContent='▶  Replay  /  '+lastClip.ids.map(i=>drivers[i].code).join(' · ');alert.onclick=()=>{mgr.drawer=null;applyPanel();openClip(s.stage,s.clips.length-1)}}else alert.hidden=true;
}
