<<<<<<< HEAD
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { randomBytes } = require("node:crypto");
const { WebSocket, WebSocketServer } = require("ws");

const port = Number(process.env.PORT || 8787);
const projectRoot = path.resolve(__dirname, "..");
const assetRoots = [
  path.join(projectRoot, "src", "main", "resources"),
  path.join(projectRoot, "target", "classes", "webapp")
];
const rooms = new Map();
const codeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const maxMessageBytes = 150_000;
const maxPlayersPerRoom = 32;
const hostAddress = process.env.HOST || "0.0.0.0";

function contentType(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  return ({
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml"
  })[extension] || "application/octet-stream";
}

function findAsset(requestPath) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(requestPath);
  } catch {
    return null;
  }
  const relativePath = (decodedPath === "/" ? "/index.html" : decodedPath)
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");
  if (relativePath.split("/").some(part => part === "..")) return null;

  for (const root of assetRoots) {
    const filePath = path.resolve(root, relativePath);
    if (!filePath.startsWith(root + path.sep)) continue;
    try {
      if (fs.statSync(filePath).isFile()) return filePath;
    } catch (error) {
      if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
    }
  }
  return null;
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  if (url.pathname === "/healthz") {
    response.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    response.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }

  const filePath = findAsset(url.pathname);
  if (!filePath) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }
  response.writeHead(200, {
    "Content-Type": contentType(filePath),
    "Cache-Control": "no-store"
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  fs.createReadStream(filePath).pipe(response);
});

const webSocketServer = new WebSocketServer({
  noServer: true,
  maxPayload: maxMessageBytes
});

server.on("upgrade", (request, socket, head) => {
  let url;
  try {
    url = new URL(request.url, `http://${request.headers.host}`);
  } catch {
    socket.destroy();
    return;
  }
  if (url.pathname !== "/relay") {
    socket.destroy();
    return;
  }
  const origin = request.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== request.headers.host) {
        socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
        socket.destroy();
        return;
      }
    } catch {
      socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
  }
  webSocketServer.handleUpgrade(request, socket, head, webSocket => {
    webSocketServer.emit("connection", webSocket, request);
  });
});

function sendControl(webSocket, message) {
  if (webSocket && webSocket.readyState === WebSocket.OPEN) {
    webSocket.send(JSON.stringify(message));
  }
}

function newRoomCode() {
  let code;
  do {
    code = Array.from(randomBytes(8), value => codeAlphabet[value & 31]).join("");
  } while (rooms.has(code));
  return code;
}

function broadcastControl(room, message, except) {
  for (const player of room.players.values()) {
    if (player !== except) sendControl(player, message);
  }
}

function attachRoomSocket(room, webSocket, role) {
  webSocket.room = room;
  webSocket.role = role;
  webSocket.playerId = randomBytes(6).toString("hex");
  room.players.set(webSocket.playerId, webSocket);
  webSocket.on("message", (data, isBinary) => {
    if (isBinary || data.length > maxMessageBytes) {
      webSocket.close(1009, "Invalid game message");
      return;
    }
    let packet;
    try {
      packet = JSON.parse(data.toString("utf8"));
    } catch {
      webSocket.close(1007, "Invalid JSON game message");
      return;
    }
    if (!packet || typeof packet !== "object" || Array.isArray(packet)) {
      webSocket.close(1007, "Invalid game packet");
      return;
    }
    const routed = JSON.stringify({
      _relay: "message",
      playerId: webSocket.playerId,
      packet
    });
    const targetPlayerId = typeof packet.target === "string" ? packet.target : null;
    for (const player of room.players.values()) {
      if (player === webSocket || player.readyState !== WebSocket.OPEN) continue;
      if (targetPlayerId && player.playerId !== targetPlayerId) continue;
      if (player.bufferedAmount > 1_000_000) {
        player.close(1013, "Client is not keeping up");
        continue;
      }
      player.send(routed, { binary: false });
    }
  });
  webSocket.on("close", () => {
    if (role === "host") {
      clearTimeout(room.expiryTimer);
      rooms.delete(room.code);
      room.players.delete(webSocket.playerId);
      for (const player of room.players.values()) {
        sendControl(player, { _relay: "player-left", id: webSocket.playerId });
        player.close(1000, "Host disconnected");
      }
      return;
    }
    if (!room.players.delete(webSocket.playerId)) return;
    broadcastControl(room, { _relay: "player-left", id: webSocket.playerId });
    broadcastControl(room, { _relay: "room-count", count: room.players.size });
  });
}

