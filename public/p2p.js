// PeerJS WebRTC transport. The first player for a room becomes its host.
import { Peer } from "peerjs";

export function createP2PSocket() {
  const handlers = new Map();
  const connections = new Map();
  const players = new Map();
  const roomPickups = [];
  let peer = null, host = false, roomCode = "ISLA", localId = null, closed = false;
  let zoneRadius = 116, lastPulse = new Map(), tick = null;

  const socket = {
    id: null,
    on(event, fn) { if (!handlers.has(event)) handlers.set(event, []); handlers.get(event).push(fn); return socket; },
    emit(event, data) {
      if (host) handleHostEvent(localId, event, data);
      else if (hostConnection?.open) hostConnection.send({ event, data });
    },
    disconnect() {
      closed = true; if (tick) clearInterval(tick);
      for (const c of connections.values()) c.close();
      connections.clear(); players.clear();
      if (hostConnection) hostConnection.close();
      if (peer && !peer.destroyed) peer.destroy();
    }
  };
  let hostConnection = null;
  const fire = (event, data) => (handlers.get(event) || []).forEach(fn => fn(data));
  const send = (conn, event, data) => { if (conn?.open) conn.send({ event, data }); };
  const state = () => ({ code: roomCode, zoneRadius, players: [...players.values()], pickups: roomPickups });
  const broadcast = (event, data) => {
    fire(event, data);
    for (const c of connections.values()) send(c, event, data);
  };
  const startHostTick = () => {
    if (tick) clearInterval(tick);
    tick = setInterval(() => {
      zoneRadius = Math.max(18, zoneRadius - .025);
      for (const p of players.values()) if (p.active && Math.hypot(p.x, p.z) > zoneRadius) {
        p.hp = Math.max(0, p.hp - .75); if (!p.hp) p.active = false;
      }
      broadcast("state", state());
    }, 100);
  };
  function addPlayer(id, data, conn) {
    if (players.size >= 12) { send(conn, "roomError", "La sala está llena."); return; }
    const name = String(data?.name || "Jugador").replace(/[<>]/g, "").slice(0, 16) || "Jugador";
    const palette = [0x547fd0, 0x9d6758, 0x637b9b, 0x9b8b4f, 0x795b9d, 0x398b78, 0xb06c91, 0x8a9b45];
    let colorHash = 0; for (const ch of id) colorHash = (colorHash * 31 + ch.charCodeAt(0)) >>> 0;
    players.set(id, { id, name, color: palette[colorHash % palette.length], x: (Math.random()-.5)*80, z: (Math.random()-.5)*80, yaw: 0, hp: 100, shield: 0, active: true, score: 0, medkits: 1, energy: 5, weapon: "pulse" });
    if (conn) { connections.set(id, conn); send(conn, "welcome", { id, room: roomCode }); }
    else fire("welcome", { id, room: roomCode });
    broadcast("state", state());
  }
  function handleHostEvent(id, event, data, conn = null) {
    const p = players.get(id);
    if (event === "joinRoom") { addPlayer(id, data, conn); return; }
    if (event === "requestState") { const conn = connections.get(id); if (conn) send(conn, "state", state()); return; }
    if (!p?.active) return;
    if (event === "move" && data) {
      p.x = Math.max(-112, Math.min(112, Number(data.x) || 0));
      p.z = Math.max(-112, Math.min(112, Number(data.z) || 0));
      p.yaw = Number(data.yaw) || 0;
    } else if (event === "selectWeapon") {\n      const weapon = data?.weapon;\n      if (!["pulse", "burst", "wave"].includes(weapon)) return;\n      p.weapon = weapon;\n      broadcast("state", state());\n    } else if (event === "collect") {
      const item = roomPickups.find(v => v.id === data?.id);
      if (!item || Math.hypot(item.x-p.x, item.z-p.z) > 4) return;
      if (item.type === "medkit") p.medkits = Math.min(5, p.medkits+1);
      else if(item.type === "chest"){p.weapon=["pulse","burst","wave"][Math.floor(Math.random()*3)];p.energy=Math.min(5,p.energy+2)}
      else p.shield = Math.min(100, p.shield+35);
      roomPickups.splice(roomPickups.indexOf(item), 1);
      broadcast("pickupRemoved", item.id); broadcast("state", state());
    } else if (event === "useMedkit") {
      if (p.medkits < 1 || p.hp >= 100) return;
      p.medkits--; p.hp = Math.min(100, p.hp+40); broadcast("state", state());
    } else if (event === "pulse") {
      const t = players.get(String(data?.target)), now = Date.now(), prev = lastPulse.get(id) || 0;
      const stats={pulse:{damage:34,range:10,cooldown:650,cost:1},burst:{damage:16,range:14,cooldown:950,cost:2},wave:{damage:48,range:7,cooldown:1250,cost:2}};
      const weapon=stats[data?.weapon] ? data.weapon : "pulse", w=stats[weapon];
      if (!t?.active || t.id === id || p.energy < w.cost || now-prev < w.cooldown) return;
      const dx=t.x-p.x, dz=t.z-p.z, dist=Math.hypot(dx,dz), dot=(-dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw))/(dist||1);
      if (dist > w.range || dot < .55) return;
      lastPulse.set(id, now); p.energy-=w.cost;p.weapon=weapon;
      broadcast("pulseVisual", { id, x: p.x, z: p.z, yaw: p.yaw, weapon });
      let damage=w.damage; if(t.shield>0){const used=Math.min(t.shield,damage);t.shield-=used;damage-=used}
      t.hp=Math.max(0,t.hp-damage); if(t.hp===0){t.active=false;p.score++}
      broadcast("tagged",{id:t.id,hp:t.hp,shield:t.shield,active:t.active,by:id}); broadcast("state",state());
    }
  }
  function attachGuest(conn) {
    if (conn.__br3dAttached) return;
    conn.__br3dAttached = true;
    conn.on("data", packet => {
      if (!packet || typeof packet.event !== "string") return;
      handleHostEvent(conn.peer, packet.event, packet.data, conn);
    });
    const removeGuest = () => {
      connections.delete(conn.peer);
      if (players.delete(conn.peer)) broadcast("state", state());
    };
    conn.on("close", removeGuest);
    conn.on("error", removeGuest);
  }
  const opts = { debug: 0, config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] } };
  const beginAsGuest = () => {
    if (closed) return;
    peer = new Peer(undefined, opts);
    peer.on("open", () => {
      hostConnection = peer.connect("br3d-" + roomCode, { reliable: true });
      hostConnection.on("data", packet => { if (packet?.event) fire(packet.event, packet.data); });
      hostConnection.on("open", () => {
        socket.id = peer.id; localId = peer.id;
        hostConnection.send({ event: "joinRoom", data: { room: roomCode, name: document.querySelector("#name")?.value || "Jugador" } });
      });
      hostConnection.on("error", () => fire("roomError", "No se pudo conectar con el anfitrión. Comprueba el código e inténtalo de nuevo."));
      hostConnection.on("close", () => fire("roomError", "El anfitrión se ha desconectado; la partida ha terminado."));
    });
    peer.on("error", () => fire("roomError", "No se pudo establecer la conexión P2P. Puede que la red no permita WebRTC."));
  };
  socket.on("unused", () => {});
  // The game calls emit(joinRoom) after registering its event handlers.
  const originalEmit = socket.emit;
  socket.emit = (event, data) => {
    if (event !== "joinRoom") return originalEmit(event, data);
    roomCode = String(data?.room || "ISLA").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) || "ISLA";
    peer = new Peer("br3d-" + roomCode, opts);
    peer.on("open", id => {
      host = true; localId = id; socket.id = id;
      roomPickups.push(...Array.from({length:22},(_,i)=>({id:"p"+i,type:i<4?"chest":i%2?"shield":"medkit",x:i<4?[-18,18,-18,18][i]:(Math.random()-.5)*150,z:i<4?[-18,-18,18,18][i]:(Math.random()-.5)*150})));
      addPlayer(id, data, null); startHostTick();
    });
    peer.on("connection", conn => { attachGuest(conn); });
    peer.on("error", err => {
      if (err?.type === "unavailable-id") beginAsGuest();
      else fire("roomError", "Error de conexión P2P: " + (err?.type || "red"));
    });
  };
  return socket;
}
