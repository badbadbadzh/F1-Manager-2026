// Node-only deterministic tests against the same scripts embedded in the game.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const context = vm.createContext({
  THREE: require('./src/three.js'), assert, console,
  localStorage: {getItem: () => null, setItem() {}}
});
const sources = ['path', 'teams', 'weather-data', 'weather', 'engine'].map(name =>
  fs.readFileSync(path.join(__dirname, 'src', name + '.js'), 'utf8'));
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
assert.equal(Object.values(weekendWeather.obs).flat().length,478);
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
reset(6,22,'storm');
s.status='ready';
applyGridWeather();
assert.equal(s.cars[s.id].t,4);
s.weatherMode='weekend';
applyGridWeather();
assert(s.cars[s.id].t<3);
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
Object.assign(s.cars[1],{d:2*L+pitEnd-53,v:250,lane:5.35});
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
seed=13;
for(const mode of ['weekend','random','shower','storm']){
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
    assert.equal(result[0].completed,58);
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
