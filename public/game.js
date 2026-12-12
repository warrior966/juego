import * as THREE from "three";
const root=document.querySelector("#game"),scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bc4d1);scene.fog=new THREE.Fog(0x9bc4d1,45,130);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,250);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdff5ff,0x54634c,2));
const sun=new THREE.DirectionalLight(0xfff1d4,2);sun.position.set(25,40,18);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const material=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.9});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),material(0x66865a));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
scene.add(new THREE.GridHelper(180,36,0x58764f,0x58764f));
function tree(x,z,s=1){const g=new THREE.Group(),tr=new THREE.Mesh(new THREE.CylinderGeometry(.2*s,.3*s,2*s,7),material(0x62452e)),top=new THREE.Mesh(new THREE.ConeGeometry(1.3*s,3*s,7),material(0x315e43));tr.position.y=s;top.position.y=3*s;tr.castShadow=top.castShadow=true;g.add(tr,top);g.position.set(x,0,z);scene.add(g)}
function building(x,z,w,h,d){const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(0xb9b7a9));b.position.set(x,h/2,z);b.castShadow=b.receiveShadow=true;scene.add(b);const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.3,.3,d+.3),material(0x555d62));roof.position.set(x,h+.15,z);scene.add(roof)}
for(let i=0;i<42;i++){let a=i/42*Math.PI*2,r=25+Math.random()*48;tree(Math.cos(a)*r,Math.sin(a)*r,.7+Math.random()*.7)}
building(-12,-9,7,5,6);building(13,10,8,6,7);building(3,-22,6,4,5);building(-28,17,7,5,8);
const player={x:0,z:0,yaw:0,hp:100,active:true};
function avatar(color=0x277f77){const g=new THREE.Group(),body=new THREE.Mesh(new THREE.CapsuleGeometry(.45,.9,4,8),material(color)),head=new THREE.Mesh(new THREE.SphereGeometry(.3,12,10),material(0xe0b99a));body.position.y=1.1;head.position.y=1.9;body.castShadow=true;g.add(body,head);scene.add(g);return g}
const self=avatar(),others=new Map(),bots=[];
function spawnBots(){for(let i=0;i<7;i++)bots.push({x:(Math.random()-.5)*48,z:(Math.random()-.5)*48,hp:100,mesh:avatar([0x9d6758,0x637b9b,0x9b8b4f][i%3])})}
const zone=new THREE.Mesh(new THREE.CylinderGeometry(1,1,7,64,1,true),new THREE.MeshBasicMaterial({color:0x62e6c3,wireframe:true,transparent:true,opacity:.35}));zone.position.y=3.5;scene.add(zone);
let mode="solo",socket=null,myId=null,zoneRadius=85,lastPulse=0,stick={x:0,y:0},drag=false,lastX=0;
const keys={};const menu=document.querySelector("#menu"),hp=document.querySelector("#hp"),count=document.querySelector("#count"),modeText=document.querySelector("#mode"),hint=document.querySelector("#hint");
function start(which){mode=which;menu.style.display="none";modeText.textContent=which==="solo"?"Modo: Solo":"Modo: Online";player.hp=100;player.active=true;player.x=player.z=0;zoneRadius=85;hp.textContent="Vida: 100";self.visible=true;
 if(socket){socket.disconnect();socket=null}for(const o of others.values())scene.remove(o.mesh);others.clear();bots.forEach(b=>scene.remove(b.mesh));bots.length=0;
 if(which==="solo"){spawnBots();hint.textContent="Sobrevive a los bots y permanece dentro de la zona."}
 else{socket=io();socket.on("welcome",d=>myId=d.id);socket.on("state",arr=>{count.textContent="Jugadores: "+arr.length;let seen=new Set();for(const p of arr){if(p.id===myId)continue;seen.add(p.id);let o=others.get(p.id);if(!o){o={mesh:avatar(0x547fd0)};others.set(p.id,o)}o.mesh.position.set(p.x,0,p.z);o.mesh.rotation.y=p.yaw}for(const [id,o] of others)if(!seen.has(id)){scene.remove(o.mesh);others.delete(id)}});socket.on("tagged",d=>{if(d.id===myId){player.hp=d.hp;hp.textContent="Vida: "+d.hp;if(!d.active){player.active=false;hint.textContent="Has sido eliminado."}}});hint.textContent="Modo online: explora la arena con otros jugadores."}}
