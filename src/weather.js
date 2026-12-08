const weekendMinutes=[810,1020,2310,2520,2546,2566,3900],weatherSessions=[11429,11430,11431,11432,11432,11432,11436];
const weatherEpoch=Date.UTC(2026,11,3,20),weatherCacheKey='yas26-weather-observations-1';
let weatherExtra={},weatherMemo={};
try{weatherExtra=JSON.parse(localStorage.getItem(weatherCacheKey)||'{}')}catch{}
function weatherColumns(samples,t){
 let lo=0,hi=samples.length-1;
 while(lo+1<hi){const mid=(lo+hi)>>1;if(samples[mid][0]>t)hi=mid;else lo=mid}
 const a=samples[lo],b=samples[hi],f=clamp((t-a[0])/(b[0]-a[0]||1),0,1);
 return a.slice(1).map((v,i)=>mix(v,b[i+1],f));
}
function weatherRandom(seed,k){let v=Math.imul(k+1,0x45d9f3b)^seed;v=Math.imul(v^(v>>>16),0x27d4eb2d);return ((v^(v>>>15))>>>0)/4294967296}
function raceWeather(){
 const t=weekendMinutes[s.stage]+(s.elapsed||0)/60,bucket=Math.floor(t*12),mode=s.weatherMode||'weekend',key=[bucket,s.stage,mode,s.weatherSeed,!!weatherExtra[weatherSessions[s.stage]]].join('/');
 if(weatherMemo.key===key)return weatherMemo.value;
 let air,track,rain,cloud,wind,source,wet,day=t%1440/60;
 if(mode==='random'){
  const seed=s.weatherSeed||1,cell=Math.floor(t/36),ease=x=>x*x*(3-2*x),f=ease(t/36-cell);
  const weatherAt=k=>{const humid=weatherRandom(seed,k),cover=100*humid;return [23+4.6*Math.cos((day-14)*Math.PI/12)+4*weatherRandom(seed,k+72)-humid*2,Math.max(0,humid-.65)*16,cover,4+weatherRandom(seed,k+31)*23]};
  const a=weatherAt(cell),b=weatherAt(cell+1);
  [air,rain,cloud,wind]=a.map((v,i)=>mix(v,b[i],f));
  const previous=weatherAt(cell-1)[1],recent=mix(previous,a[1],f);
  wet=clamp(rain*.23+recent*.15,0,1);source='Generated weekend';
 }else{
  const forecast=weatherColumns(weekendWeather.hourly,t);[air,rain,cloud,wind]=forecast;source='Local forecast';wet=clamp(rain*.32+weatherColumns(weekendWeather.hourly,t-35)[1]*.13,0,1);
  const id=weatherSessions[s.stage],obs=weatherExtra[id]||weekendWeather.obs[id];
  if(obs?.length&&t>=obs[0][0]-1&&t<=obs[obs.length-1][0]+2){
   let flag;[air,track,flag,wind]=weatherColumns(obs,t);rain=flag>.5?Math.max(.6,rain):0;
   wet=clamp(flag*.7+weatherColumns(obs,t-12)[2]*.28,0,1);source='Circuit observation';
  }
 }
 if(track==null)track=air+1+13*Math.max(0,Math.cos((day-13.5)*Math.PI/14))*(1-cloud*.0065)-wet*3;
 const value={air,track,rain,wind,cloud,wet,source,time:[Math.floor(day),Math.floor((t%60)+.000001)].map(n=>String(n).padStart(2,'0')).join(':'),surface:wet>.48?'Wet':wet>.08?'Damp':'Dry'};
 weatherMemo={key,value};return value;
}
async function refreshObservations(stageId){
 const key=weatherSessions[stageId],resp=await fetch('https://api.openf1.org/v1/weather?session_key='+key,{signal:AbortSignal.timeout(10000)});
 if(!resp.ok)throw Error();const rows=await resp.json();
 const data=rows.filter(r=>[r.air_temperature,r.track_temperature,r.rainfall,r.wind_speed].every(Number.isFinite)).map(r=>[(Date.parse(r.date)-weatherEpoch)/60000,r.air_temperature,r.track_temperature,r.rainfall,r.wind_speed*3.6]).sort((a,b)=>a[0]-b[0]);
 if(!data.length)return false;weatherExtra[key]=data;weatherMemo={};try{localStorage.setItem(weatherCacheKey,JSON.stringify(weatherExtra))}catch{}return true;
}


function applyGridWeather(){
 const w=raceWeather();s.weatherWet=w.wet;s.weatherTrack=w.track;
 if(s.status==='ready')for(const car of s.cars)if(car.i!==s.id)fitTyres(car,weatherTyre(w.wet)??(isQ()?0:car.i%3));
}
