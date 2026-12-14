// Node-only deterministic tests against the same scripts embedded in the game.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const deviceContext=vm.createContext({});
const classify=vm.runInContext(fs.readFileSync(path.join(__dirname,'src/device.js'),'utf8').split('const device=')[0]+';deviceClass',deviceContext);
for(const [userAgent,platform,maxTouchPoints,expected] of [
 ['Macintosh','MacIntel',5,'tablet'],['iPad','iPad',5,'tablet'],['Android','Linux',5,'tablet'],
 ['iPhone','iPhone',5,'phone'],['Android Mobile','Linux',5,'phone'],
 ['Windows NT','Win32',10,'desktop'],['Macintosh','MacIntel',0,'desktop']
])assert.equal(classify({userAgent,platform,maxTouchPoints},{width:1024,height:768},true),expected);

const sources = ['path', 'monaco-route','shanghai-route', 'circuits', 'teams', 'weather-data', 'monaco-weather','shanghai-weather', 'weather', 'engine', 'monaco-runoff', 'recovery-access', 'incident-replay'].map(name =>
  fs.readFileSync(path.join(__dirname, 'src', name + '.js'), 'utf8'));

function testCircuit(id) {
  assert(['monaco', 'yas','shanghai'].includes(id), 'Unknown circuit '+id);
  console.log('Testing',id);
  const context = vm.createContext({
    THREE: require('./src/three.js'), assert, console, location:{search:'?circuit='+id},
    localStorage: {getItem: () => null, setItem() {}}
  });
  vm.runInContext(sources.join('\n'), context);
vm.runInContext(`
let seed = 67;
Math.random = () => ((seed = Math.imul(seed,1664525) + 1013904223) >>> 0) / 2**32;

function reset(stage=6, count=22, mode='weekend'){
  s=init();
  s.stage=stage;
  s.grid=Array.from({length:22},(_,i)=>i);
  s.weatherMode=mode;
  s.auto='Engineer';
  prepare();
  s.nextEvent=Infinity;
  s.status='running';
  for(const car of s.cars) car.excluded=car.i>=count;
}
function drive(label, steps, dt){
  for(let k=0;k<steps && s.status==='running';k++){
    advance(dt);
    const bodies=s.cars.filter(c=>!c.excluded&&!c.finish&&!clearedFromTrack(c)).map(collisionShape);
    if(safetyCarOnCourse()) bodies.push(collisionShape(null));
    for(let i=0;i<bodies.length;i++){
      const a=bodies[i];
      assert(Number.isFinite(a.x+a.z),label+' invalid position');
      for(let j=0;j<i;j++){
        const b=bodies[j], hit=overlapVector(a,b);
        assert(!hit,label+' contact at step '+k+' between '+a.c?.i+' and '+b.c?.i);
      }
    }
  }
  console.log('OK',label);
}
assert.equal(Object.values(stationWeather.obs).flat().length,isShanghai?458:isMonaco?531:478);
if(isShanghai){
 // A camera looking forward (+Z) sees negative X on its right.
 assert.deepEqual(cornerData.map(c=>c.dir),[-1,-1,1,1,-1,-1,1,-1,1,1,1,-1,-1,-1,-1,1]);
 assert(road(turns[0]).x<0&&road(turns[13]).x>0&&pitRoad(125).x<0);
 for(let d=0;d<L;d++)for(const side of [-1,1]){
  const p=road(d,recoveryBarrierOffset(d,side)),q=road(d+1,recoveryBarrierOffset(d+1,side));
  assert((q.x-p.x)*Math.sin(p.yaw)+(q.z-p.z)*Math.cos(p.yaw)>0,'folded barrier '+d);
 }
}
assert.equal(L, isShanghai?5451:isMonaco?3337:5281);
assert.equal(turns.length,isMonaco?19:16);
assert.equal(shelteredSection('track',1640),isMonaco);
assert.equal(shelteredSection('pit',425),!isMonaco&&!isShanghai);
// Positive local X points from a seated engineer to the timing screens.
for(let j=0;j<11;j++){
  const d=garageCentre(j),desk=pitWallFrame(d),garage=pitRoad(d,pitBoxSide*garageScale*18);
  const lateral=(garage.x-desk.x)*Math.cos(desk.yaw)-(garage.z-desk.z)*Math.sin(desk.yaw);
  assert(lateral < -2.56,'garage behind the engineers at team '+j);
  if(isMonaco){
    const middle=localGarage(desk,-.8,0),base=pitRoad(d,-5.95);
    assert(Math.hypot(middle.x-base.x,middle.z-base.z)<1e-6,'platform moved');
  }
}
if(isMonaco){
  for(const [d,v,turn] of [[178,167,1],[1074,155,5],[2066,134,10],[2690,153,15]]){
    reset();
    const c=s.cars[2];
    Object.assign(c,{d:L+d,v,lane:raceLane(d,c.i)});
    incident('failure',c);
    assert.equal(c.runoff.path.turn,turn);
    s.elapsed+=c.runoff.seconds+.01;
    const p=pose(c),stop=monacoRoute.exits.find(r=>r.turn===turn).stop;
    assert(Math.hypot(p.x-stop[0],p.z-stop[1])<.01,'missed escape road');
    s.elapsed+=19;
    assert(roadsideLift(c).lift>0);
    const plan=recoveryPlan(c);
    assert.equal(plan.gate.turn,turn);
    s.elapsed=c.runoff.at+c.runoff.seconds+plan.end-.03;
    const load=pose(c),g=plan.gate;
    assert((load.x-g.x)*g.nx+(load.z-g.z)*g.nz>2,'car must be beyond gate before removal');
    s.elapsed+=.1;
    assert(clearedFromTrack(c));
  }
}
{
  const oldSeed=seed;
  reset(0);
  const before=JSON.stringify(s);
  for(const kind of ['axle','wing','failure']){
    const clip=sampleIncident(kind),event=clip.damage[0];
    assert.equal(JSON.stringify(s),before,'demo must preserve the weekend');
    assert.equal(clip.frames.length,91);
    assert.equal(replayEnd({demo:kind,clip}),clip.at+clip.length);
    assert.equal(event.broken?.kind??'failure',kind);
    if(event.runoff){
      const plan=recoveryPlan(event);
      assert(clip.length>=event.runoff.seconds+plan.end+2.59,'gate must close');
      assert.equal(replayStageLabel(clip,clip.at+clip.length),'CAR REMOVED');
    }
    if(event.broken){
      const part=event.broken;
      assert(part.arrival>3&&part.clearAt>part.arrival);
      assert(clip.length>=part.clearAt+1.49);
    }
  }
  for(const kind of ['wing','endplate']){
    reset(6,1);
    const c=s.cars[0];
    Object.assign(c,{d:L+pitStart-148,v:148,lane:-.75,damage:.008});
    s.elapsed=100;
    incident(kind,c);
    assert(c.box&&c.broken.side===-1);
    assert.equal(s.flag,'Yellow');
    assert(s.until>=s.elapsed+c.broken.clearAt);
    let inspected=false;
    for(let i=0;i<2200&&!c.stops;i++){
      advance(.05);
      if(c.service>0){
        inspected=true;
        assert(Math.abs(rawPose(c).yaw-pitRoad(stall(c.i),boxLane).yaw)<.001);
        assert(Math.abs(c.lane-boxLane)<.001);
      }
    }
    assert(inspected);
    assert(c.serviceLength>7.2&&c.stops===1);
    assert.equal(c.broken,null);
    assert(Math.abs(c.damage-.008)<1e-8,'unrelated floor damage remains');
    assert.equal(s.clips[0].damage[0].broken.kind,kind,'repair cannot change old replay');
  }
  console.log('OK',recoveryGates().length,'service gates, damage, repairs and replay');
  seed=oldSeed;
}
for(const d of [pitStart,pitEnd]){
  const p=road(d,d===pitStart?entryLane:mergeLane),q=pitRoad(d);
  assert(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.001,'pit and track must meet');
}
assert.equal(weatherColumns([[0,22,30,0,5,354],[10,22,30,0,5,6]],5)[4],0);
for(let stage=0;stage<7;stage++){
  reset(stage,22,'shower');
  const timeline=forecastWeather();
  assert(timeline.some(w=>w.wet>.3));
  assert(timeline.at(-1).wet<.09);
  assert(timeline.every(w=>w.edge.every((depth,i)=>depth>=w.line[i])));
  s.elapsed=480;
  assert.equal(raceWeather().wet,timeline[16].wet);
  s=JSON.parse(JSON.stringify(s));
  weatherTimeline=null;
  assert.equal(raceWeather().wet,timeline[16].wet);
}
for(let stage=0;stage<7;stage++){
 reset(stage,22,'clear');
 const time=sessionHour(),minute=raceWeather().time;
 assert(forecastWeather().every(w=>!w.hasWater&&w.rain===0&&w.cloud<7));
 s.weatherMode='storm';
 assert(forecastWeather().every(w=>w.hasWater&&w.wet>.70));
 assert.equal(sessionHour(),time);
 assert.equal(raceWeather().time,minute);
 s.weatherMode='clear';applyGridWeather();
 assert.equal(s.weatherWet,0);
 assert.equal(sessionHour(),time);
}
reset(6,22,'clear');
for(const c of s.cars){c.zone=1;c.aeroTravel=1}
s.weatherMode='storm';applyGridWeather();
assert(s.rainLock&&s.cars.every(c=>!c.zone&&!c.aeroTravel));
assert.equal(zoneAt(115),0);
assert(s.log[0].text.includes('disabled')||isMonaco);
s.weatherMode='clear';applyGridWeather();
assert(!s.rainLock);
assert.equal(zoneAt(115)>0,!isMonaco);
if(isShanghai){
 s.weatherMode='random';s.weatherSeed=15;applyGridWeather();
 const outlook=weatherOutlook();
 assert.equal(outlook.now,'Cloudy');
 assert(outlook.minutes>0&&outlook.minutes<=20&&outlook.sector);
 s.elapsed=outlook.minutes*60;applyGridWeather();
 assert(s.rainLock);
}
reset(6,22,'storm');
s.status='ready';
applyGridWeather();
assert.equal(s.cars[s.id].t,4);
s.weatherMode='weekend';
applyGridWeather();
assert(s.cars[s.id].t<3);
if(isShanghai){
 for(const hz of [40,60]){
  reset(6,1,'clear');s.elapsed=95;
  const car=s.cars[0];Object.assign(car,{d:L+4500,v:322,lane:raceLane(4500,0),bodyYaw:null});
  let lastTurn=0;
  for(let i=0;i<12*hz&&car.d<L+4920;i++){
   const before=rawPose(car);advance(1/hz);
   if(car.d<L+4750)continue;
   const after=rawPose(car),delta=after.yaw-before.yaw;
   const kph=Math.hypot(after.x-before.x,after.z-before.z)*hz*3.6;
   const turn=Math.atan2(Math.sin(delta),Math.cos(delta))*hz;
   assert(Math.abs(kph-car.v)<.18,'T14 travel must follow wheel speed');
   assert(Math.abs(turn-lastTurn)<.7,'T14 steering discontinuity');
   lastTurn=turn;
  }
  assert(car.d>L+4919,'car stuck in Shanghai hairpin')
 }
 console.log('OK Shanghai T14 motion and steering');
}
reset(0);
drive('garage exit',1500,.1);
assert(s.cars.every(c=>c.road==='track'));
reset(6,3);
s.elapsed=13;
for(let i=0;i<3;i++) Object.assign(s.cars[i],{d:L+turns[5]-65+i*.2,v:151,lane:(i-1)*2.32});
drive('three abreast into T6 and T7',600,1/60);
reset(6,2);
s.elapsed=13;
Object.assign(s.cars[0],{d:L+pitEnd-25,v:95,lane:0,road:'pit',served:true});
Object.assign(s.cars[1],{d:2*L+pitEnd-53,v:250,lane:mergeLane});
drive('pit exit with a lapping car',200,1/60);
reset();
s.elapsed=80;
for(const c of s.cars) Object.assign(c,{d:3*L+pitStart-140-c.i*11,v:140,lane:c.i%2?2.2:-2.2,box:true});
drive('all 22 pit together',1300,.08);
assert(s.cars.every(c=>c.stops>=1));
reset();
s.elapsed=178;
for(const c of s.cars) Object.assign(c,{d:3*L+turns[4]-c.i*11,v:130,lane:c.i%2?2.2:-2.2});
callFlag('Red',26,s.cars[1]);
drive('red flag and restart',6300,.08);
assert.equal(s.flag,'Green');
// A neutralised field should reach road speed on a clear straight without
// leaving the first car behind, slow for tight corners, then restart.
reset();
s.elapsed=200;
const straightStart=isShanghai?3700:isMonaco?1480:1870;
for(const c of s.cars)Object.assign(c,{d:2*L+straightStart-c.i*14,v:140,lane:0});
callFlag('Safety car',190,s.cars[2]);
Object.assign(s.safety,{phase:'queue',d:2*L+straightStart+16,speed:137});
let fastFor=0,largestGap=0;
for(let i=0;i<6000&&s.flag==='Safety car';i++){
 advance(.1);
 if(s.safety.phase!=='queue')continue;
 if(s.safety.speed>=149.99)fastFor+=.1;
 largestGap=Math.max(largestGap,mod(s.safety.d-order()[0].d,L));
}
assert(fastFor>=10,'safety car did not reach straight-line pace');
assert(largestGap<30,'leader lost touch with safety car');
assert.equal(s.flag,'Green');
assert.equal(safetyPace({v:0},60,170),0);
assert.equal(safetyCruise(straightStart+150,true),150);
if(isMonaco)assert(safetyCruise(turns[5])<55);
console.log('OK safety car pace and restart',fastFor.toFixed(1)+'s at 150+ km/h',largestGap.toFixed(1)+'m peak lead');
seed=13;
for(const mode of ['weekend','random','clear','shower','storm']){
  reset(6,22,mode);
  drive(mode+' race',8500,.2);
  assert(order()[0].d>11*L);
}

s=init();
for(let phase=0;phase<7;phase++){
  s.stage=phase;
  if(isQ()) s.tyre=0;
  if(isRace()) s.tyre=1;
  prepare();
  s.status='running';
  for(let n=0;n<120000&&s.status==='running';n++) advance(.22);
  assert.equal(s.status,'finished','timeout '+sessions[phase]);
  const result=order();
  assert.equal(result.length,[22,22,22,22,16,10,22][phase]);
  if(phase===5) assert.equal(new Set(s.grid).size,22);
  if(isRace()){
    assert.equal(result[0].completed,isShanghai?56:isMonaco?78:58);
    assert(s.cars.some(c=>c.stops>0));
  }else{
    assert(s.sessionTime>=duration());
    assert(result.some(c=>c.laps.filter(r=>!r.tag).length>1));
    for(const c of result) for(const r of c.laps) if(r.tag!=='RED'){
      assert(Math.abs(r.p.reduce((a,b)=>a+b,0)-r.t)<.00001,'sector sum');
    }
  }
  console.log('OK',sessions[phase],clock(s.elapsed),lapTime(result[0].best));
}
`, context);
}
for(const id of process.argv.length>2?process.argv.slice(2):['monaco','yas','shanghai']) testCircuit(id);