document.querySelector("#solo").onclick=()=>start("solo");document.querySelector("#online").onclick=()=>start("online");
function pulse(){if(!player.active||performance.now()-lastPulse<650)return;lastPulse=performance.now();const dir=new THREE.Vector3(Math.sin(player.yaw),0,-Math.cos(player.yaw)),origin=new THREE.Vector3(player.x,1.2,player.z),orb=new THREE.Mesh(new THREE.SphereGeometry(.2,10,10),new THREE.MeshBasicMaterial({color:0x8effdf}));scene.add(orb);const begin=performance.now();function fly(){let t=Math.min(1,(performance.now()-begin)/180);orb.position.copy(origin).addScaledVector(dir,8*t);if(t<1)requestAnimationFrame(fly);else scene.remove(orb)}fly();
 let target=null,best=8;const candidates=mode==="solo"?bots.filter(b=>b.hp>0).map(b=>({id:null,obj:b,x:b.x,z:b.z})):Array.from(others,([id,o])=>({id,obj:o,x:o.mesh.position.x,z:o.mesh.position.z}));
 for(const c of candidates){let dx=c.x-player.x,dz=c.z-player.z,d=Math.hypot(dx,dz),dot=(dx*dir.x+dz*dir.z)/(d||1);if(d<best&&dot>.65){best=d;target=c}}
 if(target){if(mode==="solo"){target.obj.hp-=34;if(target.obj.hp<=0)target.obj.mesh.visible=false}else if(socket)socket.emit("pulse",{target:target.id})}}
renderer.domElement.addEventListener("click",pulse);document.querySelector("#pulse").onclick=pulse;
addEventListener("keydown",e=>{keys[e.key.toLowerCase()]=true;if(e.key===" ")pulse()});addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
renderer.domElement.addEventListener("contextmenu",e=>e.preventDefault());renderer.domElement.addEventListener("mousedown",e=>{if(e.button===2){drag=true;lastX=e.clientX}});addEventListener("mouseup",()=>drag=false);addEventListener("mousemove",e=>{if(drag)player.yaw-=(e.clientX-lastX)*.004;lastX=e.clientX});
renderer.domElement.addEventListener("touchstart",e=>{if(e.touches.length){drag=true;lastX=e.touches[0].clientX}},{passive:true});renderer.domElement.addEventListener("touchmove",e=>{if(drag&&e.touches.length){let x=e.touches[0].clientX;player.yaw-=(x-lastX)*.008;lastX=x}},{passive:true});renderer.domElement.addEventListener("touchend",()=>drag=false);
const stickEl=document.querySelector("#stick"),knob=document.querySelector("#knob");stickEl.addEventListener("pointerdown",e=>{stickEl.setPointerCapture(e.pointerId);moveStick(e)});stickEl.addEventListener("pointermove",e=>{if(e.buttons)moveStick(e)});stickEl.addEventListener("pointerup",()=>{stick={x:0,y:0};knob.style.transform="translate(0,0)"});
function moveStick(e){let r=stickEl.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,len=Math.hypot(dx,dy),k=Math.min(1,48/(len||1));stick={x:dx*k/48,y:dy*k/48};knob.style.transform=`translate(${dx*k}px,${dy*k}px)`}
const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);let dt=Math.min(clock.getDelta(),.05);if(menu.style.display==="none"&&player.active){let f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-stick.y,s=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+stick.x;player.x+=(Math.sin(player.yaw)*f+Math.cos(player.yaw)*s)*9*dt;player.z+=(-Math.cos(player.yaw)*f+Math.sin(player.yaw)*s)*9*dt;player.x=THREE.MathUtils.clamp(player.x,-88,88);player.z=THREE.MathUtils.clamp(player.z,-88,88);self.position.set(player.x,0,player.z);self.rotation.y=player.yaw;
 if(mode==="solo")for(const b of bots){if(b.hp<=0)continue;let dx=player.x-b.x,dz=player.z-b.z,d=Math.hypot(dx,dz);if(d>4){b.x+=dx/(d||1)*dt*1.2;b.z+=dz/(d||1)*dt*1.2}else if(Math.random()<dt*.12){player.hp=Math.max(0,player.hp-5);hp.textContent="Vida: "+Math.round(player.hp);if(!player.hp){player.active=false;hint.textContent="Fin de partida. Vuelve a iniciar."}}b.mesh.position.set(b.x,0,b.z);b.mesh.rotation.y=Math.atan2(dx,-dz)}
 if(mode==="online"&&socket)socket.emit("move",{x:player.x,z:player.z,yaw:player.yaw});
 zoneRadius=Math.max(14,zoneRadius-dt*.22);zone.scale.set(zoneRadius,1,zoneRadius);if(Math.hypot(player.x,player.z)>zoneRadius){player.hp=Math.max(0,player.hp-dt*4);hp.textContent="Vida: "+Math.round(player.hp);if(!player.hp){player.active=false;hint.textContent="Fuera de la zona: fin de partida."}}}
 camera.position.lerp(new THREE.Vector3(player.x+Math.sin(player.yaw)*7,5.2,player.z+Math.cos(player.yaw)*7),.12);camera.lookAt(player.x,1.2,player.z);renderer.render(scene,camera)}
animate();addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))});
