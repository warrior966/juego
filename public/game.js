import * as THREE from "three";
import { createP2PSocket } from "./p2p.js";

const $=s=>document.querySelector(s),scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bc4d1);scene.fog=new THREE.Fog(0x9bc4d1,95,300);
const camera=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,.1,500);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;$("#game").appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe4f6ff,0x59644b,2.1));
const sun=new THREE.DirectionalLight(0xffedcf,2.2);sun.position.set(45,70,25);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const mat=(c,r=.88)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(260,260),mat(0x68885b));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const water=new THREE.Mesh(new THREE.PlaneGeometry(900,900),mat(0x477f9c,.5));water.rotation.x=-Math.PI/2;water.position.y=-1.1;scene.add(water);
const grid=new THREE.GridHelper(260,52,0x55734c,0x55734c);grid.position.y=.015;scene.add(grid);
const colliders=[];
function tree(x,z,s=1){const g=new THREE.Group(),tr=new THREE.Mesh(new THREE.CylinderGeometry(.2*s,.32*s,2*s,7),mat(0x62452e)),top=new THREE.Mesh(new THREE.ConeGeometry(1.35*s,3.3*s,7),mat(0x315e43));tr.position.y=s;top.position.y=3*s;tr.castShadow=top.castShadow=true;g.add(tr,top);g.position.set(x,0,z);scene.add(g)}
function building(x,z,w,h,d){const g=new THREE.Group(),b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(0xb9b7a9)),roof=new THREE.Mesh(new THREE.BoxGeometry(w+.4,.4,d+.4),mat(0x555d62));b.position.y=h/2;roof.position.y=h+.2;b.castShadow=b.receiveShadow=true;g.add(b,roof);g.position.set(x,0,z);scene.add(g);colliders.push({x,z,r:Math.max(w,d)*.58})}
for(let i=0;i<105;i++){const a=Math.random()*Math.PI*2,r=25+Math.random()*105;tree(Math.cos(a)*r,Math.sin(a)*r,.65+Math.random()*.9)}
building(-22,-18,10,7,9);building(25,18,11,8,10);building(8,-48,9,6,8);building(-55,35,12,8,9);building(62,-30,10,7,12);building(-70,-60,13,9,10);
for(let i=0;i<28;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1+Math.random()*2,0),mat(0x777e78));rock.position.set((Math.random()-.5)*230,.7,(Math.random()-.5)*230);rock.castShadow=true;scene.add(rock)}
const pickups=new Map();
function makePickup(id,type,x,z){
 if(pickups.has(id))return;
 const chest=type==="chest",c=type==="medkit"?0x65e39c:type==="shield"?0x5caaff:0xffc46b,g=new THREE.Group();
 if(chest){const box=new THREE.Mesh(new THREE.BoxGeometry(1.6,.9,1.15),mat(0x98602d)),lid=new THREE.Mesh(new THREE.BoxGeometry(1.72,.28,1.25),mat(0xe4b65d));box.position.y=.55;lid.position.y=1.12;g.add(box,lid);const band=new THREE.Mesh(new THREE.BoxGeometry(.2,1.1,1.28),mat(0xf5df9a));band.position.set(0,.68,0);g.add(band)}
 else{const base=new THREE.Mesh(new THREE.OctahedronGeometry(.8),mat(c,.35)),ring=new THREE.Mesh(new THREE.TorusGeometry(1.1,.08,8,24),new THREE.MeshBasicMaterial({color:c}));base.position.y=1.1;ring.rotation.x=Math.PI/2;ring.position.y=1.1;g.add(base,ring)}
 g.position.set(x,0,z);scene.add(g);pickups.set(id,{group:g,type,x,z});
}
const localPickups=[...Array.from({length:4},(_,i)=>({id:"localChest"+i,type:"chest",x:[-18,18,-18,18][i],z:[-18,-18,18,18][i]})),...Array.from({length:24},(_,i)=>({id:"local"+i,type:i%2?"shield":"medkit",x:(Math.random()-.5)*170,z:(Math.random()-.5)*170}))];
const weapons=[
 {id:"pulse",name:"Rayo",damage:34,range:10,cooldown:650,color:0x8effdf,cost:1},
 {id:"burst",name:"Ráfaga",damage:16,range:14,cooldown:950,color:0x72a7ff,cost:2},
 {id:"wave",name:"Onda",damage:48,range:7,cooldown:1250,color:0xffc46b,cost:2}
];
const player={x:0,z:0,yaw:0,hp:100,shield:0,active:true,score:0,medkits:1,energy:5,weapon:"pulse"};
function avatar(color=0x277f77){const g=new THREE.Group(),bodyMat=mat(color,.65),skin=mat(0xe0b99a),body=new THREE.Mesh(new THREE.CapsuleGeometry(.43,.85,4,8),bodyMat),head=new THREE.Mesh(new THREE.SphereGeometry(.29,12,10),skin),armL=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.48,3,7),bodyMat),armR=armL.clone(),legL=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.55,3,7),mat(0x263e50)),legR=legL.clone();body.position.y=1.15;head.position.y=1.92;armL.position.set(-.52,1.15,0);armR.position.set(.52,1.15,0);legL.position.set(-.2,.43,0);legR.position.set(.2,.43,0);for(const m of [body,head,armL,armR,legL,legR]){m.castShadow=true;g.add(m)}g.userData.limbs=[armL,armR,legL,legR];scene.add(g);return g}
const self=avatar(),others=new Map(),bots=[];
function spawnBots(){for(let i=0;i<9;i++)bots.push({x:(Math.random()-.5)*110,z:(Math.random()-.5)*110,hp:100,mesh:avatar([0x9d6758,0x637b9b,0x9b8b4f,0x795b9d][i%4]),phase:Math.random()*8,medkits:0,shield:0})}
const zone=new THREE.Mesh(new THREE.CylinderGeometry(1,1,18,64,1,true),new THREE.MeshBasicMaterial({color:0x62e6c3,wireframe:true,transparent:true,opacity:.32}));zone.position.y=9;scene.add(zone);
const plane=new THREE.Group(),fuselage=new THREE.Mesh(new THREE.CylinderGeometry(.35,.55,9,10),mat(0xe1e7e8)),wing=new THREE.Mesh(new THREE.BoxGeometry(15,.22,2.1),mat(0xd0d8dd)),tail=new THREE.Mesh(new THREE.BoxGeometry(4,.18,1.1),mat(0xd0d8dd));fuselage.rotation.x=Math.PI/2;wing.position.y=.2;tail.position.set(0,.8,-3.6);plane.add(fuselage,wing,tail);plane.visible=false;scene.add(plane);
const canopy=new THREE.Group(),dome=new THREE.Mesh(new THREE.SphereGeometry(3,18,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xf2a65a,side:THREE.DoubleSide,roughness:.7}));dome.position.y=5;canopy.add(dome);for(let i=0;i<8;i++){const a=i*Math.PI/4,line=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,5,5),mat(0xffffff));line.position.set(Math.cos(a)*1.8,2.5,Math.sin(a)*1.8);canopy.add(line)}canopy.visible=false;scene.add(canopy);
let mode="solo",socket=null,myId=null,room="ISLA",zoneRadius=116,lastPulse=0,lastMoveSend=0,stick={x:0,y:0},drag=false,lastX=0,lastY=0,dropTime=0,gameStarted=false,matchEnded=false;
const keys={},clock=new THREE.Clock();
const menu=$("#menu"),hint=$("#hint");
function updateHud(){ $("#hp").textContent="Vida "+Math.round(player.hp);$("#shield").textContent="Escudo "+Math.round(player.shield);$("#items").textContent="Botiquines "+player.medkits+" · Energía "+player.energy;$("#score").textContent="Puntos "+player.score;$("#energy").textContent="Energía "+Math.max(0,Math.round(player.energy))+"/5";$("#energy").style.color=player.energy<=1?"#ff9b83":"#8effdf";const selected=weapons.find(w=>w.id===player.weapon)||weapons[0],hex="#"+selected.color.toString(16).padStart(6,"0"),name=$("#weaponName");name.textContent="Equipo: "+selected.name;name.style.color=hex;name.style.textShadow="0 0 10px "+hex;for(const w of weapons){const b=$("#select-"+w.id);if(b){const c="#"+w.color.toString(16).padStart(6,"0");b.style.backgroundColor=c;b.style.color="#10232d";b.style.border=w.id===selected.id?"3px solid #ffffff":"1px solid #ffffff55";b.style.boxShadow=w.id===selected.id?"0 0 12px "+c:"none";b.setAttribute("aria-pressed",String(w.id===selected.id))}}const cycle=$("#weapon");if(cycle){cycle.style.border="2px solid "+hex;cycle.style.boxShadow="0 0 10px "+hex}}
function renderRanking(entries){const list=$("#leaderboard");list.replaceChildren();entries.sort((a,b)=>(b.score||0)-(a.score||0));for(const entry of entries.slice(0,8)){const li=document.createElement("li");li.textContent=(entry.name||"Jugador")+" — "+(entry.score||0);list.appendChild(li)}if(!entries.length){const li=document.createElement("li");li.textContent="Esperando jugadores…";list.appendChild(li)}}
function makeDrop(){dropTime=4;player.x=(Math.random()-.5)*55;player.z=(Math.random()-.5)*55;self.position.set(player.x,48,player.z);canopy.position.set(player.x,43,player.z);canopy.visible=true;hint.textContent="¡Salto desde el avión! Desciende y aterriza en la isla.";plane.visible=true;plane.position.set(-145,55,-100);plane.rotation.y=Math.PI/4}
function start(which){mode=which;menu.style.display="none";gameStarted=true;matchEnded=false;modeText();player.hp=100;player.shield=0;player.active=true;player.score=0;player.medkits=1;player.energy=5;player.weapon="pulse";player.yaw=0;zoneRadius=116;updateHud();self.visible=true;
 if(socket){socket.disconnect();socket=null}for(const o of others.values())scene.remove(o.mesh);others.clear();bots.forEach(b=>scene.remove(b.mesh));bots.length=0;for(const p of pickups.values())scene.remove(p.group);pickups.clear();
 if(which==="solo"){localPickups.forEach(p=>makePickup(p.id,p.type,p.x,p.z));spawnBots();$("#count").textContent="Bots: "+bots.length;renderRanking([{name:"Tú",score:player.score},...bots.map((b,i)=>({name:"Bot "+(i+1),score:0}))]);hint.textContent="Busca suministros, gestiona tu inventario y sé el último en pie."}
 else{socket=createP2PSocket();socket.emit("joinRoom",{room:$("#room").value||"ISLA",name:$("#name").value||"Jugador"});socket.on("welcome",d=>{myId=d.id;room=d.room;$("#roomName").textContent="Sala "+room;socket.emit("requestState",{})});socket.on("roomError",m=>{hint.textContent=m;socket.disconnect()});socket.on("state",data=>{const arr=data.players||[];if(Number.isFinite(data.zoneRadius))zoneRadius=data.zoneRadius;$("#count").textContent="Jugadores: "+arr.length;renderRanking(arr.filter(p=>p.active).map(p=>({name:p.id===myId?"Tú":p.name,score:p.score})));if(arr.length>1&&arr.filter(p=>p.active).length===1&&arr.some(p=>p.id===myId&&p.active))endMatch("¡VICTORIA! Eres el último jugador en pie");for(const p of arr){if(p.id===myId){player.hp=p.hp;player.shield=p.shield;player.score=p.score;player.medkits=p.medkits;player.energy=p.energy;if(p.weapon)player.weapon=p.weapon;updateHud();if(!p.active)endMatch("Has quedado fuera de la partida");continue}let o=others.get(p.id);if(!o){o={mesh:avatar(p.color??0x547fd0),name:p.name};others.set(p.id,o)}if(o.targetX===undefined){o.mesh.position.set(p.x,0,p.z);o.targetX=p.x;o.targetZ=p.z;o.targetYaw=p.yaw}o.targetX=p.x;o.targetZ=p.z;o.targetYaw=p.yaw;o.hp=p.hp;o.active=p.active;o.mesh.visible=p.active}for(const [id,o] of others)if(!arr.some(p=>p.id===id)){scene.remove(o.mesh);others.delete(id)}const livePickupIds=new Set((data.pickups||[]).map(p=>p.id));for(const [id,pickup] of pickups){if(String(id).startsWith("p")&&!livePickupIds.has(id)){scene.remove(pickup.group);pickups.delete(id)}}(data.pickups||[]).forEach(p=>makePickup(p.id,p.type,p.x,p.z))});socket.on("pickupRemoved",id=>{const p=pickups.get(id);if(p){scene.remove(p.group);pickups.delete(id)}});socket.on("pulseVisual",d=>{if(d&&d.id!==myId)showPulseVisual(d.x,d.z,d.yaw,d.weapon)});socket.on("tagged",d=>{if(d.id===myId){player.hp=d.hp;player.shield=d.shield;updateHud();if(!d.active)endMatch("¡Te han eliminado!")}});hint.textContent="Partida online: comparte el código de sala para jugar con amigos."}
 makeDrop();}
