// A level flight plane keeps altitude independent of the direction of gaze.
function createFreeCamera(canvas){
 const position=new T.Vector3(),direction=new T.Vector3(),keys=new Set();
 const bindings=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ControlLeft','ControlRight'];
 let yaw=0,pitch=0,revision=0,speed=32,pointer=null,active=false;
 const hint=document.createElement('div');hint.id='flightHelp';hint.hidden=true;stage.append(hint);
 function help(){hint.textContent='WASD move  ·  Drag to look  ·  Shift up  ·  Ctrl down  ·  Scroll speed  '+Math.round(speed)+' m/s'}
 help();canvas.tabIndex=0;
 const enabled=()=>camMode==='Free camera'&&!replay&&!fast&&!document.querySelector('dialog[open]');
 function reset(){keys.clear();pointer=null}
 function suspend(){active=false;hint.hidden=true;reset()}
 function key(e,down){
  if(!down){keys.delete(e.code);return}
  if(!enabled()||!bindings.includes(e.code)||e.altKey||e.metaKey)return;
  if(e.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
  e.preventDefault();keys.add(e.code)
 }
 window.addEventListener('keydown',e=>key(e,true));window.addEventListener('keyup',e=>key(e,false));
 window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
 canvas.addEventListener('blur',reset);
 return {
  get revision(){return revision},get speed(){return speed},
  enter(cam){
   if(!active){position.copy(cam.position);cam.getWorldDirection(direction);yaw=Math.atan2(direction.x,direction.z);pitch=Math.asin(clamp(direction.y,-1,1));active=true;revision++}
   hint.hidden=false
  },suspend,
  start(e){if(e.button!==0||!enabled())return;canvas.focus({preventScroll:true});pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)},
  look(e){if(!enabled()||pointer?.id!==e.pointerId)return;yaw-=(e.clientX-pointer.x)*.0031;pitch=clamp(pitch-(e.clientY-pointer.y)*.0031,-1.54,1.54);pointer.x=e.clientX;pointer.y=e.clientY;revision++},
  end(e){if(pointer?.id===e.pointerId)pointer=null},
  adjust(delta){speed=clamp(speed*Math.exp(-delta*.0018),3,320);help()},
  move(dt){
   if(!enabled()){reset();return}
   const f=Number(keys.has('KeyW'))-Number(keys.has('KeyS')),r=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
   const up=Number(keys.has('ShiftLeft')||keys.has('ShiftRight'))-Number(keys.has('ControlLeft')||keys.has('ControlRight'));
   if(!f&&!r&&!up)return;
   const step=speed*dt/Math.hypot(f,r,up),sin=Math.sin(yaw),cos=Math.cos(yaw);
   position.x=clamp(position.x+(f*sin-r*cos)*step,-2200,2200);position.z=clamp(position.z+(f*cos+r*sin)*step,-1600,1600);
   position.y=clamp(position.y+up*step,-9,850);revision++
  },
  view(){direction.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));return {eye:position,to:direction.clone().add(position)}}
 }
}
