// Use the same event, debris, entry gate and recovery animation in the tour.
// No simulation time elapses in the user's weekend and no save is written.
function sampleIncident(kind){
 const original=s,history=leadIn,stamp=nextSample;
 try{
  const id=s.id,station=isMonaco?(kind==='wing'?2238:kind==='failure'?1074:178):(kind==='wing'?2090:2314);
  const v=kind==='wing'?148:157;
  const cars=s.cars.map(c=>({...c,excluded:true,finish:0,out:false}));
  const c=cars[id];
  Object.assign(c,{d:L+station,road:'track',v,lane:.67,excluded:false,garageMove:null,gridRun:null,returning:false,service:0,damage:0,slide:null,bodyYaw:null,runoff:null,contactX:0,contactZ:0});
  s={...original,cars,stage:0,elapsed:100,flag:'Green',log:[],clips:[],safety:null,formation:null};
  leadIn=[];nextSample=0;
  const start=c.d;
  for(let k=-20;k<0;k++){
   const t=k*.1;
   c.d=start+t*v/3.6;
   leadIn.push({t:100+t,c:cars.map(o=>o===c?sampleCar(c):null)})
  }
  c.d=start;
  incident(kind,c);
  const clip=s.clips[0];
  for(let k=1;k<=70;k++){
   s.elapsed=100+k*.1;
   if(!c.out)c.d=start+v/3.6*(k*.1);
   clip.frames.push([s.elapsed,sampleCar(c)])
  }
  return clip
 }finally{s=original;leadIn=history;nextSample=stamp}
}
function replayEnd(r){
 const clip=r.clip,recorded=clip.frames.at(-1)[0];
 if(!clip.damage)return recorded;
 const limit=clip.at+clip.length;
 if(!r.demo&&r.stageId===s.stage&&s.status!=='finished')return Math.min(limit,Math.max(s.elapsed,recorded));
 return limit
}
function replayStageLabel(clip,t){
 const item=clip.damage?.[0];
 if(!item||t<clip.at)return null;
 const r=item.runoff,age=r?t-r.at-r.seconds:0;
 if(r&&!r.pit){
  if(age<0)return r.path?'ESCAPE ROAD  /  T'+r.path.turn:'STOPPING';
  const plan=recoveryPlan({runoff:r});
  if(age<plan.arrival)return 'MARSHALS ON SCENE';
  if(age<plan.depart)return 'LIFTING CAR';
  if(age<plan.end)return 'RETURNING TO ACCESS GATE';
  return 'CAR REMOVED'
 }
 const b=item.broken;
 if(!b)return null;
 const elapsed=t-b.at;
 return elapsed<1.65?'IMPACT':elapsed<b.arrival?'DEBRIS ON TRACK':elapsed<b.clearAt?'CLEARING DEBRIS':'TRACK CLEAR'
}
