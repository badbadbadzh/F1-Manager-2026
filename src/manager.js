const mgr={mode:'Interval',drawer:null,compact:false};
function interfaceIcon(name){
 let icons={race:'M3 16h7l2-7H5z M12 9h8l-2 7h-8 M4 20l4-16',timing:'M4 20V9h3v11zm6 0V4h3v16zm6 0V12h3v8z',strategy:'M4 18h4v-6h8V6h4 M4 6h5 M6 4v4 M16 17h5 M18.5 14.5v5',settings:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M15 9v6 M10 15v6',pit:'M5 20V5h9v15 M4 20h11 M7 8h5v4H7z M15 7l4 4v5q0 3-3 1v-3',camera:'M3 7h12v11H3z M15 10l6-3v11l-6-3',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',weather:'M5 17h13a4 4 0 000-8 6 6 0 00-11-1 4.5 4.5 0 00-2 9z'};
 return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
}
function makeDock(id,markup){let e=document.createElement('section');e.id=id;e.innerHTML=markup;stage.append(e);return e}
function panel(name){mgr.drawer=mgr.drawer===name?null:name;applyPanel();updatePanel()}
function applyPanel(){
 let view=mgr.drawer,drawer=$('mgrDrawer');drawer.hidden=!view;
 for(let key of ['strategy','data','options'])$('page-'+key).hidden=key!==view;
 $('drawerHeading').textContent=({strategy:'Team strategy',data:'Timing & race control',options:'View settings'})[view]||'';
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
function installManager(){
 let dataCard=$('inspect').closest('section'),stratCard=$('fields').closest('section'),timing=$('rows').closest('.timing'),settings=overlayTools;
 document.body.classList.add('manager');document.body.prepend(stage);stage.classList.add('raceScreen');
 makeDock('venueBug','<span class="trackStripe"></span><b>YAS MARINA</b><i></i><span>ABU DHABI GP</span>');
 const tower=makeDock('mgrTower','<div class="towerHeader"><strong><i>///</i> PITWALL</strong><b id="mgrSession"></b></div><div id="lapRibbon"></div><div class="metricSwitch"><button id="metricPrev" aria-label="Previous timing metric">‹</button><b id="mgrMetric">INTERVAL</b><button id="metricNext" aria-label="Next timing metric">›</button></div>');
 tower.append(timing);
 const right=makeDock('mgrRight','<nav class="navTabs"><button data-pane="data" title="Timing and race control" aria-label="Timing and race control">'+interfaceIcon('timing')+'</button><button data-pane="race" class="active" title="Race view" aria-label="Race view">'+interfaceIcon('race')+'</button><button data-pane="strategy" title="Team strategy" aria-label="Team strategy">'+interfaceIcon('strategy')+'</button><button data-pane="options" title="Settings" aria-label="View settings">'+interfaceIcon('settings')+'</button></nav><div class="viewSlug">RACE VIEW</div><div class="weatherBox" title="Yas Marina weather"><div><b id="localTime"></b><span>'+interfaceIcon('weather')+' <strong id="ambientTemp"></strong></span></div><div><small>TRACK</small><b id="trackTemp"></b></div><div><small>SURFACE</small><b id="surfaceState"></b></div><div><small>WEATHER</small><b id="weatherSource"></b></div><div><small>GRIP</small><b id="mgrGrip"></b></div></div><div id="raceStatus"></div>');
 right.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.pane==='race'){mgr.drawer=null;applyPanel()}else panel(b.dataset.pane)});
 const drawer=makeDock('mgrDrawer','<div class="drawerHead"><div><small>YAS MARINA &nbsp; / &nbsp; PADDOCK</small><h2 id="drawerHeading"></h2></div><button id="closePane" aria-label="Close panel">×</button></div><div id="page-strategy"></div><div id="page-data"></div><div id="page-options"></div>');
 $('closePane').onclick=()=>{mgr.drawer=null;applyPanel()};$('page-strategy').append($('week'),stratCard);$('page-data').append(dataCard);
 $('page-options').append(settings,$('audio'),$('full'),$('credits'),$('reset'));
 const weather=document.createElement('section');weather.className='weatherControls';
 weather.innerHTML='<label>Weekend weather <select id="weatherMode"><option value="weekend">Race weekend (GST)</option><option value="random">Random weekend</option></select></label><p id="weatherDetails"></p><button id="weatherRefresh">Update circuit observations</button><button id="weatherRoll">Generate another weekend</button><small id="weatherFeedback" aria-live="polite"></small>';
 $('page-options').prepend(weather);
 $('weatherMode').onchange=e=>{s.weatherMode=e.target.value;applyGridWeather();$('weatherFeedback').textContent='';persist();render()};
 $('weatherRoll').onclick=()=>{s.weatherSeed=(Math.random()*2147483647)|0;applyGridWeather();persist();render()};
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
 const ready=makeDock('sessionBar','<div class="sessionInfo"><small>2026 SEASON &nbsp; / &nbsp; UAE</small><strong id="sessionName"></strong></div>');ready.append($('pickTop'));let setup=document.createElement('button');setup.textContent='Session setup';setup.onclick=()=>panel('strategy');ready.append(setup);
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
 $('groundCredit').hidden=replay||!['Helicopter','Hotel aerial','Circuit map','Finish line'].includes(camMode);
 const r=s.cars[s.id].recovery,bar=$('redService');bar.hidden=s.flag!=='Red'&&!s.formation;
 if(!bar.hidden){const change=s.flag==='Red'&&!!r&&!r.fitted; $('redActions').hidden=!change;
  if(bar.dataset.key!==String(s.stage)+'/'+s.flag+'/'+s.clearAt&&s.flag==='Red'){$('redChoice').value=r?.compound??s.cars[s.id].t;bar.dataset.key=String(s.stage)+'/'+s.flag+'/'+s.clearAt}
  $('redFit').textContent=r?.parked?'Fit free set':r?.compound==null?'Queue free set':'Update tyre call';
  $('redMessage').textContent=s.formation?s.safety?.notice||'FORMATION LAP':(r?.fitted?compounds[s.cars[s.id].t]+' fitted':r?.compound!=null?compounds[r.compound]+' requested':r?.parked?'Pit lane hold':'Return to pit lane')+(s.clearAt?' · Restart in '+Math.max(0,Math.ceil(s.clearAt-s.elapsed))+'s':'');
 }
 updateYellowNotice();const aero=wingSpec(c.i>>1,c.i);$('engineMaker').textContent=powerUnitByTeam[c.i>>1]+' · 1.6L V6 turbo';$('wingMechanism').textContent=aero.name;
 $('wingTrialNote').textContent=aero.trial?'Practice development package. Race trim uses a conventional lift flap.':drivers[c.i].team+' · '+drivers[c.i].name;
 const mine=s.cars[s.id],me=drivers[s.id],pos=field.findIndex(x=>x.i===s.id)+1;
 $('mgrDriver').style.setProperty('--driverTeam',me.color);$('ownPosition').textContent=pos||'—';$('ownName').textContent=me.name.split(' ').slice(1).join(' ').toUpperCase();$('ownState').textContent=mine.damageType||posState(mine);
 const leader=field[0],rLap=Math.min(58,Math.max(1,Math.floor(leader.d/L)+1));
 $('mgrSession').textContent=['FP1','FP2','FP3','Q1','Q2','Q3','RACE'][s.stage];$('lapRibbon').textContent=isRace()?'LAP  '+rLap+' / 58':clock(Math.max(0,duration()-s.sessionTime))+'  /  '+sessions[s.stage].toUpperCase();
 $('raceStartLights').innerHTML=$('lights').innerHTML;$('mgrMetric').textContent=mgr.mode.toUpperCase();$('sessionName').textContent=sessions[s.stage]+'  ·  Yas Marina';$('sessionBar').hidden=s.status!=='ready';
 $('tyreHealth').textContent=compounds[mine.t][0]+'  '+Math.round((1-Math.max(...mine.wear))*100)+'%';$('tyreHealth').style.color=colors[mine.t];$('tyreHeat').textContent=Math.round(mine.temp.reduce((a,b)=>a+b)/4)+' °C';
 $('fuelLoad').textContent=mine.fuel.toFixed(1)+' kg';$('fuelRead').textContent=s.fuelMode;$('energyLoad').textContent=Math.round(mine.energy)+'%';$('energyRead').textContent=s.ersMode;
 $('pitRead').textContent=mine.box?'Box this lap':mine.service>0?'Servicing':isRace()?'Lap '+s.stop:'Run plan';
 for(let [id,selected,choices] of [['paceDots',s.pace,['Conserve','Balanced','Attack']],['fuelDots',s.fuelMode,['Lift & coast','Balanced','Push']],['energyDots',s.ersMode,['Harvest','Neutral','Deploy']]]){
   $(id).dataset.level=choices.indexOf(selected)+1;$(id).innerHTML=choices.map((x,i)=>'<i class="'+(i<=choices.indexOf(selected)?'lit':'')+'"></i>').join('');$(id).title=selected;
 }
 for(let b of document.querySelectorAll('#mgrDriver [data-cmd]'))b.disabled=b.dataset.cmd!=='box'&&(mine.excluded||mine.out||mine.finish||s.status==='finished'||(b.dataset.cmd==='pace'&&s.auto==='Engineer'&&isRace()));
 let t=tempModel();$('surfaceState').textContent=t.surface;$('weatherSource').textContent=t.source;$('weatherMode').value=s.weatherMode;$('weatherRoll').hidden=s.weatherMode!=='random';$('weatherRefresh').hidden=s.weatherMode==='random';$('weatherDetails').textContent=t.source+' · '+['Fri 4 Dec','Fri 4 Dec','Sat 5 Dec','Sat 5 Dec','Sat 5 Dec','Sat 5 Dec','Sun 6 Dec'][s.stage]+' · '+t.time+' GST · Wind '+Math.round(t.wind)+' km/h · Cloud '+Math.round(t.cloud)+'%'+(t.source==='Local forecast'?' · Estimated track temperature':'');$('localTime').textContent=t.time+' GST';$('ambientTemp').textContent=t.air+'°C';$('trackTemp').textContent=t.track+'°C';$('mgrGrip').textContent=t.wet>.48?'Very low':t.rubber<.25?'Low':t.rubber<.7?'Normal':'High';
 let towerRows=$('rows').rows;
 for(let j=0;j<field.length;j++){let x=field[j],row=towerRows[j],rival=field[j-1],best=leader.best,txt;
 if(x.out)txt='OUT';else if(isRace()&&x.service>0)txt='PIT';else if(mgr.mode==='Tyres')txt=compounds[x.t][0]+' · '+x.age.toFixed(0)+'L';else if(mgr.mode==='Speed')txt=Math.round(x.v)+' km/h';else if(mgr.mode==='Best lap')txt=lapTime(x.best);else if(mgr.mode==='Last lap')txt=lapTime(x.laps.at(-1)?.t);else if(isRace()){let laps=lapDeficit(x,leader);txt=!j?'Leader':laps?'+'+laps+' Lap'+(laps===1?'':'s'):gap(x,mgr.mode==='Leader'?leader:rival)}else{let ref=mgr.mode==='Leader'?best:rival?.best;txt=!j?lapTime(x.best):x.best&&ref?'+'+(x.best-ref).toFixed(3):'—'}
 row.classList.toggle('blueFlag',isRace()&&x.blueFor!=null&&s.flag==='Green');row.title=x.blueFor!=null?'Blue flag · yield to '+drivers[x.blueFor].code:drivers[x.i].name;if(row.cells[2].textContent!==txt)row.cells[2].textContent=txt;
 }
 const lastClip=s.clips?.at(-1),alert=$('incidentAlert');if(lastClip&&s.elapsed-lastClip.at<90&&!replay){alert.hidden=false;alert.textContent='▶  Replay  /  '+lastClip.ids.map(i=>drivers[i].code).join(' · ');alert.onclick=()=>{mgr.drawer=null;applyPanel();openClip(s.stage,s.clips.length-1)}}else alert.hidden=true;
}
