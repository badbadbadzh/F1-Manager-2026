/* Pit buildings. The 22 m Yas module is mirrored and compressed at Monaco.
   +u faces the pit lane, +v follows the direction of traffic. */
const pitFinishes = [
  ['#1b2930','#00d2b6','#202b32'], ['#172444','#eb3640','#192441'],
  ['#b70824','#ffcc3a','#c30820'], ['#f47d07','#69c6ed','#f47d07'],
  ['#e3e9fa','#2945d8','#354cca'], ['#e5eaef','#d72231','#252a31'],
  ['#36383a','#ff4526','#303338'], ['#173977','#fa96bd','#214a92'],
  ['#102865','#3db8ff','#143d90'], ['#00524b','#c6ed51','#056057'],
  ['#25262a','#cab593','#2f3034']
];

function pitServiceProgress(car) {
  const recovery = car.recovery;
  if (recovery?.parked && recovery.fitAt != null)
    return clamp((s.elapsed - recovery.fitAt) / 3, 0, 1);
  return car.service > 0 ? clamp(1 - car.service / (car.serviceLength || 3), 0, 1) : -1;
}

function pitServiceCompound(car, fitted) {
  if (car.recovery?.fitted) return fitted ? car.t : car.recovery.previousTyre ?? car.t;
  if (!fitted || car.served) return car.t;
  if (isRace()) return nextCompound(car);
  if (car.i === s.id) return s.tyre;
  return weatherTyre(s.weatherWet || 0) ?? (isQ() ? 0 : (car.stint + 1) % 3);
}

function pitCanvas(width, height) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return [c.getContext('2d'), map];
}

// One set of printed panels per constructor, shared between the work bays,
// the pit-wall gantry and the driver's overhead station.
function pitGraphics(team) {
  const [base, accent] = pitFinishes[team];
  const [ctx,map] = pitCanvas(1536, 768);
  const paper = team === 4 || team === 5;
  const ink = paper ? '#132241' : '#fbfcfd';
  const name = teams[team][0].toUpperCase();
  const text = (word, x, y, size, width, color, align='left') => {
    ctx.font = 'italic 900 ' + size + 'px Arial';
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(word, x, y, width);
  };
  const box = (color,x,y,w,h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  };
  function draw(logo) {
    function badge(x,y,size) {
      if (!logo) return;
      const scale = size / Math.max(logo.width,logo.height);
      ctx.drawImage(logo,x-logo.width*scale*.5,y-logo.height*scale*.5,logo.width*scale,logo.height*scale);
    }
    box('#11161d',0,0,1536,768);
    box(base,0,0,1536,184);
    box(accent,0,174,1536,10);
    ctx.save();
    ctx.transform(1,0,-.65,1,0,0);
    for(let i=0;i<7;i++) box('rgba(0,0,0,.18)',1280+44*i,0,25,174);
    ctx.restore();
    badge(127,87,151);
    text(name,255,129,112,992,ink);
    text(circuit.short.toUpperCase(),765,334,100,1200,'#f9fafb','center');
    box(isMonaco?'#d7193d':'#00c4c7',0,375,1536,8);
    for (let n=0;n<2;n++) {
      const i=team*2+n,x=768*n;
      const surname=drivers[i].name.split(' ').pop().toUpperCase();
      box(base,x,384,768,188);
      box(accent,x+15,397,7,152);
      text(nums[i],x+48,513,104,145,ink);
      text(surname,x+238,501,74,491,ink);
      box(ink,x+211,421,3,111);
      box('#10151b',x,576,768,192);
      badge(x+96,672,135);
      text(surname,x+203,668,55,390,'#fff');
      text(nums[i],x+724,706,99,115,teams[team][1],'right');
      text(name,x+203,719,28,365,'#aabac5');
      box(base,x,752,768,16);
    }
    map.needsUpdate=true;
  }
  draw(null);
  const logo=new Image();
  logo.onload=()=>draw(logo);
  logo.src=logos[teamKey(teams[team][0])];
  return map;
}

function garageFloor() {
  const [ctx,map]=pitCanvas(1024,1024);
  const gradient=ctx.createLinearGradient(0,0,1024,0);
  for (const [x,col] of [[0,'#30363e'],[.18,'#545c63'],[.42,'#969da2'],[.68,'#a8aeb4'],[.86,'#787f87'],[1,'#6c747b']])
    gradient.addColorStop(x,col);
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,1024,1024);
  const pixels=ctx.getImageData(0,0,1024,1024);
  let grain=1171;
  for(let i=0;i<pixels.data.length;i+=4) {
    grain=(Math.imul(grain,1664525)+1013904223)>>>0;
    const n=(grain>>>27)*.45-7;
    for(let j=0;j<3;j++)pixels.data[i+j]+=n;
  }
  ctx.putImageData(pixels,0,0);
  ctx.lineWidth=1.2;
  ctx.strokeStyle='rgba(22,28,35,.46)';
  ctx.beginPath();
  for(let i=0;i<1024;i+=48) {
    ctx.moveTo(0,i);ctx.lineTo(1024,i);
  }
  for(let i=0;i<1024;i+=64) {
    ctx.moveTo(i,0);ctx.lineTo(i,1024);
  }
  ctx.stroke();
  function pool(x,y,w,h,color) {
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    const g=ctx.createRadialGradient(0,0,.18,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'rgba(16,20,26,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(const y of [270,750]){
    pool(565,y,490,232,'rgba(241,248,255,.48)');
    pool(550,y,260,65,'rgba(29,34,42,.32)');
    const side=y<500?-1:1;
    for(const [u,v] of [[-20.53,-2.22],[-21.08,2.23],[-13.01,-2.72]])
      pool((u+26.25)/16.05*1024,y+side*v*46.75,45,20,'rgba(5,8,12,.83)');
    pool(711,y+side*129,78,38,'rgba(5,8,12,.78)');
    for(const sign of [-1,1]) {
      pool(473,y+sign*140,350,44,'rgba(12,16,22,.42)');
      pool(591,y+sign*42,190,13,'rgba(24,26,33,.28)');
      ctx.fillStyle='#f3f2e7';
      ctx.fillRect(325,y+sign*64,377,3);
      ctx.fillRect(708,y+sign*85,34,5);
      ctx.fillStyle='rgba(240,245,250,.75)';
      ctx.fillRect(425,y+sign*58,4,24);
      ctx.fillRect(648,y+sign*58,4,24);
      ctx.fillStyle='rgba(16,20,26,.26)';
      for(let i=0;i<60;i++)ctx.fillRect(770+Math.sin(i*773)*180,y+sign*38+Math.cos(i*141)*7,27,1);
    }
    ctx.fillStyle='#f4f2e6';ctx.fillRect(510,y-1.5,514,3);
  }
  for(const y of [0,510,1024])pool(374,y,710,121,'rgba(0,8,17,.65)');
  return map;
}

function updatePitScreen(screen) {
  const {team,ctx,map}=screen;
  const stamp=s.stage+'|'+Math.floor(s.elapsed*2);
  if (screen.stamp===stamp) return;
  screen.stamp=stamp;
  ctx.fillStyle='#04080e';ctx.fillRect(0,0,960,320);
  for(let n=0;n<2;n++) {
    const car=s.cars[team*2+n],origin=n*480;
    const text=(value,x,y,font,color)=>{
      ctx.font=font+'px Consolas, monospace';
      ctx.fillStyle=color;ctx.fillText(value,x+origin,y);
    };
    function rect(x,y,w,h,color) {ctx.fillStyle=color;ctx.fillRect(x+origin,y,w,h)}
    rect(9,6,462,32,'#192633');
    rect(9,6,6,32,teams[team][1]);
    text(drivers[car.i].code+'   '+nums[car.i],23,29,22,'#f3f5ff');
    text(sessions[s.stage].toUpperCase(),260,29,20,'#96a9bb');
    text(lapTime(car.best),16,87,38,'#a5f1d2');
    text(Math.round(car.v)+' KM/H',274,85,27,'#ffdc85');
    rect(15,104,454,1,'#475668');
    const last=car.laps.at(-1);
    for(let k=0;k<3;k++) {
      text('S'+(k+1),18+k*153,129,17,'#7698b2');
      const t=car.parts[k]??last?.p[k];
      text(t?t.toFixed(3):'--.---',20+k*153,155,23,'#dee8fa');
    }
    text('TYRE LIFE',18,186,16,'#8ba1be');
    for(let i=0;i<4;i++) {
      const value=clamp(1-car.wear[i],0,1);
      rect(18+112*i,199,103,7,'#2d3842');
      rect(18+112*i,199,103*value,7,colors[car.t]);
    }
    for(let i=0;i<4;i++)rect(18,225+i*25,435,1,'#25323d');
    for(let i=0;i<20;i++)rect(18+i*23,222,1,80,'#25323d');
    const history=screen.history[n];
    if(history.length && (history.at(-1).time>s.elapsed || history.at(-1).stage!==s.stage)) history.length=0;
    history.push({stage:s.stage,time:s.elapsed,speed:car.v,energy:car.energy});
    if(history.length>75)history.shift();
    for(const [channel,color,scale] of [['speed','#52e0ce',.21],['energy','#ffb94a',.72]]){
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();
      history.forEach((sample,i)=>ctx.lineTo(origin+448-(history.length-1-i)*5.8,298-sample[channel]*scale));
      ctx.stroke();
    }
  }
  map.needsUpdate=true;
}

