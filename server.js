import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { Server } from "socket.io";

const root=path.dirname(fileURLToPath(import.meta.url));
const app=express(),server=http.createServer(app),io=new Server(server,{cors:{origin:true}});
app.use(express.static(path.join(root,"public")));
app.use("/node_modules",express.static(path.join(root,"node_modules")));
app.get("/health",(_,res)=>res.json({ok:true}));
const rooms=new Map(),WORLD=112,MAX_PLAYERS=12,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const makeRoom=code=>({code,players:new Map(),zoneRadius:116,pickups:Array.from({length:16},(_,i)=>({id:"p"+i,type:i%2?"shield":"medkit",x:(Math.random()-.5)*150,z:(Math.random()-.5)*150}))});
function roomState(r){return {code:r.code,zoneRadius:r.zoneRadius,players:[...r.players.values()],pickups:r.pickups};}
io.on("connection",socket=>{
 let current=null,lastPulse=0;
 socket.on("joinRoom",data=>{
  const code=String(data?.room||"ISLA").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,8)||"ISLA";
  let r=rooms.get(code);if(!r){r=makeRoom(code);rooms.set(code,r)}
  if(r.players.size>=MAX_PLAYERS){socket.emit("roomError","La sala está llena.");return}
  if(current){current.players.delete(socket.id);io.to(current.code).emit("state",roomState(current));socket.leave(current.code)}
  current=r;socket.join(code);
  const name=String(data?.name||"Jugador").replace(/[<>]/g,"").slice(0,16)||"Jugador";
  const p={id:socket.id,name,x:(Math.random()-.5)*80,z:(Math.random()-.5)*80,yaw:0,hp:100,shield:0,active:true,score:0,medkits:1,energy:5};
  r.players.set(socket.id,p);socket.emit("welcome",{id:socket.id,room:code});io.to(code).emit("state",roomState(r));
 });
 socket.on("move",d=>{const p=current?.players.get(socket.id);if(!p?.active||!d)return;p.x=clamp(Number(d.x)||0,-WORLD,WORLD);p.z=clamp(Number(d.z)||0,-WORLD,WORLD);p.yaw=Number(d.yaw)||0;});
 socket.on("collect",d=>{const p=current?.players.get(socket.id);if(!p?.active)return;const item=current.pickups.find(v=>v.id===d?.id);if(!item||Math.hypot(item.x-p.x,item.z-p.z)>4)return;if(item.type==="medkit")p.medkits=Math.min(5,p.medkits+1);else p.shield=Math.min(100,p.shield+35);current.pickups=current.pickups.filter(v=>v.id!==item.id);io.to(current.code).emit("pickupRemoved",item.id);io.to(current.code).emit("state",roomState(current));});
 socket.on("useMedkit",()=>{const p=current?.players.get(socket.id);if(!p?.active||p.medkits<1||p.hp>=100)return;p.medkits--;p.hp=Math.min(100,p.hp+40);io.to(current.code).emit("state",roomState(current));});
 socket.on("pulse",d=>{const p=current?.players.get(socket.id),t=current?.players.get(String(d?.target));if(!p?.active||!t?.active||p.id===t.id||p.energy<1||Date.now()-lastPulse<650)return;lastPulse=Date.now();const dx=t.x-p.x,dz=t.z-p.z,dist=Math.hypot(dx,dz),dot=(dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw))/(dist||1);if(dist>10||dot<.55)return;p.energy--;let damage=25;if(t.shield>0){const used=Math.min(t.shield,damage);t.shield-=used;damage-=used}t.hp=Math.max(0,t.hp-damage);if(t.hp===0){t.active=false;p.score++}io.to(current.code).emit("tagged",{id:t.id,hp:t.hp,shield:t.shield,active:t.active,by:p.id});io.to(current.code).emit("state",roomState(current));});
 socket.on("disconnect",()=>{if(current){current.players.delete(socket.id);io.to(current.code).emit("state",roomState(current));if(current.players.size===0)rooms.delete(current.code)}});
});
setInterval(()=>{for(const r of rooms.values()){r.zoneRadius=Math.max(18,r.zoneRadius-.025);for(const p of r.players.values()){if(p.active&&Math.hypot(p.x,p.z)>r.zoneRadius){p.hp=Math.max(0,p.hp-.75);if(p.hp===0)p.active=false;}}io.to(r.code).emit("state",roomState(r));}},150);
server.listen(process.env.PORT||3000,"0.0.0.0",()=>console.log("Battle Royale 3D listo"));
