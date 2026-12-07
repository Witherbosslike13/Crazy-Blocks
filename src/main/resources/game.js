(() => {
  const worldPresets = {
    128: [128, 64, 128],
    256: [256, 128, 256],
    512: [512, 512, 512]
  };
  const requestedWorld = new URLSearchParams(location.search).get("world") || "128";
  const worldDimensions = worldPresets[requestedWorld] || worldPresets[128];
  const WORLD_SIZE = worldDimensions[0];
  const WORLD_HEIGHT = worldDimensions[1];
  const WORLD_DEPTH = worldDimensions[2];
  const isTouchDevice = navigator.maxTouchPoints > 0 ||
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  const MAP_SIZE = 192;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9cc8d2);
  scene.fog = new THREE.Fog(0x9cc8d2, 28, 72);
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 100);
  const renderer = new THREE.WebGLRenderer({ antialias: !isTouchDevice, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isTouchDevice ? 1.25 : 1.7));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.querySelector("#world").appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xe5f4ff, 0x49513a, 2.0));
  const sun = new THREE.DirectionalLight(0xffefcf, 2.3);
  sun.position.set(-12, 30, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const texturePaths = {
    grass: "",
    dirt: "",
    stone: "",
    wood: "",
    sand: "",
    leaves: "",
    iron: "",
    copper: "",
    coal: "",
    craftingTable: "",
    planks: "",
    cobblestone: "",
    brick: "",
    glass: "",
    gravel: ""
  };
  const blockTypes = [
    { id: 1, name: "Césped", icon: "▰" },
    { id: 2, name: "Tierra", icon: "▰" },
    { id: 3, name: "Piedra", icon: "▦" },
    { id: 4, name: "Madera", icon: "▤" },
    { id: 5, name: "Arena", icon: "▰" },
    { id: 6, name: "Hojas", icon: "▧" },
    { id: 10, name: "Mesa de creación", icon: "▦" },
    { id: 11, name: "Tablones", icon: "▤" },
    { id: 12, name: "Adoquín", icon: "▦" },
    { id: 13, name: "Ladrillos", icon: "▥" },
    { id: 14, name: "Vidrio", icon: "▱" },
    { id: 15, name: "Grava", icon: "▰" }
  ];
  const textureLoader = new THREE.TextureLoader();
  const textureNames = {
    1: "grass", 2: "dirt", 3: "stone", 4: "wood", 5: "sand", 6: "leaves",
    7: "iron", 8: "copper", 9: "coal", 10: "craftingTable",
    11: "planks", 12: "cobblestone", 13: "brick", 14: "glass", 15: "gravel"
  };
  const textureColors = {
    grass: ["#6d984d", "#789f54", "#5f8847"],
    dirt: ["#806044", "#8c694a", "#73553e"],
    stone: ["#777e7a", "#858b86", "#686f6b"],
    wood: ["#996c42", "#aa7a49", "#815a37"],
    sand: ["#cbb77e", "#d9c68b", "#b9a66f"],
    leaves: ["#4e7844", "#5e894b", "#416b3b"],
    iron: ["#8c8275", "#a49b8e", "#746c63"],
    copper: ["#a96040", "#c17a51", "#894d35"],
    coal: ["#424746", "#5a5f5c", "#303533"],
    craftingTable: ["#9b7045", "#b18450", "#795537"],
    planks: ["#b18450", "#9d7042", "#c0955e"],
    cobblestone: ["#686f6b", "#7d827e", "#565d59"],
    brick: ["#9b5543", "#b26650", "#754335"],
    glass: ["#b2d8d6", "#d0e7e1", "#83b4b6"],
    gravel: ["#8d8779", "#a29b8c", "#716b60"]
  };

  function makeBlockTexture(name) {
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    const context = canvas.getContext("2d");
    const colors = textureColors[name];
    let seed = name.split("").reduce((value, char) => value * 31 + char.charCodeAt(0), 7);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        if (name === "leaves" && seed % 5 === 0) continue;
        let color = colors[seed % colors.length];
        if ((name === "iron" || name === "copper" || name === "coal") &&
            (seed >>> 8) % 4 === 0) color = name === "iron" ? "#b9afa0"
              : name === "copper" ? "#714833" : "#232725";
        if (name === "wood" && (x === 3 || x === 11)) color = "#69472f";
        if (name === "craftingTable" && (x === 0 || y === 0 || x === 15 || y === 15)) {
          color = "#62452f";
        }
        if (name === "planks" && y % 4 === 0) color = "#785638";
        if (name === "brick" && (y % 5 === 0 || (x + (y % 10 < 5 ? 0 : 8)) % 16 === 0)) {
          color = "#6e4034";
        }
        if (name === "glass" && (x === 2 || y === 2)) color = "#e0f0ea";
        context.fillStyle = color;
        context.fillRect(x, y, 1, 1);
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    return texture;
  }

  const materials = {};
  Object.keys(textureNames).forEach(id => {
    const name = textureNames[id];
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: makeBlockTexture(name),
      roughness: 1,
      transparent: name === "leaves" || name === "glass",
      opacity: name === "leaves" ? 0.78 : name === "glass" ? 0.42 : 1,
      alphaTest: name === "leaves" ? 0.08 : 0,
      depthWrite: name !== "leaves" && name !== "glass"
    });
    if (texturePaths[name]) {
      textureLoader.load(texturePaths[name], texture => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.generateMipmaps = false;
        if (material.map) material.map.dispose();
        material.map = texture;
        material.needsUpdate = true;
      }, undefined, error => console.error(`No se pudo cargar la textura ${texturePaths[name]}`, error));
    }
    materials[id] = material;
  });

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const blockGroup = new THREE.Group();
  scene.add(blockGroup);
  const pickupGroup = new THREE.Group();
  scene.add(pickupGroup);
  const pickupGeometry = new THREE.BoxGeometry(0.65, 0.55, 0.65);
  const pickupMaterials = [
    new THREE.MeshStandardMaterial({ color: 0xe9c55d, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x84b9a2, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0xe58b52, roughness: 0.6 })
  ];
  const pickupMeshes = new Map();
  let worldSignature = -1;
  const minimap = document.querySelector("#minimap");
  const minimapContext = minimap.getContext("2d");
  const minimapColors = {
    1: "#709b50",
    2: "#8a694b",
    3: "#848b87",
    4: "#a77a4e",
    5: "#d3c18c",
    6: "#527a46",
    7: "#8c8275",
    8: "#a96040",
    9: "#424746",
    10: "#9b7045",
    11: "#b18450",
    12: "#686f6b",
    13: "#9b5543",
    14: "#b2d8d6",
    15: "#8d8779"
  };
  let surface = new Map();

  function drawTerrainMap(blocks) {
    surface = new Map();
    blocks.forEach(block => {
      const key = `${block.x},${block.z}`;
      if (!surface.has(key) || block.y > surface.get(key).y) surface.set(key, block);
    });
  }

  function renderWorld() {
    const revision = window.voxelChunkRevision();
    if (revision === worldSignature) return;
    const blocks = JSON.parse(window.voxelWorld());
    Array.from(blockGroup.children).forEach(mesh => {
      blockGroup.remove(mesh);
      mesh.dispose();
    });
    const groups = {};
    Object.keys(textureNames).forEach(type => { groups[type] = []; });
    blocks.forEach(block => groups[block.t].push(block));
    Object.keys(groups).forEach(type => {
      const entries = groups[type];
      if (!entries.length) return;
      const mesh = new THREE.InstancedMesh(cube, materials[type], entries.length);
      const transform = new THREE.Object3D();
      entries.forEach((block, index) => {
        transform.position.set(block.x + 0.5, block.y + 0.5, block.z + 0.5);
        transform.updateMatrix();
        mesh.setMatrixAt(index, transform.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.userData.blocks = entries;
      blockGroup.add(mesh);
    });
    drawTerrainMap(blocks);
    renderPickups();
    worldSignature = revision;
  }

  function renderPickups() {
    pickupGroup.clear();
    pickupMeshes.clear();
    JSON.parse(window.voxelPickups()).forEach(pickup => {
      const mesh = new THREE.Mesh(pickupGeometry, pickupMaterials[pickup.weapon - 1]);
      mesh.position.set(pickup.x, pickup.y, pickup.z);
      mesh.rotation.y = Math.PI / 4;
      mesh.userData.pickup = pickup;
      pickupMeshes.set(pickup.id, mesh);
      pickupGroup.add(mesh);
    });
  }

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: 0x607a4b, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.5;
  ground.receiveShadow = true;
  scene.add(ground);

  function makeAvatar(color) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.8, 0.34),
      new THREE.MeshStandardMaterial({ color })
    );
    body.position.y = 0.65;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.43, 0.43, 0.43),
      new THREE.MeshStandardMaterial({ color: 0xd8b38a })
    );
    head.position.y = 1.28;
    group.add(body, head);
    group.userData.skinParts = [
      { mesh: body, base: body.material },
      { mesh: head, base: head.material }
    ];
    scene.add(group);
    return group;
  }

  const headSkinRegions = [
    [0, 8, 8, 8], [16, 8, 8, 8], [8, 0, 8, 8],
    [16, 0, 8, 8], [24, 8, 8, 8], [8, 8, 8, 8]
  ];
  const bodySkinRegions = [
    [28, 20, 4, 12], [16, 20, 4, 12], [20, 16, 8, 4],
    [28, 16, 8, 4], [32, 20, 8, 12], [20, 20, 8, 12]
  ];

  function skinMaterials(image, regions) {
    return regions.map(region => {
      const [x, y, width, height] = region;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      canvas.getContext("2d").drawImage(image, x, y, width, height, 0, 0, width, height);
      const texture = new THREE.CanvasTexture(canvas);
      texture.magFilter = THREE.NearestFilter;
      texture.minFilter = THREE.NearestFilter;
      texture.generateMipmaps = false;
      return new THREE.MeshStandardMaterial({ map: texture, roughness: 1 });
    });
  }

  function applyAvatarSkin(image, avatar) {
    const skin = avatar.userData.skinMaterials;
    if (skin) {
      skin.forEach(materials => materials.forEach(material => {
        material.map.dispose();
        material.dispose();
      }));
    }
    avatar.userData.skinMaterials = null;
    avatar.userData.skinParts.forEach(part => { part.mesh.material = part.base; });
    if (!image) return;
    const materials = [skinMaterials(image, bodySkinRegions), skinMaterials(image, headSkinRegions)];
    avatar.userData.skinMaterials = materials;
    avatar.userData.skinParts.forEach((part, index) => { part.mesh.material = materials[index]; });
  }

  function loadSkinImage(data) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("No se pudo leer la skin PNG"));
      image.src = data;
    });
  }

  const remotePlayers = new Map();
  let localPlayerId = "self";
  function getRemotePlayer(id) {
    let avatar = remotePlayers.get(id);
    if (!avatar) {
      avatar = makeAvatar(0xd9684f);
      avatar.visible = false;
      avatar.userData.playerId = id;
      remotePlayers.set(id, avatar);
    }
    return avatar;
  }

  function removeRemotePlayer(id) {
    const avatar = remotePlayers.get(id);
    if (!avatar) return;
    applyAvatarSkin(null, avatar);
    scene.remove(avatar);
    avatar.children.forEach(part => {
      part.geometry.dispose();
      if (part.material && part.material.dispose) part.material.dispose();
    });
    remotePlayers.delete(id);
  }

  function clearRemotePlayers() {
    Array.from(remotePlayers.keys()).forEach(removeRemotePlayer);
  }
  const viewModel = new THREE.Group();
  camera.add(viewModel);
  scene.add(camera);
  viewModel.position.set(0.38, -0.32, -0.62);
  const keys = new Set();
  const raycaster = new THREE.Raycaster();
  const center = new THREE.Vector2(0, 0);
  const world = document.querySelector("#world");
  const welcome = document.querySelector("#welcome");
  const connectionLabel = document.querySelector("#connection");
  const notice = document.querySelector("#notice");
  const controlsPanel = document.querySelector("#controls-panel");
  const bindingList = document.querySelector("#binding-list");
  const ammoLabel = document.querySelector("#weapon-status");
  const minimapWrapper = document.querySelector("#minimap-wrapper");
  const touchControls = document.querySelector("#touch-controls");
  const movePad = document.querySelector("#move-pad");
  const moveKnob = document.querySelector("#move-knob");
  const inventoryPanel = document.querySelector("#inventory-panel");
  const inventoryList = document.querySelector("#inventory-list");
  const deathPanel = document.querySelector("#death-panel");
  const inviteCodeInput = document.querySelector("#invite-code");
  const signalingUrlInput = document.querySelector("#signaling-url");
  const lanMode = new URLSearchParams(location.search).get("lan") === "1";
  const networkModeSelect = document.querySelector("#network-mode");
  const skinFileInput = document.querySelector("#skin-file");
  const skinPreview = document.querySelector("#skin-preview");
  let yaw = 0;
  let pitch = 0;
  let state = { x: WORLD_SIZE / 2, y: 8, z: WORLD_DEPTH / 2, health: 100 };
  let peer = null;
  let channel = null;
  let lastPacket = 0;
  let lanRole = null;
  let lastRoomCount = 1;
  let selectedWeapon = "block";
  let firing = false;
  let nextShotAt = 0;
  let reloadTimer = null;
  let waitingForBinding = null;
  let controlsReturnToWelcome = false;
  let controlsReturnToGame = false;
  let controlsReturnToMultiplayer = false;
  let multiplayerReturnToWelcome = false;
  let inventoryReturnToGame = false;
  let hasEnteredGame = false;
  let deathScreenShown = false;
  let selectedBlockType = 4;
  let activeInviteCode = null;
  let playerSkinData = null;
  let pendingBreakTimer = null;
  const ammo = { pistol: 0, rifle: 0, shotgun: 0, smg: 0, sniper: 0 };
  const reserveAmmo = { pistol: 0, rifle: 0, shotgun: 0, smg: 0, sniper: 0 };
  const magazines = { pistol: 12, rifle: 30, shotgun: 6, smg: 24, sniper: 5 };
  const ammoWeaponNames = ["pistol", "rifle", "shotgun", "smg", "sniper"];
  const weaponSettings = {
    pistol: { id: 1, recipe: 5, label: "Pistola", interval: 360, range: 32, reload: 700, automatic: false },
    rifle: { id: 2, recipe: 6, label: "Rifle de asalto", interval: 105, range: 48, reload: 1100, automatic: true },
    shotgun: { id: 3, recipe: 7, label: "Escopeta", interval: 760, range: 14, reload: 1050, automatic: false },
    smg: { id: 4, recipe: 12, label: "Subfusil", interval: 80, range: 26, reload: 950, automatic: true },
    sniper: { id: 5, recipe: 13, label: "Rifle de precisión", interval: 950, range: 76, reload: 1450, automatic: false }
  };
  const craftRecipes = [
    { id: 1, name: "Mesa de creación", cost: "4 troncos" },
    { id: 2, name: "Espada", cost: "2 hierro · 1 tronco" },
    { id: 3, name: "Pico", cost: "3 hierro · 2 troncos" },
    { id: 4, name: "Hacha", cost: "3 hierro · 2 troncos" },
    { id: 5, name: "Pistola", cost: "4 hierro · 2 cobre · 1 tronco" },
    { id: 6, name: "Rifle de asalto", cost: "7 hierro · 4 cobre · 2 carbón · 2 troncos" },
    { id: 7, name: "Escopeta", cost: "6 hierro · 2 cobre · 1 carbón · 2 troncos" },
    { id: 8, name: "4 tablones", cost: "1 tronco" },
    { id: 9, name: "4 adoquines", cost: "4 piedras" },
    { id: 10, name: "4 ladrillos", cost: "4 piedras · 1 carbón" },
    { id: 11, name: "4 bloques de vidrio", cost: "4 arenas · 1 carbón" },
    { id: 12, name: "Subfusil", cost: "5 hierro · 3 cobre · 2 carbón · 2 troncos" },
    { id: 13, name: "Rifle de precisión", cost: "8 hierro · 5 cobre · 3 carbón · 2 troncos" }
  ];

  function toast(message) {
    notice.textContent = message;
    notice.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => notice.classList.remove("show"), 2300);
  }

  try {
    signalingUrlInput.value = localStorage.getItem("voxel-signaling-url") || "";
  } catch (error) {
    console.error("No se pudo leer la URL de señalización guardada.", error);
  }

  if (lanMode) {
    document.querySelector("#signaling-settings").hidden = true;
    document.querySelector("#network-mode-setting").hidden = true;
    document.querySelector(".brand small").textContent = "FRONTERA ABIERTA · LAN";
    document.querySelector("#welcome-description").textContent =
      "Explora, construye y combate. En este modo el servidor local retransmite la partida dentro de la red.";
    document.querySelector("#multiplayer-title").textContent = "Partida en red local";
    document.querySelector("#multiplayer-help").textContent =
      "Todos deben abrir esta página desde la dirección local del anfitrión. Crea una sala para hasta 16 personas y comparte el código.";
    document.querySelector("#signaling-help").textContent =
      "La partida se retransmite por el servidor local de la red, con un máximo de 16 jugadores. No se usa P2P directo ni el Worker de Cloudflare.";
    document.querySelector("#invite-code-label").textContent = "Código de sala LAN (8 caracteres):";
    document.querySelector("#create-room").textContent = "Crear sala";
    document.querySelector("#join-room").textContent = "Unirse a sala";
    document.querySelector("#welcome-multiplayer").textContent = "Crear o unirse a partida LAN";
    document.querySelector("#multiplayer-open").textContent = "Multijugador LAN";
  } else {
    updateNetworkModeUi();
  }

  function updateNetworkModeUi() {
    const relay = networkModeSelect.value === "relay";
    document.querySelector("#multiplayer-title").textContent =
      relay ? "Partida online" : "Partida P2P directa";
    document.querySelector("#multiplayer-help").textContent = relay
      ? "El relay de Cloudflare conecta la sala y admite hasta 16 jugadores."
      : "La conexión P2P directa admite a dos jugadores. Si la red la bloquea, usa el relay online.";
    document.querySelector("#create-room").textContent = relay ? "Crear sala online" : "Crear código P2P";
    document.querySelector("#join-room").textContent = relay ? "Unirse online" : "Unirse P2P";
    document.querySelector("#signaling-help").textContent = relay
      ? "El Worker de Cloudflare retransmite el juego; las salas sin actividad caducan a los 10 minutos."
      : "El Worker genera un código temporal; tras conectarse, el tráfico del juego va directamente entre ambos navegadores.";
  }

  const defaultBindings = {
    forward: "KeyW",
    backward: "KeyS",
    left: "KeyA",
    right: "KeyD",
    jump: "Space",
    sprint: "ShiftLeft",
    block: "Digit1",
    pistol: "Digit2",
    rifle: "Digit3",
    shotgun: "Digit4",
    melee: "KeyF",
    reload: "KeyR",
    inventory: "KeyE",
    smg: "Digit5",
    sniper: "Digit6"
  };
  const bindingLabels = {
    forward: "Avanzar",
    backward: "Retroceder",
    left: "Mover a la izquierda",
    right: "Mover a la derecha",
    jump: "Saltar",
    sprint: "Correr",
    block: "Modo bloques",
    pistol: "Seleccionar pistola",
    rifle: "Seleccionar rifle de asalto",
    shotgun: "Seleccionar escopeta",
    melee: "Golpe cuerpo a cuerpo",
    reload: "Recargar arma",
    inventory: "Abrir inventario",
    smg: "Seleccionar subfusil",
    sniper: "Seleccionar rifle de precisión"
  };

  function loadBindings() {
    const loaded = { ...defaultBindings };
    try {
      const saved = localStorage.getItem("voxel-bindings");
      if (!saved) return loaded;
      const parsed = JSON.parse(saved);
      const used = new Set();
      Object.keys(defaultBindings).forEach(action => {
        const code = parsed[action];
        if (typeof code === "string" && code && !used.has(code)) {
          loaded[action] = code;
          used.add(code);
        } else {
          used.add(loaded[action]);
        }
      });
    } catch (error) {
      console.error("No se pudieron leer los controles guardados.", error);
    }
    return loaded;
  }

  let bindings = loadBindings();

  function saveBindings() {
    try {
      localStorage.setItem("voxel-bindings", JSON.stringify(bindings));
    } catch (error) {
      console.error("No se pudieron guardar los controles.", error);
      toast("El navegador no permitió guardar los controles");
    }
  }

  function keyLabel(code) {
    if (code === "Space") return "Espacio";
    if (code === "ShiftLeft" || code === "ShiftRight") return "Mayús";
    if (code === "ControlLeft" || code === "ControlRight") return "Ctrl";
    if (code === "AltLeft" || code === "AltRight") return "Alt";
    if (code.startsWith("Key")) return code.slice(3);
    if (code.startsWith("Digit")) return code.slice(5);
    if (code.startsWith("Numpad")) return `Num ${code.slice(6)}`;
    return code;
  }

  function renderBindings() {
    bindingList.replaceChildren();
    document.querySelectorAll("[data-binding]").forEach(label => {
      label.textContent = keyLabel(bindings[label.dataset.binding]);
    });
    Object.keys(bindingLabels).forEach(action => {
      const row = document.createElement("div");
      row.className = "binding-row";
      const label = document.createElement("span");
      label.textContent = bindingLabels[action];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "binding-key";
      button.dataset.action = action;
      button.textContent = waitingForBinding === action ? "Pulsa una tecla…" : keyLabel(bindings[action]);
      button.addEventListener("click", () => {
        waitingForBinding = action;
        renderBindings();
      });
      row.append(label, button);
      bindingList.appendChild(row);
    });
  }

  function chooseWeapon(name) {
    selectedWeapon = name;
    document.querySelectorAll("[data-slot]").forEach(slot => {
      slot.classList.toggle("selected", slot.dataset.slot === name);
    });
    updateWeaponHud();
    updateViewModel();
  }

  function updateWeaponHud() {
    if (selectedWeapon === "block") {
      const block = blockTypes.find(item => item.id === selectedBlockType);
      const counts = JSON.parse(window.voxelInventory());
      ammoLabel.textContent = `${block.name} · ${counts[selectedBlockType]}`;
      document.querySelector("#selected-block-label").textContent = block.name;
      return;
    }
    ammoLabel.textContent = `${weaponSettings[selectedWeapon].label} · ${ammo[selectedWeapon]}/${magazines[selectedWeapon]} + ${reserveAmmo[selectedWeapon]}`;
  }

  function renderInventory() {
    const counts = JSON.parse(window.voxelInventory());
    const resources = JSON.parse(window.voxelResources());
    const resourceList = document.querySelector("#resource-list");
    const craftList = document.querySelector("#craft-list");
    const craftingStatus = document.querySelector("#crafting-status");
    resourceList.replaceChildren();
    ["Hierro", "Cobre", "Carbón"].forEach((name, index) => {
      const item = document.createElement("span");
      item.textContent = `${name} · ${resources[index]}`;
      resourceList.appendChild(item);
    });
    const nearTable = window.voxelNearCraftingTable();
    craftingStatus.textContent = nearTable
      ? "Mesa de creación cerca: puedes fabricar herramientas y armas."
      : "Coloca una mesa de creación y acércate para fabricar herramientas y armas.";
    craftList.replaceChildren();
    craftRecipes.forEach(recipe => {
      const row = document.createElement("div");
      row.className = "craft-row";
      const description = document.createElement("span");
      description.append(recipe.name);
      const cost = document.createElement("small");
      cost.textContent = recipe.cost;
      description.appendChild(cost);
      const craft = document.createElement("button");
      const created = ((recipe.id >= 2 && recipe.id <= 7) || recipe.id >= 12) &&
        window.voxelHasCrafted(recipe.id);
      craft.textContent = created ? "Creado" : recipe.id === 1 ? "Crear" : "Fabricar";
      craft.disabled = created || !window.voxelCanCraft(recipe.id);
      craft.addEventListener("click", () => {
        if (!window.voxelCraft(recipe.id)) return;
        const weapon = Object.keys(weaponSettings)
          .find(name => weaponSettings[name].recipe === recipe.id);
        if (weapon) ammo[weapon] = magazines[weapon];
        renderInventory();
        updateWeaponHud();
        toast(`${recipe.name} fabricad${recipe.id === 1 ? "a" : "o"}`);
      });
      row.append(description, craft);
      craftList.appendChild(row);
    });
    inventoryList.replaceChildren();
    blockTypes.forEach(block => {
      const row = document.createElement("div");
      row.className = "inventory-row";
      const description = document.createElement("span");
      description.textContent = `${block.icon} ${block.name} · ${counts[block.id]}`;
      const select = document.createElement("button");
      select.type = "button";
      select.textContent = selectedBlockType === block.id ? "Equipado" : "Equipar";
      select.disabled = selectedBlockType === block.id;
      select.addEventListener("click", () => {
        selectedBlockType = block.id;
        chooseWeapon("block");
        renderInventory();
      });
      row.append(description, select);
      inventoryList.appendChild(row);
    });
  }

  function updateViewModel() {
    while (viewModel.children.length) {
      const object = viewModel.children[0];
      viewModel.remove(object);
      if (object.geometry !== cube) object.geometry.dispose();
      if (!Object.values(materials).includes(object.material)) object.material.dispose();
    }
    if (selectedWeapon === "block") {
      const block = new THREE.Mesh(cube, materials[selectedBlockType]);
      block.scale.setScalar(0.22);
      viewModel.add(block);
      return;
    }
    const rifle = selectedWeapon === "rifle" || selectedWeapon === "smg" ||
      selectedWeapon === "sniper";
    const shotgun = selectedWeapon === "shotgun";
    const length = selectedWeapon === "sniper" ? 0.82
      : selectedWeapon === "smg" ? 0.38
        : rifle ? 0.55 : shotgun ? 0.43 : 0.25;
    const metal = new THREE.MeshStandardMaterial({ color: rifle ? 0x3f4b48 : 0x51534f, metalness: 0.35, roughness: 0.6 });
    const grip = new THREE.MeshStandardMaterial({ color: 0x503b2b, roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, length), metal);
    body.position.z = -0.08;
    viewModel.add(body);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, length * 0.82), metal);
    barrel.position.set(0, 0.025, -length * 0.55);
    viewModel.add(barrel);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.18, 0.1), grip);
    handle.position.set(0, -0.11, 0.015);
    viewModel.add(handle);
    if (rifle || shotgun) {
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.2), grip);
      stock.position.z = 0.18;
      viewModel.add(stock);
    }
  }

  function inputMask() {
    return (keys.has("forward") ? 1 : 0) | (keys.has("backward") ? 2 : 0) |
      (keys.has("left") ? 4 : 0) | (keys.has("right") ? 8 : 0) |
      (keys.has("sprint") ? 16 : 0) | (keys.has("jump") ? 32 : 0);
  }

  function look() {
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  }

  function drawMinimap() {
    minimapContext.clearRect(0, 0, MAP_SIZE, MAP_SIZE);
    minimapContext.fillStyle = "#48717a";
    minimapContext.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    const radius = 48;
    const cell = MAP_SIZE / (radius * 2);
    surface.forEach((block, key) => {
      const x = block.x;
      const z = block.z;
      if (Math.abs(x - state.x) > radius || Math.abs(z - state.z) > radius) return;
      const shade = Math.max(0.82, Math.min(1.12, 0.92 + block.y * 0.004));
      minimapContext.globalAlpha = shade;
      minimapContext.fillStyle = minimapColors[block.t] || "#59645b";
      minimapContext.fillRect(MAP_SIZE / 2 + (x - state.x) * cell,
        MAP_SIZE / 2 + (z - state.z) * cell, Math.ceil(cell), Math.ceil(cell));
    });
    minimapContext.globalAlpha = 1;
    minimapContext.save();
    minimapContext.translate(MAP_SIZE / 2, MAP_SIZE / 2);
    minimapContext.rotate(-yaw);
    minimapContext.fillStyle = "#fff6cb";
    minimapContext.strokeStyle = "#1e2922";
    minimapContext.lineWidth = 2;
    minimapContext.beginPath();
    minimapContext.moveTo(0, -7);
    minimapContext.lineTo(5, 6);
    minimapContext.lineTo(0, 3);
    minimapContext.lineTo(-5, 6);
    minimapContext.closePath();
    minimapContext.fill();
    minimapContext.stroke();
    minimapContext.restore();
    remotePlayers.forEach(avatar => {
      if (!avatar.visible) return;
      minimapContext.fillStyle = "#ff675e";
      minimapContext.beginPath();
      minimapContext.arc(MAP_SIZE / 2 + (avatar.position.x - state.x) * cell,
        MAP_SIZE / 2 + (avatar.position.z - state.z) * cell, 4, 0, Math.PI * 2);
      minimapContext.fill();
    });
  }

  function send(packet) {
    if (channel && channel.readyState === "open") channel.send(JSON.stringify(packet));
  }

  function sendWorldSnapshot() {
    const edits = JSON.parse(window.voxelEditHistory());
    for (let index = 0; index < edits.length; index += 200) {
      send({ type: "edits", edits: edits.slice(index, index + 200) });
    }
    send({ type: "pickup-history", ids: JSON.parse(window.voxelPickupHistory()) });
  }

  function sendPlayerState() {
    send({
      type: "state",
      x: state.x,
      y: state.y,
      z: state.z,
      yaw,
      health: state.health,
      world: worldDimensions
    });
  }

  function connected(dataChannel) {
    channel = dataChannel;
    channel.onopen = () => {
      localPlayerId = dataChannel.playerId || "self";
      lastRoomCount = dataChannel.peerCount || 1;
      connectionLabel.textContent = lanMode ? `● LAN ${lastRoomCount}/16`
        : dataChannel.isRelay ? `● Online ${lastRoomCount}/16` : "● P2P conectado";
      connectionLabel.style.color = "#bce77b";
      toast(lanMode ? "Conexión en red local establecida"
        : dataChannel.isRelay ? "Conexión online establecida" : "Conexión directa establecida");
      if (!lanMode) sendWorldSnapshot();
      sendPlayerState();
      if (playerSkinData) send({ type: "skin", data: playerSkinData });
    };
    channel.onclose = () => {
      connectionLabel.textContent = "● Desconectado";
      clearRemotePlayers();
      channel = null;
    };
    channel.onmessage = event => {
      if (typeof event.data !== "string" || event.data.length > 150_000) {
        toast("Se ignoró un mensaje P2P demasiado grande");
        return;
      }
      let packet;
      try {
        packet = JSON.parse(event.data);
      } catch (error) {
        console.error("Se ignoró un mensaje P2P no válido.", error);
        return;
      }
      if (packet.type === "player-joined" && typeof packet.playerId === "string") {
        if (dataChannel.role === "host") sendWorldSnapshot();
        sendPlayerState();
        if (playerSkinData) send({ type: "skin", data: playerSkinData });
        return;
      }
      if (packet.type === "player-left" && typeof packet.playerId === "string") {
        removeRemotePlayer(packet.playerId);
        return;
      }
      if (packet.type === "room-count" && Number.isInteger(packet.count)) {
        lastRoomCount = packet.count;
        connectionLabel.textContent = lanMode ? `● LAN ${lastRoomCount}/16`
          : `● Online ${lastRoomCount}/16`;
        return;
      }
      if (packet.type === "state" && Number.isFinite(packet.x) && Number.isFinite(packet.y) &&
          Number.isFinite(packet.z) && Number.isFinite(packet.yaw)) {
        if (Array.isArray(packet.world) && packet.world.some((size, index) => size !== worldDimensions[index])) {
          toast("El rival usa otro tamaño de mundo; volved a entrar con la misma dimensión.");
          return;
        }
        const playerId = packet.playerId || "peer";
        const avatar = getRemotePlayer(playerId);
        avatar.position.set(packet.x, packet.y - 1.65, packet.z);
        avatar.rotation.y = packet.yaw;
        avatar.visible = packet.health !== 0;
      } else if (packet.type === "melee" && Number.isFinite(packet.x) &&
          Number.isFinite(packet.y) && Number.isFinite(packet.z) &&
          (packet.target === localPlayerId || (!packet.playerId && !lanMode && packet.target === "peer"))) {
        window.voxelMeleeHit(packet.x, packet.y, packet.z, packet.sword === true);
      } else if (packet.type === "shot" && Number.isInteger(packet.weapon) &&
          packet.weapon >= 1 && packet.weapon <= 5 &&
          (packet.target === localPlayerId || (!packet.playerId && !lanMode && packet.target === "peer"))) {
        window.voxelWeaponHit(packet.weapon);
      } else if (packet.type === "edit" && Number.isInteger(packet.x) &&
          Number.isInteger(packet.y) && Number.isInteger(packet.z) &&
          typeof packet.place === "boolean" && Number.isInteger(packet.blockType) &&
          packet.blockType >= 1 && packet.blockType <= 15 &&
          (!packet.place || packet.blockType <= 6 || packet.blockType >= 10)) {
        window.voxelApplyEdit(packet.x, packet.y, packet.z, packet.place, packet.blockType);
        window.voxelRecordRemoteEdit(packet.x, packet.y, packet.z, packet.place, packet.blockType);
        renderWorld();
        updateWeaponHud();
      } else if (packet.type === "edits" && Array.isArray(packet.edits)) {
        packet.edits.forEach(edit => {
          if (edit && Number.isInteger(edit.x) && Number.isInteger(edit.y) &&
              Number.isInteger(edit.z) && typeof edit.place === "boolean" &&
              Number.isInteger(edit.type) && edit.type >= 1 && edit.type <= 15 &&
              (!edit.place || edit.type <= 6 || edit.type >= 10)) {
            window.voxelApplyEdit(edit.x, edit.y, edit.z, edit.place, edit.type);
          }
        });
        renderWorld();
        updateWeaponHud();
      } else if (packet.type === "pickup" && Number.isInteger(packet.id)) {
        window.voxelApplyPickup(packet.id);
        renderWorld();
      } else if (packet.type === "pickup-history" && Array.isArray(packet.ids)) {
        packet.ids.filter(Number.isInteger).forEach(window.voxelApplyPickup);
        renderWorld();
      } else if (packet.type === "skin" && typeof packet.data === "string" &&
          packet.data.startsWith("data:image/png;base64,") && packet.data.length <= 100_000) {
        const avatar = getRemotePlayer(packet.playerId || "peer");
        loadSkinImage(packet.data).then(image => {
          if (image.width !== 64 || (image.height !== 64 && image.height !== 32)) {
            throw new Error("La skin del jugador no tiene dimensiones 64×64 o 64×32");
          }
          applyAvatarSkin(image, avatar);
        }).catch(error => {
          console.error("No se pudo aplicar la skin recibida.", error);
          toast("No se pudo cargar la skin de un jugador");
        });
      } else if (packet.type === "skin" && packet.data === null) {
        applyAvatarSkin(null, getRemotePlayer(packet.playerId || "peer"));
      }
    };
  }

  function getSignalingBase() {
    const value = signalingUrlInput.value.trim().replace(/\/+$/, "");
    if (!value) throw new Error("Configura primero la URL del Worker");
    const url = new URL(value);
    if (url.protocol !== "https:" &&
        !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
      throw new Error("La URL del Worker debe usar HTTPS");
    }
    if (url.pathname !== "/" || url.search || url.hash) {
      throw new Error("Introduce la URL base del Worker, sin rutas ni parámetros");
    }
    return url.origin;
  }

  async function signalingRequest(path, options) {
    const response = await fetch(`${getSignalingBase()}${path}`, options);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(body.error || `Error del Worker (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return body;
  }

  function waitForIceGathering(connection) {
    if (connection.iceGatheringState === "complete") return Promise.resolve();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        connection.removeEventListener("icegatheringstatechange", onStateChange);
        reject(new Error("La recopilación de conexión P2P tardó demasiado"));
      }, 30_000);
      function onStateChange() {
        if (connection.iceGatheringState !== "complete") return;
        clearTimeout(timeout);
        connection.removeEventListener("icegatheringstatechange", onStateChange);
        resolve();
      }
      connection.addEventListener("icegatheringstatechange", onStateChange);
      onStateChange();
    });
  }

  function pollForAnswer(code, connection) {
    const expiresAt = Date.now() + 10 * 60 * 1000;
    const poll = async () => {
      while (activeInviteCode === code && peer === connection &&
          connection.connectionState !== "connected" && Date.now() < expiresAt) {
        try {
          const result = await signalingRequest(`/rooms/${code}/answer`);
          await connection.setRemoteDescription(result.answer);
          toast("Respuesta recibida. Conectando…");
          return;
        } catch (error) {
          if (error.status !== 404) throw error;
        }
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      if (activeInviteCode === code && connection.connectionState !== "connected") {
        throw new Error("El código ha caducado o no se recibió ninguna respuesta");
      }
    };
    poll().catch(error => {
      console.error("Falló la señalización de la partida.", error);
      toast(error.message);
    });
  }

  function createPeer(role) {
    const connection = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    peer = connection;
    connection.ondatachannel = event => {
      event.channel.role = role;
      connected(event.channel);
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "failed") toast("No se pudo conectar. Prueba crear una invitación nueva.");
    };
    return connection;
  }

  function createRelayPeer(socketUrl, role, code) {
    const socket = new WebSocket(socketUrl);
    let peerReady = false;
    let roomSettled = false;
    let resolveRoom;
    let rejectRoomPromise;
    let connectTimeout;
    const roomReady = role === "host"
      ? new Promise((resolve, reject) => {
        resolveRoom = resolve;
        rejectRoomPromise = reject;
      })
      : null;
    const dataChannel = {
      onopen: null,
      onclose: null,
      onmessage: null,
      roomReady,
      role,
      isRelay: true,
      playerId: null,
      peerCount: 0,
      send(data) {
        if (this.readyState !== "open") return;
        socket.send(data);
      },
      close() {
        socket.close();
      },
      get readyState() {
        if (socket.readyState === WebSocket.CLOSING || socket.readyState === WebSocket.CLOSED) {
          return "closed";
        }
        return peerReady ? "open" : "connecting";
      },
      get connectionState() {
        if (socket.readyState === WebSocket.CLOSING || socket.readyState === WebSocket.CLOSED) {
          return "closed";
        }
        return peerReady ? "connected" : "connecting";
      }
    };
    peer = dataChannel;

    function rejectPendingRoom(error) {
      if (role !== "host" || roomSettled) return;
      roomSettled = true;
      rejectRoomPromise(error);
    }

    connectTimeout = setTimeout(() => {
      if (socket.readyState !== WebSocket.CONNECTING) return;
      const error = new Error("Tiempo agotado al conectar con el servidor de partida");
      rejectPendingRoom(error);
      if (role === "join") toast(`No se pudo unir: ${error.message}`);
      socket.close();
    }, 10_000);
    socket.addEventListener("open", () => clearTimeout(connectTimeout));
    socket.addEventListener("message", event => {
      let packet;
      try {
        packet = JSON.parse(event.data);
      } catch {
        dataChannel.onmessage?.({ data: event.data });
        return;
      }
      if (packet && packet._relay === "room") {
        dataChannel.playerId = packet.id;
        dataChannel.peerCount = packet.count || 1;
        peerReady = true;
        dataChannel.onopen?.();
        if (!roomSettled) {
          roomSettled = true;
          resolveRoom(packet.code);
        }
      } else if (packet && packet._relay === "open") {
        dataChannel.playerId = packet.id;
        dataChannel.peerCount = packet.count || 1;
        peerReady = true;
        dataChannel.onopen?.();
        (packet.players || []).forEach(playerId => {
          if (typeof playerId === "string") {
            dataChannel.onmessage?.({ data: JSON.stringify({ type: "player-joined", playerId }) });
          }
        });
      } else if (packet && packet._relay === "player-joined") {
        dataChannel.onmessage?.({ data: JSON.stringify({ type: "player-joined", playerId: packet.id }) });
      } else if (packet && packet._relay === "player-left") {
        dataChannel.onmessage?.({ data: JSON.stringify({ type: "player-left", playerId: packet.id }) });
      } else if (packet && packet._relay === "room-count") {
        dataChannel.peerCount = packet.count;
        dataChannel.onmessage?.({ data: JSON.stringify({ type: "room-count", count: packet.count }) });
      } else if (packet && packet._relay === "message") {
        if (!packet.packet || typeof packet.packet !== "object") return;
        dataChannel.onmessage?.({
          data: JSON.stringify({ ...packet.packet, playerId: packet.playerId })
        });
      } else if (packet && packet._relay === "error") {
        const error = new Error(packet.message || "El servidor LAN rechazó la conexión");
        rejectPendingRoom(error);
        if (role === "join") toast(`No se pudo unir: ${error.message}`);
        socket.close();
      } else {
        dataChannel.onmessage?.({ data: event.data });
      }
    });

    socket.addEventListener("close", () => {
      clearTimeout(connectTimeout);
      peerReady = false;
      rejectPendingRoom(new Error("Se cerró la conexión con el servidor LAN"));
      dataChannel.onclose?.();
    });
    socket.addEventListener("error", () => {
      const error = new Error("No se pudo contactar con el servidor de partida");
      rejectPendingRoom(error);
      if (role === "join") toast(`No se pudo unir: ${error.message}`);
      socket.close();
    });

    return dataChannel;
  }

  function createLanPeer(role, code) {
    const url = new URL("/relay", location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    url.searchParams.set("role", role);
    if (code) url.searchParams.set("code", code);
    return createRelayPeer(url.toString(), role, code);
  }

  function createCloudflarePeer(role, code) {
    const url = new URL(`/game-rooms/${code}/relay`, getSignalingBase());
    url.protocol = "wss:";
    url.searchParams.set("role", role);
    return createRelayPeer(url.toString(), role, code);
  }

  async function createOffer() {
    let connection = null;
    try {
      if (peer && peer.connectionState !== "closed") {
        toast(lanMode ? "Ya hay una conexión LAN en curso o activa"
          : networkModeSelect.value === "relay"
            ? "Ya hay una conexión online en curso o activa"
            : "Ya hay una conexión P2P en curso o activa");
        return;
      }
      if (lanMode) {
        connection = createLanPeer("host");
        activeInviteCode = null;
        inviteCodeInput.value = "";
        connected(connection);
        const code = await connection.roomReady;
        if (peer !== connection) return;
        activeInviteCode = code;
        inviteCodeInput.value = code;
        toast("Sala LAN lista: comparte el código");
        return;
      }
      if (networkModeSelect.value === "relay") {
        getSignalingBase();
        const room = await signalingRequest("/game-rooms", { method: "POST" });
        connection = createCloudflarePeer("host", room.code);
        activeInviteCode = room.code;
        inviteCodeInput.value = room.code;
        connected(connection);
        await connection.roomReady;
        if (peer !== connection) return;
        toast("Sala online lista para 16 jugadores");
        return;
      }
      getSignalingBase();
      connection = createPeer("host");
      activeInviteCode = null;
      inviteCodeInput.value = "";
      const dataChannel = connection.createDataChannel("voxel-pvp", { ordered: true });
      dataChannel.role = "host";
      connected(dataChannel);
      await connection.setLocalDescription(await connection.createOffer());
      await waitForIceGathering(connection);
      const result = await signalingRequest("/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: connection.localDescription })
      });
      activeInviteCode = result.code;
      inviteCodeInput.value = result.code;
      toast("Código listo: compártelo antes de que caduque");
      pollForAnswer(result.code, connection);
    } catch (error) {
      activeInviteCode = null;
      if (connection && connection.connectionState !== "connected") {
        connection.close();
        if (peer === connection) peer = null;
        channel = null;
      }
      console.error("No se pudo crear la invitación.", error);
      toast(`No se pudo crear la sala: ${error.message}`);
    }
  }

  async function joinRoom() {
    let connection = null;
    try {
      const code = inviteCodeInput.value.trim().toUpperCase();
      if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {
        throw new Error("El código debe tener 8 caracteres (sin I, O, 0 ni 1)");
      }
      if (peer && peer.connectionState !== "closed") {
        throw new Error("Desconecta la partida actual antes de unirte a otra");
      }
      if (lanMode) {
        connection = createLanPeer("join", code);
        activeInviteCode = code;
        inviteCodeInput.value = code;
        connected(connection);
        toast("Conectando a la sala LAN…");
        return;
      }
      if (networkModeSelect.value === "relay") {
        getSignalingBase();
        connection = createCloudflarePeer("join", code);
        activeInviteCode = code;
        inviteCodeInput.value = code;
        connected(connection);
        toast("Conectando a la sala online…");
        return;
      }
      getSignalingBase();
      const room = await signalingRequest(`/rooms/${code}/offer`);
      connection = createPeer("guest");
      activeInviteCode = code;
      inviteCodeInput.value = code;
      await connection.setRemoteDescription(room.offer);
      await connection.setLocalDescription(await connection.createAnswer());
      await waitForIceGathering(connection);
      await signalingRequest(`/rooms/${code}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: connection.localDescription })
      });
      toast("Respuesta enviada automáticamente. Conectando…");
    } catch (error) {
      activeInviteCode = null;
      if (connection && connection.connectionState !== "connected") {
        connection.close();
        if (peer === connection) peer = null;
        channel = null;
      }
      console.error("No se pudo unir a la partida.", error);
      toast(`No se pudo unir: ${error.message}`);
    }
  }

  async function copyInviteCode() {
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(inviteCodeInput.value.trim())) {
      toast("Primero crea un código de invitación");
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteCodeInput.value.trim());
      toast("Código de invitación copiado");
    } catch (error) {
      toast(`No se pudo copiar: ${error.message}`);
    }
  }

  async function setPlayerSkin(data, persist) {
    if (typeof data !== "string" || !data.startsWith("data:image/png;base64,") ||
        data.length > 100_000) throw new Error("La skin PNG no es válida o es demasiado grande");
    const image = await loadSkinImage(data);
    if (image.width !== 64 || (image.height !== 64 && image.height !== 32)) {
      throw new Error("La imagen debe ser una skin PNG de 64×64 o 64×32");
    }
    if (data.length > 100_000) throw new Error("La skin es demasiado grande");
    if (persist) localStorage.setItem("voxel-player-skin", data);
    playerSkinData = data;
    skinPreview.src = data;
    skinPreview.hidden = false;
    send({ type: "skin", data });
  }

  async function importSkin(file) {
    if (!file) return;
    if (file.type !== "image/png" || file.size > 2_000_000) {
      toast("Elige un archivo PNG de menos de 2 MB");
      return;
    }
    try {
      const source = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("No se pudo leer el archivo PNG"));
        reader.readAsDataURL(file);
      });
      const image = await loadSkinImage(source);
      if (image.width !== 64 || (image.height !== 64 && image.height !== 32)) {
        throw new Error("La imagen debe medir 64×64 o 64×32 píxeles");
      }
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      canvas.getContext("2d").drawImage(image, 0, 0);
      await setPlayerSkin(canvas.toDataURL("image/png"), true);
      toast("Skin guardada en este navegador");
    } catch (error) {
      console.error("No se pudo importar la skin.", error);
      toast(`No se pudo importar: ${error.message}`);
    } finally {
      skinFileInput.value = "";
    }
  }

  async function loadSavedSkin() {
    try {
      const saved = localStorage.getItem("voxel-player-skin");
      if (saved) await setPlayerSkin(saved, false);
    } catch (error) {
      console.error("No se pudo restaurar la skin local.", error);
      toast(`No se pudo cargar la skin guardada: ${error.message}`);
    }
  }

  function resetPlayerSkin() {
    try {
      localStorage.removeItem("voxel-player-skin");
      playerSkinData = null;
      skinPreview.removeAttribute("src");
      skinPreview.hidden = true;
      send({ type: "skin", data: null });
      toast("Skin predeterminada restaurada");
    } catch (error) {
      console.error("No se pudo restablecer la skin.", error);
      toast(`No se pudo restablecer: ${error.message}`);
    }
  }

  function saveSignalingUrl() {
    try {
      const base = getSignalingBase();
      localStorage.setItem("voxel-signaling-url", base);
      signalingUrlInput.value = base;
      toast("URL del Worker guardada");
    } catch (error) {
      console.error("No se pudo guardar la URL del Worker.", error);
      toast(`URL no válida: ${error.message}`);
    }
  }

  function openMultiplayer() {
    multiplayerReturnToWelcome = !welcome.classList.contains("hidden");
    welcome.classList.add("hidden");
    document.exitPointerLock();
    document.querySelector("#multiplayer-panel").classList.remove("hidden");
  }

  function closeMultiplayer() {
    document.querySelector("#multiplayer-panel").classList.add("hidden");
    if (multiplayerReturnToWelcome) welcome.classList.remove("hidden");
    else if (hasEnteredGame) lockPointer();
  }

  function disconnectPeer() {
    const relayConnection = peer && peer.isRelay;
    activeInviteCode = null;
    if (peer) peer.close();
    peer = null;
    channel = null;
    clearRemotePlayers();
    localPlayerId = "self";
    connectionLabel.textContent = "● Solo";
    connectionLabel.style.color = "";
    toast(lanMode ? "Conexión LAN cerrada"
      : relayConnection ? "Conexión online cerrada" : "Conexión P2P cerrada");
  }

  function openInventory() {
    if (!hasEnteredGame) return;
    welcome.classList.add("hidden");
    document.querySelector("#multiplayer-panel").classList.add("hidden");
    controlsPanel.classList.add("hidden");
    document.exitPointerLock();
    keys.clear();
    firing = false;
    inventoryReturnToGame = true;
    renderInventory();
    inventoryPanel.classList.remove("hidden");
  }

  function closeInventory() {
    inventoryPanel.classList.add("hidden");
    if (inventoryReturnToGame) lockPointer();
  }

  function showControls() {
    controlsReturnToWelcome = !welcome.classList.contains("hidden");
    controlsReturnToMultiplayer = !document.querySelector("#multiplayer-panel").classList.contains("hidden");
    controlsReturnToGame = hasEnteredGame && !controlsReturnToWelcome && !controlsReturnToMultiplayer;
    welcome.classList.add("hidden");
    document.querySelector("#multiplayer-panel").classList.add("hidden");
    document.exitPointerLock();
    controlsPanel.classList.remove("hidden");
    renderBindings();
  }

  function closeControls() {
    controlsPanel.classList.add("hidden");
    if (controlsReturnToWelcome) welcome.classList.remove("hidden");
    else if (controlsReturnToMultiplayer) document.querySelector("#multiplayer-panel").classList.remove("hidden");
    else if (controlsReturnToGame) lockPointer();
  }

  function lockPointer() {
    if (isTouchDevice) return;
    try {
      const request = world.requestPointerLock();
      if (request && request.catch) request.catch(() => toast("El bloqueo del ratón requiere HTTPS o localhost"));
    } catch (error) {
      toast(`No se pudo capturar el ratón: ${error.message}`);
    }
  }

  function findAction(code) {
    return Object.keys(bindings).find(action => bindings[action] === code);
  }

  function selectBoundWeapon(action) {
    if (action === "block") {
      chooseWeapon(action);
      return;
    }
    if (!weaponSettings[action]) return;
    const recipe = weaponSettings[action].recipe;
    if (!window.voxelHasCrafted(recipe)) {
      toast(`Primero fabrica la ${weaponSettings[action].label.toLowerCase()} en una mesa`);
      return;
    }
    chooseWeapon(action);
  }

  function meleeAttack() {
    const target = Array.from(remotePlayers.entries()).find(([, avatar]) => {
      if (!avatar.visible) return false;
      const dx = avatar.position.x - state.x;
      const dy = avatar.position.y + 1.65 - state.y;
      const dz = avatar.position.z - state.z;
      return dx * dx + dy * dy + dz * dz <= 16;
    });
    if (!target) {
      toast(remotePlayers.size ? "Estás demasiado lejos" : "No hay rivales conectados");
      return;
    }
    send({
      type: "melee",
      target: target[0],
      x: state.x,
      y: state.y,
      z: state.z,
      sword: window.voxelHasCrafted(2)
    });
    toast("¡Golpe conectado!");
  }

  function reloadWeapon() {
    if (selectedWeapon === "block" || ammo[selectedWeapon] === magazines[selectedWeapon] || reloadTimer) return;
    const weapon = selectedWeapon;
    if (reserveAmmo[weapon] <= 0) {
      toast("Sin munición de reserva; busca una caja por el mundo");
      return;
    }
    toast(`Recargando ${weaponSettings[weapon].label.toLowerCase()}…`);
    reloadTimer = setTimeout(() => {
      const needed = magazines[weapon] - ammo[weapon];
      const loaded = Math.min(needed, reserveAmmo[weapon]);
      ammo[weapon] += loaded;
      reserveAmmo[weapon] -= loaded;
      reloadTimer = null;
      updateWeaponHud();
    }, weaponSettings[weapon].reload);
  }

  function drawTracer(endPoint, color) {
    const geometry = new THREE.BufferGeometry().setFromPoints([camera.position.clone(), endPoint]);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geometry, material);
    scene.add(line);
    setTimeout(() => {
      scene.remove(line);
      geometry.dispose();
      material.dispose();
    }, 90);
  }

  function shootWeapon(now) {
    if (selectedWeapon === "block" || state.health <= 0 || now < nextShotAt) return;
    const weapon = weaponSettings[selectedWeapon];
    if (ammo[selectedWeapon] <= 0) {
      reloadWeapon();
      return;
    }
    ammo[selectedWeapon] -= 1;
    nextShotAt = now + weapon.interval;
    updateWeaponHud();
    raycaster.setFromCamera(center, camera);
    const blockHit = raycaster.intersectObjects(blockGroup.children, false)[0];
    let avatarHit = null;
    let targetPlayerId = null;
    remotePlayers.forEach((avatar, playerId) => {
      if (!avatar.visible) return;
      const hit = raycaster.intersectObjects(avatar.children, false)[0];
      if (hit && (!avatarHit || hit.distance < avatarHit.distance)) {
        avatarHit = hit;
        targetPlayerId = playerId;
      }
    });
    const hitPlayer = avatarHit && avatarHit.distance <= weapon.range &&
      (!blockHit || avatarHit.distance < blockHit.distance);
    const tracerEnd = hitPlayer
      ? avatarHit.point
      : camera.position.clone().add(raycaster.ray.direction.clone().multiplyScalar(
        blockHit ? Math.min(blockHit.distance, weapon.range) : weapon.range
      ));
    drawTracer(tracerEnd, selectedWeapon === "shotgun" ? 0xffc777 : 0xffedb5);
    if (hitPlayer) {
      send({ type: "shot", weapon: weapon.id, target: targetPlayerId });
      toast(`${weapon.label}: impacto`);
    }
  }

  function editBlock(event) {
    const remove = event.button === 0;
    if (remove) {
      if (pendingBreakTimer) return;
      toast("Rompiendo bloque…");
      pendingBreakTimer = setTimeout(() => {
        pendingBreakTimer = null;
        applyBlockEdit(true);
      }, 500);
      return;
    }
    applyBlockEdit(false);
  }

  function applyBlockEdit(remove) {
    raycaster.setFromCamera(center, camera);
    const hit = raycaster.intersectObjects(blockGroup.children, false)[0];
    if (!hit || hit.distance > 6) return;
    const block = hit.object.userData.blocks[hit.instanceId];
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const bx = remove ? block.x : block.x + Math.round(normal.x);
    const by = remove ? block.y : block.y + Math.round(normal.y);
    const bz = remove ? block.z : block.z + Math.round(normal.z);
    const blockType = remove ? block.t : selectedBlockType;
    if (window.voxelEdit(bx, by, bz, !remove, blockType)) {
      worldSignature = "";
      renderWorld();
      send({ type: "edit", x: bx, y: by, z: bz, place: !remove, blockType });
      updateWeaponHud();
      if (!inventoryPanel.classList.contains("hidden")) renderInventory();
    }
  }

  document.querySelector("#create-room").addEventListener("click", createOffer);
  document.querySelector("#join-room").addEventListener("click", joinRoom);
  document.querySelector("#copy-code").addEventListener("click", copyInviteCode);
  document.querySelector("#save-signaling-url").addEventListener("click", saveSignalingUrl);
  inviteCodeInput.addEventListener("input", () => {
    inviteCodeInput.value = inviteCodeInput.value.toUpperCase()
      .replace(/[^ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g, "").slice(0, 8);
  });
  skinFileInput.addEventListener("change", () => importSkin(skinFileInput.files[0]));
  document.querySelector("#skin-reset").addEventListener("click", resetPlayerSkin);
  document.querySelector("#world-size").addEventListener("change", event => {
    const parameters = new URLSearchParams(location.search);
    parameters.set("world", event.target.value);
    location.search = parameters.toString();
  });
  networkModeSelect.addEventListener("change", updateNetworkModeUi);
  document.querySelector("#multiplayer-open").addEventListener("click", openMultiplayer);
  document.querySelector("#welcome-multiplayer").addEventListener("click", openMultiplayer);
  document.querySelector("#multiplayer-close").addEventListener("click", closeMultiplayer);
  document.querySelector("#multiplayer-disconnect").addEventListener("click", disconnectPeer);
  document.querySelector("#controls-open").addEventListener("click", showControls);
  document.querySelector("#controls-close").addEventListener("click", closeControls);
  document.querySelector("#controls-reset").addEventListener("click", () => {
    bindings = { ...defaultBindings };
    saveBindings();
    renderBindings();
  });
  document.querySelector("#minimap-toggle").addEventListener("change", event => {
    minimapWrapper.classList.toggle("hidden", !event.target.checked);
  });
  document.querySelector("#inventory-close").addEventListener("click", closeInventory);
  document.querySelector("#respawn").addEventListener("click", () => {
    window.voxelRespawn();
    state = JSON.parse(window.voxelTick(0, 0, yaw));
    deathScreenShown = false;
    deathPanel.classList.add("hidden");
    lockPointer();
  });

  document.querySelector("#play").addEventListener("click", () => {
    hasEnteredGame = true;
    welcome.classList.add("hidden");
    lockPointer();
  });

  document.addEventListener("mousemove", event => {
    if (document.pointerLockElement !== world) return;
    yaw -= event.movementX * 0.0022;
    pitch = Math.max(-1.35, Math.min(1.35, pitch - event.movementY * 0.0022));
  });

  document.addEventListener("keydown", event => {
    if (waitingForBinding) {
      event.preventDefault();
      if (event.code === "Escape") {
        waitingForBinding = null;
        renderBindings();
        return;
      }
      const conflict = Object.keys(bindings).find(action =>
        action !== waitingForBinding && bindings[action] === event.code
      );
      if (conflict) {
        toast(`Esa tecla ya está asignada a: ${bindingLabels[conflict]}`);
        return;
      }
      bindings[waitingForBinding] = event.code;
      waitingForBinding = null;
      saveBindings();
      renderBindings();
      return;
    }
    if (event.code === "Escape" && !inventoryPanel.classList.contains("hidden")) {
      closeInventory();
      return;
    }
    if (event.code === "Escape" && !controlsPanel.classList.contains("hidden")) {
      closeControls();
      return;
    }
    if (event.code === "Escape" && !document.querySelector("#multiplayer-panel").classList.contains("hidden")) {
      closeMultiplayer();
      return;
    }
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement) return;
    if (!hasEnteredGame || state.health <= 0 || !controlsPanel.classList.contains("hidden") ||
        !document.querySelector("#multiplayer-panel").classList.contains("hidden")) return;
    const action = findAction(event.code);
    if (!action) return;
    if (["forward", "backward", "left", "right", "jump", "sprint"].includes(action)) {
      keys.add(action);
      if (action === "jump") event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (action === "inventory") {
      event.preventDefault();
      if (inventoryPanel.classList.contains("hidden")) openInventory();
      else closeInventory();
      return;
    }
    selectBoundWeapon(action);
    if (action === "melee") meleeAttack();
    if (action === "reload") reloadWeapon();
  });

  document.addEventListener("keyup", event => {
    const action = findAction(event.code);
    if (action) keys.delete(action);
  });
  addEventListener("blur", () => {
    keys.clear();
    firing = false;
  });

  document.addEventListener("mousedown", event => {
    if (document.pointerLockElement !== world) return;
    if (event.button === 2) {
      editBlock(event);
      return;
    }
    if (event.button !== 0) return;
    if (selectedWeapon === "block") {
      editBlock(event);
    } else {
      firing = weaponSettings[selectedWeapon].automatic;
      shootWeapon(performance.now());
    }
  });
  document.addEventListener("mouseup", () => { firing = false; });
  document.addEventListener("contextmenu", event => event.preventDefault());

  document.querySelectorAll("[data-slot]").forEach(slot => {
    slot.addEventListener("click", () => selectBoundWeapon(slot.dataset.slot));
  });

  let touchLookPointer = null;
  let touchLookX = 0;
  let touchLookY = 0;
  world.addEventListener("pointerdown", event => {
    if (!hasEnteredGame || state.health <= 0 || !isTouchDevice || event.pointerType !== "touch" ||
        event.target.closest("#touch-controls")) return;
    touchLookPointer = event.pointerId;
    touchLookX = event.clientX;
    touchLookY = event.clientY;
    world.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  world.addEventListener("pointermove", event => {
    if (event.pointerId !== touchLookPointer) return;
    yaw -= (event.clientX - touchLookX) * 0.006;
    pitch = Math.max(-1.35, Math.min(1.35,
      pitch - (event.clientY - touchLookY) * 0.006));
    touchLookX = event.clientX;
    touchLookY = event.clientY;
  });
  const stopTouchLook = event => {
    if (event.pointerId === touchLookPointer) touchLookPointer = null;
  };
  world.addEventListener("pointerup", stopTouchLook);
  world.addEventListener("pointercancel", stopTouchLook);

  if (isTouchDevice) {
    touchControls.classList.remove("hidden");
    let movementPointer = null;
    function updateTouchMovement(event) {
      if (!hasEnteredGame || state.health <= 0) return;
      const bounds = movePad.getBoundingClientRect();
      const radius = bounds.width * 0.36;
      const dx = event.clientX - (bounds.left + bounds.width / 2);
      const dy = event.clientY - (bounds.top + bounds.height / 2);
      const distance = Math.min(radius, Math.hypot(dx, dy));
      const angle = Math.atan2(dy, dx);
      const offsetX = Math.cos(angle) * distance;
      const offsetY = Math.sin(angle) * distance;
      moveKnob.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
      ["forward", "backward", "left", "right"].forEach(action => keys.delete(action));
      if (offsetY < -radius * 0.24) keys.add("forward");
      if (offsetY > radius * 0.24) keys.add("backward");
      if (offsetX < -radius * 0.24) keys.add("left");
      if (offsetX > radius * 0.24) keys.add("right");
    }
    function resetTouchMovement() {
      movementPointer = null;
      moveKnob.style.transform = "translate(0, 0)";
      ["forward", "backward", "left", "right"].forEach(action => keys.delete(action));
    }
    movePad.addEventListener("pointerdown", event => {
      movementPointer = event.pointerId;
      movePad.setPointerCapture(event.pointerId);
      updateTouchMovement(event);
      event.preventDefault();
    });
    movePad.addEventListener("pointermove", event => {
      if (event.pointerId === movementPointer) updateTouchMovement(event);
    });
    movePad.addEventListener("pointerup", resetTouchMovement);
    movePad.addEventListener("pointercancel", resetTouchMovement);

    let touchMiningInterval = null;
    document.querySelectorAll("[data-touch]").forEach(button => {
      const action = button.dataset.touch;
      button.addEventListener("pointerdown", event => {
        event.preventDefault();
        if (!hasEnteredGame || state.health <= 0) return;
        if (action === "inventory") openInventory();
        else if (action === "jump") keys.add("jump");
        else if (action === "fire") {
          if (selectedWeapon !== "block" && weaponSettings[selectedWeapon]) {
            firing = weaponSettings[selectedWeapon].automatic;
            shootWeapon(performance.now());
          }
        } else if (action === "break" && selectedWeapon === "block") {
          editBlock({ button: 0 });
          touchMiningInterval = setInterval(() => {
            if (!pendingBreakTimer) editBlock({ button: 0 });
          }, 500);
        } else if (action === "place") applyBlockEdit(false);
        else if (action === "reload") reloadWeapon();
        else if (action === "melee") meleeAttack();
      });
      const release = event => {
        event.preventDefault();
        if (action === "jump") keys.delete("jump");
        if (action === "fire") firing = false;
        if (action === "break") {
          clearInterval(touchMiningInterval);
          touchMiningInterval = null;
        }
      };
      button.addEventListener("pointerup", release);
      button.addEventListener("pointercancel", release);
      button.addEventListener("lostpointercapture", release);
    });
  }

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  let previous = performance.now();
  function collectNearbyPickups() {
    Array.from(pickupMeshes.entries()).forEach(([id, mesh]) => {
      const dx = mesh.position.x - state.x;
      const dy = mesh.position.y - (state.y - 1.65);
      const dz = mesh.position.z - state.z;
      if (dx * dx + dy * dy + dz * dz > 2.25) return;
      const collected = window.voxelCollectPickup(id);
      if (!collected) return;
      const weapon = ammoWeaponNames[Math.floor(collected / 100) - 1];
      const amount = collected % 100;
      reserveAmmo[weapon] = Math.min(999, reserveAmmo[weapon] + amount);
      send({ type: "pickup", id });
      renderWorld();
      updateWeaponHud();
      toast(`Caja recogida: +${amount} ${weaponSettings[weapon].label.toLowerCase()}`);
    });
  }

  function frame(now) {
    const dt = Math.min((now - previous) / 1000, 0.05);
    previous = now;
    state = JSON.parse(window.voxelTick(dt, inputMask(), yaw));
    renderWorld();
    look();
    camera.position.set(state.x, state.y, state.z);
    collectNearbyPickups();
    if (firing && weaponSettings[selectedWeapon] && weaponSettings[selectedWeapon].automatic &&
        state.health > 0) shootWeapon(now);
    if (channel && channel.readyState === "open" && now - lastPacket > 100) {
      sendPlayerState();
      lastPacket = now;
    }
    document.querySelector("#health").textContent = `♥ ${state.health}`;
    if (state.health <= 0 && !deathScreenShown) {
      deathScreenShown = true;
      firing = false;
      keys.clear();
      document.exitPointerLock();
      deathPanel.classList.remove("hidden");
    }
    drawMinimap();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  window.startVoxelClient = () => {
    if (!window.voxelTick) {
      toast("No se pudo iniciar el motor Java. Recarga la página.");
      return;
    }
    renderWorld();
    renderBindings();
    updateWeaponHud();
    updateViewModel();
    loadSavedSkin();
    requestAnimationFrame(frame);
  };
})();
