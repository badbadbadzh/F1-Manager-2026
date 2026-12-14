// Circuit-specific clocks count minutes from Friday, 00:00 local time.
// Browser navigation deliberately rebuilds all geometry and releases WebGL
// resources. The simulator keeps one independent save for each venue.
const circuits = [
 {
  id:'monaco', name:'Monaco', venue:'Circuit de Monaco', short:'Monte Carlo', country:'Monaco', code:'MON',
  route:monacoRoute,saveKey:'monaco-pitwall-v1',
  tour:['Monte Carlo aerial','Sainte Devote','Casino Square','Mirabeau Haute','Fairmont hairpin','Tunnel','Nouvelle Chicane','Harbour','Swimming Pool','Piscine chicane'],
  weather:()=>monacoWeather, buildVenue:api=>buildMonacoVenue(api),
  length:3337, laps:78, turns:19, timezone:'CEST', sunset:21.15,
  minutes:[810,1020,2190,2400,2426,2446,3780],
  dates:['Fri 5 Jun','Sat 6 Jun','Sun 7 Jun'],
  sessions:[11292,11293,11294,11295,11295,11295,11299],
  epoch:Date.UTC(2026,5,4,22)
 },
 {
  id:'yas', name:'Abu Dhabi', venue:'Yas Marina Circuit', short:'Yas Marina', country:'United Arab Emirates', code:'UAE',
  route:{centreline,splits:[1203,3552,5281]},saveKey:'yas-pitwall-v5',
  tour:['Hotel aerial','Marina hotel','Harbour','Abu Dhabi Hill'],
  weather:()=>weekendWeather, buildVenue:api=>buildYasVenue(api),
  length:5281, laps:58, turns:16, timezone:'GST', sunset:17.55,
  minutes:[810,1020,2310,2520,2546,2566,3900],
  dates:['Fri 4 Dec','Sat 5 Dec','Sun 6 Dec'],
  sessions:[11429,11430,11431,11432,11432,11432,11436],
  epoch:Date.UTC(2026,11,3,20)
 },
 {
  id:'shanghai',name:'Shanghai',title:'Chinese',venue:'Shanghai International Circuit',short:'Shanghai',country:'China',code:'CHN',
  route:shanghaiRoute,saveKey:'shanghai-pitwall-v1',
  tour:['Shanghai aerial','Main grandstand','Sky bridges','Pit straight','Lotus canopies','Team villas','Turn 1','Esses','Banking','Hairpin'],
  weather:()=>shanghaiWeather,buildVenue:api=>buildShanghaiVenue(api),
  length:5451,laps:56,turns:16,timezone:'CST',sunset:18,
  minutes:[690,930,2100,2340,2366,2386,3780],
  dates:['Fri 13 Mar','Sat 14 Mar','Sun 15 Mar'],
  sessions:[11235,11236,11240,11241,11241,11241,11245],
  epoch:Date.UTC(2026,2,12,16)
 }
];
function selectCircuit(){
 if(typeof location==='undefined')return circuits.find(c=>c.id==='yas');
 const requested=/(?:^|[?&])circuit=([^&#]+)/.exec(location.search)?.[1];
 let saved;
 try{saved=localStorage.getItem('pitwall-circuit')}catch{}
 const choice=circuits.find(c=>c.id===requested)||circuits.find(c=>c.id===saved)||circuits[0];
 try{localStorage.setItem('pitwall-circuit',choice.id)}catch{}
 return choice;
}
const circuit=selectCircuit();
const isMonaco=circuit.id==='monaco',isShanghai=circuit.id==='shanghai';
function shelteredSection(roadType,station){
 if(roadType==='garage')return true;
 if(isShanghai)return false;
 if(!isMonaco)return roadType==='pit'&&station>389&&station<455;
 return roadType==='track'&&station>monacoRoute.tunnel[0]&&station<monacoRoute.tunnel[1];
}
