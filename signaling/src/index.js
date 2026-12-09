<<<<<<< HEAD
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const maxDescriptionLength = 16_000;
const maxGameMessageLength = 150_000;
const maxPlayersPerGameRoom = 32;
const expiresInMs = 10 * 60 * 1000;

async function readLimitedText(request, limit) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  chunks.forEach(chunk => {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  });
  return new TextDecoder().decode(bytes);
}

function jsonResponse(body, status = 200) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400"
  });
  if (status === 204) return new Response(null, { status, headers });
  return new Response(JSON.stringify(body), { status, headers });
}

async function readDescription(request, expectedType) {
  const contentLength = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(contentLength) && contentLength > maxDescriptionLength + 128) return null;
  const text = await readLimitedText(request, maxDescriptionLength + 128);
  if (text === null) return null;
  try {
    const body = JSON.parse(text);
    if (!body || !body.description || body.description.type !== expectedType ||
        typeof body.description.sdp !== "string" ||
        body.description.sdp.length > maxDescriptionLength) return null;
    return body.description;
  } catch {
    return null;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return jsonResponse({}, 204);

    if (request.method === "POST" && url.pathname === "/rooms") {
      const offer = await readDescription(request, "offer");
      if (!offer) return jsonResponse({ error: "Invalid offer" }, 400);

      for (let attempt = 0; attempt < 5; attempt++) {
        const random = new Uint8Array(8);
        crypto.getRandomValues(random);
        const code = Array.from(random, value => alphabet[value & 31]).join("");
        const roomId = env.ROOMS.idFromName(code);
        const response = await env.ROOMS.get(roomId).fetch("https://room/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(offer)
        });
        if (response.status === 201) return jsonResponse({ code });
      }
      return jsonResponse({ error: "Could not allocate an invite code" }, 503);
    }

    if (request.method === "POST" && url.pathname === "/game-rooms") {
      for (let attempt = 0; attempt < 5; attempt++) {
        const random = new Uint8Array(8);
        crypto.getRandomValues(random);
        const code = Array.from(random, value => alphabet[value & 31]).join("");
        const roomId = env.ROOMS.idFromName(`game-${code}`);
        const response = await env.ROOMS.get(roomId).fetch("https://room/game-claim", {
          method: "POST"
        });
        if (response.status === 201) return jsonResponse({ code });
      }
      return jsonResponse({ error: "Could not allocate a game room" }, 503);
    }

    const gameRelayMatch = url.pathname.match(/^\/game-rooms\/([A-HJ-NP-Z2-9]{8})\/relay$/);
    if (gameRelayMatch) {
      if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return jsonResponse({ error: "WebSocket upgrade required" }, 426);
      }
      const roomId = env.ROOMS.idFromName(`game-${gameRelayMatch[1]}`);
      return env.ROOMS.get(roomId).fetch(request);
    }

    const match = url.pathname.match(/^\/rooms\/([A-HJ-NP-Z2-9]{8})\/(offer|answer)$/);
    if (!match) return jsonResponse({ error: "Not found" }, 404);
    const [, code, resource] = match;
    const roomId = env.ROOMS.idFromName(code);
    const room = env.ROOMS.get(roomId);

    if (request.method === "GET") {
      const response = await room.fetch(`https://room/${resource}`);
      return new Response(response.body, {
        status: response.status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    if (request.method === "POST" && resource === "answer") {
      const answer = await readDescription(request, "answer");
      if (!answer) return jsonResponse({ error: "Invalid answer" }, 400);
      const response = await room.fetch("https://room/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(answer)
      });
      return new Response(response.body, {
        status: response.status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    return jsonResponse({ error: "Not found" }, 404);
  }
};

export class InviteRoom {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/game-claim") {
      if (await this.getActiveGameRoom()) {
        return jsonResponse({ error: "Game room already claimed" }, 409);
      }
      await this.state.storage.put("gameRoom", true);
      await this.state.storage.put("gameExpiresAt", Date.now() + expiresInMs);
      await this.state.storage.setAlarm(Date.now() + expiresInMs);
      return jsonResponse({ ok: true }, 201);
    }

    if (/^\/game-rooms\/[A-HJ-NP-Z2-9]{8}\/relay$/.test(url.pathname)) {
      return this.joinGameRoom(request, url);
    }

    if (request.method === "POST" && url.pathname === "/claim") {
      if (await this.getActiveOffer()) {
        return jsonResponse({ error: "Code already claimed" }, 409);
      }
      const offer = await request.json();
      await this.state.storage.put("offer", offer);
      await this.state.storage.put("expiresAt", Date.now() + expiresInMs);
      await this.state.storage.setAlarm(Date.now() + expiresInMs);
      return jsonResponse({ ok: true }, 201);
    }

    const offer = await this.getActiveOffer();
    if (!offer) return jsonResponse({ error: "Invite expired or invalid" }, 410);
    if (request.method === "GET" && url.pathname === "/offer") return jsonResponse({ offer });
    if (request.method === "GET" && url.pathname === "/answer") {
      const answer = await this.state.storage.get("answer");
      return answer ? jsonResponse({ answer }) : jsonResponse({ waiting: true }, 404);
    }
    if (request.method === "POST" && url.pathname === "/answer") {
      if (await this.state.storage.get("answer")) {
        return jsonResponse({ error: "Answer already submitted" }, 409);
      }
      await this.state.storage.put("answer", await request.json());
      return jsonResponse({ ok: true }, 201);
    }
    return jsonResponse({ error: "Not found" }, 404);
  }

  async getActiveOffer() {
    const [offer, expiresAt] = await Promise.all([
      this.state.storage.get("offer"),
      this.state.storage.get("expiresAt")
    ]);
    if (!offer || !expiresAt || Date.now() >= expiresAt) {
      await this.state.storage.deleteAll();
      return null;
    }
    return offer;
  }

  async alarm() {
    for (const webSocket of this.state.getWebSockets("players")) {
      webSocket.close(1000, "Room expired");
    }
    await this.state.storage.deleteAll();
  }

  async getActiveGameRoom() {
    const [active, expiresAt] = await Promise.all([
      this.state.storage.get("gameRoom"),
      this.state.storage.get("gameExpiresAt")
    ]);
    if (!active || !expiresAt || Date.now() >= expiresAt) {
      await this.state.storage.deleteAll();
      return false;
    }
    return true;
  }

  async refreshGameRoomLifetime() {
    const now = Date.now();
    if (this.lastGameRoomRefreshAt && now - this.lastGameRoomRefreshAt < 60_000) return true;
    if (!(await this.getActiveGameRoom())) {
      for (const socket of this.state.getWebSockets("players")) {
        socket.close(1000, "Room expired");
      }
      return false;
    }
    const expiresAt = now + expiresInMs;
    await this.state.storage.put("gameExpiresAt", expiresAt);
    await this.state.storage.setAlarm(expiresAt);
    this.lastGameRoomRefreshAt = now;
    return true;
  }

  async joinGameRoom(request, url) {
    if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return jsonResponse({ error: "WebSocket upgrade required" }, 426);
    }
    if (!(await this.getActiveGameRoom())) {
      return jsonResponse({ error: "Game room expired or invalid" }, 410);
    }
    const role = url.searchParams.get("role");
    if (role !== "host" && role !== "join") return jsonResponse({ error: "Invalid room role" }, 400);
    const webSockets = this.state.getWebSockets("players");
    const existing = webSockets.map(webSocket => webSocket.deserializeAttachment());
    if (role === "host" && existing.some(player => player && player.role === "host")) {
      return jsonResponse({ error: "Room host already connected" }, 409);
    }
    if (role === "join" && !existing.some(player => player && player.role === "host")) {
      return jsonResponse({ error: "Room host is not connected" }, 409);
    }
    if (webSockets.length >= maxPlayersPerGameRoom) {
      return jsonResponse({ error: "Room full (maximum 32 players)" }, 409);
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    const playerId = Array.from(crypto.getRandomValues(new Uint8Array(6)),
      value => value.toString(16).padStart(2, "0")).join("");
    const currentPlayers = existing.filter(Boolean).map(player => player.id);
    const playerCount = existing.length + 1;
    this.state.acceptWebSocket(server, ["players"]);
    server.serializeAttachment({ id: playerId, role });

    if (role === "host") {
      server.send(JSON.stringify({ _relay: "room", id: playerId, code: url.pathname.split("/")[2], count: 1 }));
    } else {
      server.send(JSON.stringify({
        _relay: "open",
        id: playerId,
        players: currentPlayers,
        count: playerCount
      }));
      this.broadcastControl({
        _relay: "player-joined",
        id: playerId,
        count: playerCount
      }, server);
      this.broadcastControl({ _relay: "room-count", count: playerCount });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  broadcastControl(message, except) {
    const payload = JSON.stringify(message);
    for (const webSocket of this.state.getWebSockets("players")) {
      if (webSocket === except || webSocket.readyState !== WebSocket.OPEN) continue;
      webSocket.send(payload);
    }
  }

  async webSocketMessage(webSocket, message) {
    if (typeof message !== "string" || message.length > maxGameMessageLength) {
      webSocket.close(1009, "Invalid game message");
      return;
    }
    let packet;
    try {
      packet = JSON.parse(message);
    } catch {
      webSocket.close(1007, "Invalid game message");
      return;
    }
    if (!packet || typeof packet !== "object" || Array.isArray(packet)) {
      webSocket.close(1007, "Invalid game packet");
      return;
    }
    if (!(await this.refreshGameRoomLifetime())) return;
    const sender = webSocket.deserializeAttachment();
    const routed = JSON.stringify({ _relay: "message", playerId: sender.id, packet });
    for (const recipient of this.state.getWebSockets("players")) {
      if (recipient === webSocket || recipient.readyState !== WebSocket.OPEN) continue;
      const recipientData = recipient.deserializeAttachment();
      if (typeof packet.target === "string" && recipientData?.id !== packet.target) continue;
      if (recipient.bufferedAmount > 1_000_000) {
        recipient.close(1013, "Client is not keeping up");
        continue;
      }
      recipient.send(routed);
    }
  }

  async webSocketClose(webSocket) {
    await this.removeGamePlayer(webSocket);
  }

  async webSocketError(webSocket) {
    await this.removeGamePlayer(webSocket);
  }

  async removeGamePlayer(webSocket) {
    const player = webSocket.deserializeAttachment();
    if (!player) return;
    const remaining = this.state.getWebSockets("players")
      .filter(socket => socket !== webSocket && socket.readyState === WebSocket.OPEN);
    if (player.role === "host") {
      await this.state.storage.deleteAll();
      for (const socket of remaining) {
        socket.send(JSON.stringify({ _relay: "player-left", id: player.id }));
        socket.close(1000, "Host disconnected");
      }
      return;
    }
    this.broadcastControl({ _relay: "player-left", id: player.id }, webSocket);
    this.broadcastControl({ _relay: "room-count", count: remaining.length });
  }
}
=======
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const maxDescriptionLength = 16_000;
const maxGameMessageLength = 150_000;
const maxPlayersPerGameRoom = 16;
const expiresInMs = 10 * 60 * 1000;

async function readLimitedText(request, limit) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  chunks.forEach(chunk => {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  });
  return new TextDecoder().decode(bytes);
}

function jsonResponse(body, status = 200) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400"
  });
  if (status === 204) return new Response(null, { status, headers });
  return new Response(JSON.stringify(body), { status, headers });
}