function modeText(){$("#mode").textContent=mode==="solo"?"Modo: Solo":"Modo: Online"}
$("#solo").onclick=()=>start("solo");$("#online").onclick=()=>start("online");
function endMatch(text){if(matchEnded)return;matchEnded=true;player.active=false;hint.textContent=text+" · Pulsa VOLVER AL MENÚ para otra partida."}
function useMedkit(){if(!player.active||player.medkits<1||player.hp>=100)return;if(mode==="online"&&socket)socket.emit("useMedkit");else{player.medkits--;player.hp=Math.min(100,player.hp+40);updateHud()}}
function showPulseVisual(x,z,yaw,weaponId){
 const weapon=weapons.find(w=>w.id===weaponId)||weapons[0];
 const dir=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const origin=new THREE.Vector3(x,1.3,z);
 const orb=new THREE.Mesh(new THREE.SphereGeometry(weapon.id==="wave"?.48:.22,12,10),new THREE.MeshBasicMaterial({color:weapon.color}));
 scene.add(orb);
 const begin=performance.now(),duration=weapon.id==="wave"?260:320;
 function fly(){const t=Math.min(1,(performance.now()-begin)/duration);orb.position.copy(origin).addScaledVector(dir,weapon.range*t);if(t<1)requestAnimationFrame(fly);else{scene.remove(orb);orb.geometry.dispose();orb.material.dispose()}}
 fly();
}
$("#medkit").onclick=useMedkit;$("#medkitMobile").onclick=useMedkit;
function pulse(){
 const weapon=weapons.find(w=>w.id===player.weapon)||weapons[0];
 if(!player.active||dropTime>0||performance.now()-lastPulse<weapon.cooldown||player.energy<weapon.cost)return;
 lastPulse=performance.now();player.energy-=weapon.cost;updateHud();
 const dir=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
 showPulseVisual(player.x,player.z,player.yaw,weapon.id);
 let target=null,best=weapon.range;if(mode==="solo"){for(const b of bots){if(b.hp<=0)continue;const dx=b.x-player.x,dz=b.z-player.z,d=Math.hypot(dx,dz),dot=(dx*dir.x+dz*dir.z)/(d||1);if(d<best&&dot>.55){best=d;target=b}}if(target){target.hp-=weapon.damage;if(target.hp<=0){target.mesh.visible=false;player.score++;updateHud();checkWinner()}}}
 else if(socket){for(const [id,o] of others){if(!o.active)continue;const dx=o.mesh.position.x-player.x,dz=o.mesh.position.z-player.z,d=Math.hypot(dx,dz),dot=(dx*dir.x+dz*dir.z)/(d||1);if(d<best&&dot>.55){best=d;target=id}}if(target)socket.emit("pulse",{target,weapon:weapon.id});else player.energy=Math.min(5,player.energy+weapon.cost)}}
