const powerUnitByTeam=['Mercedes','Red Bull Ford','Ferrari','Mercedes','Red Bull Ford','Ferrari','Audi','Mercedes','Mercedes','Honda','Ferrari'];
// Installation and microphone resonances are small compared with the shared exhaust.
const installationTone=[[830,.7],[1160,1.1],[680,1.15],[1040,-.9],[1480,-.8],[930,.9],[1390,.8],[1080,.75],[760,-.85],[1220,1.1],[710,-.7]];
const shiftPoints=[64,101,141,183,225,266,306,349];
function engineNumbers(c){
 const speed=Math.max(0,c.v),gear=1+shiftPoints.slice(0,7).filter(limit=>speed>limit).length;
 const idle=c.road==='garage'?3600:4100;
 const wheelRpm=12800*speed/shiftPoints[gear-1];
 // The clutch slips away from a standstill; upshifts fall back onto the next gear's ratio.
 const rpm=clamp(Math.max(idle,wheelRpm)+((gear===1&&speed<30)?Math.sin(Math.PI*speed/30)*1400:0),idle,13800);
 return {gear,rpm};
}
function engineMix(speed,rpm,load,overrun){
 // The idle recording is only for a disengaged or slipping clutch.
 const idle=(1-tunnelSmooth(7,30,speed))*(1-tunnelSmooth(4400,6100,rpm));
 const lift=1-tunnelSmooth(.04,.66,load);
 return [idle*(.37+.38*load),(1-idle)*(.36+.67*load),lift*(1-idle)*(overrun?.72:.43)]
}
function readExhaust(ctx,sample,layer){
 const raw=atob(sample.pcm),bytes=Uint8Array.from(raw,ch=>ch.charCodeAt(0)),pcm=new Int16Array(bytes.buffer);
 const buf=ctx.createBuffer(1,pcm.length,32000),out=buf.getChannelData(0);
 for(let i=0;i<out.length;i++)out[i]=pcm[i]/32768;
 if(layer!==0)conditionPassBy(out,buf.sampleRate,sample.pitch);
 return {buf,pitch:sample.pitch};
}
// The trackside recording contains an approach and a receding exhaust every
// half second. Level this envelope once, on decode. The actual camera and
// throttle supply the changes in loudness. Circular windows avoid loop clicks.
function conditionPassBy(samples,rate,pitch){
 const n=samples.length;
 // Our pitch markers track one bank. The combined V6 firing peak is twice
 // that frequency. Roll off the lower order and traffic from the recording.
 const w=Math.tan(Math.PI*1.48*pitch/rate),gain=1/(1+Math.SQRT2*w+w*w);
 const a=2*(w*w-1)*gain,b=(1-Math.SQRT2*w+w*w)*gain;
 let x1=0,x2=0,y1=0,y2=0;
 for(let j=-Math.round(rate*.04);j<n;j++){
  const x=samples[(n+j)%n],y=gain*(x-2*x1+x2)-a*y1-b*y2;
  if(j>=0)samples[j]=y;
  x2=x1;x1=x;y2=y1;y1=y;
 }
 const power=new Float32Array(n),half=Math.round(rate*.035);
 for(let i=0;i<n;i++)power[i]=samples[i]*samples[i];
 let sum=0;
 for(let j=-half;j<=half;j++)sum+=power[(n+j)%n];
 for(let j=0;j<n;j++){
  const rms=Math.sqrt(Math.max(0,sum)/(2*half+1));
  samples[j]*=clamp(.185/(.015+rms),.53,1.65);
  sum+=power[(j+half+1)%n]-power[(n+j-half)%n];
 }
}
// Stereo air rush, tyre spray and individual impacts on the helmet / microphone.
// Each band has a separate source phase and filter, and follows the engine master.
function makeWeatherAudio(ctx,master){
 const rate=ctx.sampleRate;
 let noiseSeed=291;
 const random=()=>{
  noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)>>>0;
  return noiseSeed/4294967296;
 };
 const air=ctx.createBuffer(2,Math.round(rate*3.71),rate);
 const drops=ctx.createBuffer(2,Math.round(rate*5.34),rate);
 for(let channel=0;channel<2;channel++){
  const samples=air.getChannelData(channel),taps=drops.getChannelData(channel);
  for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
  for(let i=0;i<taps.length;i++)taps[i]=(random()-.5)*.10;
  // A soft initial splash and a short resonance of varying pitch and decay.
  for(let j=0;j<1150;j++){
   const offset=Math.floor(random()*taps.length),duration=Math.floor(rate*(.002+.012*random()));
   const pitch=(600+4300*random())*2*Math.PI/rate,level=.08+.64*random()**3;
   for(let n=0;n<duration;n++){
    const pulse=Math.sin(n*pitch)*.68+(random()-.5);
    taps[(offset+n)%taps.length]+=pulse*level*Math.exp(-n*5/duration);
   }
  }
 }
 function layer(buffer,phase,type,frequency){
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain();
  source.buffer=buffer;source.loop=true;
  filter.type=type;filter.frequency.value=frequency;filter.Q.value=.68;
  volume.gain.value=0;
  source.connect(filter);filter.connect(volume);volume.connect(master);
  source.start(ctx.currentTime,phase);
  return {source,filter,volume};
 }
 const wind=layer(air,0,'bandpass',620),spray=layer(air,1.75,'bandpass',2400);
 const rain=layer(drops,.35,'lowpass',4800);
 let driver=-1,transitionEnd=0;
 const smooth=(param,value)=>param.setTargetAtTime(value,ctx.currentTime,ctx.currentTime<transitionEnd?.003:.12);
 return function mixTrackSound(car,cam,distance,inside,external,tunnel,detached=false){
  const id=detached?-1:car.i;
  if(id!==driver){driver=id;transitionEnd=ctx.currentTime+.025}
  const weather=raceWeather();
  const speed=detached||car.out||car.finish||car.excluded||car.recovery?.parked?0:clamp(car.v/300,0,1);
  const exposure=external?1/(1+(distance/35)**1.5):1;
  const garage=camMode==='Garage'||(!external&&car.road==='garage');
  const cover=garage?.18:tunnel?.07:1;
  const surface=speed?localWetness(car)*speed*exposure:0;
  const rainRate=external&&cam&&weather.showers.length?
   weatherRainAt({...weather,rain:0},cam.x,cam.z):detached?weather.rain:weatherAtDistance(weather.rainfall,car.d);
  const rainfall=Math.sqrt(clamp(rainRate/10,0,1));
  const turbulence=1+.09*Math.sin(s.elapsed*3)+.07*Math.sin(s.elapsed*8.1);
  const airspeed=(external?0:speed)+(weather.gust/115)*cover;
  smooth(wind.volume.gain,Math.min(.095,airspeed*.053)*turbulence*(tunnel?.28:1));
  smooth(wind.filter.frequency,440+airspeed*(inside?620:860));
  // Filter the road hiss by wheel speed without changing playback phase.
  // Otherwise the previous driver's speed keeps modulating a camera cut.
  smooth(spray.volume.gain,surface*(inside?.048:.069));
  smooth(spray.filter.frequency,940+speed*(inside?1200:2700));
  smooth(rain.volume.gain,cover*rainfall*(camMode==='Helmet'?.20:inside?.12:.15));
  smooth(rain.filter.frequency,inside?3300:6400);
 };
}