webSocketServer.on("connection", (webSocket, request) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const role = url.searchParams.get("role");
  if (role === "host") {
    const code = newRoomCode();
    const room = { code, host: webSocket, players: new Map(), expiryTimer: null };
    rooms.set(code, room);
    room.expiryTimer = setTimeout(() => {
      if (room.players.size > 1 || rooms.get(code) !== room) return;
      rooms.delete(code);
      sendControl(room.host, { _relay: "error", message: "El código LAN ha caducado" });
      room.host.close(1000, "Invite expired");
    }, 10 * 60 * 1000);
    attachRoomSocket(room, webSocket, "host");
    sendControl(webSocket, {
      _relay: "room",
      code,
      id: webSocket.playerId,
      count: room.players.size
    });
    return;
  }

  if (role === "join") {
    const code = (url.searchParams.get("code") || "").toUpperCase();
    const room = rooms.get(code);
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code) ||
        !room || room.host.readyState !== WebSocket.OPEN) {
      sendControl(webSocket, { _relay: "error", message: "No existe esa sala LAN; pide un código nuevo" });
      webSocket.close(1008, "Invalid room");
      return;
    }
    if (room.players.size >= maxPlayersPerRoom) {
      sendControl(webSocket, { _relay: "error", message: "La sala LAN está completa (máximo 32 jugadores)" });
      webSocket.close(1008, "Room full");
      return;
    }
    const existingPlayerIds = Array.from(room.players.keys());
    clearTimeout(room.expiryTimer);
    attachRoomSocket(room, webSocket, "guest");
    sendControl(webSocket, {
      _relay: "open",
      id: webSocket.playerId,
      players: existingPlayerIds,
      count: room.players.size
    });
    broadcastControl(room, {
      _relay: "player-joined",
      id: webSocket.playerId,
      count: room.players.size
    }, webSocket);
    broadcastControl(room, { _relay: "room-count", count: room.players.size });
    return;
  }

  sendControl(webSocket, { _relay: "error", message: "Rol LAN no válido" });
  webSocket.close(1008, "Invalid role");
});

server.listen(port, hostAddress, () => {
  console.log(`Servidor LAN listo en http://localhost:${port}/?lan=1`);
  const addresses = Object.entries(os.networkInterfaces())
    .flatMap(([name, entries]) => entries
      .filter(address => address && address.family === "IPv4" && !address.internal)
      .map(address => ({ name, address: address.address })));
  if (addresses.length) {
    console.log("Direcciones para los demás equipos:");
    addresses.forEach(({ name, address }) => {
      console.log(`  ${name}: http://${address}:${port}/?lan=1`);
    });
  } else {
    console.log("No se detectó una dirección IPv4 de red local.");
  }
  console.log("Para detenerlo, pulsa Ctrl+C.");
});
=======
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { randomBytes } = require("node:crypto");
const { WebSocket, WebSocketServer } = require("ws");

const port = Number(process.env.PORT || 8787);
const projectRoot = path.resolve(__dirname, "..");
const assetRoots = [
  path.join(projectRoot, "src", "main", "resources"),
  path.join(projectRoot, "target", "classes", "webapp")
];
const rooms = new Map();
const codeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const maxMessageBytes = 150_000;
const maxPlayersPerRoom = 16;
const hostAddress = process.env.HOST || "0.0.0.0";

function contentType(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  return ({
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml"
  })[extension] || "application/octet-stream";
}

function findAsset(requestPath) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(requestPath);
  } catch {
    return null;
  }
  const relativePath = (decodedPath === "/" ? "/index.html" : decodedPath)
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");
  if (relativePath.split("/").some(part => part === "..")) return null;

  for (const root of assetRoots) {
    const filePath = path.resolve(root, relativePath);
    if (!filePath.startsWith(root + path.sep)) continue;
    try {
      if (fs.statSync(filePath).isFile()) return filePath;
    } catch (error) {
      if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
    }
  }
  return null;
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  if (url.pathname === "/healthz") {
    response.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    response.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }

  const filePath = findAsset(url.pathname);
  if (!filePath) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }
  response.writeHead(200, {
    "Content-Type": contentType(filePath),
    "Cache-Control": "no-store"
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  fs.createReadStream(filePath).pipe(response);
});

const webSocketServer = new WebSocketServer({
  noServer: true,
  maxPayload: maxMessageBytes
});

server.on("upgrade", (request, socket, head) => {
  let url;
  try {
    url = new URL(request.url, `http://${request.headers.host}`);
  } catch {
    socket.destroy();
    return;
  }
  if (url.pathname !== "/relay") {
    socket.destroy();
    return;
  }
  const origin = request.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== request.headers.host) {
        socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
        socket.destroy();
        return;
      }
    } catch {
      socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      socket.destroy();
      return;
    }
  }
  webSocketServer.handleUpgrade(request, socket, head, webSocket => {
    webSocketServer.emit("connection", webSocket, request);
  });
});

function sendControl(webSocket, message) {
  if (webSocket && webSocket.readyState === WebSocket.OPEN) {
    webSocket.send(JSON.stringify(message));
  }
}