function checkWinner(){if(mode==="solo"&&bots.every(b=>b.hp<=0))endMatch("¡VICTORIA! Has superado a todos los bots")}
renderer.domElement.addEventListener("click",()=>{if(gameStarted)pulse()});$("#pulse").onclick=pulse;
function selectWeapon(id){if(!weapons.some(w=>w.id===id))return;player.weapon=id;updateHud();if(mode==="online"&&socket)socket.emit("selectWeapon",{weapon:id});hint.textContent="Equipo seleccionado: "+weapons.find(w=>w.id===id).name}function cycleWeapon(){const i=weapons.findIndex(w=>w.id===player.weapon);selectWeapon(weapons[(i+1)%weapons.length].id)}
$("#weapon").onclick=cycleWeapon;$("#weaponMobile").onclick=cycleWeapon;for(const id of ["pulse","burst","wave"]){const b=$("#select-"+id);if(b)b.onclick=()=>selectWeapon(id)}
addEventListener("keydown",e=>{keys[e.key.toLowerCase()]=true;if(e.key===" ")pulse();if(e.key.toLowerCase()==="q")useMedkit();if(e.key.toLowerCase()==="e")cycleWeapon();if(["1","2","3"].includes(e.key))selectWeapon(weapons[Number(e.key)-1].id)});addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
 renderer.domElement.addEventListener("contextmenu",e=>e.preventDefault());
