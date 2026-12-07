(() => {
  const WORLD_SIZE = 96;
  const MAP_SIZE = 192;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9cc8d2);
  scene.fog = new THREE.Fog(0x9cc8d2, 35, 90);
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 120);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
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
    leaves: ""
  };
  const blockTypes = [
    { id: 1, name: "Césped", icon: "▰" },
    { id: 2, name: "Tierra", icon: "▰" },
    { id: 3, name: "Piedra", icon: "▦" },
    { id: 4, name: "Madera", icon: "▤" },
    { id: 5, name: "Arena", icon: "▰" },
    { id: 6, name: "Hojas", icon: "▧" }
  ];
  const textureLoader = new THREE.TextureLoader();
  const palette = {
    grass: 0x648f4b,
    dirt: 0x806044,
    stone: 0x777e7a,
    wood: 0x996c42,
    sand: 0xcbb77e,
    leaves: 0x4e7844
  };
  const textureNames = { 1: "grass", 2: "dirt", 3: "stone", 4: "wood", 5: "sand", 6: "leaves" };
  const materials = {};
  Object.keys(textureNames).forEach(id => {
    const name = textureNames[id];
    const material = new THREE.MeshStandardMaterial({ color: palette[name], roughness: 1 });
    if (texturePaths[name]) {
      textureLoader.load(texturePaths[name], texture => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestMipmapNearestFilter;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        material.map = texture;
        material.color.set(0xffffff);
        material.needsUpdate = true;
      }, undefined, error => console.error(`No se pudo cargar la textura ${texturePaths[name]}`, error));
    }
    materials[id] = material;
  });

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const blockGroup = new THREE.Group();
  scene.add(blockGroup);
  let worldSignature = "";
  const terrainCanvas = document.createElement("canvas");
  terrainCanvas.width = MAP_SIZE;
  terrainCanvas.height = MAP_SIZE;
  const terrainContext = terrainCanvas.getContext("2d");
  const minimap = document.querySelector("#minimap");
  const minimapContext = minimap.getContext("2d");
  const minimapColors = {
    1: "#709b50",
    2: "#8a694b",
    3: "#848b87",
    4: "#a77a4e",
    5: "#d3c18c",
    6: "#527a46"
  };
  let surface = [];

  function drawTerrainMap(blocks) {
    surface = new Array(WORLD_SIZE * WORLD_SIZE).fill(null);
    blocks.forEach(block => {
      const index = block.x * WORLD_SIZE + block.z;
      if (!surface[index] || block.y > surface[index].y) surface[index] = block;
    });
    terrainContext.fillStyle = "#48717a";
    terrainContext.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    const cell = MAP_SIZE / WORLD_SIZE;
    surface.forEach((block, index) => {
      if (!block) return;
      const x = Math.floor(index / WORLD_SIZE);
      const z = index % WORLD_SIZE;
      const shade = Math.max(0.82, Math.min(1.12, 0.92 + block.y * 0.018));
      terrainContext.fillStyle = minimapColors[block.t] || "#59645b";
      terrainContext.globalAlpha = shade;
      terrainContext.fillRect(x * cell, z * cell, Math.ceil(cell), Math.ceil(cell));
    });
    terrainContext.globalAlpha = 1;
  }

  function renderWorld() {
    const blocks = JSON.parse(window.voxelWorld());
    const signature = blocks.map(block => `${block.x},${block.y},${block.z},${block.t}`).join(";");
    if (signature === worldSignature) return;
    worldSignature = signature;
    blockGroup.clear();
    const groups = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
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

  const opponent = makeAvatar(0xd9684f);
  opponent.visible = false;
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
  const controlCluster = document.querySelector("#control-cluster");
  const controlsReveal = document.querySelector("#controls-reveal");
  const inventoryPanel = document.querySelector("#inventory-panel");
  const inventoryList = document.querySelector("#inventory-list");
  const inviteCodeInput = document.querySelector("#invite-code");
  const signalingUrlInput = document.querySelector("#signaling-url");
  const skinFileInput = document.querySelector("#skin-file");
  const skinPreview = document.querySelector("#skin-preview");
  let yaw = 0;
  let pitch = 0;
  let state = { x: WORLD_SIZE / 2, y: 8, z: WORLD_SIZE / 2, health: 100 };
  let peer = null;
  let channel = null;
  let lastPacket = 0;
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
  let controlsHideTimer = null;
  let selectedBlockType = 4;
  let activeInviteCode = null;
  let playerSkinData = null;
  const ammo = { pistol: 12, rifle: 30, shotgun: 6 };
  const magazines = { pistol: 12, rifle: 30, shotgun: 6 };
  const weaponSettings = {
    pistol: { id: 1, label: "Pistola", interval: 360, range: 32, reload: 700 },
    rifle: { id: 2, label: "Rifle de asalto", interval: 105, range: 48, reload: 1100 },
    shotgun: { id: 3, label: "Escopeta", interval: 760, range: 14, reload: 1050 }
  };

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
    inventory: "KeyE"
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
    inventory: "Abrir inventario"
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
    document.querySelector("#hint").textContent =
      `${keyLabel(bindings.left)} izquierda · ${keyLabel(bindings.right)} derecha · ` +
      `${keyLabel(bindings.inventory)} inventario · ${keyLabel(bindings.jump)} saltar`;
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
    ammoLabel.textContent = `${weaponSettings[selectedWeapon].label} · ${ammo[selectedWeapon]}/${magazines[selectedWeapon]}`;
  }

  function renderInventory() {
    const counts = JSON.parse(window.voxelInventory());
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
      const add = document.createElement("button");
      add.type = "button";
      add.className = "inventory-add";
      add.textContent = "+5";
      add.setAttribute("aria-label", `Añadir cinco bloques de ${block.name}`);
      add.addEventListener("click", () => {
        window.voxelAddBlocks(block.id, 5);
        renderInventory();
        updateWeaponHud();
      });
      row.append(description, select, add);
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
    const rifle = selectedWeapon === "rifle";
    const shotgun = selectedWeapon === "shotgun";
    const length = rifle ? 0.55 : shotgun ? 0.43 : 0.25;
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
    minimapContext.drawImage(terrainCanvas, 0, 0);
    const px = state.x / WORLD_SIZE * MAP_SIZE;
    const pz = state.z / WORLD_SIZE * MAP_SIZE;
    minimapContext.save();
    minimapContext.translate(px, pz);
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
    if (opponent.visible) {
      minimapContext.fillStyle = "#ff675e";
      minimapContext.beginPath();
      minimapContext.arc(opponent.position.x / WORLD_SIZE * MAP_SIZE, opponent.position.z / WORLD_SIZE * MAP_SIZE, 4, 0, Math.PI * 2);
      minimapContext.fill();
    }
  }

  function send(packet) {
    if (channel && channel.readyState === "open") channel.send(JSON.stringify(packet));
  }

  function connected(dataChannel) {
    channel = dataChannel;
    channel.onopen = () => {
      connectionLabel.textContent = "● P2P conectado";
      connectionLabel.style.color = "#bce77b";
      toast("Conexión directa establecida");
      const edits = JSON.parse(window.voxelEditHistory());
      for (let index = 0; index < edits.length; index += 200) {
        send({ type: "edits", edits: edits.slice(index, index + 200) });
      }
      if (playerSkinData) send({ type: "skin", data: playerSkinData });
    };
    channel.onclose = () => {
      connectionLabel.textContent = "● Desconectado";
      opponent.visible = false;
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
      if (packet.type === "state" && Number.isFinite(packet.x) && Number.isFinite(packet.y) &&
          Number.isFinite(packet.z) && Number.isFinite(packet.yaw)) {
        window.voxelOpponent(packet.x, packet.y, packet.z);
        opponent.position.set(packet.x, packet.y - 1.65, packet.z);
        opponent.rotation.y = packet.yaw;
        opponent.visible = true;
      } else if (packet.type === "melee" && Number.isFinite(packet.x) &&
          Number.isFinite(packet.y) && Number.isFinite(packet.z)) {
        window.voxelHit(packet.x, packet.y, packet.z);
      } else if (packet.type === "shot" && Number.isInteger(packet.weapon) &&
          packet.weapon >= 1 && packet.weapon <= 3) {
        window.voxelWeaponHit(packet.weapon);
      } else if (packet.type === "edit" && Number.isInteger(packet.x) &&
          Number.isInteger(packet.y) && Number.isInteger(packet.z) &&
          typeof packet.place === "boolean" && Number.isInteger(packet.blockType) &&
          packet.blockType >= 1 && packet.blockType <= 6) {
        window.voxelApplyEdit(packet.x, packet.y, packet.z, packet.place, packet.blockType);
        worldSignature = "";
        renderWorld();
      } else if (packet.type === "edits" && Array.isArray(packet.edits)) {
        packet.edits.forEach(edit => {
          if (edit && Number.isInteger(edit.x) && Number.isInteger(edit.y) &&
              Number.isInteger(edit.z) && typeof edit.place === "boolean" &&
              Number.isInteger(edit.type) && edit.type >= 1 && edit.type <= 6) {
            window.voxelApplyEdit(edit.x, edit.y, edit.z, edit.place, edit.type);
          }
        });
        worldSignature = "";
        renderWorld();
      } else if (packet.type === "skin" && typeof packet.data === "string" &&
          packet.data.startsWith("data:image/png;base64,") && packet.data.length <= 100_000) {
        loadSkinImage(packet.data).then(image => {
          if (image.width !== 64 || (image.height !== 64 && image.height !== 32)) {
            throw new Error("La skin del rival no tiene dimensiones 64×64 o 64×32");
          }
          applyAvatarSkin(image, opponent);
        }).catch(error => {
          console.error("No se pudo aplicar la skin recibida.", error);
          toast("No se pudo cargar la skin del rival");
        });
      } else if (packet.type === "skin" && packet.data === null) {
        applyAvatarSkin(null, opponent);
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

  function createPeer() {
    const connection = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }] });
    peer = connection;
    connection.ondatachannel = event => connected(event.channel);
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "failed") toast("No se pudo conectar. Prueba crear una invitación nueva.");
    };
    return connection;
  }

  async function createOffer() {
    let connection = null;
    try {
      if (peer && peer.connectionState !== "closed") {
        toast("Ya hay una conexión P2P en curso o activa");
        return;
      }
      getSignalingBase();
      connection = createPeer();
      activeInviteCode = null;
      inviteCodeInput.value = "";
      connected(connection.createDataChannel("voxel-pvp", { ordered: true }));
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
      console.error("No se pudo crear el código P2P.", error);
      toast(`No se pudo crear el código: ${error.message}`);
    }
  }

  async function joinRoom() {
    let connection = null;
    try {
      getSignalingBase();
      const code = inviteCodeInput.value.trim().toUpperCase();
      if (!/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {
        throw new Error("El código debe tener 8 caracteres (sin I, O, 0 ni 1)");
      }
      if (peer && peer.connectionState !== "closed") {
        throw new Error("Desconecta la partida actual antes de unirte a otra");
      }
      const room = await signalingRequest(`/rooms/${code}/offer`);
      connection = createPeer();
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
    applyAvatarSkin(image, opponent);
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
      applyAvatarSkin(null, opponent);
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
    activeInviteCode = null;
    if (peer) peer.close();
    peer = null;
    channel = null;
    opponent.visible = false;
    connectionLabel.textContent = "● Solo";
    connectionLabel.style.color = "";
    toast("Conexión P2P cerrada");
  }

  function scheduleControlsHide() {
    clearTimeout(controlsHideTimer);
    controlCluster.classList.remove("controls-faded");
    controlsReveal.classList.add("hidden");
    controlsHideTimer = setTimeout(() => {
      controlCluster.classList.add("controls-faded");
      controlsReveal.classList.remove("hidden");
    }, 15 * 60 * 1000);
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
    if (action === "block" || weaponSettings[action]) chooseWeapon(action);
  }

  function meleeAttack() {
    if (window.voxelAttack()) {
      send({ type: "melee", x: state.x, y: state.y, z: state.z });
      toast("¡Golpe conectado!");
    } else {
      toast(opponent.visible ? "Estás demasiado lejos" : "No hay rivales conectados");
    }
  }

  function reloadWeapon() {
    if (selectedWeapon === "block" || ammo[selectedWeapon] === magazines[selectedWeapon] || reloadTimer) return;
    const weapon = selectedWeapon;
    toast(`Recargando ${weaponSettings[weapon].label.toLowerCase()}…`);
    reloadTimer = setTimeout(() => {
      ammo[weapon] = magazines[weapon];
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
    if (selectedWeapon === "block" || now < nextShotAt) return;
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
    const avatarHit = opponent.visible ? raycaster.intersectObjects(opponent.children, false)[0] : null;
    const hitPlayer = avatarHit && avatarHit.distance <= weapon.range &&
      (!blockHit || avatarHit.distance < blockHit.distance);
    const tracerEnd = hitPlayer
      ? avatarHit.point
      : camera.position.clone().add(raycaster.ray.direction.clone().multiplyScalar(
        blockHit ? Math.min(blockHit.distance, weapon.range) : weapon.range
      ));
    drawTracer(tracerEnd, selectedWeapon === "shotgun" ? 0xffc777 : 0xffedb5);
    if (hitPlayer) {
      send({ type: "shot", weapon: weapon.id });
      toast(`${weapon.label}: impacto`);
    }
  }

  function editBlock(event) {
    raycaster.setFromCamera(center, camera);
    const hit = raycaster.intersectObjects(blockGroup.children, false)[0];
    if (!hit || hit.distance > 6) return;
    const block = hit.object.userData.blocks[hit.instanceId];
    const remove = event.button === 0;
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
  document.querySelector("#controls-reveal").addEventListener("click", scheduleControlsHide);
  document.querySelector("#inventory-close").addEventListener("click", closeInventory);

  document.querySelector("#play").addEventListener("click", () => {
    hasEnteredGame = true;
    welcome.classList.add("hidden");
    scheduleControlsHide();
    lockPointer();
  });

  document.addEventListener("pointerlockchange", () => {
    if (document.pointerLockElement === world) {
      document.querySelector("#hint").textContent =
        `${keyLabel(bindings.left)} izquierda · ${keyLabel(bindings.right)} derecha · ` +
        `${keyLabel(bindings.inventory)} inventario · ratón mirar/disparar · clic der. construir · Esc liberar`;
    }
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
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    if (!hasEnteredGame || !controlsPanel.classList.contains("hidden") ||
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
      firing = selectedWeapon === "rifle";
      shootWeapon(performance.now());
    }
  });
  document.addEventListener("mouseup", () => { firing = false; });
  document.addEventListener("contextmenu", event => event.preventDefault());

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  let previous = performance.now();
  function frame(now) {
    const dt = Math.min((now - previous) / 1000, 0.05);
    previous = now;
    state = JSON.parse(window.voxelTick(dt, inputMask(), yaw));
    look();
    camera.position.set(state.x, state.y, state.z);
    if (firing && selectedWeapon === "rifle") shootWeapon(now);
    if (channel && channel.readyState === "open" && now - lastPacket > 100) {
      send({ type: "state", x: state.x, y: state.y, z: state.z, yaw });
      lastPacket = now;
    }
    document.querySelector("#health").textContent = `♥ ${state.health}`;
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