function makeEngineAudio(ctx,destination){
 const master=ctx.createGain(),limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-13;limiter.knee.value=9;limiter.ratio.value=3.5;
 master.gain.value=0;master.connect(limiter);limiter.connect(destination||ctx.destination);
 const cache=new Map();
 function bank(name){if(!cache.has(name))cache.set(name,recordedExhaust[name].map((s,k)=>readExhaust(ctx,s,k)));return cache.get(name)}
 function filter(type,f,q){const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n}
 function voice(){
  const outlet=ctx.createGain(),low=filter('lowpass',5200,.58),rumble=filter('highpass',45,.68),pan=ctx.createStereoPanner();
  const body=filter('peaking',920,.79);outlet.gain.value=0;rumble.connect(low);low.connect(body);body.connect(outlet);outlet.connect(pan);pan.connect(master);
  const delay=ctx.createDelay(.25),wet=ctx.createGain(),damp=filter('lowpass',1800,.55),feedback=ctx.createGain();
  delay.delayTime.value=.081;wet.gain.value=0;feedback.gain.value=.26;
  low.connect(delay);delay.connect(damp);damp.connect(wet);wet.connect(outlet);damp.connect(feedback);feedback.connect(delay);
  return {outlet,low,rumble,pan,wet,feedback,body,layers:[],id:-1,gear:0,unit:'',cutUntil:0};
 }
 const primary=voice(),field=Array.from({length:7},voice);
 function set(p,v,now,slew=.045){p.setTargetAtTime(v,now,slew)}
 // The shift samples and tunnel echo share the voice output. Fade the entire
 // old path on a cut, then give its replacement an empty delay line.
 function release(v){
  const {outlet,pan,feedback,layers}=v;
  const t=ctx.currentTime;
  set(outlet.gain,0,t,.002);
  for(const {source,g} of layers){
   source.onended=()=>{source.disconnect();g.disconnect();feedback.disconnect();pan.disconnect()};
   source.stop(t+.012);
  }
  Object.assign(v,voice());
 }
 function setListener(driver,managed){
  if(primary.id!==-1&&primary.id!==driver)release(primary);
  for(const v of field)if(v.id!==-1&&(v.id===driver||v.id===managed))release(v);
 }
 function loadVoice(v,id,unit,t){
  if(v.id!==-1)release(v);
  v.layers=bank(unit).map(({buf,pitch},k)=>{const source=ctx.createBufferSource(),g=ctx.createGain();source.buffer=buf;source.loop=true;g.gain.value=0;source.connect(g);g.connect(v.rumble);source.start(t,(k*.103+id*.139)%buf.duration);return {source,g,pitch}});
  const [hz,db]=installationTone[id>>1];set(v.body.frequency,hz,t);set(v.body.gain,db,t);v.id=id;v.unit=unit;v.gear=0;v.previousLoad=0;v.cutUntil=0;
 }
 // A short filtered fragment of recorded broadband exhaust supplies the clutch
 // transient and pressure release. Envelopes run on the audio clock between frames.
 function mechanical(v,unit,t,downshift,lift=false){
  const source=ctx.createBufferSource(),shape=ctx.createGain(),bp=filter('bandpass',lift?2350:downshift?870:1210,lift?.52:.84);
  const sample=bank(unit)[2].buf;source.buffer=sample;source.playbackRate.value=lift?1.35:.69;
  const duration=lift?.145:.071;shape.gain.setValueAtTime(.0001,t);shape.gain.exponentialRampToValueAtTime(lift?.19:.28,t+.005);
  shape.gain.exponentialRampToValueAtTime(.0001,t+duration);source.connect(bp);bp.connect(shape);shape.connect(v.low);
  source.start(t,sample.duration*.31);source.stop(t+duration+.015);source.onended=()=>{source.disconnect();bp.disconnect();shape.disconnect()};
 }
 function drive(v,c,opts){
  const t=ctx.currentTime;if(!c){if(v.id!==-1)release(v);return}
  const unit=powerUnitByTeam[c.i>>1];if(v.id!==c.i||v.unit!==unit)loadVoice(v,c.i,unit,t);
  const {gear,rpm}=engineNumbers(c),load=c.road==='garage'?.13:clamp((c.throttle??.6)+c.v/1300-(c.brake||0)*.86,0,1);
  const fresh=!v.gear,shifted=!fresh&&gear!==v.gear&&t>=v.cutUntil;
  if(shifted){mechanical(v,unit,t,gear<v.gear);v.cutUntil=t+(gear>v.gear?.060:.088);v.up=gear>v.gear}
  if(!shifted&&v.previousLoad>.72&&load<.30&&c.v>110)mechanical(v,unit,t,false,true);v.previousLoad=load;
  v.gear=gear;const inShift=t<v.cutUntil,cut=inShift&&v.up?.19:1,blip=inShift&&!v.up?1.105:1;
  const hz=(rpm/40)*opts.doppler*blip;
  const amps=engineMix(c.v,rpm,load,inShift&&!v.up);
  // Attack at the actual RPM, including newly audible opponents. Starting
  // every source at its native rate adds a low chirp on each camera change.
  v.layers.forEach((l,k)=>{
   const rate=hz/l.pitch*(k===2?.985:1);
   if(fresh)l.source.playbackRate.setValueAtTime(rate,t);
   else set(l.source.playbackRate,rate,t,shifted?.009:.024);
   set(l.g.gain,amps[k]*(k===2?1:cut),t,inShift||k===0?.006:.023)
  });
  const cutoff=52+tunnelSmooth(5100,10500,rpm)*hz*1.02;
  if(fresh)v.rumble.frequency.setValueAtTime(cutoff,t);
  else set(v.rumble.frequency,cutoff,t,.024);
  set(v.low.frequency,opts.lowpass*(.66+.34*load),t,.044);set(v.wet.gain,opts.tunnel?.30:0,t,.048);
  set(v.outlet.gain,opts.volume,t,.048);set(v.pan.pan,opts.pan,t,.065);
 }
 let lastGrid=null,lastLamp=0,lastOrigin=-1;
 function startSignal(count,origin,grid){
  if(lastGrid!==grid||lastOrigin!==origin){lastGrid=grid;lastOrigin=origin;lastLamp=0}
  if(count!==lastLamp&&count>0){
   const t=ctx.currentTime,osc=ctx.createOscillator(),env=ctx.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(835,t);osc.frequency.exponentialRampToValueAtTime(800,t+.09);
   env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(.25,t+.006);env.gain.exponentialRampToValueAtTime(.0001,t+.145);
   osc.connect(env);env.connect(master);osc.start(t);osc.stop(t+.15);osc.onended=()=>{osc.disconnect();env.disconnect()}
  }
  lastLamp=count
 }
 const mixTrackSound=makeWeatherAudio(ctx,master);
 return {ctx,master,primary,mixTrackSound,nearby:field[0],field,drive,setListener,startSignal,mute(){set(master.gain,0,ctx.currentTime,.024)}};
}
async function audioToggle(){
 if(!sound)sound=makeEngineAudio(new AudioContext());
 await sound.ctx.resume();sounding=!sounding;$('audio').textContent='Engine sound · '+(sounding?'On':'Off');const quick=$('soundQuick');quick.setAttribute('aria-pressed',String(sounding));quick.title=sounding?'Mute engine audio':'Enable engine audio';quick.setAttribute('aria-label',quick.title);updateSound();
}
function updateSound(){
 if(!sound)return;
 const c=s.cars[focus];if(!sounding||replay||fast||s.status!=='running'||!c){sound.mute();return}
 const p=pose(c),cam=worldUpdate?.listener,inside=camMode==='Cockpit'||camMode==='Helmet';
 // Fixed scenic cameras and free flight can be far away from the driver
 // highlighted on the tower. Hear the passing field at the camera there.
 const overview=camMode==='Timing map'||camMode==='Circuit map';
 const detached=overview||circuit.tour.includes(camMode)||['Free camera','Safety car','Finish line','Pit wall'].includes(camMode);
 const external=detached||['Broadcast','Trackside','Garage','Pit box'].includes(camMode);
 const driver=detached||c.out||c.finish||c.excluded||c.recovery?.parked?null:c;
 sound.setListener(driver?.i,s.id);
 const velocity=c.v/3.6;
 function perspective(car,q){
  if(!cam)return {dist:12,pan:0,doppler:1};
  const dx=cam.x-q.x,dz=cam.z-q.z,dist=Math.max(2,Math.hypot(dx,dz,cam.y-q.y-elevation(q.x,q.z)));
  const radial=car.v/3.6*(Math.sin(q.yaw)*dx+Math.cos(q.yaw)*dz)/dist;
  const relative=external?radial:car===c?0:radial-velocity*(Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz)/dist;
  return {dist,pan:clamp((-dx*cam.rightX-dz*cam.rightZ)/dist,-.83,.83),doppler:clamp(343/(343-relative),.77,1.31)};
 }
 const listener=perspective(c,p);
 sound.master.gain.setTargetAtTime(.88,sound.ctx.currentTime,.04);
 const tunnel=detached?camMode==='Tunnel':c.road!=='garage'&&shelteredSection(c.road,mod(c.d,L));
 sound.mixTrackSound(c,cam,listener.dist,inside,external,tunnel,detached);
 sound.startSignal(startLampCount(),s.formation?.lightsAt||0,s.cars);
 sound.drive(sound.primary,driver,{volume:external?.8/(1+listener.dist/58):inside?.80:.87,pan:external?listener.pan:0,doppler:listener.doppler,lowpass:inside?4700:external?7000/(1+listener.dist/380):7900,tunnel});
 const candidates=[],atSpeed=driver?tunnelSmooth(48,110,driver.v):0;
 // The 2D timing map has no moving microphone. Its last 3D camera position
 // is stale, so leave only the race signal and weather on the overview.
 for(const car of overview?[]:s.cars){
  // The managed car can only be heard as the selected foreground driver.
  if(car===driver||car.i===s.id||car.out||car.excluded||car.finish||car.road==='garage'||car.recovery?.parked)continue;
  const point=pose(car),near=perspective(car,point);
  if(near.dist>=290)continue;
  // Don't carry the sound of stationary cars or pit stops along a straight.
  // Preserve slow traffic at a stationary microphone and on the starting grid.
  let level=(1-tunnelSmooth(140,290,near.dist))*(1-atSpeed*(1-tunnelSmooth(30,85,car.v)));
  if(driver&&driver.road!==car.road)level*=1-atSpeed*.95;
  const covered=shelteredSection(car.road,mod(car.d,L));
  if(covered!==tunnel)level*=.18;
  if(driver&&isMonaco&&driver.road==='track'&&car.road==='track'){
   // Buildings separate nearby streets at different points of the lap.
   const along=Math.abs(mod(driver.d-car.d+L/2,L)-L/2);
   level*=1-.94*tunnelSmooth(85,230,along-near.dist);
  }
  if(level<.01)continue;
  const rank=near.dist*(sound.field.some(v=>v.id===car.i)?.84:1)/level;
  candidates.push({car,near,rank,level,covered})
 }
 const audible=candidates.sort((a,b)=>a.rank-b.rank).slice(0,sound.field.length);
 const selected=new Set(audible.map(a=>a.car.i)),used=new Set();
 for(const {car,near,level,covered} of audible){
  const voice=sound.field.find(v=>v.id===car.i)||sound.field.find(v=>!selected.has(v.id)&&!used.has(v));used.add(voice);
  sound.drive(voice,car,{volume:level*(inside?.30:.51)/(1+(near.dist/(inside?29:38))**1.48),pan:near.pan,doppler:near.doppler,lowpass:(inside?4250:7600)/(1+near.dist/230),tunnel:covered})
 }
 for(const voice of sound.field)if(!used.has(voice))sound.drive(voice,null,{});
}