let lookPointer=null;
renderer.domElement.addEventListener("pointerdown",e=>{
 if(e.pointerType==="mouse"&&e.button===2){drag=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)}
 if(e.pointerType!=="mouse"&&e.clientX>innerWidth*.42){lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)}
});
renderer.domElement.addEventListener("pointermove",e=>{
 if(drag&&e.pointerType==="mouse"){player.yaw-=(e.clientX-lastX)*.004;lastX=e.clientX;lastY=e.clientY}
 if(lookPointer===e.pointerId){player.yaw-=(e.clientX-lastX)*.009;lastX=e.clientX;lastY=e.clientY}
});
renderer.domElement.addEventListener("pointerup",e=>{if(e.pointerId===lookPointer)lookPointer=null;if(e.pointerType==="mouse")drag=false});
renderer.domElement.addEventListener("pointercancel",()=>{lookPointer=null;drag=false});

const stickEl=$("#stick"),knob=$("#knob");let stickPointer=null;stickEl.addEventListener("pointerdown",e=>{e.preventDefault();stickPointer=e.pointerId;stickEl.setPointerCapture(e.pointerId);moveStick(e)});stickEl.addEventListener("pointermove",e=>{if(e.pointerId===stickPointer){e.preventDefault();moveStick(e)}});function resetStick(e){if(!e||e.pointerId===stickPointer){stickPointer=null;stick={x:0,y:0};knob.style.transform="translate(0,0)"}}stickEl.addEventListener("pointerup",resetStick);stickEl.addEventListener("pointercancel",resetStick);stickEl.addEventListener("lostpointercapture",resetStick);
function moveStick(e){const r=stickEl.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,len=Math.hypot(dx,dy),k=Math.min(1,48/(len||1));stick={x:dx*k/48,y:dy*k/48};knob.style.transform=`translate(${dx*k}px,${dy*k}px)`}
$("#back").onclick=()=>{if(socket){socket.disconnect();socket=null}gameStarted=false;menu.style.display="grid";hint.textContent="Elige un modo para comenzar."};
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05),now=clock.elapsedTime;
 if(plane.visible){plane.position.x+=dt*35;plane.position.z+=dt*24;if(plane.position.x>150)plane.visible=false}
 if(gameStarted&&dropTime>0){dropTime=Math.max(0,dropTime-dt);const y=48*(dropTime/4);self.position.y=y;canopy.position.set(player.x,y-5,player.z);if(dropTime===0){self.position.y=0;canopy.visible=false;hint.textContent="Aterrizaje completado. ¡Explora y recoge suministros!"}}
 if(mode==="online"){const smooth=1-Math.exp(-dt*14);for(const o of others.values()){if(o.targetX!==undefined){o.mesh.position.x=THREE.MathUtils.lerp(o.mesh.position.x,o.targetX,smooth);o.mesh.position.z=THREE.MathUtils.lerp(o.mesh.position.z,o.targetZ,smooth);let delta=((o.targetYaw-o.mesh.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;o.mesh.rotation.y+=delta*smooth}}}\n if(gameStarted&&player.active&&dropTime===0){const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-stick.y,s=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x,speed=keys.shift?13:9;const forwardX=-Math.sin(player.yaw),forwardZ=-Math.cos(player.yaw),rightX=Math.cos(player.yaw),rightZ=-Math.sin(player.yaw);const moveX=forwardX*f+rightX*s,moveZ=forwardZ*f+rightZ*s,moveLen=Math.hypot(moveX,moveZ);if(moveLen>1){player.x+=moveX/moveLen*speed*dt;player.z+=moveZ/moveLen*speed*dt}else{player.x+=moveX*speed*dt;player.z+=moveZ*speed*dt}player.x=THREE.MathUtils.clamp(player.x,-125,125);player.z=THREE.MathUtils.clamp(player.z,-125,125);
 for(const c of colliders){const dx=player.x-c.x,dz=player.z-c.z,d=Math.hypot(dx,dz);if(d<c.r+1){player.x=c.x+dx/(d||1)*(c.r+1);player.z=c.z+dz/(d||1)*(c.r+1)}}
 self.position.set(player.x,Math.abs(f)+Math.abs(s)>.1?Math.abs(Math.sin(now*10))*.07:0,player.z);self.rotation.y=player.yaw;self.userData.limbs.forEach((m,i)=>{m.rotation.x=(Math.abs(f)+Math.abs(s)>.1?Math.sin(now*10+(i%2)*Math.PI)*.55:0)});
 if(mode==="solo"){for(const b of bots){if(b.hp<=0)continue;const dx=player.x-b.x,dz=player.z-b.z,d=Math.hypot(dx,dz);b.phase+=dt;if(d>5){b.x+=dx/(d||1)*dt*2.1;b.z+=dz/(d||1)*dt*2.1}else if(Math.random()<dt*.13){const damage=6;if(player.shield>0)player.shield=Math.max(0,player.shield-damage);else player.hp=Math.max(0,player.hp-damage);updateHud();if(!player.hp)endMatch("Fin de partida")};b.mesh.position.set(b.x,Math.abs(Math.sin(b.phase*4))*.04,b.z);b.mesh.rotation.y=Math.atan2(dx,-dz);b.mesh.userData.limbs.forEach((m,i)=>m.rotation.x=Math.sin(b.phase*5+(i%2)*Math.PI)*.25)}}
 if(mode==="online"&&socket&&performance.now()-lastMoveSend>=50){lastMoveSend=performance.now();socket.emit("move",{x:player.x,z:player.z,yaw:player.yaw})}
 for(const [id,p] of pickups){p.group.rotation.y+=dt*.8;p.group.position.y= Math.sin(now*2+ p.x)*.12;if(Math.hypot(player.x-p.x,player.z-p.z)<2.5){if(mode==="solo"){if(p.type==="medkit")player.medkits=Math.min(5,player.medkits+1);else if(p.type==="shield")player.shield=Math.min(100,player.shield+35);else{player.weapon=weapons[Math.floor(Math.random()*weapons.length)].id;player.energy=Math.min(5,player.energy+2);hint.textContent="¡Cofre abierto! Has encontrado "+weapons.find(w=>w.id===player.weapon).name}scene.remove(p.group);pickups.delete(id);updateHud()}else if(socket)socket.emit("collect",{id})}}
 zoneRadius=Math.max(18,zoneRadius-dt*.17);zone.scale.set(zoneRadius,1,zoneRadius);if(Math.hypot(player.x,player.z)>zoneRadius){player.hp=Math.max(0,player.hp-dt*5);updateHud();if(!player.hp)endMatch("La zona segura te ha alcanzado")}
 if(mode==="solo"&&bots.every(b=>b.hp<=0))checkWinner();
 }
 camera.position.set(player.x+Math.sin(player.yaw)*8,6.1+Math.max(0,self.position.y)*.5,player.z+Math.cos(player.yaw)*8);camera.lookAt(player.x,1.2+Math.max(0,self.position.y),player.z);renderer.render(scene,camera)}
animate();
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))});
