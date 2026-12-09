<<<<<<< HEAD
import assert from "node:assert/strict";
import { test } from "node:test";
import worker, { InviteRoom } from "../src/index.js";

class MockResponse {
  constructor(body, options = {}) {
    this.body = body;
    this.status = options.status || 200;
    this.headers = options.headers || new Headers();
    this.webSocket = options.webSocket;
  }

  async json() {
    return JSON.parse(this.body);
  }
}

class MockSocket {
  constructor() {
    this.readyState = 1;
    this.bufferedAmount = 0;
    this.messages = [];
    this.attachment = null;
  }

  send(message) {
    this.messages.push(message);
  }

  close(code, reason) {
    this.readyState = 3;
    this.closeInfo = { code, reason };
  }

  serializeAttachment(attachment) {
    this.attachment = attachment;
  }

  deserializeAttachment() {
    return this.attachment;
  }
}

class MockState {
  constructor() {
    this.storageValues = new Map();
    this.sockets = [];
    this.storage = {
      get: key => this.storageValues.get(key),
      put: (key, value) => this.storageValues.set(key, value),
      deleteAll: () => this.storageValues.clear(),
      setAlarm: value => { this.alarmTime = value; }
    };
  }

  getWebSockets() {
    return this.sockets;
  }

  acceptWebSocket(socket) {
    this.sockets.push(socket);
  }
}

class MockNamespace {
  constructor() {
    this.rooms = new Map();
  }

  idFromName(name) {
    return name;
  }

  get(name) {
    if (!this.rooms.has(name)) this.rooms.set(name, new InviteRoom(new MockState()));
    const room = this.rooms.get(name);
    return {
      fetch: async (request, init) => room.fetch(toMockRequest(request, init))
    };
  }
}

function toMockRequest(request, init = {}) {
  if (typeof request !== "string") return request;
  return {
    url: request,
    method: init.method || "GET",
    headers: new Headers(init.headers || {})
  };
}

function mockRequest(url, method = "GET", headers = {}) {
  return { url, method, headers: new Headers(headers) };
}

test("Cloudflare relay room broadcasts to 32 players and rejects the 33rd", async () => {
  const originalResponse = globalThis.Response;
  const originalSocketPair = globalThis.WebSocketPair;
  const originalWebSocket = globalThis.WebSocket;
  globalThis.Response = MockResponse;
  globalThis.WebSocket = { OPEN: 1 };
  globalThis.WebSocketPair = class {
    constructor() {
      this[0] = new MockSocket();
      this[1] = new MockSocket();
    }
  };

  try {
    const env = { ROOMS: new MockNamespace() };
    const created = await worker.fetch(mockRequest("https://worker/game-rooms", "POST"), env);
    assert.equal(created.status, 200);
    const { code } = await created.json();
    assert.match(code, /^[A-HJ-NP-Z2-9]{8}$/);

    const url = `https://worker/game-rooms/${code}/relay`;
    const hostResponse = await worker.fetch(
      mockRequest(`${url}?role=host`, "GET", { Upgrade: "websocket" }), env);
    assert.equal(hostResponse.status, 101);
    const room = env.ROOMS.rooms.get(`game-${code}`);
    const hostSocket = room.state.sockets[0];
    assert.equal(JSON.parse(hostSocket.messages[0])._relay, "room");

    let firstGuest;
    for (let count = 2; count <= 32; count++) {
      const response = await worker.fetch(
        mockRequest(`${url}?role=join`, "GET", { Upgrade: "websocket" }), env);
      assert.equal(response.status, 101);
      if (count === 2) firstGuest = room.state.sockets[1];
      assert.ok(room.state.sockets[room.state.sockets.length - 1].messages.some(message =>
        JSON.parse(message)._relay === "open" && JSON.parse(message).count === count));
    }

    const initialExpiration = room.state.storageValues.get("gameExpiresAt");
    await room.webSocketMessage(hostSocket, JSON.stringify({ type: "probe", value: "all" }));
    assert.ok(room.state.storageValues.get("gameExpiresAt") > initialExpiration);
    const relayed = JSON.parse(firstGuest.messages[firstGuest.messages.length - 1]);
    assert.equal(relayed._relay, "message");
    assert.equal(relayed.packet.value, "all");
    assert.equal(relayed.playerId, hostSocket.attachment.id);

    const otherGuest = room.state.sockets[2];
    const otherGuestMessageCount = otherGuest.messages.length;
    await room.webSocketMessage(hostSocket, JSON.stringify({
      type: "snapshot", target: firstGuest.attachment.id
    }));
    assert.equal(JSON.parse(firstGuest.messages.at(-1)).packet.type, "snapshot");
    assert.equal(otherGuest.messages.length, otherGuestMessageCount);

    const full = await worker.fetch(
      mockRequest(`${url}?role=join`, "GET", { Upgrade: "websocket" }), env);
    assert.equal(full.status, 409);
    assert.match((await full.json()).error, /maximum 32/);
  } finally {
    globalThis.Response = originalResponse;
    globalThis.WebSocketPair = originalSocketPair;
    globalThis.WebSocket = originalWebSocket;
  }
});
=======
import assert from "node:assert/strict";
import { test } from "node:test";
import worker, { InviteRoom } from "../src/index.js";