// Static people use the full seated and standing meshes, including the hands.
// The pit crew use the same tailoring coordinates throughout their pose morph.
function pitUniform(teamMap) {
  const mat=new T.MeshStandardMaterial({roughness:.78,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.printMap={value:teamMap};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute vec3 bindPoint; attribute float region; varying vec3 clothPoint; varying float garment;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nclothPoint=bindPoint;garment=region;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 clothPoint; varying float garment; uniform sampler2D printMap;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 p=clothPoint;
        float x=abs(p.x), y=p.y;
        vec3 shell=diffuseColor.rgb;
        vec3 dark=vec3(.009,.012,.017),silver=vec3(.60,.65,.69);
        float seam=smoothstep(.108,.145,x)*(1.-smoothstep(.17,.195,x));
        vec3 suit=mix(shell,dark,seam*.74);
        float arm=step(.184,x);
        float trim=smoothstep(.225,.244,x)*smoothstep(.92,1.18,y);
        suit=mix(suit,dark,.87*trim);
        suit=mix(suit,silver,.7*(1.-smoothstep(.002,.005,abs(y-1.213)))*arm);
        if(y<.865) {
          suit=mix(dark,shell,.28+.7*smoothstep(.116,.155,x));
          suit=mix(suit,silver,.34*(1.-smoothstep(.001,.004,abs(x-.136))));
        }
        if(y>.824&&y<.89)suit=dark;
        if(y>.835&&y<.883&&x<.05&&p.z>0.)suit=vec3(.10,.12,.13);
        if(y>.89&&x<.004&&p.z>0.)suit=dark;
        if(y>1.0&&y<1.222&&x<.134) {
          vec2 uv=vec2(.5+p.x*(p.z<0.?-3.72:3.72),(y-1.)/.222);
          vec4 printColor=texture2D(printMap,uv);
          suit=mix(suit,printColor.rgb,printColor.a);
        }
        float fold=sin(158.*y+19.*p.z+sin(24.*p.x)*3.)+sin(230.*y+68.*p.z);
        suit*=.97+.077*fold*(1.-smoothstep(.02,.15,min(abs(y-.85),abs(y-.50))));
        suit*=.94+.05*sin(y*820.)*sin(p.x*897.);
        if(garment>.55&&garment<1.75)suit=mix(dark,vec3(.074,.082,.095),smoothstep(.1,.25,x));
        if(y<.13)suit=mix(dark,shell,.2*smoothstep(.07,.14,y));
        diffuseColor.rgb=suit;
      `);
  };
  return mat;
}

function pitWorkerGeometry(type) {
  const unpack=v=>Float32Array.from(new Int16Array(Uint8Array.from(atob(v),n=>n.charCodeAt(0)).buffer),x=>x*.0005);
  const geo=new T.BufferGeometry();
  const raw=v=>Uint8Array.from(atob(v),n=>n.charCodeAt(0));
  const position=unpack(peopleArt.poses[type]);
  const bind=unpack(peopleArt.bind);
  for(let i=0;i<position.length;i+=3){
    position[i]*=1.1;
    position[i+2]*=1.05;
    if(type==='sit') {
      // Lift the forearms from the lap to the communications panel.
      const reach=clamp((position[i+2]-.18)*5,0,1)*clamp((bind[i+1]-.6)*10,0,1);
      position[i+1]+=.24*reach;
      position[i+2]+=.28*reach;
    }
  }
  geo.setAttribute('position',new T.BufferAttribute(position,3));
  geo.setAttribute('bindPoint',new T.BufferAttribute(bind,3));
  geo.setAttribute('region',new T.BufferAttribute(raw(peopleArt.regions),1));
  geo.setIndex(new T.BufferAttribute(new Uint16Array(raw(peopleArt.crewIndex).buffer),1));
  geo.computeVertexNormals();
  return geo;
}

function pitBadge(team) {
  const [ctx,map]=pitCanvas(256,192);
  const name=teams[team][0].toUpperCase();
  const paint=logo=>{
    const color=[3,4,5].includes(team)?'#151b22':'#ffffff';
    ctx.clearRect(0,0,256,192);
    ctx.textAlign='center';
    ctx.fillStyle=color;
    ctx.font='italic 900 32px Arial';
    ctx.fillText(name,128,130,232);
    ctx.font='bold 18px Arial';
    ctx.fillText('R A C I N G',128,158,210);
    ctx.fillStyle=pitFinishes[team][1];
    ctx.fillRect(36,173,184,6);
    if(logo){
      const k=85/Math.max(logo.width,logo.height);
      ctx.drawImage(logo,128-logo.width*k*.5,53-logo.height*k*.5,logo.width*k,logo.height*k);
    }
    map.needsUpdate=true;
  };
  paint(null);
  const logo=new Image();logo.onload=()=>paint(logo);
  logo.src=logos[teamKey(teams[team][0])];
  return map;
}

function makePitComplex({scene,cam,put,beam,material,local,surface,suiteLamp,people}) {
  const floorMap=garageFloor();
  const floorFinish=material(0xc1c5ca,{map:floorMap,roughness:.43,metalness:.1,
    emissive:0x535962,emissiveMap:floorMap,emissiveIntensity:.46});
  const tintedGlass=material(0x2e4954,{metalness:.54,roughness:.16,emissive:0x385269,emissiveIntensity:0,side:T.DoubleSide});
  const fabric=material(0xf3ede3,{roughness:.85,side:T.DoubleSide});
  const whiteLight=new T.MeshBasicMaterial({color:0xf6fbff,side:T.DoubleSide});
  const ledPoints=[],ledIndices=[],glazing=[],glassIndices=[],sails=[],sailIndices=[],roofJoints=[],jointIndices=[];
  const screens=[],staff={sit:[],stand:[]},badges=teams.map((_,i)=>pitBadge(i));
  const fixtures=[],serviceLights=[],airlines=teams.map(()=>[]);
  const rail=[],railIndex=[],windows=[],windowIndex=[];
  const balustrade=material(0x7dabb9,{metalness:.30,roughness:.16,transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide});
  function quad(points,indices,a,b,c,d) {
    const i=points.length/3;
    for(const q of [a,b,c,d])points.push(q.x,q.y,q.z);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const steel=0x8e9ba2,dark=0x1a222b,charcoal=0x303943,cream=0xdbdedb;
  const paintDesk=0x12212a;
  for(let j=0;j<garageOrder.length;j++){
    const team=garageOrder[j],center=garageCentre(j);
    const [shell,accent,suit]=pitFinishes[team];
    const frame=pitRoad(center);
    const yaw=frame.yaw;
    const before=pitRoad(center-10),after=pitRoad(center+10);
    const slope=(after.y-before.y)/20;
    const mirror=-pitBoxSide;
    const point=(u,h,v)=>local(frame.x,frame.z,yaw,mirror*u*garageScale,h+frame.y+slope*v*garageScale,v*garageScale);
    const [ctx,map]=pitCanvas(960,320);
    const desk={team,ctx,map,history:[[],[]],frame};
    screens.push(desk);
    updatePitScreen(desk);
    const print=pitGraphics(team);
    const ink=new T.MeshBasicMaterial({map:print,side:T.DoubleSide});
    const lcd=new T.MeshBasicMaterial({map,side:T.DoubleSide});
    const plates=[],plateIndex=[],plateUV=[],displays=[],displayIndex=[],displayUV=[];
    function card(pos,angle,width,height,rect,monitor=false) {
      const [x,y,w,h]=rect;
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,k])=>
        local(pos.x,pos.z,angle,width*.5*i,pos.y+height*.5*k,0));
      const tw=monitor?960:1536,th=monitor?320:768;
      const left=(x+2)/tw,right=(x+w-2)/tw,top=1-(y+2)/th,bottom=1-(y+h-2)/th;
      quad(monitor?displays:plates,monitor?displayIndex:plateIndex,...corners);
      (monitor?displayUV:plateUV).push(left,bottom,right,bottom,right,top,left,top);
    }
    function part(shape,u,h,v,w,height,depth,color,angle=0,pitch=0,roll=0) {
      const q=point(u,h,v);put(shape,color,q.x,q.y,q.z,w*garageScale,height,depth*garageScale,yaw+angle*mirror,pitch,roll*mirror);
    }
    const box=(...args)=>part('block',...args);
    const rod=(u,h,v,x,y,z,tint,r)=>beam(point(u,h,v),point(x,y,z),r,tint);
    const panel=(u,h,v,w,size,rect,display)=>card(point(u,h,v),yaw+mirror*Math.PI/2,w*garageScale,size,rect,display);
    function bar(u,h,v,w,d) {
      quad(ledPoints,ledIndices,point(u-w/2,h,v-d/2),point(u-w/2,h,v+d/2),
        point(u+w/2,h,v+d/2),point(u+w/2,h,v-d/2));
    }
    function operator(pos,a,sitting,variant) {
      if(!sitting&&pitBoxSide>0)a=2*yaw-a;
      const seated=sitting?'sit':'stand';
      staff[seated].push({pos,a,team});
      const skin=[0x9b6551,0xb77d61,0xcd9477,0x97634e][variant%4];
      const headHeight=sitting?1.29:1.55;
      const above=sitting?.108:.037;
      function head(shape,color,x,y,z,w,h,d,angle=0,roll=0) {
        const q=local(pos.x,pos.z,a,x,pos.y+headHeight+y,z+above);
        put(shape,color,q.x,q.y,q.z,w,h,d,a+angle,0,roll);
      }
      head('round',skin,0,-.136,-.012,.136,.17,.128);
      head('ball',skin,0,0,.002,.209,.275,.233);
      head('ball',skin,0,-.064,.030,.174,.157,.167);
      head('ball',0x261f1e,0,.034,-.039,.221,.234,.183);
      head('ball',skin,0,-.03,.119,.031,.056,.04);
      head('block',0x7a4136,0,-.081,.107,.053,.008,.006);
      head('ball',suit,0,.106,0,.232,.125,.252);
      head('ball',dark,0,.077,.115,.243,.019,.204);
      head('ball',charcoal,0,.01,.083,.215,.055,.1);
      head('ball',dark,0,.168,0,.192,.03,.071);
      for(const sign of [-1,1]) {
        head('ball',dark,.115*sign,.008,0,.069,.146,.117);
        head('round',accent,.148*sign,.01,0,.085,.02,.087,0,Math.PI/2);
        head('round',charcoal,.159*sign,.01,0,.062,.012,.06,0,Math.PI/2);
        head('block',dark,.098*sign,.109,-.006,.021,.146,.055,0,.30*sign);
      }
      const mic=local(pos.x,pos.z,a,-.11,pos.y+headHeight-.021,above+.033);
      const tip=local(pos.x,pos.z,a,-.044,pos.y+headHeight-.082,above+.143);
      beam(mic,tip,.01,dark);
      head('ball',dark,-.043,-.081,.144,.034,.024,.026);
    }

    // Drainage trench and metal grilles between the apron and the garage doors.
    box(-9.83,.081,0,.28,.02,22.1,0x273136);
    for(let k=0;k<78;k++)box(-9.83,.095,-10.83+.28*k,.28,.023,.047,steel);
    // A level deck over the gently rising pit spline. The shared floor is
    // flush with the adjoining apron, so tyres and their contact shadows meet.
    const corners=[point(-26.25,.078,-10.94),point(-26.25,.078,10.94),point(-10.2,.078,10.94),point(-10.2,.078,-10.94)];
    surface(corners.flatMap(q=>[q.x,q.y,q.z]),pitBoxSide>0?[0,2,1,0,3,2]:[0,1,2,0,2,3],floorFinish,[0,1,0,0,1,0,1,1]);
    box(-18.3,-.25,0,16.32,.60,21.92,steel);
    box(-26.1,2.9,0,.29,5.8,22.2,charcoal);
    box(-18.35,5.42,0,16.5,.28,22.2,0x3b444a);
    box(-24.22,2.56,0,.32,4.96,21.7,dark);
    panel(-24.01,3.72,0,16.4,1.41,[0,0,1536,184]);
    for(let edge of [-1,1]){
      box(-18.48,2.69,edge*10.8,15.9,5.42,.3,cream);
      box(-18.1,1.83,edge*10.58,14.9,3.64,.18,shell);
      box(-18.1,3.39,edge*10.46,14.9,.09,.09,accent);
      box(-18.1,.24,edge*10.46,14.9,.28,.09,dark);
    }
    // Central roller shutter, structural columns and recessed tracks.
    box(-11.27,2.44,0,.23,4.74,3.15,0x305a61);
    for(let k=0;k<13;k++) {
      box(-11.12,.26+.345*k,0,.09,.313,3.15,k%2?0x739895:0x80a3a2);
      box(-11.06,.405+.345*k,0,.028,.027,3.15,0xb0c4bf);
    }
    for(let v of [-10.55,-1.73,1.73,10.55]){
      box(-10.97,2.81,v,.71,5.61,.39,cream);
      box(-10.58,.52,v,.09,.95,.41,steel);
      box(-10.59,2.84,v,.06,3.6,.05,0x778790);
    }
    for(let n=0;n<2;n++){
      const sign=n?1:-1,v=sign*5.2;
      const code=[768*n,384,768,192],nameplate=[768*n,576,768,192];
      box(-10.83,4.78,v,.31,1.04,6.43,dark);
      panel(-10.65,4.78,v,6.31,.93,nameplate);
      for(let b=0;b<7;b++)box(-11.3-b*.32,4.34,v,.28,.15,6.8,steel);
      bar(-11.9,4.24,v,1.08,6.7);
      // Front jambs, retractable runners, ceiling telemetry pods and tool trolleys.
      for(const sgn of [-1,1]){
        const vz=v+sgn*3.26;
        box(-11.52,2.11,vz,.18,4.15,.119,steel);
        box(-11.414,2.68,vz,.044,2.91,.063,accent);
        box(-12.46,4.11,vz,2.02,.094,.128,charcoal);
        const z=v+sgn*2.56;
        for(const k of [-.44,.44])rod(-14.42,3.78,z+k,-14.42,2.98,z+k,steel,.044);
        box(-14.42,2.87,z,.147,.66,1.40,0x0e1520);
        panel(-14.337,2.87,z,1.32,.563,[0,0,960,320],true);
        box(-14.32,2.51,z,.12,.036,1.35,accent);
        const u=-19.14,center=v+sgn*2.88;
        box(u,.56,center,1.19,.98,.84,shell);
        for(const k of [-.41,.41])for(const b of [-.27,.27])
         part('round',u+k,.164,center+b,.22,.12,.22,dark,0,Math.PI*.5);
        box(u,1.07,center,1.20,.067,.86,steel);
        for(let k=0;k<4;k++)box(u+.608,.32+.184*k,center,.03,.04,.76,steel);
        box(u,1.15,center,.83,.1,.63,0x192023);
        for(let i=-1;i<=1;i++)part('round',u+i*.22,1.27,center,.18,.16,.18,steel);
        box(-16.76,.087,v+sgn*1.28,7.86,.007,.062,accent)
      }
      // Back-wall modules, tool chests, removable lids and recessed hand pulls.
      for(let k=-1;k<=1;k++){
        const z=v+k*2.57;
        box(-23.58,.68,z,1.19,1.20,2.53,shell);
        box(-23.5,1.32,z,1.41,.095,2.56,steel);
        for(let row=0;row<5;row++){
          box(-22.969,.25+row*.216,z,.045,.19,2.46,0x222b35);
          box(-22.93,.306+row*.216,z,.04,.023,2.13,0x98a4ac);
        }
        box(-23.69,2.16,z,.71,1.54,2.54,shell);
        box(-23.294,2.92,z,.12,.079,2.56,accent);
      }
      box(-23.12,2.13,v,.32,1.32,3.9,0x12161a);
      panel(-22.94,2.13,v,3.79,1.21,[0,0,960,320],true);
      for(const side of [-1,1]){
        const z=v+side*3.64;
        box(-18.34,1.35,z,7.10,2.60,.36,shell);
        box(-18.34,.21,z-side*.22,7.10,.23,.14,dark);
        for(let k=0;k<6;k++) {
          const u=-21.27+k*1.17;
          box(u,1.51,z-side*.19,1.14,2.25,.027,k%2?charcoal:dark);
          box(u,1.46,z-side*.216,.86,.028,.054,steel);
          box(u,2.39,z-side*.224,.88,.049,.045,accent);
          for(let y=0;y<3;y++)box(u,2.05+y*.072,z-side*.225,.68,.038,.046,0x0d1116);
        }
        box(-18.26,2.73,z,7.35,.16,.54,steel);
        bar(-18.26,2.64,z-side*.24,7.24,.12);
      }
      // Suspended light raft, plumbing rails, cross-ribs and coiled air leads.
      for(const side of [-1,1]){
        const z=v+side*2.07;
        box(-17.57,3.5,z,8.03,.37,.46,0x18212c);
        box(-17.57,3.62,z-side*.247,7.89,.048,.044,accent);
        bar(-17.57,3.308,z,7.83,.34);
        for(const u of [-21.15,-18.02,-14.03]){
          rod(u,3.59,z,u,5.31,z,steel,.071);
          box(u,3.72,z,.22,.26,.21,steel);
        }
        for(let k=0;k<2;k++)rod(-21.7,3.82,z+.089*k,-13.35,3.82,z+.089*k,k?steel:shell,.049);
        const u=-15.16+side*.83;
        part('round',u,3.20,z,.41,.18,.41,dark,0,Math.PI/2);
        part('round',u+.10,3.20,z,.31,.046,.31,shell,0,Math.PI/2);
        let prev=point(u,3.12,z);
        for(let k=1;k<=33;k++) {
          const a=k*tau/6,cur=point(u+.064*Math.sin(a),3.12-1.34*k/33,z+.064*Math.cos(a));
          beam(prev,cur,.023,dark);
          prev=cur;
        }
        part('round',u,1.71,z,.072,.20,.072,steel);
        box(u,1.59,z,.133,.13,.22,dark);
      }
      for(let k=0;k<=5;k++){
        const u=-21.54+1.58*k;
        box(u,3.62,v,.12,.16,4.23,charcoal);
        if(k%2===1)bar(u,3.53,v,.09,3.78);
      }
      box(-13.52,3.68,v,.35,.76,4.62,dark);
      panel(-13.335,3.68,v,4.54,.66,code);
      bar(-13.46,3.294,v,.13,4.26);
      fixtures.push(point(-17.1,3.04,v));
      serviceLights.push(point(isMonaco?-3.87:-3.35,3.60,n?6.2:0));
      // Pit stop marks sit directly on the pit spline. Avoid a plane spanning
      // the grade change near the last garages.
      const station=stall(2*team+n);
      for(const v of [-1.96,1.45]){
        const mark=pitRoad(station+v,boxLane);
        put('block',0xe8e7ca,mark.x,mark.y+.059,mark.z,2.1,.012,.07,mark.yaw);
        for(const side of [-1,1]){
          const end=pitRoad(station+v,boxLane+side*.9);
          put('block',accent,end.x,end.y+.063,end.z,.079,.012,.48,end.yaw);
        }
      }
      // Caster trolley with multi-height drawers, tool trays and sockets.
      const trolley=-15.1,z=v+sign*2.78;
      box(trolley,.655,z,1.07,.93,.84,shell);
      box(trolley,1.15,z,1.15,.084,.92,dark);
      for(let k=0;k<5;k++) {
        box(trolley+.544,.315+k*.167,z,.036,.145,.81,charcoal);
        box(trolley+.575,.35+k*.167,z,.026,.026,.68,steel);
      }
      for(const side of [-1,1]){
        for(const end of [-1,1])part('round',trolley+.4*side,.17,z+.3*end,.19,.092,.19,dark,0,Math.PI/2);
        rod(trolley-.44,1.218,z+side*.412,trolley+.44,1.218,z+side*.412,steel,.043);
      }
      for(let k=0;k<6;k++)part('round',trolley+.30,1.23,z-.24+k*.093,.073,.12,.073,steel);
      part('round',trolley,1.26,z,.144,.45,.144,0x242e36,0,0,Math.PI/2);
      // Tyres on a two-rail rack and two fire extinguishers beside the door.
      const out=v+sign*4.44;
      for(let k=0;k<4;k++){
        const u=-13.48+k*.45;
        part('round',u,.60,out,.72,.369,.72,0x15171b,0,0,Math.PI/2);
        part('round',u,.60,out,.421,.38,.421,0x343940,0,0,Math.PI/2);
      }
      for(const side of [-1,1]){
        rod(-13.96,.30,out+side*.23,-11.72,.30,out+side*.23,steel,.07);
        rod(-13.96,.2,out+side*.27,-13.96,1.1,out+side*.27,steel,.08);
      }
      part('round',-10.41,.51,sign*9.38,.29,.85,.29,0xa80617);
      part('round',-10.41,.97,sign*9.38,.112,.13,.112,dark);
      box(-10.41,.53,sign*9.38,.30,.14,.31,cream);
      operator(point(-20.53,.101,v-sign*2.22),yaw-.50*sign+1.57,false,j+n);
      operator(point(-21.08,.101,v+sign*2.23),yaw+.56*sign+1.57,false,j+n+2);
      operator(point(-13.01,.101,v-sign*2.72),yaw-2.46*sign+1.57,false,j+n+1);
    }

    if(isMonaco){
      // The street paddock uses low modular hospitality boxes with two open
      // viewing galleries. The opposite wall faces the start/finish straight.
      const red=0xc8122e,ivory=0xf3f2ed;
      box(-18.0,5.65,0,17.18,.53,22.7,ivory);
      box(-17.85,7.26,0,11.68,2.88,22.23,0x2c424d);
      box(-17.90,8.85,0,17.47,.37,22.62,ivory);
      box(-17.90,8.97,0,16.21,.21,21.25,0xbcc2c4);
      for(const edge of [-1,1]){
        const window=-17.85+edge*5.86,deck=-17.85+edge*8.49;
        for(let k=0;k<9;k++){
          const a=-11+k*2.44,b=a+2.42;
          quad(glazing,glassIndices,point(window,5.95,a),point(window,5.95,b),
            point(window,8.63,b),point(window,8.63,a));
          quad(rail,railIndex,point(deck,5.92,a),point(deck,5.92,b),
            point(deck,7.03,b),point(deck,7.03,a));
          box(window+edge*.04,7.28,a,.13,2.74,.09,ivory);
          box(deck,6.51,a,.08,1.17,.07,steel);
          if((k+j)%3){
            for(const y of [6.69,8.32])quad(windows,windowIndex,
              point(window+edge*.09,y,a+.14),point(window+edge*.09,y,b-.14),
              point(window+edge*.09,y+.055,b-.14),point(window+edge*.09,y+.055,a+.14));
          }
        }
        box(deck,7.06,0,.11,.09,22.41,steel);
        box(deck,5.71,0,.31,.46,22.49,red);
        box(deck,8.72,0,.45,.50,22.52,ivory);
        box(deck,8.54,0,.48,.11,22.49,red);
        for(const v of [-10.74,0,10.74])box(deck,7.31,v,.22,2.93,.20,ivory);
        for(const v of [-8.55,-5.31,5.31,8.55]){
          const q=point(deck-edge*.86,5.94,v+j%2*.46);
          put('standing',[0xededeb,0x26344b,0x637e87,0xd5b090][(Math.abs(Math.round(v))+j)%4],
            q.x,q.y,q.z,1,1,1,yaw-edge*Math.PI*.5+.14);
        }
      }
      // A separate rear fascia and numbered doors keep the street-facing side
      // legible when crossing the grid, without mirroring its lettering.
      box(-26.39,2.69,0,.35,5.41,22.51,ivory);
      for(const v of [-5.54,5.54]){
        box(-26.61,2.0,v,.18,3.96,8.08,0x657174);
        for(let i=0;i<9;i++)box(-26.724,.21+i*.436,v,.048,.053,8.09,steel);
      }
      box(-26.66,4.78,0,.28,1.36,22.51,red);
      card(point(-26.83,4.78,0),yaw+Math.PI*.5,9.73,1.085,[0,0,1536,184]);
      panel(-9.08,8.72,0,8.68,.54,[0,189,1536,194]);
      for(const v of [-9.2,9.2]){
        box(-17.91,9.33,v,3.71,.58,1.49,steel);
        for(let i=0;i<4;i++)box(-19.16+.82*i,9.64,v,.51,.059,1.12,charcoal);
      }
      // Fill the narrow wedge between successive tangents of the curved lane.
      if(j){
        const prev=pitRoad(garageCentre(j-1));
        const joint=(u,h,v)=>local(prev.x,prev.z,prev.yaw,-u*garageScale,prev.y+h,v*garageScale);
        for(const u of [-26.1,-10.9]){
          const p=point(u,2.66,-10.7),q=joint(u,2.66,10.7);
          const len=Math.hypot(q.x-p.x,q.z-p.z);
          put('block',ivory,(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,.39,5.41,len+.1,Math.atan2(q.x-p.x,q.z-p.z));
        }
        quad(roofJoints,jointIndices,point(-26.25,8.94,-10.95),joint(-26.25,8.94,10.95),
          joint(-9.54,8.94,10.95),point(-9.54,8.94,-10.95));
      }
    }else if(!isShanghai){
    // Upper hospitality suites, stepped viewing terrace and a tensile canopy.
    box(-16.03,5.91,0,21.15,.76,22.54,cream);
    box(-18.5,8.22,0,16.18,3.97,22.32,0x2c4958);
    box(-16.40,10.44,0,21.45,.41,22.61,0xd4dce0);
    box(-7.14,10.76,0,2.88,.25,22.68,0x849597);
    for(let k=0;k<10;k++){
      const v0=-11.2+k*2.24,v1=v0+2.22;
      for(const [u,lo,hi] of [[-10.33,6.33,10.20],[-5.57,6.35,7.59],[-5.65,10.9,12.04]]) {
        const window=u<-8;
        quad(window?glazing:rail,window?glassIndices:railIndex,point(u,lo,v1),point(u,lo,v0),point(u,hi,v0),point(u,hi,v1));
        box(u+.07,(lo+hi)*.5,v0,.14,hi-lo,.07,steel);
      }
      box(-8.67,9.72,v0,3.58,.096,.085,cream);
      if ((k+j)%4!==0) {
        for(const y of [8.51,9.92])quad(windows,windowIndex,
          point(-10.22,y,v0+.18),point(-10.22,y,v1-.18),point(-10.22,y+.054,v1-.18),point(-10.22,y+.054,v0+.18));
      }
      box(-10.19,8.34,v0+.98,.14,.10,2.3,steel);
      quad(ledPoints,ledIndices,point(-6,10.17,v0),point(-6,10.17,v1),point(-6.09,10.17,v1),point(-6.09,10.17,v0));
      if(k%2===0){
        box(-7.96,7.03,v0+1.4,.16,1.37,.15,cream);
        part('round',-7.96,7.72,v0+1.4,1.12,.081,1.12,cream);
        for(const z of [v0+.54,v0+2.35]){
          part('standing',-7.10,6.33,z,1,1,1,[0x336177,0xede7d0,0xce6c41,0x25344c][(k+j)%4],1.54);
          part('standing',-7.81,10.77,z,1,1,1,[0xb4d4de,0x352c31,0xeeeece][(k+j)%3],1.38);
        }
      }
    }
    for(const h of [7.64,10.57,12.11])box(-5.53,h,0,.14,.095,22.6,cream);
    box(-5.47,5.91,0,.20,1.13,22.54,0x12333d);
    panel(-5.353,5.91,0,12.8,1.08,[0,189,1536,194]);
    for(const side of [-1,1]){
      const z=side*5.55;
      function canopy(x,y){
        const dx=x/8,dy=y/8,d=Math.hypot(dx*2-1,dy*2-1);
        return point(-19.3+dx*13.66,14.04+3.02*Math.exp(-d*3.53)-.76*Math.sin(dx*Math.PI)*Math.sin(dy*Math.PI),z+(dy-.5)*10.99);
      }
      for(let x=0;x<8;x++)for(let y=0;y<8;y++)
        quad(sails,sailIndices,canopy(x,y),canopy(x,y+1),canopy(x+1,y+1),canopy(x+1,y));
      for(const x of [0,8])for(const y of [0,8]){
        const post=canopy(x,y);
        beam(point(x?-7.26:-18.11,10.59,z+(y?4.7:-4.7)),post,.126,steel);
        beam(post,canopy(4,4),.049,0xa1a5a4);
      }
      rod(-12.47,10.61,z,-12.47,16.62,z,cream,.20);
      box(-22.65,12.28,z,6.60,3.31,10.83,0x4b6571);
      box(-22.65,13.97,z,7.01,.18,11.07,cream);
      for(let k=0;k<9;k++)box(-19.25,12.29,z-4.7+k*1.17,.08,3.33,.088,0xafbfbe);
      for(let k=0;k<4;k++)box(-16.77+k*.82,10.89+k*.29,z,.86,.26+k*.58,10.37,0x9ca8aa);
    }
    }
    // Car service boom mounted to the building with overhead air and signal feeds.
    for(const z of [-2.1,2.16,7.75]){
      box(-6.35,3.95,z,8.67,.21,.23,charcoal);
      box(-6.35,4.09,z,8.67,.064,.17,shell);
      rod(-10.45,5.01,z,-3.44,4.04,z,steel,.053);
      bar(-5.97,3.82,z,6.55,.106);
      for(const u of [-2.39,-5.16]){
        const nozzle=point(u,3.7,z);
        nozzle.y+=elevation(nozzle.x,nozzle.z);
        airlines[team].push(nozzle);
        part('round',u,3.76,z,.16,.20,.16,steel);
      }
      for(let k=0;k<3;k++){
        const u=-3.23-k*.69;
        rod(u,3.83,z,u+.25,3.48,z,dark,.036);
        rod(u+.25,3.48,z,u+.58,3.83,z,dark,.036);
      }
    }
    // Pit-wall island, with four seats, live displays and intercom panels.
    const tower=pitWallFrame(center),a=tower.yaw;
    const wall=(u,h,v)=>local(tower.x,tower.z,a,u,tower.y+h,v);
    function deskPart(u,h,v,w,height,depth,col,shape='block') {
      const q=wall(u,h,v);put(shape,col,q.x,q.y,q.z,w,height,depth,a);
    }
    deskPart(-.80,.14,0,3.22,.26,9.96,dark);
    deskPart(-.86,.281,0,3,.04,9.65,0x4a5057);
    deskPart(-.08,.865,0,.31,1.25,9.55,paintDesk);
    deskPart(-.48,1.15,0,1.27,.12,9.43,charcoal);
    for(const v of [-4.66,4.66]){
      for(const u of [-2.24,.5])deskPart(u,1.78,v,.11,3.16,.12,steel);
      beam(wall(-2.2,2.69,v),wall(-1.67,3.27,v),.08,steel);
      deskPart(-.82,.55,v,3.01,.47,.12,shell);
    }
    deskPart(-.84,3.38,0,3.37,.23,10.05,0x202930);
    deskPart(-.85,3.53,0,3.15,.094,9.95,steel);
    deskPart(-2.46,3.26,0,.18,.57,10.05,shell);
    card(wall(-2.56,3.26,0),a-Math.PI/2,6.22,.53,[0,0,1536,184]);
    for(let seat=0;seat<4;seat++){
      const z=seat*2.22-3.33;
      deskPart(-.01,2.025,z,.26,1.53,2.22,0x101418);
      card(wall(-.16,2.023,z),a-Math.PI/2,2.12,1.42,[480*(seat%2),0,480,320],true);
      deskPart(-1.45,.63,z,.16,.72,.16,steel,'round');
      deskPart(-1.45,.808,z,.67,.15,.62,0x1d232b);
      deskPart(-1.82,1.13,z,.13,.84,.59,0x10171c);
      deskPart(-1.89,1.21,z,.045,.50,.5,shell);
      card(wall(-1.919,1.24,z),a-Math.PI/2,.45,.086,[0,0,1536,184]);
      deskPart(-1.74,.465,z,.18,.36,.18,charcoal,'round');
      deskPart(-1.45,.34,z,.45,.06,.55,0x202931,'round');
      deskPart(-.88,1.226,z,.33,.04,.58,0x0c1013);
      for(let k=0;k<8;k++)deskPart(-.94,1.252,z-.22+k*.062,.15,.015,.05,k===seat?accent:steel);
      deskPart(-.62,1.34,z+.56,.27,.28,.31,0x202932);
      for(let k=0;k<4;k++)deskPart(-.77,1.35,z+.473+k*.058,.025,.055,.038,[accent,0x20d590,0xce4665,cream][k]);
      for(const side of [-1,1])deskPart(-1.53,1.06,z+side*.34,.45,.056,.078,dark);
      operator(wall(-1.49,.30,z),a+Math.PI/2,true,seat+team);
    }
    for(const h of [3.23,3.19]) {
      const u=h===3.23?-.37:-1.9;
      quad(ledPoints,ledIndices,wall(u,h,-4.37),wall(u,h,4.37),wall(u+.09,h,4.37),wall(u+.09,h,-4.37));
    }
    surface(plates,plateIndex,ink,plateUV);
    surface(displays,displayIndex,lcd,displayUV);
  }

  if(!isMonaco&&!isShanghai){
  // Winners' balcony at the finish end of the pit building. All column bases
  // are behind the working lane. The projecting deck has 5.6 m clear beneath.
  {
    const origin=pitRoad(7.5),yaw=origin.yaw;
    const at=(u,h,v)=>local(origin.x,origin.z,yaw,u,h+origin.y,v);
    function piece(u,h,v,w,t,d,col,shape='block'){
      const p=at(u,h,v);put(shape,col,p.x,p.y,p.z,w,t,d,yaw)
    }
    function stripe(u,h,a,b,width=.056){
      quad(windows,windowIndex,at(u,h,a),at(u,h,b),at(u,h+width,b),at(u,h+width,a))
    }
    piece(-17.84,2.63,0,16.44,6.0,21.98,0x34434c);
    piece(-17.82,5.95,0,17.37,.79,22.36,cream);
    piece(-18.89,10.31,0,14.58,8.23,21.64,0x416273);
    for(let level=0;level<2;level++){
      const y=6.33+level*4.19;
      piece(-17.37,y+4.07,0,17.61,.33,22.22,cream);
      for(let k=0;k<12;k++){
        const a=k*1.8-10.8,b=a+1.77;
        for(const side of [-1,1]){
          const u=-11.57-1.17*k,v=10.86*side;
          quad(glazing,glassIndices,at(u,y,v),at(u-1.17,y,v),at(u-1.17,y+3.86,v),at(u,y+3.86,v));
          piece(u,y+1.93,v,.116,3.92,.16,steel);
          if((k+level)%3)quad(windows,windowIndex,at(u-.13,y+3.1,v*1.004),at(u-1,y+3.1,v*1.004),at(u-1,y+3.28,v*1.004),at(u-.13,y+3.28,v*1.004));
        }
        piece(-11.53,y+1.95,a,.13,3.86,.11,steel);
        stripe(-11.48,y+3.63,a+.07,b-.07,.145);
        if(level)quad(rail,railIndex,at(-8.7,y,a),at(-8.7,y,b),at(-8.7,y+1.22,b),at(-8.7,y+1.22,a));
      }
      piece(-8.52,y+1.24,0,.09,.09,21.79,cream);
    }
    for(const v of [-8.29,8.29]){
      beam(at(-11.3,4.13,v),at(-5.3,5.76,v),.474,steel);
      beam(at(-10.15,13.84,v),at(2.25,6.17,v),.116,steel);
      beam(at(-10.15,13.84,v),at(-3.45,6.17,v),.094,steel);
    }
    piece(-4.12,6.01,0,13.1,.71,17.15,0x25333c);
    piece(-4.09,6.39,0,13.37,.094,17.23,cream);
    piece(-4.11,5.69,0,13.34,.088,17.22,0x8c9398);
    piece(-5.72,8.07,0,.47,3.34,14.49,0x0d303a);
    piece(-5.4,9.73,0,.95,.102,14.7,cream);
    stripe(-5.47,9.52,-7.15,7.15,.086);
    for(const side of [-1,1]){
      const v=side*8.43;
      quad(rail,railIndex,at(-8.4,6.44,v),at(2.48,6.44,v),at(2.48,7.52,v),at(-8.4,7.52,v));
      beam(at(-8.4,7.56,v),at(2.48,7.56,v),.086,cream);
    }
    stripe(2.46,6.24,-8.45,8.45,.103);
    for(let i=0;i<10;i++){
      const a=i*1.68-8.4,b=a+1.67;
      quad(rail,railIndex,at(2.41,6.44,a),at(2.41,6.44,b),at(2.41,7.54,b),at(2.41,7.54,a));
      piece(2.42,6.98,a,.07,1.16,.07,steel);
    }
    piece(2.42,7.58,0,.11,.083,16.98,cream);
    for(const [v,height] of [[-2.48,.41],[0,.64],[2.48,.27]]){
      piece(-1.84,6.442+height*.5,v,2.44,height,2.36,0x1c242b);
      piece(-1.84,6.452+height,v,2.44,.024,2.32,0xd2b582);
      stripe(-.61,6.34+height,v-1.15,v+1.15);
    }
    const [ctx,mark]=pitCanvas(1024,256);
    ctx.fillStyle='#0d2c34';ctx.fillRect(0,0,1024,256);
    ctx.fillStyle='#d4b87d';ctx.textAlign='center';ctx.font='bold 32px Arial';
    ctx.fillText('Y A S   M A R I N A   C I R C U I T',512,82);
    ctx.fillStyle='#fff';ctx.font='italic bold 63px Arial';ctx.fillText('ABU DHABI GRAND PRIX',512,169);
    mark.needsUpdate=true;
    const sign=new T.Mesh(new T.PlaneGeometry(11.21,2.82),new T.MeshBasicMaterial({map:mark}));
    sign.position.copy(at(-5.457,8.01,0));sign.position.y+=elevation(sign.position.x,sign.position.z);
    sign.rotation.y=yaw+Math.PI/2;scene.add(sign);
  }
  // Track-facing vinyl over individually capped concrete modules.
  const vinyl=document.createElement('canvas');vinyl.width=1536;vinyl.height=136;
  const pen=vinyl.getContext('2d');pen.fillStyle='#142837';pen.fillRect(0,0,1536,136);
  for(let k=0;k<6;k++){
    pen.fillStyle=['#137b82','#1dacac','#62e4d6'][k%3];
    const x=k<3?54+k*19:811+(k-3)*19;
    pen.beginPath();pen.moveTo(x,104);pen.lineTo(x+42,32);
    pen.lineTo(x+58,32);pen.lineTo(x+16,104);pen.fill();
  }
  pen.font='bold italic 73px Arial';pen.textBaseline='middle';pen.fillStyle='#effaff';
  pen.fillText('ABU DHABI',192,72,502);pen.font='bold italic 64px Arial';pen.fillText('YAS MARINA',950,72,531);
  const wrap=new T.CanvasTexture(vinyl);
  wrap.colorSpace=T.SRGBColorSpace;wrap.anisotropy=8;wrap.wrapS=T.RepeatWrapping;
  const face=[],faceIx=[],texCoords=[];
  for(let d=-50;d<306;d+=8){
    const p=road(d,-10.8);
    put('block',0xb9bdbc,p.x,p.y+.75,p.z,.55,1.5,8.02,p.yaw);
    put('block',0x89979c,p.x,p.y+1.521,p.z,.61,.051,7.98,p.yaw);
    const n=face.length/3;
    for(const v of [-3.99,3.99])for(const y of [.13,1.42]){
      const pos=local(p.x,p.z,p.yaw,.292,p.y+y,v);
      face.push(pos.x,pos.y,pos.z);texCoords.push(.5-(d+50+v)/16,(y-.13)/1.29);
    }
    faceIx.push(n,n+1,n+2,n+1,n+3,n+2);
    if(d<0||d>272)continue;
    for(const v of [-3.95,0]){
      const post=local(p.x,p.z,p.yaw,.03,p.y,v);
      put('block',0x9eacb4,post.x,post.y+2.33,post.z,.079,1.64,.075,p.yaw);
    }
    for(const y of [1.9,2.7,3.12])
      put('block',0x8e999f,p.x,p.y+y,p.z,.038,.036,8.02,p.yaw);
  }
  surface(face,faceIx,material(0xffffff,{map:wrap,roughness:.64,emissive:0xffffff,emissiveMap:wrap,emissiveIntensity:.16,side:T.DoubleSide}),texCoords);
  }
  surface(ledPoints,ledIndices,whiteLight);
  if(glazing.length)surface(glazing,glassIndices,tintedGlass);
  if(sails.length)surface(sails,sailIndices,fabric);
  if(roofJoints.length)surface(roofJoints,jointIndices,fabric);
  if(rail.length)surface(rail,railIndex,balustrade);
  if(windows.length)surface(windows,windowIndex,suiteLamp);
  const workerMaterials=badges.map((map,i)=>{
    const m=pitUniform(map);m.color.set(pitFinishes[i][2]);return m;
  });
  for(const [pose,workers] of Object.entries(staff)){
    const geometry=pitWorkerGeometry(pose);
    for(let team=0;team<teams.length;team++){
      const list=workers.filter(w=>w.team===team);
      const mesh=new T.InstancedMesh(geometry,workerMaterials[team],list.length);
      const distant=new T.InstancedMesh(people.crowd[pose],people.fabric(true),list.length);
      const lod=new T.LOD();
      lod.position.copy(list[0].pos);
      list.forEach(({pos,a},i)=>{
        const model=new T.Matrix4().makeRotationY(a);
        model.setPosition(pos.x,pos.y+elevation(pos.x,pos.z),pos.z);
        model.elements[12]-=lod.position.x;
        model.elements[13]-=lod.position.y;
        model.elements[14]-=lod.position.z;
        mesh.setMatrixAt(i,model);
        distant.setMatrixAt(i,model);
        distant.setColorAt(i,new T.Color(pitFinishes[team][2]));
      });
      mesh.computeBoundingSphere();distant.computeBoundingSphere();
      mesh.castShadow=mesh.receiveShadow=true;
      lod.addLevel(mesh,0);
      lod.addLevel(distant,portable?18:44);
      lod.addLevel(new T.Group(),portable?85:220);
      scene.add(lod);
    }
  }
  const spots=[0,1].map(()=>{
    const fixture=new T.PointLight(0xe8f4ff,0,10,2);scene.add(fixture);return fixture;
  });
  function refresh(){
    tintedGlass.emissiveIntensity=suiteLamp.emissiveIntensity*.31;
    for(const screen of screens) {
      const {x,z}=screen.frame;
      if((cam.position.x-x)**2+(cam.position.z-z)**2<75**2)updatePitScreen(screen);
    }
    if(isMonaco?cam.position.x<85||cam.position.x>240||cam.position.z<110||cam.position.z>365
      :Math.abs(cam.position.x+35*(-pitBoxSide))>60||cam.position.z<-55||cam.position.z>330) {
      for(const spot of spots)spot.intensity=0;
      return;
    }
    const nearest=sources=>{
      let best=sources[0],distance=Infinity;
      for(const source of sources) {
        const d=source.distanceToSquared(cam.position);
        if(d<distance){distance=d;best=source}
      }
      return best;
    };
    const active=s.cars[focus];
    const inBox=active?.service>0||camMode==='Pit box';
    const garage=nearest(fixtures);
    const workLight=inBox?serviceLights[garageOrder.indexOf(active.i>>1)*2+(active.i%2)]:nearest(serviceLights);
    spots[0].position.copy(garage);
    spots[1].position.copy(workLight);
    const darkness=clamp(suiteLamp.emissiveIntensity/1.42,0,1);
    spots[0].intensity=(20+17*darkness)*(1-tunnelSmooth(24,38,cam.position.distanceTo(garage)));
    spots[1].intensity=(8+41*darkness)*(1-tunnelSmooth(17,34,cam.position.distanceTo(workLight)));
  }
  return {refresh,workerMaterials,airlines};
}

// Rigid helmet hardware and wheel-gun parts move as one object. Bake them
// together once per rig so additional fasteners don't cost a draw per person.
function pitHardware() {
  const vertices=[],normals=[],colors=[],indices=[];
  const up=V(0,1,0);
  function piece(geo,color,position,rotation,scale) {
    const matrix=new T.Matrix4().compose(position,rotation,scale);
    const normal=new T.Matrix3().getNormalMatrix(matrix),shade=new T.Color(color);
    const start=vertices.length/3;
    const v=V(0,0,0);
    for(let i=0;i<geo.attributes.position.count;i++){
      v.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(matrix);
      vertices.push(v.x,v.y,v.z);
      v.fromBufferAttribute(geo.attributes.normal,i).applyNormalMatrix(normal);
      normals.push(v.x,v.y,v.z);colors.push(shade.r,shade.g,shade.b);
    }
    for(const index of geo.index.array)indices.push(start+index);
    geo.dispose();
  }
  function shaft(from,to,radius,shade,segments=12) {
    const a=V(...from),b=V(...to),direction=b.clone().sub(a);
    const rot=new T.Quaternion().setFromUnitVectors(up,direction.clone().normalize());
    piece(new T.CylinderGeometry(radius,radius,direction.length(),segments),shade,a.lerp(b,.5),rot,V(1,1,1));
  }
  function ball(x,y,z,w,h,d,shade) {
    piece(new T.SphereGeometry(1,14,10),shade,V(x,y,z),new T.Quaternion(),V(w,h,d));
  }
  function build() {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);return geo;
  }
  return {shaft,ball,build};
}

function pitHelmetGeometry() {
  const profile=[
    [.087,-.159,.112],[.116,-.142,.145],[.135,-.095,.177],[.144,-.048,.171],
    [.151,.003,.161],[.146,.063,.155],[.131,.112,.128],[.103,.142,.100],
    [.062,.159,.060],[.025,.168,.025],[.002,.169,.002]
  ];
  const vertices=[],indices=[],uv=[];
  for(let r=0;r<profile.length;r++){
    const [width,y,depth]=profile[r];
    for(let i=0;i<=40;i++){
      const angle=i*tau/40,face=-Math.cos(angle);
      const chin=clamp(-y/.11,0,1)*Math.max(0,face);
      vertices.push(width*Math.sin(angle),y-.017*chin,(face>0?depth:width*1.095)*face+.013*chin);
      uv.push(1-i/40,(y+.16)/.33);
      if(i&&r){const k=r*41+i;indices.push(k-42,k-41,k,k-42,k,k-1)}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

function paintPitHelmet(team) {
  const [ctx,map]=pitCanvas(768,288);
  const [,accent,suit]=pitFinishes[team];
  const base=team===3?'#88cbe7':suit;
  ctx.fillStyle=base;ctx.fillRect(0,0,768,288);
  ctx.fillStyle='#121820';ctx.fillRect(0,230,768,58);
  ctx.fillStyle=accent;ctx.fillRect(0,224,768,7);
  for(let n=-1;n<=1;n++){
    const x=n*768;
    ctx.save();ctx.translate(x,0);
    ctx.fillStyle='#151c24';ctx.beginPath();
    ctx.moveTo(-285,114);ctx.lineTo(-115,65);ctx.lineTo(-52,0);ctx.lineTo(52,0);
    ctx.lineTo(115,65);ctx.lineTo(285,114);ctx.lineTo(165,159);ctx.lineTo(-165,159);ctx.fill();
    ctx.lineWidth=6;ctx.strokeStyle=accent;
    ctx.beginPath();ctx.moveTo(-241,155);ctx.lineTo(-89,175);ctx.lineTo(89,175);ctx.lineTo(241,155);ctx.stroke();
    ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='italic bold 34px Arial';
    ctx.fillText(teams[team][0].toUpperCase(),0,132,207);
    ctx.fillStyle='#11151b';
    for(const side of [-1,1])for(let i=0;i<3;i++)ctx.fillRect(side*(146+i*17),182,9,20);
    ctx.restore();
  }
  return map;
}

function pitWheelFace(team,front,tyre) {
  const [c,map]=pitCanvas(384,384);
  c.translate(192,192);
  const [count,cover]=wheelProfiles[team][front?0:1];
  function disc(radius,paint) {
    c.fillStyle=paint;c.beginPath();c.arc(0,0,radius,0,tau);c.fill();
  }
  function rim(radius,width,paint) {
    c.strokeStyle=paint;c.lineWidth=width;c.beginPath();c.arc(0,0,radius,0,tau);c.stroke();
  }
  disc(191,'#15171b');rim(177,2,'#3e4043');rim(154,4,colors[tyre]);rim(133,2,colors[tyre]);
  const gradient=c.createLinearGradient(-88,-124,80,103);
  gradient.addColorStop(0,'#868b8e');gradient.addColorStop(.6,'#272a30');gradient.addColorStop(1,'#494b50');
  disc(125,gradient);disc(cover*530,'#101317');rim(123,3,'#757a7e');
  for(let j=0;j<count;j++){
    c.rotate(tau/count);c.fillStyle='#53595d';c.fillRect(-6,-111,12,105);
  }
  for(let i=0;i<2;i++){
    c.rotate(Math.PI);
    c.fillStyle=colors[tyre];c.font='italic 900 20px Arial';c.textAlign='center';
    c.save();c.rotate(-.36);
    for(const letter of (tyre===4?'WET   ':tyre===3?'INTER ':'P ZERO')) {
      c.fillText(letter,0,-159);c.rotate(.12);
    }
    c.restore();
  }
  disc(25,'#0c0f13');rim(17,5,'#bdaf87');return map;
}

function makePitCrew({scene,people,pitComplex,material}) {
  const root=new T.Group();scene.add(root);
  const crew=[],axles=[-1.947,1.453];
  const black=0x10151c,alloy=0x8d959b,gunmetal=0x313941;
  const hardware=material(0xffffff,{vertexColors:true,metalness:.54,roughness:.32});
  const helmetPaint=material(0xffffff,{roughness:.23,metalness:.14,side:T.DoubleSide});
  const smoked=material(0x16212c,{metalness:.68,roughness:.11});
  const shell=pitHelmetGeometry(),kit=pitHardware();
  kit.shaft([0,-.26,0],[0,-.132,0],.084,black);
  kit.shaft([0,-.226,0],[0,-.20,0],.098,gunmetal);
  for(const side of [-1,1]){
    kit.shaft([side*.142,.014,.037],[side*.158,.014,.037],.026,black);
    kit.shaft([side*.158,.014,.037],[side*.163,.014,.037],.013,alloy);
    kit.ball(side*.085,.13,.069,.018,.012,.041,black);
    kit.ball(side*.056,-.096,.164,.016,.01,.011,black);
    kit.shaft([side*.017,-.075,.179],[side*.069,-.069,.162],.009,black);
  }
  kit.ball(0,-.114,.178,.039,.019,.012,black);
  const frame=kit.build();
  const lens=new T.SphereGeometry(1,30,10,-Math.PI*.013,Math.PI*1.026,1.18,.76);
  lens.scale(.156,.15,.173);
  const gun=pitHardware();
  gun.shaft([0,0,-.112],[0,0,.086],.073,gunmetal);
  gun.shaft([0,0,.067],[0,0,.102],.068,0xcb7e28);
  gun.shaft([0,0,.099],[0,0,.195],.044,alloy);
  gun.shaft([0,0,.163],[0,0,.207],.048,black);
  gun.shaft([0,0,-.05],[0,-.18,-.088],.031,black);
  gun.shaft([0,-.18,-.088],[0,-.206,-.092],.025,alloy);
  for(const side of [-1,1]){
    gun.ball(side*.066,-.039,-.043,.044,.054,.085,black);
    gun.shaft([side*.07,-.039,-.032],[side*.071,-.04,-.043],.045,0x595f64);
  }
  const gunGeo=gun.build();
  const jack=pitHardware();
  for(const side of [-1,1]){
    const x=side*.196;
    jack.shaft([x,.07,.45],[x,.073,1.04],.038,gunmetal);
    jack.shaft([x-.042,.092,.76],[x+.042,.092,.76],.09,black);
    jack.shaft([x-.044,.092,.76],[x+.044,.092,.76],.041,alloy);
    jack.shaft([x,.084,.57],[0,.119,.76],.032,alloy);
    jack.shaft([x,.078,.78],[0,.46,.42],.023,gunmetal);
  }
  jack.shaft([-.238,.11,1.045],[.238,.11,1.045],.039,0xc99a28);
  jack.shaft([0,.127,.716],[0,.68,.28],.034,alloy);
  jack.shaft([-.18,.68,.28],[.18,.68,.28],.031,black);
  const jackGeo=jack.build();
  const tyre=new T.LatheGeometry([[.19,-.151],[.3,-.151],[.342,-.125],[.354,-.083],[.354,.083],[.342,.125],[.30,.151],[.19,.151]].map(([r,h])=>new T.Vector2(r,h)),40);
  tyre.rotateX(Math.PI/2);
  const wall=new T.CircleGeometry(.332,40),rubber=material(0x1a1c20,{roughness:.89});
  const [shadowCtx,shadowMap]=pitCanvas(64,64);
  const fade=shadowCtx.createRadialGradient(32,32,2,32,32,32);
  fade.addColorStop(0,'rgba(0,0,0,.63)');fade.addColorStop(.5,'rgba(0,0,0,.33)');fade.addColorStop(1,'rgba(0,0,0,0)');
  shadowCtx.fillStyle=fade;shadowCtx.fillRect(0,0,64,64);
  const contact=new T.PlaneGeometry(1,1);contact.rotateX(-Math.PI/2);
  const shade=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const shadows=new T.InstancedMesh(contact,shade,16);shadows.frustumCulled=false;root.add(shadows);
  const stamp=new T.Object3D();
  const line=new T.LineBasicMaterial({color:0x070b10});
  function mesh(parent,geometry,mat) {
    const part=new T.Mesh(geometry,mat);parent.add(part);return part;
  }
  function person(side,axle,role){
    const group=new T.Group(),head=new T.Group(),tool=new T.Group();
    root.add(group);group.add(head);group.add(tool);
    const standing=['remove','fit','steady'].includes(role);
    const body=mesh(group,people.forms[standing?'carry':'kneel'],pitComplex.workerMaterials[0]);
    body.scale.set(1.17,1.02,1.11);
    mesh(head,shell,helmetPaint);mesh(head,frame,hardware);mesh(head,lens,smoked);
    const person={group,head,body,tool,side,axle,role,standing,slot:crew.length};
    if(role==='gun') {
      mesh(tool,gunGeo,hardware);
      const cable=new T.BufferGeometry();
      cable.setAttribute('position',new T.BufferAttribute(new Float32Array(16*3),3));
      const hose=new T.Line(cable,line);hose.frustumCulled=false;
      root.add(hose);person.hose=hose;
    } else if(role==='jack')mesh(tool,jackGeo,hardware);
    else if(role!=='steady'){
      mesh(tool,tyre,rubber);
      person.faces=[-1,1].map(dir=>{
        const face=mesh(tool,wall,rubber);face.position.z=dir*.154;
        face.rotation.y=dir<0?Math.PI:0;return face;
      });
      if(axle<0)tool.scale.z=1.18;
    }
    crew.push(person);
  }
  for(const side of [-1,1]){
    for(const axle of axles)for(const role of ['gun','remove','fit'])person(side,axle,role);
    person(side,-.31,'steady');
  }
  for(const sign of [-1,1])person(0,sign*3.54,'jack');
  let team=-1;
  const faceMaterials=new Map();
  function setCompound(worker,index){
    const front=worker.axle>0,key=index*2+Number(front);
    if(!faceMaterials.has(key))faceMaterials.set(key,material(0xffffff,{map:pitWheelFace(team,front,index),roughness:.58}));
    for(const face of worker.faces)face.material=faceMaterials.get(key);
  }
  function dress(ti){
    team=ti;
    helmetPaint.map?.dispose();
    helmetPaint.map=paintPitHelmet(team);
    helmetPaint.needsUpdate=true;
    for(const m of faceMaterials.values()){m.map.dispose();m.dispose()}
    faceMaterials.clear();
    for(const worker of crew)worker.body.material=pitComplex.workerMaterials[team];
  }
  return {update(car,p,t,approach=1,withdraw=0,deploy=1) {
    root.visible=!!car;
    if(!car)return;
    root.position.set(p.x,elevation(p.x,p.z)+p.y+.077,p.z);
    root.rotation.y=p.yaw;
    if(team!==(car.i>>1))dress(car.i>>1);
    const pulse=(a,b,d,e)=>tunnelSmooth(a,b,t)*(1-tunnelSmooth(d,e,t));
    const lift=pulse(.035,.15,.84,.96);
    const wheelY=.36+.115*lift;
    const stepBack=(1-approach)*.18+withdraw*.33;
    const oldCompound=car.recovery?.previousTyre??(withdraw>0?car.serviceExit?.tyre:car.t)??car.t;
    const replacement=pitServiceCompound(car,true);
    // Each side feeds eight positions from a separate file in the open door.
    const bay=(car.i%2?5.2:-5.2)*garageScale;
    const bayZ=bay-(car.i%2?6*garageScale:0)-(isRace()?0:garageEndOffset(car.i));
    let shadowIndex=0;
    for(const worker of crew){
      const {group,body,head,tool,role,side,axle}=worker;
      let bend,x,z,yaw=-side*Math.PI/2;
      if(role==='jack'){
        const sign=Math.sign(axle);
        bend=pulse(0,.16,.83,.96);
        x=sign*(1.98*tunnelSmooth(.82,.99,t)+(sign<0?2.08*(1-approach):0)+withdraw*.32);
        z=axle+sign*(.28-.20*bend);
        yaw=(sign>0?Math.PI:0)-sign*.54*tunnelSmooth(.82,.98,t);
        tool.position.set(0,0,.16+.17*bend);tool.rotation.x=-.065*bend;
      }else if(role==='gun'){
        bend=Math.max(pulse(.02,.14,.24,.34),pulse(.63,.73,.84,.96));
        x=side*(1.99-.19*bend+stepBack);z=axle;
        tool.position.set(0,wheelY+.10*(1-bend),.53+.086*bend);
        tool.rotation.z=Math.sin(t*450)*.051*bend;
        // Run the hose to a physical fitting on a service boom. During a
        // red-flag stop in the queue the supply comes from the ground.
        const wire=worker.hose.geometry.attributes.position;
        const cos=Math.cos(p.yaw),sin=Math.sin(p.yaw);
        const socketX=p.x+cos*x+sin*z,socketZ=p.z-sin*x+cos*z;
        let a=x+side*.77,b=.025,d=z-.52;
        if(!car.recovery) {
          let best=7*7;
          for (const nozzle of pitComplex.airlines[team]) {
            const distance=(nozzle.x-socketX)**2+(nozzle.z-socketZ)**2;
            if(distance>=best)continue;
            best=distance;
            a=(nozzle.x-p.x)*cos-(nozzle.z-p.z)*sin;
            b=nozzle.y-root.position.y;
            d=(nozzle.x-p.x)*sin+(nozzle.z-p.z)*cos;
          }
        }
        for(let k=0;k<16;k++){
          const f=k/15;
          const start=x-side*(tool.position.z-.09),arch=Math.sin(f*Math.PI);
          wire.setXYZ(k,mix(start,a,f)+side*.72*arch,
            .025+(tool.position.y-.23)*(1-f)**3+(b-.025)*f**2,mix(z,d,f)+.30*arch);
        }
        wire.needsUpdate=true;
      }else if(role==='steady'){
        bend=.29+.59*pulse(.04,.21,.79,.98);
        x=side*(1.68-.31*bend+stepBack);z=axle-.13;
      }else{
        const remove=role==='remove';
        const sign=remove?-1:1;
        const transfer=remove?tunnelSmooth(.31,.52,t):1-tunnelSmooth(.48,.68,t);
        bend=remove?pulse(.04,.24,.35,.57):pulse(.39,.61,.70,.92);
        x=side*(1.81-.49*bend+stepBack);z=axle+sign*(1.12-.53*bend);
        yaw-=side*sign*(.21+.64*bend);
        tool.visible=remove?t>=.31:t<.68;
        if(tool.visible)setCompound(worker,remove?oldCompound:replacement);
        const dx=side*(.822+.58*transfer)-x;
        const dz=axle+sign*transfer*.93-z;
        tool.position.set(dx*Math.cos(yaw)-dz*Math.sin(yaw),wheelY+transfer*.37,dx*Math.sin(yaw)+dz*Math.cos(yaw));
        tool.rotation.y=-side*Math.PI/2-yaw;
      }
      const col=worker.slot%7,outer=side===-pitBoxSide;
      const delay=role==='jack'?.09:outer?0:.16;
      const entry=tunnelSmooth(delay,.94+delay*.35,deploy);
      const exit=tunnelSmooth(outer?.34:.065+delay*.32,1,withdraw);
      const travel=Math.min(entry,1-exit),walk=1-tunnelSmooth(.76,1,travel);
      const slot=role==='jack'?(axle<0?-2.0:2.0):(col-3)*.57;
      const door=pitBoxSide*(garageScale*(11.64+(outer?0:1.35))-3);
      const facing=pitBoxSide*(exit>0?1:-1)*Math.PI/2;
      const stride=s.elapsed*14.7+worker.slot*1.58;
      if(walk>0){
       const finish=door;
       const dest=bayZ+slot*garageScale;
       x=mix(finish,x,travel);z=mix(dest,z,travel);
       yaw+=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw))*walk;
       if(role==='fit'||role==='remove'){
        tool.position.lerp(new T.Vector3(0,.86,.46),walk);tool.rotation.y*=1-walk
       }
       if(role==='gun')tool.position.y+=.48*walk;
      }
      if(worker.hose)worker.hose.visible=travel>.995;
      group.visible=travel>.012;
      group.position.set(x,.042*walk*Math.abs(Math.cos(stride)),z);group.rotation.y=yaw;
      body.morphTargetInfluences[1]=walk*(.5+.5*Math.sin(stride));
      body.morphTargetInfluences[2]=walk*(.5-.5*Math.sin(stride));
      bend*=1-walk;
      body.morphTargetInfluences[0]=bend;
      const tall=worker.standing;
      head.position.set(0,mix(tall?1.55:1.18+.37*walk,1.18,bend),mix(tall?.12:.19,.31,bend));
      head.rotation.x=.19+.29*bend;head.rotation.y=side*.22*(1-bend);
      stamp.position.set(x,.022,z);stamp.rotation.y=yaw;stamp.scale.setScalar(group.visible?1.03:0);
      stamp.updateMatrix();shadows.setMatrixAt(shadowIndex++,stamp.matrix);
    }
    shadows.instanceMatrix.needsUpdate=true;
  }};
}
