const weekendMinutes = circuit.minutes;
const weatherSessions = circuit.sessions;
const stationWeather = circuit.weather();
const weatherModes = [
 ['weekend','Race weekend'], ['random','Random'],
 ['clear','Clear skies'], ['shower','Passing shower'], ['storm','Heavy rain']
];
const weatherEpoch = circuit.epoch;
const weatherCacheKey = circuit.id+'26-weather-observations-2';
let weatherExtra = {};
try { weatherExtra = JSON.parse(localStorage.getItem(weatherCacheKey) || '{}') || {} } catch {}

// Observation columns: local minute, air °C, asphalt °C, rain flag, km/h,
// bearing from north, relative humidity and pressure in hPa.
function weatherColumns(samples,t){
 let lo=0,hi=samples.length-1;
 while(lo+1<hi){
  const mid=(lo+hi)>>1;
  if(samples[mid][0]>t)hi=mid;else lo=mid;
 }
 const a=samples[lo],b=samples[hi],f=clamp((t-a[0])/(b[0]-a[0]||1),0,1);
 return a.slice(1).map((v,i)=>i===4?mod(v+(mod(b[i+1]-v+180,360)-180)*f,360):mix(v,b[i+1],f));
}
function weatherRandom(seed,k){
 let v=Math.imul(k+1,0x45d9f3b)^seed;
 v=Math.imul(v^(v>>>16),0x27d4eb2d);
 return ((v^(v>>>15))>>>0)/4294967296;
}
function weatherTime(t){
 const minutes=mod(Math.floor(t+.00001),1440);
 return [Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function surfaceName(wet){return wet>.70?'Standing water':wet>.45?'Wet':wet>.08?'Damp':'Dry'}
function windName(degrees){
 return ['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees/45)%8];
}
// Monaco uses east and south for X and Z. Yas uses a rotated survey grid.
// Information panels report wind FROM a compass bearing; motion uses its inverse.
function weatherVector(bearing,speed){
 const angle=(bearing+(isMonaco?-90:isShanghai?-167.7:9.5))*Math.PI/180;
 return {x:-Math.cos(angle)*speed,z:-Math.sin(angle)*speed};
}

const weatherSections=36;
const rainThreshold=.08;
const rainDetected=rainfall=>rainfall.some(rate=>rate>rainThreshold);
function applyConditions(w){
 s.weatherWet=w.wet;s.weatherTrack=w.track;
 const disabled=w.raining;
 if(disabled===s.rainLock)return;
 const changed=s.rainLock!=null;
 s.rainLock=disabled;
 if(disabled){
  for(const c of s.cars){c.zone=0;c.aeroTravel=0}
 }
 if(!isMonaco&&(changed||disabled)){
  s.aeroNoticeUntil=s.elapsed+5.5;
  note(disabled?'Rain detected. Active aero disabled for all cars.':'Rain has stopped. Active aero available in eligible zones.')
 }
}
function weatherOutlook(){
 const frames=forecastWeather(),current=frames[0];
 const i=frames.findIndex(w=>w.raining!==current.raining);
 const now=current.raining?(current.rain>=7?'Heavy rain':'Rain'):current.cloud>=62?'Cloudy':current.cloud>28?'Partly cloudy':'Clear';
 const minutes=i>0?Math.ceil(i/2):null;
 const sector=i>0&&!current.raining?weatherSites[frames[i].rainfall.findIndex(rate=>rate>rainThreshold)].sector+1:null;
 const change=current.raining?'Stops':'Rain';
 const short=minutes?change+' in '+minutes+'m':current.raining?current.rain.toFixed(1)+' mm/h':'Dry next 20m';
 const sentence=minutes?(current.raining?'Rain expected to stop in '+minutes+' min.':'Rain expected in '+minutes+' min, first in S'+sector+'.'):(current.raining?'Rain continuing for at least 20 min.':'No rain expected for 20 min.');
 return {now,short,sentence,minutes,sector}
}
const weatherTicksPerMinute=10;
let weatherSites,weatherTimeline,weatherNow;
function weatherAtmosphere(t){
 const hour=mod(t,1440)/60;
 const elapsed=t-weekendMinutes[s.stage];
 const seed=s.weatherSeed||1;
 const mode=s.weatherMode;
 let [air,rain,cloud,wind]=weatherColumns(stationWeather.hourly,t);
 const normalTemp=isShanghai?14:isMonaco?21:25;
 let heading=291,humidity=clamp(62-(air-normalTemp)*3+cloud*.13,34,95),pressure=1014;
 let track,source='Local forecast',showers=[];
 if(mode==='weekend'){
  const id=weatherSessions[s.stage],obs=weatherExtra[id]||stationWeather.obs[id];
  if(obs?.length&&t>=obs[0][0]-1&&t<=obs[obs.length-1][0]+2){
   let flag;
   [air,track,flag,wind,heading,humidity,pressure]=weatherColumns(obs,t);
   // OpenF1 reports a rain flag, not a rain rate.
   rain=flag>.5?Math.max(.6,rain):0;
   source='Circuit observation';
  }else if(obs?.length&&t>obs.at(-1)[0]){
   const row=obs.at(-1),blend=Math.exp(-(t-row[0]-2)/25);
   const estimated=air+1.8+13.5*Math.max(0,Math.cos((hour-13.5)*Math.PI/14))*(1-cloud*.0081);
   track=mix(estimated,row[2],blend);
   air=mix(air,row[1],blend);
   wind=mix(wind,row[4],blend);
   heading=row[5];humidity=mix(humidity,row[6],blend);pressure=mix(pressure,row[7],blend);
  }
 }else{
  const k=Math.floor(t/28),f=tunnelSmooth(0,1,t/28-k);
  const drift=salt=>mix(weatherRandom(seed,k+salt),weatherRandom(seed,k+1+salt),f);
  heading=242+109*drift(73);
  wind=7+17*drift(47);
  pressure=1007+10*drift(125);
  cloud=15+64*drift(95);
  rain=0;
  source='Generated weekend';
  if(mode==='clear'){
   cloud=2+4*drift(95);
   wind=5+10*drift(47);
   source='Clear skies';
  }else if(mode==='shower'){
   // Short Q sessions still have a wet/dry crossover before the flag.
   const short=s.stage>=3&&s.stage<=5;
   showers.push({age:elapsed-(short?4.6:7.8),span:short?4.6:6.4,peak:short?11.2:10.1,bearing:281});
   source='Passing shower';
  }else if(mode==='storm'){
   rain=10.5+4.1*drift(118);
   cloud=98;
   wind+=10;
   source='Heavy rain';
  }else{
   // Advect distinct cells over the circuit. Sampling an absolute weekend
   // clock also preserves a passing front between Q1, Q2 and Q3.
   const cell=Math.floor(t/34);
   for(let i=cell-1;i<=cell+1;i++){
    if(weatherRandom(seed,i+358)<.48)continue;
    const peak=2+weatherRandom(seed,i+462)*8;
    const age=t-i*34-8-18*weatherRandom(seed,i+579);
    showers.push({age,span:6+8*weatherRandom(seed,i+637),peak,bearing:244+88*weatherRandom(seed,i+770)});
   }
  }
  for(const cell of showers){
   const cover=1-tunnelSmooth(.4,1.52,Math.abs(cell.age)/cell.span);
   const bank=tunnelSmooth(-2.5,-1.25,cell.age/cell.span)*(1-tunnelSmooth(-1.2,-.6,cell.age/cell.span));
   cloud=mix(cloud,Math.max(cloud,82),bank);
   cloud=mix(cloud,97,cover);
   wind+=cover*5;
  }
  pressure-=Math.max(0,cloud-64)*.08;
  air=normalTemp-.3+3.6*Math.cos((hour-14)*Math.PI/12)+2.6*drift(184)-cloud*.039;
  humidity=clamp(43+cloud*.46-(air-normalTemp)*2.1,34,98);
  if(mode==='shower')heading=281+(drift(30)-.5)*18;
 }
 if(track==null)track=air+1.8+13.5*Math.max(0,Math.cos((hour-13.5)*Math.PI/14))*(1-cloud*.0081);
 for(const cell of showers)cell.vector=weatherVector(cell.bearing,1);
 return {air,track,rain,wind,cloud,heading,humidity,pressure,showers,source};
}

function weatherRainAt(atmosphere,x,z){
 let rate=atmosphere.rain;
 for(const cell of atmosphere.showers){
  const along=x*cell.vector.x+z*cell.vector.z;
  const cross=x*cell.vector.z-z*cell.vector.x;
  const phase=(cell.age-along/280)/cell.span;
  const intensity=1-tunnelSmooth(.04,1,Math.abs(phase));
  rate+=cell.peak*intensity*(.84+.16*Math.cos(cross*.0042+cell.age*.17));
 }
 return rate;
}

// Integrate an effective water film in mm. Drainage depends on the local
// camber and exposure; the traffic-polished corridor clears faster than its edges.
// Six-second samples are shared by physics, the asphalt shader and the forecast.
function weatherStep(t,previous){
 const air=weatherAtmosphere(t);
 const rainfall=new Float32Array(weatherSections);
 const line=new Float32Array(weatherSections),edge=new Float32Array(weatherSections);
 const drying=.004+(100-air.humidity)*.00032+air.wind*.00029+Math.max(0,air.track-24)*.0008;
 const minute=1/weatherTicksPerMinute;
 const timeOnTrack=t-weekendMinutes[s.stage];
 const traffic=tunnelSmooth(0,1.6,timeOnTrack)*(s.stage===5?.45:s.stage===4?.73:1);
 let rain=0,wet=0,peak=0;
 for(let i=0;i<weatherSections;i++){
  const site=weatherSites[i];
  rainfall[i]=site.covered?0:weatherRainAt(air,site.x,site.z);
  const input=rainfall[i]/60;
  const oldLine=previous?.line[i]||0,oldEdge=previous?.edge[i]||0;
  const drain=site.drain;
  const dryLine=drying*(1+.55*traffic)+.063*traffic*oldLine;
  const dryEdge=drying*.64;
  line[i]=clamp(oldLine+minute*(input-dryLine-drain*oldLine),0,1.6);
  edge[i]=clamp(oldEdge+minute*(input-dryEdge-.76*drain*oldEdge),0,1.85);
  const gripWet=filmWetness(line[i]);
  wet+=gripWet;rain+=rainfall[i];peak=Math.max(peak,gripWet);
 }
 // A wet corner matters more for tyre selection than a dry straight of equal length.
 wet=mix(wet/weatherSections,peak,.19);
 rain/=weatherSections;
 const hasWater=edge.some(depth=>depth>0);
 const track=air.track-(air.source==='Circuit observation'?0:wet*3);
 const gust=air.wind*(1.20+.10*Math.sin(t*1.9)+.09*Math.sin(t*.57));
 const vector=weatherVector(air.heading,gust);
 return {...air,track,rain,raining:rainDetected(rainfall),hasWater,wet,peak,gust,vector,t,time:weatherTime(t),surface:surfaceName(wet),line,edge,rainfall};
}
function filmWetness(mm){return clamp(mm/.74,0,1)}
function raceWeather(){
 const tick=Math.floor((s.elapsed||0)*weatherTicksPerMinute/60+.000001);
 const stage=s.stage,mode=s.weatherMode,seed=s.weatherSeed;
 if(!weatherSites){
  weatherSites=Array.from({length:weatherSections},(_,i)=>{
   const d=i*L/weatherSections,p=road(d);
   // Absolute elevation does not drain a hill. Use its local grade instead.
   const factor=isMonaco||isShanghai?Math.min(1,Math.abs(road(d+10).y-road(d-10).y)*.5):Math.abs(p.y);
   return {x:p.x,z:p.z,sector:sector(d),covered:shelteredSection('track',d),drain:.085+.045*Math.sin(d*.007)**2+.065*factor};
  });
 }
 if(!weatherTimeline||weatherTimeline.stage!==stage||weatherTimeline.mode!==mode||weatherTimeline.seed!==seed){
  weatherTimeline={stage,mode,seed,start:-35*weatherTicksPerMinute,frames:[]};
 }
 const {frames,start}=weatherTimeline;
 for(let n=frames.length+start;n<=tick;n++){
  frames.push(weatherStep(weekendMinutes[stage]+n/weatherTicksPerMinute,frames.at(-1)));
 }
 weatherNow=frames[tick-start];
 return weatherNow;
}

function forecastWeather(){
 const current=raceWeather();
 const {frames,start}=weatherTimeline;
 const tick=Math.round((current.t-weekendMinutes[s.stage])*weatherTicksPerMinute);
 const end=tick+20*weatherTicksPerMinute;
 for(let n=frames.length+start;n<=end;n++){
  frames.push(weatherStep(weekendMinutes[s.stage]+n/weatherTicksPerMinute,frames.at(-1)));
 }
 return Array.from({length:41},(_,i)=>frames[tick-start+i*weatherTicksPerMinute/2]);
}
function weatherAtDistance(values,d){
 const f=mod(d,L)*weatherSections/L;
 const i=Math.floor(f);
 return mix(values[i],values[(i+1)%weatherSections],f-i);
}
function localWetness(car){
 const w=weatherNow||raceWeather();
 if(!w.hasWater||shelteredSection(car.road,mod(car.d,L)))return 0;
 if(car.road!=='track')return filmWetness(weatherAtDistance(w.edge,car.d));
 const off=tunnelSmooth(1.05,3.3,Math.abs(car.lane-raceLane(car.d,0)));
 return filmWetness(mix(weatherAtDistance(w.line,car.d),weatherAtDistance(w.edge,car.d),off));
}
function weatherSpeedChange(car,d,straight){
 if(shelteredSection(car.road,d))return 0;
 const w=weatherNow||raceWeather();
 const tangent=tangents[Math.floor(d*samples/L)%samples];
 const tail=tangent.x*w.vector.x+tangent.z*w.vector.z;
 const cross=tangent.x*w.vector.z-tangent.z*w.vector.x;
 let delta=straight?tail*.18:-Math.abs(cross)*.073-tail*.048;
 if(w.peak>.45&&car.t!==4){
  const standing=tunnelSmooth(.5,1,localWetness(car));
  delta-=standing*(car.t===3?10:20)*clamp(car.v/170,.45,1.3);
 }
 return delta;
}

async function refreshObservations(stageId){
 const key=weatherSessions[stageId];
 const resp=await fetch('https://api.openf1.org/v1/weather?session_key='+key,{signal:AbortSignal.timeout(10000)});
 if(!resp.ok)throw Error();
 const rows=await resp.json();
 const data=rows.map(r=>[(Date.parse(r.date)-weatherEpoch)/60000,r.air_temperature,r.track_temperature,r.rainfall,r.wind_speed*3.6,r.wind_direction,r.humidity,r.pressure])
  .filter(row=>row.every(Number.isFinite)).sort((a,b)=>a[0]-b[0]);
 if(!data.length)return false;
 weatherExtra[key]=data;
 weatherTimeline=weatherNow=null;
 try{localStorage.setItem(weatherCacheKey,JSON.stringify(weatherExtra))}catch{}
 return true;
}
function applyGridWeather(){
 const w=raceWeather();
 applyConditions(w);
 if(s.status!=='ready')return;
 // Offer sensible starting tyres after a weather change. Players may still
 // override this in session setup. Never refit a moving car.
 const wetCompound=weatherTyre(w.wet);
 if(s.tyre<3)s.lastSlick=s.tyre;
 s.tyre=wetCompound??(isQ()?0:s.lastSlick??1);
 for(const car of s.cars)fitTyres(car,car.i===s.id?s.tyre:wetCompound??(isQ()?0:car.i%3));
}
