import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { Server } from "socket.io";
const root=path.dirname(fileURLToPath(import.meta.url));
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static(path.join(root,"public")));
app.get("/health",(_,res)=>res.json({ok:true}));
const players=new Map(),limit=45,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
io.on("connection",s=>{
 players.set(s.id,{id:s.id,x:(Math.random()-.5)*20,z:(Math.random()-.5)*20,yaw:0,hp:100,active:true});
 s.emit("welcome",{id:s.id});
 s.on("move",d=>{const p=players.get(s.id);if(!p||!p.active||!d)return;p.x=clamp(Number(d.x)||0,-limit,limit);p.z=clamp(Number(d.z)||0,-limit,limit);p.yaw=Number(d.yaw)||0;});
 s.on("pulse",d=>{const p=players.get(s.id),t=players.get(String(d?.target));if(!p?.active||!t?.active||p.id===t.id)return;if(Math.hypot(t.x-p.x,t.z-p.z)<7){t.hp=Math.max(0,t.hp-25);if(!t.hp)t.active=false;io.emit("tagged",{id:t.id,hp:t.hp,active:t.active});}});
 s.on("disconnect",()=>players.delete(s.id));
});
setInterval(()=>io.emit("state",[...players.values()]),50);
server.listen(process.env.PORT||3000,"0.0.0.0",()=>console.log("Battle Royale 3D listo"));