async function readDescription(request, expectedType) {
  const contentLength = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(contentLength) && contentLength > maxDescriptionLength + 128) return null;
  const text = await readLimitedText(request, maxDescriptionLength + 128);
  if (text === null) return null;
  try {
    const body = JSON.parse(text);
    if (!body || !body.description || body.description.type !== expectedType ||
        typeof body.description.sdp !== "string" ||
        body.description.sdp.length > maxDescriptionLength) return null;
    return body.description;
  } catch {
    return null;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return jsonResponse({}, 204);

    if (request.method === "POST" && url.pathname === "/rooms") {
      const offer = await readDescription(request, "offer");
      if (!offer) return jsonResponse({ error: "Invalid offer" }, 400);

      for (let attempt = 0; attempt < 5; attempt++) {
        const random = new Uint8Array(8);
        crypto.getRandomValues(random);
        const code = Array.from(random, value => alphabet[value & 31]).join("");
        const roomId = env.ROOMS.idFromName(code);
        const response = await env.ROOMS.get(roomId).fetch("https://room/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(offer)
        });
        if (response.status === 201) return jsonResponse({ code });
      }
      return jsonResponse({ error: "Could not allocate an invite code" }, 503);
    }

    if (request.method === "POST" && url.pathname === "/game-rooms") {
      for (let attempt = 0; attempt < 5; attempt++) {
        const random = new Uint8Array(8);
        crypto.getRandomValues(random);
        const code = Array.from(random, value => alphabet[value & 31]).join("");
        const roomId = env.ROOMS.idFromName(`game-${code}`);
        const response = await env.ROOMS.get(roomId).fetch("https://room/game-claim", {
          method: "POST"
        });
        if (response.status === 201) return jsonResponse({ code });
      }
      return jsonResponse({ error: "Could not allocate a game room" }, 503);
    }

    const gameRelayMatch = url.pathname.match(/^\/game-rooms\/([A-HJ-NP-Z2-9]{8})\/relay$/);
    if (gameRelayMatch) {
      if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return jsonResponse({ error: "WebSocket upgrade required" }, 426);
      }
      const roomId = env.ROOMS.idFromName(`game-${gameRelayMatch[1]}`);
      return env.ROOMS.get(roomId).fetch(request);
    }

    const match = url.pathname.match(/^\/rooms\/([A-HJ-NP-Z2-9]{8})\/(offer|answer)$/);
    if (!match) return jsonResponse({ error: "Not found" }, 404);
    const [, code, resource] = match;
    const roomId = env.ROOMS.idFromName(code);
    const room = env.ROOMS.get(roomId);

    if (request.method === "GET") {
      const response = await room.fetch(`https://room/${resource}`);
      return new Response(response.body, {
        status: response.status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    if (request.method === "POST" && resource === "answer") {
      const answer = await readDescription(request, "answer");
      if (!answer) return jsonResponse({ error: "Invalid answer" }, 400);
      const response = await room.fetch("https://room/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(answer)
      });
      return new Response(response.body, {
        status: response.status,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    return jsonResponse({ error: "Not found" }, 404);
  }
};

export class InviteRoom {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "POST" && url.pathname === "/game-claim") {
      if (await this.getActiveGameRoom()) {
        return jsonResponse({ error: "Game room already claimed" }, 409);
      }
      await this.state.storage.put("gameRoom", true);
      await this.state.storage.put("gameExpiresAt", Date.now() + expiresInMs);
      await this.state.storage.setAlarm(Date.now() + expiresInMs);
      return jsonResponse({ ok: true }, 201);
    }

    if (/^\/game-rooms\/[A-HJ-NP-Z2-9]{8}\/relay$/.test(url.pathname)) {
      return this.joinGameRoom(request, url);
    }

    if (request.method === "POST" && url.pathname === "/claim") {
      if (await this.getActiveOffer()) {
        return jsonResponse({ error: "Code already claimed" }, 409);
      }
      const offer = await request.json();
      await this.state.storage.put("offer", offer);
      await this.state.storage.put("expiresAt", Date.now() + expiresInMs);
      await this.state.storage.setAlarm(Date.now() + expiresInMs);
      return jsonResponse({ ok: true }, 201);
    }

    const offer = await this.getActiveOffer();
    if (!offer) return jsonResponse({ error: "Invite expired or invalid" }, 410);
    if (request.method === "GET" && url.pathname === "/offer") return jsonResponse({ offer });
    if (request.method === "GET" && url.pathname === "/answer") {
      const answer = await this.state.storage.get("answer");
      return answer ? jsonResponse({ answer }) : jsonResponse({ waiting: true }, 404);
    }
    if (request.method === "POST" && url.pathname === "/answer") {
      if (await this.state.storage.get("answer")) {
        return jsonResponse({ error: "Answer already submitted" }, 409);
      }
      await this.state.storage.put("answer", await request.json());
      return jsonResponse({ ok: true }, 201);
    }
    return jsonResponse({ error: "Not found" }, 404);
  }

  async getActiveOffer() {
    const [offer, expiresAt] = await Promise.all([
      this.state.storage.get("offer"),
      this.state.storage.get("expiresAt")
    ]);
    if (!offer || !expiresAt || Date.now() >= expiresAt) {
      await this.state.storage.deleteAll();
      return null;
    }
    return offer;
  }

  async alarm() {
    for (const webSocket of this.state.getWebSockets("players")) {
      webSocket.close(1000, "Room expired");
    }
    await this.state.storage.deleteAll();
  }

  async getActiveGameRoom() {
    const [active, expiresAt] = await Promise.all([
      this.state.storage.get("gameRoom"),
      this.state.storage.get("gameExpiresAt")
    ]);
    if (!active || !expiresAt || Date.now() >= expiresAt) {
      await this.state.storage.deleteAll();
      return false;
    }
    return true;
  }

  async refreshGameRoomLifetime() {
    const now = Date.now();
    if (this.lastGameRoomRefreshAt && now - this.lastGameRoomRefreshAt < 60_000) return true;
    if (!(await this.getActiveGameRoom())) {
      for (const socket of this.state.getWebSockets("players")) {
        socket.close(1000, "Room expired");
      }
      return false;
    }
    const expiresAt = now + expiresInMs;
    await this.state.storage.put("gameExpiresAt", expiresAt);
    await this.state.storage.setAlarm(expiresAt);
    this.lastGameRoomRefreshAt = now;
    return true;
  }

  async joinGameRoom(request, url) {
    if (request.method !== "GET" || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return jsonResponse({ error: "WebSocket upgrade required" }, 426);
    }
    if (!(await this.getActiveGameRoom())) {
      return jsonResponse({ error: "Game room expired or invalid" }, 410);
    }
    const role = url.searchParams.get("role");
    if (role !== "host" && role !== "join") return jsonResponse({ error: "Invalid room role" }, 400);
    const webSockets = this.state.getWebSockets("players");
    const existing = webSockets.map(webSocket => webSocket.deserializeAttachment());
    if (role === "host" && existing.some(player => player && player.role === "host")) {
      return jsonResponse({ error: "Room host already connected" }, 409);
    }
    if (role === "join" && !existing.some(player => player && player.role === "host")) {
      return jsonResponse({ error: "Room host is not connected" }, 409);
    }
    if (webSockets.length >= maxPlayersPerGameRoom) {
      return jsonResponse({ error: "Room full (maximum 16 players)" }, 409);
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];
    const playerId = Array.from(crypto.getRandomValues(new Uint8Array(6)),
      value => value.toString(16).padStart(2, "0")).join("");
    const currentPlayers = existing.filter(Boolean).map(player => player.id);
    const playerCount = existing.length + 1;
    this.state.acceptWebSocket(server, ["players"]);
    server.serializeAttachment({ id: playerId, role });

    if (role === "host") {
      server.send(JSON.stringify({ _relay: "room", id: playerId, code: url.pathname.split("/")[2], count: 1 }));
    } else {
      server.send(JSON.stringify({
        _relay: "open",
        id: playerId,
        players: currentPlayers,
        count: playerCount
      }));
      this.broadcastControl({
        _relay: "player-joined",
        id: playerId,
        count: playerCount
      }, server);
      this.broadcastControl({ _relay: "room-count", count: playerCount });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  broadcastControl(message, except) {
    const payload = JSON.stringify(message);
    for (const webSocket of this.state.getWebSockets("players")) {
      if (webSocket === except || webSocket.readyState !== WebSocket.OPEN) continue;
      webSocket.send(payload);
    }
  }

  async webSocketMessage(webSocket, message) {
    if (typeof message !== "string" || message.length > maxGameMessageLength) {
      webSocket.close(1009, "Invalid game message");
      return;
    }
    let packet;
    try {
      packet = JSON.parse(message);
    } catch {
      webSocket.close(1007, "Invalid game message");
      return;
    }
    if (!packet || typeof packet !== "object" || Array.isArray(packet)) {
      webSocket.close(1007, "Invalid game packet");
      return;
    }
    if (!(await this.refreshGameRoomLifetime())) return;
    const sender = webSocket.deserializeAttachment();
    const routed = JSON.stringify({ _relay: "message", playerId: sender.id, packet });
    for (const recipient of this.state.getWebSockets("players")) {
      if (recipient === webSocket || recipient.readyState !== WebSocket.OPEN) continue;
      if (recipient.bufferedAmount > 1_000_000) {
        recipient.close(1013, "Client is not keeping up");
        continue;
      }
      recipient.send(routed);
    }
  }

  async webSocketClose(webSocket) {
    await this.removeGamePlayer(webSocket);
  }

  async webSocketError(webSocket) {
    await this.removeGamePlayer(webSocket);
  }

  async removeGamePlayer(webSocket) {
    const player = webSocket.deserializeAttachment();
    if (!player) return;
    const remaining = this.state.getWebSockets("players")
      .filter(socket => socket !== webSocket && socket.readyState === WebSocket.OPEN);
    if (player.role === "host") {
      await this.state.storage.deleteAll();
      for (const socket of remaining) {
        socket.send(JSON.stringify({ _relay: "player-left", id: player.id }));
        socket.close(1000, "Host disconnected");
      }
      return;
    }
    this.broadcastControl({ _relay: "player-left", id: player.id }, webSocket);
    this.broadcastControl({ _relay: "room-count", count: remaining.length });
  }
}
>>>>>>> e4cc6d74b51273e929ed5a239b44a0d7edd3633b
