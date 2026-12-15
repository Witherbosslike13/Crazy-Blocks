const http = require("node:http");
const { randomBytes } = require("node:crypto");
const { WebSocket, WebSocketServer } = require("ws");

const port = Number(process.env.PORT || 8787);
const maxMessageBytes = 150_000;
const maxPlayersPerRoom = 32;
const roomLifetimeMs = 10 * 60 * 1000;
const allowedOrigins = new Set((process.env.ALLOWED_ORIGINS || "https://witherbosslike13.github.io,http://localhost:8080,http://127.0.0.1:8080")
  .split(",").map(origin => origin.trim()).filter(Boolean));
const rooms = new Map();
const codeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function send(socket, packet) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(packet));
}

function broadcast(room, packet, except) {
  for (const player of room.players.values()) {
    if (player !== except) send(player, packet);
  }
}

function makeRoomCode() {
  let code;
  do {
    code = Array.from(randomBytes(8), value => codeAlphabet[value & 31]).join("");
  } while (rooms.has(code));
  return code;
}

function removePlayer(room, socket) {
  if (!room.players.delete(socket.playerId)) return;
  if (socket.role === "host") {
    clearTimeout(room.expiryTimer);
    rooms.delete(room.code);
    broadcast(room, { _relay: "player-left", id: socket.playerId });
    for (const player of room.players.values()) player.close(1000, "Host disconnected");
    return;
  }
  broadcast(room, { _relay: "player-left", id: socket.playerId });
  broadcast(room, { _relay: "room-count", count: room.players.size });
}

function attachPlayer(room, socket, role) {
  socket.room = room;
  socket.role = role;
  socket.playerId = randomBytes(6).toString("hex");
  room.players.set(socket.playerId, socket);
  socket.on("message", (data, isBinary) => {
    if (isBinary || data.length > maxMessageBytes) {
      socket.close(1009, "Invalid game message");
      return;
    }
    let packet;
    try { packet = JSON.parse(data.toString("utf8")); } catch {
      socket.close(1007, "Invalid JSON game message");
      return;
    }
    if (!packet || typeof packet !== "object" || Array.isArray(packet)) {
      socket.close(1007, "Invalid game packet");
      return;
    }
    if (packet.type === "ping") {
      send(socket, { _relay: "pong", time: Date.now() });
      return;
    }
    const routed = { _relay: "message", playerId: socket.playerId, packet };
    for (const player of room.players.values()) {
      if (player === socket || player.readyState !== WebSocket.OPEN) continue;
      if (typeof packet.target === "string" && player.playerId !== packet.target) continue;
      if (player.bufferedAmount > 1_000_000) {
        player.close(1013, "Client is not keeping up");
        continue;
      }
      send(player, routed);
    }
  });
  socket.on("close", () => removePlayer(room, socket));
  socket.on("error", () => removePlayer(room, socket));
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  if (url.pathname !== "/healthz") {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }
  response.writeHead(200, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify({ ok: true, rooms: rooms.size }));
});

const webSocketServer = new WebSocketServer({ noServer: true, maxPayload: maxMessageBytes });
server.on("upgrade", (request, socket, head) => {
  let url;
  try { url = new URL(request.url, `http://${request.headers.host}`); } catch {
    socket.destroy();
    return;
  }
  if (url.pathname !== "/relay") {
    socket.destroy();
    return;
  }
  const origin = request.headers.origin;
  if (!origin || !allowedOrigins.has(origin)) {
    socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
    socket.destroy();
    return;
  }
  webSocketServer.handleUpgrade(request, socket, head, webSocket => {
    webSocketServer.emit("connection", webSocket, request);
  });
});

webSocketServer.on("connection", (socket, request) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const role = url.searchParams.get("role");
  if (role === "host") {
    const code = makeRoomCode();
    const room = { code, players: new Map(), expiryTimer: null };
    rooms.set(code, room);
    attachPlayer(room, socket, role);
    room.expiryTimer = setTimeout(() => {
      if (room.players.size > 1 || rooms.get(code) !== room) return;
      rooms.delete(code);
      send(socket, { _relay: "error", message: "El código de sala ha caducado" });
      socket.close(1000, "Invite expired");
    }, roomLifetimeMs);
    send(socket, { _relay: "room", code, id: socket.playerId, count: room.players.size });
    return;
  }

  if (role === "join") {
    const code = (url.searchParams.get("code") || "").toUpperCase();
    const room = rooms.get(code);
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code) || !room || room.players.size === 0) {
      send(socket, { _relay: "error", message: "No existe esa sala; pide un código nuevo" });
      socket.close(1008, "Invalid room");
      return;
    }
    if (room.players.size >= maxPlayersPerRoom) {
      send(socket, { _relay: "error", message: "La sala está completa (máximo 32 jugadores)" });
      socket.close(1008, "Room full");
      return;
    }
    const existingPlayerIds = Array.from(room.players.keys());
    clearTimeout(room.expiryTimer);
    attachPlayer(room, socket, role);
    send(socket, { _relay: "open", id: socket.playerId, players: existingPlayerIds, count: room.players.size });
    broadcast(room, { _relay: "player-joined", id: socket.playerId, count: room.players.size }, socket);
    broadcast(room, { _relay: "room-count", count: room.players.size });
    return;
  }

  send(socket, { _relay: "error", message: "Rol de sala no válido" });
  socket.close(1008, "Invalid role");
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Crazy Blocks test relay listening on port ${port}`);
  console.log(`Allowed browser origins: ${[...allowedOrigins].join(", ")}`);
});
