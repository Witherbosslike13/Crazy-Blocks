<<<<<<< HEAD
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");
const { after, test } = require("node:test");
const { WebSocket } = require("ws");

let serverProcess;

after(() => {
  if (serverProcess && !serverProcess.killed) serverProcess.kill();
});

test("LAN server hosts a 32-player room and relays messages in both directions", async testContext => {
  let host;
  const players = [];
  testContext.after(() => {
    if (host) host.terminate();
    players.forEach(player => player.terminate());
  });
  const port = await getFreePort();
  serverProcess = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: String(port) },
    stdio: "ignore"
  });
  await waitForServer(port);

  const baseUrl = `ws://127.0.0.1:${port}/relay`;
  host = new WebSocket(`${baseUrl}?role=host`);
  const room = await waitForPacket(host, packet => packet._relay === "room");
  assert.match(room.code, /^[A-HJ-NP-Z2-9]{8}$/);
  assert.equal(typeof room.id, "string");

  for (let index = 0; index < 31; index++) {
    const playerJoined = waitForPacket(host, packet =>
      packet._relay === "player-joined" && packet.count === index + 2);
    const player = new WebSocket(`${baseUrl}?role=join&code=${room.code}`);
    players.push(player);
    const opened = await waitForPacket(player, packet => packet._relay === "open");
    assert.equal(opened.count, index + 2);
    await playerJoined;
  }

  const guestMessage = waitForPacket(players[0], packet =>
    packet._relay === "message" && packet.packet.type === "probe");
  host.send(JSON.stringify({ type: "probe", value: "host-to-guest" }));
  assert.equal((await guestMessage).packet.value, "host-to-guest");

  const hostMessage = waitForPacket(host, packet =>
    packet._relay === "message" && packet.packet.type === "probe");
  players[0].send(JSON.stringify({ type: "probe", value: "guest-to-host" }));
  assert.equal((await hostMessage).packet.value, "guest-to-host");

  const otherMessage = waitForPacket(players[1], packet =>
    packet._relay === "message" && packet.packet.type === "probe" &&
      packet.packet.value === "guest-to-all");
  players[0].send(JSON.stringify({ type: "probe", value: "guest-to-all" }));
  assert.equal((await otherMessage).packet.value, "guest-to-all");

  const rejected = new WebSocket(`${baseUrl}?role=join&code=${room.code}`);
  const fullMessage = await waitForPacket(rejected, packet => packet._relay === "error");
  assert.match(fullMessage.message, /máximo 32/);
  rejected.terminate();
  host.close();
  players.forEach(player => player.close());
});

function getFreePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(error => error ? reject(error) : resolve(port));
    });
  });
}

async function waitForServer(port) {
  const deadline = Date.now() + 5000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/healthz`);
      if (response.ok) return;
      throw new Error(`Health endpoint returned ${response.status}`);
    } catch (error) {
      if (!error.cause || error.cause.code !== "ECONNREFUSED") throw error;
      lastError = error;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`LAN relay server did not start: ${lastError ? lastError.message : "timeout"}`);
}

function waitForPacket(webSocket, predicate) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("Timed out waiting for a relay packet"));
    }, 5000);
    function cleanup() {
      clearTimeout(timeout);
      webSocket.removeEventListener("message", onMessage);
      webSocket.removeEventListener("error", onError);
    }
    function onMessage(event) {
      const packet = JSON.parse(event.data.toString());
      if (!predicate(packet)) return;
      cleanup();
      resolve(packet);
    }
    function onError(error) {
      cleanup();
      reject(error);
    }
    webSocket.addEventListener("message", onMessage);
    webSocket.addEventListener("error", onError);
  });
}
=======
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");
const { after, test } = require("node:test");
const { WebSocket } = require("ws");

let serverProcess;

after(() => {
  if (serverProcess && !serverProcess.killed) serverProcess.kill();
});

test("LAN server hosts a room and relays messages in both directions", async testContext => {
  let host;
  const players = [];
  testContext.after(() => {
    if (host) host.terminate();
    players.forEach(player => player.terminate());
  });
  const port = await getFreePort();
  serverProcess = spawn(process.execPath, [path.join(__dirname, "..", "server.js")], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: String(port) },
    stdio: "ignore"
  });
  await waitForServer(port);

  const baseUrl = `ws://127.0.0.1:${port}/relay`;
  host = new WebSocket(`${baseUrl}?role=host`);
  const room = await waitForPacket(host, packet => packet._relay === "room");
  assert.match(room.code, /^[A-HJ-NP-Z2-9]{8}$/);
  assert.equal(typeof room.id, "string");

  for (let index = 0; index < 15; index++) {
    const playerJoined = waitForPacket(host, packet =>
      packet._relay === "player-joined" && packet.count === index + 2);
    const player = new WebSocket(`${baseUrl}?role=join&code=${room.code}`);
    players.push(player);
    const opened = await waitForPacket(player, packet => packet._relay === "open");
    assert.equal(opened.count, index + 2);
    await playerJoined;
  }

  const guestMessage = waitForPacket(players[0], packet =>
    packet._relay === "message" && packet.packet.type === "probe");
  host.send(JSON.stringify({ type: "probe", value: "host-to-guest" }));
  assert.equal((await guestMessage).packet.value, "host-to-guest");

  const hostMessage = waitForPacket(host, packet =>
    packet._relay === "message" && packet.packet.type === "probe");
  players[0].send(JSON.stringify({ type: "probe", value: "guest-to-host" }));
  assert.equal((await hostMessage).packet.value, "guest-to-host");

  const otherMessage = waitForPacket(players[1], packet =>
    packet._relay === "message" && packet.packet.type === "probe" &&
      packet.packet.value === "guest-to-all");
  players[0].send(JSON.stringify({ type: "probe", value: "guest-to-all" }));
  assert.equal((await otherMessage).packet.value, "guest-to-all");

  const rejected = new WebSocket(`${baseUrl}?role=join&code=${room.code}`);
  const fullMessage = await waitForPacket(rejected, packet => packet._relay === "error");
  assert.match(fullMessage.message, /máximo 16/);
  rejected.terminate();
  host.close();
  players.forEach(player => player.close());
});

function getFreePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(error => error ? reject(error) : resolve(port));
    });
  });
}

async function waitForServer(port) {
  const deadline = Date.now() + 5000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/healthz`);
      if (response.ok) return;
      throw new Error(`Health endpoint returned ${response.status}`);
    } catch (error) {
      if (!error.cause || error.cause.code !== "ECONNREFUSED") throw error;
      lastError = error;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`LAN relay server did not start: ${lastError ? lastError.message : "timeout"}`);
}

function waitForPacket(webSocket, predicate) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("Timed out waiting for a relay packet"));
    }, 5000);
    function cleanup() {
      clearTimeout(timeout);
      webSocket.removeEventListener("message", onMessage);
      webSocket.removeEventListener("error", onError);
    }
    function onMessage(event) {
      const packet = JSON.parse(event.data.toString());
      if (!predicate(packet)) return;
      cleanup();
      resolve(packet);
    }
    function onError(error) {
      cleanup();
      reject(error);
    }
    webSocket.addEventListener("message", onMessage);
    webSocket.addEventListener("error", onError);
  });
}
>>>>>>> e4cc6d74b51273e929ed5a239b44a0d7edd3633b