function newRoomCode() {
  let code;
  do {
    code = Array.from(randomBytes(8), value => codeAlphabet[value & 31]).join("");
  } while (rooms.has(code));
  return code;
}

function broadcastControl(room, message, except) {
  for (const player of room.players.values()) {
    if (player !== except) sendControl(player, message);
  }
}

function attachRoomSocket(room, webSocket, role) {
  webSocket.room = room;
  webSocket.role = role;
  webSocket.playerId = randomBytes(6).toString("hex");
  room.players.set(webSocket.playerId, webSocket);
  webSocket.on("message", (data, isBinary) => {
    if (isBinary || data.length > maxMessageBytes) {
      webSocket.close(1009, "Invalid game message");
      return;
    }
    let packet;
    try {
      packet = JSON.parse(data.toString("utf8"));
    } catch {
      webSocket.close(1007, "Invalid JSON game message");
      return;
    }
    if (!packet || typeof packet !== "object" || Array.isArray(packet)) {
      webSocket.close(1007, "Invalid game packet");
      return;
    }
    const routed = JSON.stringify({
      _relay: "message",
      playerId: webSocket.playerId,
      packet
    });
    for (const player of room.players.values()) {
      if (player === webSocket || player.readyState !== WebSocket.OPEN) continue;
      if (player.bufferedAmount > 1_000_000) {
        player.close(1013, "Client is not keeping up");
        continue;
      }
      player.send(routed, { binary: false });
    }
  });
  webSocket.on("close", () => {
    if (role === "host") {
      clearTimeout(room.expiryTimer);
      rooms.delete(room.code);
      room.players.delete(webSocket.playerId);
      for (const player of room.players.values()) {
        sendControl(player, { _relay: "player-left", id: webSocket.playerId });
        player.close(1000, "Host disconnected");
      }
      return;
    }
    if (!room.players.delete(webSocket.playerId)) return;
    broadcastControl(room, { _relay: "player-left", id: webSocket.playerId });
    broadcastControl(room, { _relay: "room-count", count: room.players.size });
  });
}

webSocketServer.on("connection", (webSocket, request) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const role = url.searchParams.get("role");
  if (role === "host") {
    const code = newRoomCode();
    const room = { code, host: webSocket, players: new Map(), expiryTimer: null };
    rooms.set(code, room);
    room.expiryTimer = setTimeout(() => {
      if (room.players.size > 1 || rooms.get(code) !== room) return;
      rooms.delete(code);
      sendControl(room.host, { _relay: "error", message: "El código LAN ha caducado" });
      room.host.close(1000, "Invite expired");
    }, 10 * 60 * 1000);
    attachRoomSocket(room, webSocket, "host");
    sendControl(webSocket, {
      _relay: "room",
      code,
      id: webSocket.playerId,
      count: room.players.size
    });
    return;
  }

  if (role === "join") {
    const code = (url.searchParams.get("code") || "").toUpperCase();
    const room = rooms.get(code);
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code) ||
        !room || room.host.readyState !== WebSocket.OPEN) {
      sendControl(webSocket, { _relay: "error", message: "No existe esa sala LAN; pide un código nuevo" });
      webSocket.close(1008, "Invalid room");
      return;
    }
    if (room.players.size >= maxPlayersPerRoom) {
      sendControl(webSocket, { _relay: "error", message: "La sala LAN está completa (máximo 16 jugadores)" });
      webSocket.close(1008, "Room full");
      return;
    }
    const existingPlayerIds = Array.from(room.players.keys());
    clearTimeout(room.expiryTimer);
    attachRoomSocket(room, webSocket, "guest");
    sendControl(webSocket, {
      _relay: "open",
      id: webSocket.playerId,
      players: existingPlayerIds,
      count: room.players.size
    });
    broadcastControl(room, {
      _relay: "player-joined",
      id: webSocket.playerId,
      count: room.players.size
    }, webSocket);
    broadcastControl(room, { _relay: "room-count", count: room.players.size });
    return;
  }

  sendControl(webSocket, { _relay: "error", message: "Rol LAN no válido" });
  webSocket.close(1008, "Invalid role");
});

server.listen(port, hostAddress, () => {
  console.log(`Servidor LAN listo en http://localhost:${port}/?lan=1`);
  const addresses = Object.entries(os.networkInterfaces())
    .flatMap(([name, entries]) => entries
      .filter(address => address && address.family === "IPv4" && !address.internal)
      .map(address => ({ name, address: address.address })));
  if (addresses.length) {
    console.log("Direcciones para los demás equipos:");
    addresses.forEach(({ name, address }) => {
      console.log(`  ${name}: http://${address}:${port}/?lan=1`);
    });
  } else {
    console.log("No se detectó una dirección IPv4 de red local.");
  }
  console.log("Para detenerlo, pulsa Ctrl+C.");
});
>>>>>>> e4cc6d74b51273e929ed5a239b44a0d7edd3633b