class MockResponse {
  constructor(body, options = {}) {
    this.body = body;
    this.status = options.status || 200;
    this.headers = options.headers || new Headers();
    this.webSocket = options.webSocket;
  }

  async json() {
    return JSON.parse(this.body);
  }
}

class MockSocket {
  constructor() {
    this.readyState = 1;
    this.bufferedAmount = 0;
    this.messages = [];
    this.attachment = null;
  }

  send(message) {
    this.messages.push(message);
  }

  close(code, reason) {
    this.readyState = 3;
    this.closeInfo = { code, reason };
  }

  serializeAttachment(attachment) {
    this.attachment = attachment;
  }

  deserializeAttachment() {
    return this.attachment;
  }
}

class MockState {
  constructor() {
    this.storageValues = new Map();
    this.sockets = [];
    this.storage = {
      get: key => this.storageValues.get(key),
      put: (key, value) => this.storageValues.set(key, value),
      deleteAll: () => this.storageValues.clear(),
      setAlarm: value => { this.alarmTime = value; }
    };
  }

  getWebSockets() {
    return this.sockets;
  }

  acceptWebSocket(socket) {
    this.sockets.push(socket);
  }
}

class MockNamespace {
  constructor() {
    this.rooms = new Map();
  }

  idFromName(name) {
    return name;
  }

  get(name) {
    if (!this.rooms.has(name)) this.rooms.set(name, new InviteRoom(new MockState()));
    const room = this.rooms.get(name);
    return {
      fetch: async (request, init) => room.fetch(toMockRequest(request, init))
    };
  }
}

function toMockRequest(request, init = {}) {
  if (typeof request !== "string") return request;
  return {
    url: request,
    method: init.method || "GET",
    headers: new Headers(init.headers || {})
  };
}

function mockRequest(url, method = "GET", headers = {}) {
  return { url, method, headers: new Headers(headers) };
}

test("Cloudflare relay room broadcasts to 16 players and rejects the 17th", async () => {
  const originalResponse = globalThis.Response;
  const originalSocketPair = globalThis.WebSocketPair;
  const originalWebSocket = globalThis.WebSocket;
  globalThis.Response = MockResponse;
  globalThis.WebSocket = { OPEN: 1 };
  globalThis.WebSocketPair = class {
    constructor() {
      this[0] = new MockSocket();
      this[1] = new MockSocket();
    }
  };

  try {
    const env = { ROOMS: new MockNamespace() };
    const created = await worker.fetch(mockRequest("https://worker/game-rooms", "POST"), env);
    assert.equal(created.status, 200);
    const { code } = await created.json();
    assert.match(code, /^[A-HJ-NP-Z2-9]{8}$/);

    const url = `https://worker/game-rooms/${code}/relay`;
    const hostResponse = await worker.fetch(
      mockRequest(`${url}?role=host`, "GET", { Upgrade: "websocket" }), env);
    assert.equal(hostResponse.status, 101);
    const room = env.ROOMS.rooms.get(`game-${code}`);
    const hostSocket = room.state.sockets[0];
    assert.equal(JSON.parse(hostSocket.messages[0])._relay, "room");

    let firstGuest;
    for (let count = 2; count <= 16; count++) {
      const response = await worker.fetch(
        mockRequest(`${url}?role=join`, "GET", { Upgrade: "websocket" }), env);
      assert.equal(response.status, 101);
      if (count === 2) firstGuest = room.state.sockets[1];
      assert.ok(room.state.sockets[room.state.sockets.length - 1].messages.some(message =>
        JSON.parse(message)._relay === "open" && JSON.parse(message).count === count));
    }

    const initialExpiration = room.state.storageValues.get("gameExpiresAt");
    await room.webSocketMessage(hostSocket, JSON.stringify({ type: "probe", value: "all" }));
    assert.ok(room.state.storageValues.get("gameExpiresAt") > initialExpiration);
    const relayed = JSON.parse(firstGuest.messages[firstGuest.messages.length - 1]);
    assert.equal(relayed._relay, "message");
    assert.equal(relayed.packet.value, "all");
    assert.equal(relayed.playerId, hostSocket.attachment.id);

    const full = await worker.fetch(
      mockRequest(`${url}?role=join`, "GET", { Upgrade: "websocket" }), env);
    assert.equal(full.status, 409);
    assert.match((await full.json()).error, /maximum 16/);
  } finally {
    globalThis.Response = originalResponse;
    globalThis.WebSocketPair = originalSocketPair;
    globalThis.WebSocket = originalWebSocket;
  }
});
>>>>>>> e4cc6d74b51273e929ed5a239b44a0d7edd3633b
