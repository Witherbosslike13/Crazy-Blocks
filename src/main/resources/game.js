<<<<<<< HEAD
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
  scene.fog = new THREE.Fog(0x9cc8d2, 34, 62);
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 72);
  const renderer = new THREE.WebGLRenderer({ antialias: !isTouchDevice, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isTouchDevice ? 1 : 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.querySelector("#world").appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xe5f4ff, 0x49513a, 2.0));
  const sun = new THREE.DirectionalLight(0xffefcf, 2.3);
  sun.position.set(-12, 30, 15);
  sun.castShadow = false;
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
    gravel: "",
    crystal: ""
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
    { id: 15, name: "Grava", icon: "▰" },
    { id: 16, name: "Cristal", icon: "◇" }
  ];
  const textureLoader = new THREE.TextureLoader();
  const textureNames = {
    1: "grass", 2: "dirt", 3: "stone", 4: "wood", 5: "sand", 6: "leaves",
    7: "iron", 8: "copper", 9: "coal", 10: "craftingTable",
    11: "planks", 12: "cobblestone", 13: "brick", 14: "glass", 15: "gravel", 16: "crystal"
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
    gravel: ["#8d8779", "#a29b8c", "#716b60"],
    crystal: ["#62d9d4", "#9bf3e7", "#49a9c5"]
  };

  function makeBlockTexture(name) {
    const canvas = document.createElement("canvas");
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    const colors = textureColors[name];
    let seed = name.split("").reduce((value, char) => value * 31 + char.charCodeAt(0), 7);
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const mineralColors = {
      iron: ["#b9afa0", "#d2c8b7", "#887e70"],
      copper: ["#d28459", "#a95d3d", "#e09a67"],
      coal: ["#303433", "#171b1a", "#4a504e"]
    };
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const noise = random();
        if (name === "leaves" && noise < 0.18) continue;
        let color = colors[Math.floor(noise * colors.length)];
        if (mineralColors[name]) {
          color = ["#555b58", "#686e6a", "#777d78", "#484e4b"][Math.floor(random() * 4)];
        }
        if (name === "wood" && (x % 10 === 2 || x % 10 === 3)) color = "#69472f";
        if (name === "craftingTable" && (x === 0 || y === 0 || x === size - 1 || y === size - 1)) {
          color = "#62452f";
        }
        if (name === "planks" && y % 8 === 0) color = "#785638";
        if (name === "brick" && (y % 10 === 0 || (x + (y % 20 < 10 ? 0 : size / 2)) % size === 0)) {
          color = "#6e4034";
        }
        if (name === "glass" && (x % 16 === 3 || y % 16 === 3)) color = "#e0f0ea";
        const match = /^#([0-9a-f]{6})$/i.exec(color);
        if (match && name !== "glass" && name !== "crystal") {
          const hex = match[1];
          const lift = Math.round((random() - 0.52) * (name === "wood" ? 30 : 42));
          const channels = [0, 2, 4].map(offset => Math.max(0, Math.min(255,
            parseInt(hex.slice(offset, offset + 2), 16) + lift)));
          color = `rgb(${channels[0]}, ${channels[1]}, ${channels[2]})`;
        }
        context.fillStyle = color;
        context.fillRect(x, y, 1, 1);
      }
    }
    if (name === "gravel") {
      const pebbleColors = ["#c0b9a7", "#716d64", "#9b9485", "#d1c9b5", "#5e5b54"];
      for (let index = 0; index < 115; index++) {
        const x = random() * size;
        const y = random() * size;
        const radiusX = 1.5 + random() * 3.2;
        const radiusY = 1.2 + random() * 2.5;
        context.fillStyle = pebbleColors[Math.floor(random() * pebbleColors.length)];
        context.beginPath();
        context.ellipse(x, y, radiusX, radiusY, random() * Math.PI, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#e0d9c8";
        context.fillRect(Math.floor(x - 1), Math.floor(y - 1), 1, 1);
      }
    } else if (name === "stone" || mineralColors[name]) {
      context.lineWidth = 1;
      for (let index = 0; index < (name === "stone" ? 18 : 10); index++) {
        const x = random() * size;
        const y = random() * size;
        context.strokeStyle = random() > 0.5 ? "#454b48" : "#a0a49e";
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + (random() - 0.5) * 10, y + 2 + random() * 7);
        context.stroke();
      }
    } else if (name === "crystal") {
      for (let index = 0; index < 12; index++) {
        const x = random() * size;
        const y = random() * size;
        const radius = 3 + random() * 8;
        context.fillStyle = index % 2 ? "#b0fff0" : "#267c9c";
        context.beginPath();
        context.moveTo(x, y - radius);
        context.lineTo(x + radius * 0.55, y - radius * 0.2);
        context.lineTo(x + radius * 0.35, y + radius);
        context.lineTo(x - radius * 0.4, y + radius * 0.45);
        context.lineTo(x - radius * 0.55, y - radius * 0.15);
        context.closePath();
        context.fill();
        context.strokeStyle = "#d2fff5";
        context.lineWidth = 1;
        context.stroke();
      }
      if (mineralColors[name]) {
        for (let index = 0; index < 32; index++) {
          const x = 2 + random() * (size - 4);
          const y = 2 + random() * (size - 4);
          const radius = 1.8 + random() * 3.1;
          context.fillStyle = mineralColors[name][Math.floor(random() * mineralColors[name].length)];
          context.beginPath();
          context.ellipse(x, y, radius, radius * (0.55 + random() * 0.7), random(), 0, Math.PI * 2);
          context.fill();
          context.fillStyle = "#eee8d8";
          context.fillRect(Math.floor(x - 1), Math.floor(y - 1), 1, 1);
        }
      }
    }
    if (["wood", "planks", "craftingTable"].includes(name)) {
      context.globalAlpha = 0.22;
      for (let i = 0; i < 28; i++) {
        const x = random() * size;
        const y = random() * size;
        context.strokeStyle = i % 2 ? "#382719" : "#f0c58a";
        context.lineWidth = random() > 0.75 ? 2 : 1;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + (random() - 0.5) * 3, y + 4 + random() * 14);
        context.stroke();
      }
      context.globalAlpha = 1;
    }
    if (["dirt", "grass", "sand"].includes(name)) {
      for (let i = 0; i < 42; i++) {
        context.fillStyle = i % 2 ? "rgba(28,25,18,.22)" : "rgba(235,220,177,.22)";
        context.fillRect(Math.floor(random() * size), Math.floor(random() * size),
          1 + Math.floor(random() * 2), 1 + Math.floor(random() * 2));
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    return texture;
  }

  function makeToolTexture(kind) {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext("2d");
    const palettes = {
      handle: ["#77502f", "#96683c", "#b18450", "#5c402c"],
      stone: ["#777d79", "#939995", "#555c59", "#a4a8a2"],
      iron: ["#606966", "#9ba6a2", "#d2d7cf", "#414a49"]
    };
    let seed = kind.split("").reduce((value, char) => value * 37 + char.charCodeAt(0), 29);
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        let color = palettes[kind][Math.floor(random() * palettes[kind].length)];
        if (kind === "handle" && (x % 12 === 3 || x % 12 === 4)) color = "#493523";
        if (kind === "iron" && (x + y) % 17 < 2) color = "#e2e5df";
        context.fillStyle = color;
        context.fillRect(x, y, 1, 1);
      }
    }
    if (kind === "handle") {
      context.strokeStyle = "#d2a66b";
      context.lineWidth = 2;
      for (let y = 8; y < 64; y += 16) {
        context.beginPath();
        context.moveTo(2, y);
        context.bezierCurveTo(20, y - 5, 42, y + 5, 62, y - 2);
        context.stroke();
      }
      context.fillStyle = "#4a3322";
      context.beginPath();
      context.ellipse(43, 42, 4, 2.5, 0.2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.strokeStyle = kind === "iron" ? "#e6ebe7" : "#b4bab5";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(8, 48);
      context.lineTo(22, 38);
      context.lineTo(32, 40);
      context.lineTo(54, 15);
      context.stroke();
      context.strokeStyle = "#3e4643";
      context.beginPath();
      context.moveTo(10, 52);
      context.lineTo(24, 42);
      context.lineTo(33, 44);
      context.lineTo(57, 19);
      context.stroke();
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
      emissive: name === "crystal" ? 0x167487 : 0x000000,
      emissiveIntensity: name === "crystal" ? 0.38 : 0,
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
  const toolMaterials = {
    handle: new THREE.MeshStandardMaterial({ map: makeToolTexture("handle"), roughness: 0.88 }),
    wood: new THREE.MeshStandardMaterial({ map: makeToolTexture("handle"), roughness: 0.9 }),
    stone: new THREE.MeshStandardMaterial({ map: makeToolTexture("stone"), roughness: 0.92 }),
    iron: new THREE.MeshStandardMaterial({
      map: makeToolTexture("iron"), metalness: 0.72, roughness: 0.34
    })
  };
  const firearmMaterials = {
    receiver: new THREE.MeshStandardMaterial({ color: 0x303735, metalness: 0.62, roughness: 0.38 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x6a7470, metalness: 0.82, roughness: 0.28 }),
    polymer: new THREE.MeshStandardMaterial({ color: 0x222927, metalness: 0.05, roughness: 0.82 }),
    optic: new THREE.MeshStandardMaterial({ color: 0x3f584e, metalness: 0.44, roughness: 0.32 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb8914c, metalness: 0.68, roughness: 0.3 })
  };

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const blockGroup = new THREE.Group();
  scene.add(blockGroup);
  const miningOverlay = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({
    color: 0xf0f0d0, wireframe: true, transparent: true, opacity: 0.15, depthTest: true
  }));
  miningOverlay.visible = false;
  scene.add(miningOverlay);
  const breakParticles = [];
  const pickupGroup = new THREE.Group();
  scene.add(pickupGroup);
  const dropGroup = new THREE.Group();
  scene.add(dropGroup);
  const fallingGroup = new THREE.Group();
  scene.add(fallingGroup);
  const fallingMeshes = new Map();
  const dropGeometry = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  const dropRingGeometry = new THREE.TorusGeometry(0.27, 0.018, 6, 24);
  const dropRingMaterial = new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.9 });
  const muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd98b, transparent: true, opacity: 0.9 }));
  muzzleFlash.visible = false;
  scene.add(muzzleFlash);
  const pickupMaterials = [
    new THREE.MeshStandardMaterial({ color: 0xe9c55d, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x84b9a2, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0xe58b52, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x6da968, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0xd89057, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0xe77973, roughness: 0.6 })
  ];
  const crateHardware = new THREE.MeshStandardMaterial({ color: 0x555d5b, metalness: 0.72, roughness: 0.42 });
  const crateMarking = new THREE.MeshStandardMaterial({ color: 0xf3ead1, roughness: 0.85 });
  const bulletGeometry = new THREE.CylinderGeometry(0.018, 0.022, 0.08, 6);
  const bulletMetal = new THREE.MeshStandardMaterial({ color: 0xcaa75a, metalness: 0.62, roughness: 0.45 });

  function makeAmmoCrate(pickup) {
    const group = new THREE.Group();
    const wood = materials[4];
    const planks = materials[11];
    const accent = pickupMaterials[pickup.weapon - 1] || pickupMaterials[0];
    function board(width, height, depth, x, y, z, material) {
      const mesh = new THREE.Mesh(cube, material);
      mesh.scale.set(width, height, depth);
      mesh.position.set(x, y, z);
      group.add(mesh);
      return mesh;
    }

    board(0.82, 0.1, 0.13, 0, 0.06, -0.24, wood);
    board(0.82, 0.1, 0.13, 0, 0.06, 0.24, wood);
    [-0.23, 0, 0.23].forEach(z => board(0.82, 0.065, 0.18, 0, 0.145, z, planks));
    board(0.68, 0.43, 0.62, 0, 0.395, 0, planks);
    [-0.27, 0, 0.27].forEach(x => {
      board(0.065, 0.45, 0.035, x, 0.395, 0.33, wood);
      board(0.065, 0.45, 0.035, x, 0.395, -0.33, wood);
      board(0.035, 0.45, 0.065, 0.35, 0.395, x, wood);
      board(0.035, 0.45, 0.065, -0.35, 0.395, x, wood);
    });
    [-0.19, 0.19].forEach(y => {
      board(0.7, 0.055, 0.04, 0, 0.395 + y, 0.35, wood);
      board(0.7, 0.055, 0.04, 0, 0.395 + y, -0.35, wood);
      board(0.04, 0.055, 0.68, 0.36, 0.395 + y, 0, wood);
      board(0.04, 0.055, 0.68, -0.36, 0.395 + y, 0, wood);
    });
    [-0.22, 0, 0.22].forEach(x => board(0.2, 0.055, 0.68, x, 0.65, 0, planks));
    [-0.27, 0.27].forEach(x => {
      board(0.035, 0.48, 0.025, x, 0.395, 0.375, crateHardware);
      board(0.035, 0.48, 0.025, x, 0.395, -0.375, crateHardware);
      board(0.025, 0.48, 0.035, 0.375, 0.395, x, crateHardware);
      board(0.025, 0.48, 0.035, -0.375, 0.395, x, crateHardware);
    });
    board(0.21, 0.15, 0.025, 0, 0.4, 0.378, accent);
    if (pickup.weapon === 6) {
      board(0.045, 0.12, 0.012, 0, 0.4, 0.397, crateMarking);
      board(0.12, 0.045, 0.012, 0, 0.4, 0.397, crateMarking);
    } else {
      [-0.055, 0, 0.055].forEach(x => {
        const bullet = new THREE.Mesh(bulletGeometry, bulletMetal);
        bullet.position.set(x, 0.4, 0.4);
        bullet.rotation.x = Math.PI / 2;
        group.add(bullet);
      });
    }
    return group;
  }
  const pickupMeshes = new Map();
  const dropMeshes = new Map();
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
    15: "#8d8779",
    16: "#62d9d4"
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
    renderDrops();
    worldSignature = revision;
  }

  function renderFallingBlocks(dt = 0) {
    if (!window.voxelFallingBlocks) return;
    const active = new Set();
    JSON.parse(window.voxelFallingBlocks()).forEach(block => {
      active.add(block.id);
      let mesh = fallingMeshes.get(block.id);
      if (!mesh) {
        mesh = new THREE.Mesh(cube, materials[block.t]);
        mesh.userData.phase = (block.id % 97) * 0.065;
        fallingMeshes.set(block.id, mesh);
        fallingGroup.add(mesh);
      }
      mesh.position.set(block.x + 0.5, block.y + 0.5, block.z + 0.5);
      mesh.rotation.z = Math.sin(performance.now() * 0.006 + mesh.userData.phase) * 0.08;
      mesh.rotation.x = Math.cos(performance.now() * 0.004 + mesh.userData.phase) * 0.06;
    });
    Array.from(fallingMeshes.entries()).forEach(([id, mesh]) => {
      if (active.has(id)) return;
      fallingGroup.remove(mesh);
      fallingMeshes.delete(id);
    });
  }

  function renderPickups() {
    pickupGroup.clear();
    pickupMeshes.clear();
    JSON.parse(window.voxelPickups()).forEach(pickup => {
      const mesh = makeAmmoCrate(pickup);
      mesh.position.set(pickup.x, pickup.y, pickup.z);
      mesh.rotation.y = Math.PI / 10;
      mesh.userData.pickup = pickup;
      pickupMeshes.set(pickup.id, mesh);
      pickupGroup.add(mesh);
    });
  }

  function renderDrops() {
    dropGroup.clear();
    dropMeshes.clear();
    const clusters = [];
    const bins = new Map();
    const cellSize = 1.5;
    JSON.parse(window.voxelDrops()).forEach(drop => {
      if (!Number.isInteger(drop.type) || !materials[drop.type]) return;
      const cellX = Math.floor(drop.x / cellSize);
      const cellY = Math.floor(drop.y / cellSize);
      const cellZ = Math.floor(drop.z / cellSize);
      let cluster = null;
      for (let offsetX = -1; offsetX <= 1 && !cluster; offsetX++) {
        for (let offsetY = -1; offsetY <= 1 && !cluster; offsetY++) {
          for (let offsetZ = -1; offsetZ <= 1 && !cluster; offsetZ++) {
            const candidates = bins.get(`${drop.type}:${cellX + offsetX}:${cellY + offsetY}:${cellZ + offsetZ}`) || [];
            cluster = candidates.find(candidate => candidate.amount + drop.amount <= 64 &&
              (candidate.x - drop.x) ** 2 + (candidate.y - drop.y) ** 2 +
              (candidate.z - drop.z) ** 2 <= 2.25) || null;
          }
        }
      }
      if (cluster) {
        const oldCount = cluster.items.length;
        cluster.x = (cluster.x * oldCount + drop.x) / (oldCount + 1);
        cluster.y = (cluster.y * oldCount + drop.y) / (oldCount + 1);
        cluster.z = (cluster.z * oldCount + drop.z) / (oldCount + 1);
        cluster.amount += drop.amount;
        cluster.items.push(drop);
      } else {
        cluster = { key: drop.id, type: drop.type, amount: drop.amount,
          x: drop.x, y: drop.y, z: drop.z, items: [drop] };
        clusters.push(cluster);
      }
      const bucketKey = `${drop.type}:${cellX}:${cellY}:${cellZ}`;
      if (!bins.has(bucketKey)) bins.set(bucketKey, []);
      if (!bins.get(bucketKey).includes(cluster)) bins.get(bucketKey).push(cluster);
    });

    clusters.forEach(cluster => {
      const group = new THREE.Group();
      const visualItems = Math.min(3, cluster.amount);
      for (let index = 0; index < visualItems; index++) {
        const item = new THREE.Mesh(dropGeometry, materials[cluster.type]);
        item.position.set((index - (visualItems - 1) / 2) * 0.1, index * 0.045, 0);
        group.add(item);
      }
      const ring = new THREE.Mesh(dropRingGeometry, dropRingMaterial);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.2;
      group.add(ring);
      group.position.set(cluster.x, cluster.y, cluster.z);
      group.rotation.y = Math.PI / 4;
      group.userData.drops = cluster.items;
      group.userData.baseY = cluster.y;
      group.userData.seed = cluster.key;
      group.userData.createdAt = performance.now();
      dropMeshes.set(cluster.key, group);
      dropGroup.add(group);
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
    const bodySkinRegions = [
      [28, 20, 4, 12], [16, 20, 4, 12], [20, 16, 8, 4],
      [28, 16, 8, 4], [32, 20, 8, 12], [20, 20, 8, 12]
    ];
    const headSkinRegions = [
      [0, 8, 8, 8], [16, 8, 8, 8], [8, 0, 8, 8],
      [16, 0, 8, 8], [24, 8, 8, 8], [8, 8, 8, 8]
    ];
    const repeatedRegion = (x, y, width, height) =>
      Array.from({ length: 6 }, () => [x, y, width, height]);
    const specs = [
      { size: [0.55, 0.8, 0.34], position: [0, 0.65, 0], color, regions: bodySkinRegions },
      { size: [0.43, 0.43, 0.43], position: [0, 1.28, 0], color: 0xd8b38a, regions: headSkinRegions },
      { size: [0.24, 0.74, 0.28], position: [-0.4, 0.82, 0], color, regions: repeatedRegion(40, 20, 4, 12) },
      { size: [0.24, 0.74, 0.28], position: [0.4, 0.82, 0], color, regions: repeatedRegion(32, 52, 4, 12) },
      { size: [0.25, 0.7, 0.3], position: [-0.15, 0.35, 0], color: 0x39443e, regions: repeatedRegion(0, 20, 4, 12) },
      { size: [0.25, 0.7, 0.3], position: [0.15, 0.35, 0], color: 0x39443e, regions: repeatedRegion(16, 52, 4, 12) }
    ];
    group.userData.skinParts = specs.map(spec => {
      const base = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 1 });
      const overlayBase = new THREE.MeshStandardMaterial({
        color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false, roughness: 1
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...spec.size), base);
      const overlay = new THREE.Mesh(new THREE.BoxGeometry(
        spec.size[0] * 1.035, spec.size[1] * 1.025, spec.size[2] * 1.035
      ), overlayBase);
      mesh.position.set(...spec.position);
      overlay.position.copy(mesh.position);
      group.add(mesh, overlay);
      return { mesh, overlay, base, overlayBase, regions: spec.regions };
    });
    scene.add(group);
    return group;
  }

  function skinMaterials(image, regions, opacity = 1) {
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
      return new THREE.MeshStandardMaterial({
        map: texture, roughness: 1, transparent: opacity < 1, opacity,
        depthWrite: opacity >= 1
      });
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
    avatar.userData.skinParts.forEach(part => {
      part.mesh.material = part.base;
      part.overlay.material = part.overlayBase;
    });
    if (!image) return;
    const materials = [];
    avatar.userData.skinParts.forEach(part => {
      const baseMaterials = skinMaterials(image, part.regions);
      const overlayMaterials = skinMaterials(image, part.regions, 0.35);
      materials.push(baseMaterials, overlayMaterials);
      part.mesh.material = baseMaterials;
      part.overlay.material = overlayMaterials;
    });
    avatar.userData.skinMaterials = materials;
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
  const inventorySearch = document.querySelector("#inventory-search");
  const inventoryAvatar = document.querySelector("#inventory-avatar");
  const deathPanel = document.querySelector("#death-panel");
  const inviteCodeInput = document.querySelector("#invite-code");
  const signalingUrlInput = document.querySelector("#signaling-url");
  const lanMode = new URLSearchParams(location.search).get("lan") === "1";
  const networkModeSelect = document.querySelector("#network-mode");
  const skinFileInput = document.querySelector("#skin-file");
  const skinPreview = document.querySelector("#skin-preview");
  const creativeModeInput = document.querySelector("#creative-mode");
  let creativeMode = false;
  try {
    creativeMode = localStorage.getItem("voxel-creative-mode") === "true";
    creativeModeInput.checked = creativeMode;
  } catch (error) {
    console.error("No se pudo leer el modo creativo guardado.", error);
  }
  let yaw = 0;
  let pitch = 0;
  let state = { x: WORLD_SIZE / 2, y: 8, z: WORLD_DEPTH / 2, health: 100 };
  let peer = null;
  let channel = null;
  let lastPacket = 0;
  let lanRole = null;
  let lastRoomCount = 1;
  let selectedWeapon = "block";
  let selectedPickaxeRecipe = 0;
  let aiming = false;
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
  let selectedRecipeId = 1;
  let activeInviteCode = null;
  let playerSkinData = null;
  let pendingBreakTimer = null;
  let miningStartedAt = 0;
  let miningTarget = null;
  let inventoryOrder = [];
  try {
    inventoryOrder = JSON.parse(localStorage.getItem("voxel-inventory-order") || "[]")
      .filter(item => typeof item === "string");
  } catch (error) {
    inventoryOrder = [];
  }
  const ammo = { pistol: 0, rifle: 0, shotgun: 0, smg: 0, sniper: 0 };
  const reserveAmmo = { pistol: 0, rifle: 0, shotgun: 0, smg: 0, sniper: 0 };
  const magazines = { pistol: 12, rifle: 30, shotgun: 6, smg: 24, sniper: 5 };
  const baseMagazines = { ...magazines };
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
    { id: 14, name: "Pico de madera", cost: "3 tablones · 2 troncos" },
    { id: 15, name: "Pico de piedra", cost: "3 adoquines · 2 troncos" },
    { id: 3, name: "Pico de hierro", cost: "3 hierro · 2 troncos" },
    { id: 4, name: "Hacha", cost: "3 hierro · 2 troncos" },
    { id: 5, name: "Pistola", cost: "4 hierro · 2 cobre · 1 tronco" },
    { id: 6, name: "Rifle de asalto", cost: "7 hierro · 4 cobre · 2 carbón · 2 troncos" },
    { id: 7, name: "Escopeta", cost: "6 hierro · 2 cobre · 1 carbón · 2 troncos" },
    { id: 8, name: "4 tablones", cost: "1 tronco" },
    { id: 9, name: "4 adoquines", cost: "4 piedras" },
    { id: 10, name: "4 ladrillos", cost: "4 piedras · 1 carbón" },
    { id: 11, name: "4 bloques de vidrio", cost: "4 arenas · 1 carbón" },
    { id: 12, name: "Subfusil", cost: "5 hierro · 3 cobre · 2 carbón · 2 troncos" },
    { id: 13, name: "Rifle de precisión", cost: "8 hierro · 5 cobre · 3 carbón · 2 troncos" },
    { id: 16, name: "Mira de punto rojo", cost: "3 hierro · 2 cobre" },
    { id: 17, name: "Silenciador", cost: "4 hierro · 3 cobre · 1 carbón" },
    { id: 18, name: "Cargador extendido", cost: "2 hierro · 4 cobre" }
  ];

  function applyWeaponAccessories() {
    const multiplier = window.voxelHasCrafted(18) ? 1.5 : 1;
    ammoWeaponNames.forEach(weapon => {
      magazines[weapon] = Math.round(baseMagazines[weapon] * multiplier);
      ammo[weapon] = Math.min(ammo[weapon], magazines[weapon]);
      if (creativeMode) ammo[weapon] = magazines[weapon];
    });
  }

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
      "Todos deben abrir esta página desde la dirección local del anfitrión. Crea una sala para hasta 32 personas y comparte el código.";
    document.querySelector("#signaling-help").textContent =
      "La partida se retransmite por el servidor local de la red, con un máximo de 32 jugadores. No se usa P2P directo ni el Worker de Cloudflare.";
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
      ? "El relay de Cloudflare retransmite la sala y admite hasta 32 jugadores. El P2P directo sigue limitado a dos."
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
    medkit: "KeyQ",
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
    melee: "Puñetazo / espada",
    reload: "Recargar arma",
    inventory: "Abrir inventario",
    medkit: "Usar botiquín",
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
    if (aiming) setAiming(false);
    selectedPickaxeRecipe = 0;
    document.querySelectorAll("[data-slot]").forEach(slot => {
      slot.classList.toggle("selected", slot.dataset.slot === name);
    });
    updateWeaponHud();
    updateViewModel();
  }

  function updateHotbar() {
    const counts = JSON.parse(window.voxelInventory());
    const ownedBlocks = blockTypes.filter(block => counts[block.id] > 0);
    const blockSlot = document.querySelector('[data-slot="block"]');
    if (ownedBlocks.length && !counts[selectedBlockType]) selectedBlockType = ownedBlocks[0].id;
    blockSlot.hidden = ownedBlocks.length === 0;
    if (ownedBlocks.length) {
      const selectedBlock = blockTypes.find(block => block.id === selectedBlockType);
      blockSlot.querySelector("b").textContent = selectedBlock.icon;
      blockSlot.querySelector("em").textContent = selectedBlock.name;
    }
    Object.keys(weaponSettings).forEach(weapon => {
      const slot = document.querySelector(`[data-slot="${weapon}"]`);
      slot.hidden = !window.voxelHasCrafted(weaponSettings[weapon].recipe);
    });
  }

  function updateWeaponHud() {
    updateHotbar();
    if (selectedPickaxeRecipe) {
      const tool = craftRecipes.find(recipe => recipe.id === selectedPickaxeRecipe);
      ammoLabel.textContent = `${tool.name} · equipado`;
      document.querySelector("#selected-block-label").textContent = tool.name;
      return;
    }
    if (selectedWeapon === "block") {
      const block = blockTypes.find(item => item.id === selectedBlockType);
      const counts = JSON.parse(window.voxelInventory());
      ammoLabel.textContent = counts[selectedBlockType] > 0
        ? `${block.name} · ${counts[selectedBlockType]}` : "Inventario vacío";
      document.querySelector("#selected-block-label").textContent =
        counts[selectedBlockType] > 0 ? block.name : "Vacío";
      updateViewModel();
      return;
    }
    ammoLabel.textContent = creativeMode
      ? `${weaponSettings[selectedWeapon].label} · ∞ munición`
      : `${weaponSettings[selectedWeapon].label} · ${ammo[selectedWeapon]}/${magazines[selectedWeapon]} + ${reserveAmmo[selectedWeapon]}`;
  }

  function drawInventoryAvatar() {
    const context = inventoryAvatar.getContext("2d");
    context.clearRect(0, 0, inventoryAvatar.width, inventoryAvatar.height);
    context.imageSmoothingEnabled = false;
    context.fillStyle = "#d8b38a";
    context.fillRect(34, 6, 28, 28);
    context.fillStyle = "#397f68";
    context.fillRect(27, 36, 42, 46);
    context.fillRect(15, 38, 12, 42);
    context.fillRect(69, 38, 12, 42);
    context.fillStyle = "#36436f";
    context.fillRect(29, 82, 16, 45);
    context.fillRect(51, 82, 16, 45);
    context.fillStyle = "#263044";
    context.fillRect(28, 127, 18, 8);
    context.fillRect(50, 127, 18, 8);
    if (!skinPreview.hidden && skinPreview.complete && skinPreview.naturalWidth === 64) {
      context.drawImage(skinPreview, 8, 8, 8, 8, 34, 6, 28, 28);
      context.drawImage(skinPreview, 20, 20, 8, 12, 27, 36, 42, 46);
      context.drawImage(skinPreview, 44, 20, 4, 12, 15, 38, 12, 42);
      context.drawImage(skinPreview, 4, 20, 4, 12, 29, 82, 16, 45);
      context.drawImage(skinPreview, 20, 52, 4, 12, 51, 82, 16, 45);
    }
  }

  function updateCraftPreview(recipe) {
    if (!recipe) return;
    selectedRecipeId = recipe.id;
    const cells = document.querySelectorAll("[data-craft-cell]");
    const ingredients = recipe.cost.split(" · ");
    cells.forEach((cell, index) => {
      cell.textContent = ingredients[index] || "";
      cell.classList.toggle("empty", !ingredients[index]);
    });
    const icon = recipe.name.includes("Pico") || recipe.name.includes("Hacha") ? "⛏"
      : recipe.name.includes("Espada") ? "⚔"
        : recipe.name.includes("Mira") ? "⌖"
          : recipe.name.includes("Silenciador") ? "▰"
            : recipe.name.includes("Cargador") ? "▤" : "◆";
    document.querySelector("#craft-preview-icon").textContent = icon;
    document.querySelector("#craft-preview-name").textContent = recipe.name;
    const created = ((recipe.id >= 2 && recipe.id <= 7) || recipe.id >= 12) &&
      window.voxelHasCrafted(recipe.id);
    const result = document.querySelector("#craft-preview-result");
    result.disabled = created || !window.voxelCanCraft(recipe.id);
    result.title = result.disabled ? "Reúne los materiales necesarios" : `Fabricar ${recipe.name}`;
  }

  function renderInventory() {
    const counts = JSON.parse(window.voxelInventory());
    const resources = JSON.parse(window.voxelResources());
    const resourceList = document.querySelector("#resource-list");
    const craftList = document.querySelector("#craft-list");
    const craftingStatus = document.querySelector("#crafting-status");
    const query = inventorySearch.value.trim().toLocaleLowerCase("es");
    resourceList.replaceChildren();
    const resourceEntries = [
      ["Hierro", resources[0]], ["Cobre", resources[1]], ["Carbón", resources[2]],
      ["Botiquines", counts[17]]
    ].filter(([, count]) => count > 0);
    resourceEntries.forEach(([name, count]) => {
      const item = document.createElement("span");
      item.textContent = `${name} · ${count}`;
      resourceList.appendChild(item);
    });
    if (!resourceEntries.length) {
      const emptyResources = document.createElement("span");
      emptyResources.textContent = "Sin materiales";
      resourceList.appendChild(emptyResources);
    }
    const nearTable = window.voxelNearCraftingTable();
    craftingStatus.textContent = nearTable
      ? "Mesa de creación cerca: puedes fabricar herramientas y armas."
      : "Coloca una mesa de creación y acércate para fabricar herramientas y armas.";
    drawInventoryAvatar();
    craftList.replaceChildren();
    craftRecipes.forEach(recipe => {
      if (query && !`${recipe.name} ${recipe.cost}`.toLocaleLowerCase("es").includes(query)) return;
      const row = document.createElement("div");
      row.className = "craft-row";
      row.addEventListener("pointerenter", () => updateCraftPreview(recipe));
      const description = document.createElement("span");
      description.append(recipe.name);
      const cost = document.createElement("small");
      cost.textContent = recipe.cost;
      description.appendChild(cost);
      const craft = document.createElement("button");
      craft.dataset.recipeId = String(recipe.id);
      const created = ((recipe.id >= 2 && recipe.id <= 7) || recipe.id >= 12) &&
        window.voxelHasCrafted(recipe.id);
      craft.textContent = created ? "Creado" : recipe.id === 1 ? "Crear" : "Fabricar";
      craft.disabled = created || !window.voxelCanCraft(recipe.id);
      craft.addEventListener("click", () => {
        updateCraftPreview(recipe);
        if (!window.voxelCraft(recipe.id)) return;
        applyWeaponAccessories();
        if ([3, 14, 15].includes(recipe.id)) {
          window.voxelSelectPickaxe(recipe.id);
          chooseWeapon("block");
          selectedPickaxeRecipe = recipe.id;
          updateViewModel();
        }
        const weapon = Object.keys(weaponSettings)
          .find(name => weaponSettings[name].recipe === recipe.id);
        if (weapon) ammo[weapon] = magazines[weapon];
        renderInventory();
        updateWeaponHud();
        updateViewModel();
        toast(`${recipe.name} fabricad${recipe.id === 1 ? "a" : "o"}`);
      });
      row.append(description, craft);
      craftList.appendChild(row);
    });
    updateCraftPreview(craftRecipes.find(recipe => recipe.id === selectedRecipeId) || craftRecipes[0]);
    inventoryList.replaceChildren();
    const entries = blockTypes.filter(block => counts[block.id] > 0).map(block => ({
      key: `block-${block.id}`, name: block.name, icon: block.icon,
      count: counts[block.id], action: () => {
        selectedBlockType = block.id;
        chooseWeapon("block");
        renderInventory();
      }, button: selectedBlockType === block.id ? "Equipado" : "Equipar",
      disabled: selectedBlockType === block.id
    }));
    [
      { recipe: 14, name: "Pico de madera" },
      { recipe: 15, name: "Pico de piedra" },
      { recipe: 3, name: "Pico de hierro" }
    ].filter(tool => window.voxelHasCrafted(tool.recipe)).forEach(tool => entries.push({
      key: `tool-${tool.recipe}`, name: tool.name, icon: "⛏",
      count: window.voxelHasCrafted(tool.recipe) ? "Listo" : "No creado",
      button: selectedPickaxeRecipe === tool.recipe ? "Equipado"
        : window.voxelHasCrafted(tool.recipe) ? "Equipar" : "No creado",
      disabled: !window.voxelHasCrafted(tool.recipe) || selectedPickaxeRecipe === tool.recipe,
      action: () => {
        if (!window.voxelSelectPickaxe(tool.recipe)) return;
        selectedPickaxeRecipe = tool.recipe;
        chooseWeapon("block");
        selectedPickaxeRecipe = tool.recipe;
        updateWeaponHud();
        updateViewModel();
        renderInventory();
      }
    }));
    Object.keys(weaponSettings).forEach(weapon => {
      const recipe = weaponSettings[weapon].recipe;
      if (!window.voxelHasCrafted(recipe)) return;
      entries.push({
        key: `weapon-${weapon}`, name: weaponSettings[weapon].label, icon: "⌖",
        count: creativeMode ? "Munición infinita"
          : `${ammo[weapon]}/${magazines[weapon]} · reserva ${reserveAmmo[weapon]}`,
        button: selectedWeapon === weapon ? "Equipada" : "Equipar",
        disabled: selectedWeapon === weapon,
        action: () => selectBoundWeapon(weapon)
      });
    });
    if (counts[17] > 0) {
      entries.push({
        key: "medkit", name: "Botiquín", icon: "✚", count: counts[17],
        button: state.health >= 100 ? "Salud completa" : "Usar",
        disabled: state.health >= 100,
        action: useMedkit
      });
    }
    const orderIndex = new Map(inventoryOrder.map((key, index) => [key, index]));
    entries.sort((first, second) =>
      (orderIndex.get(first.key) ?? Number.MAX_SAFE_INTEGER) -
      (orderIndex.get(second.key) ?? Number.MAX_SAFE_INTEGER));
    entries.forEach(entry => {
      if (query && !entry.name.toLocaleLowerCase("es").includes(query)) return;
      const card = document.createElement("article");
      card.className = "inventory-item";
      card.draggable = true;
      card.dataset.item = entry.key;
      const icon = document.createElement("span");
      icon.className = "item-icon";
      icon.textContent = entry.icon;
      const name = document.createElement("span");
      name.className = "item-name";
      name.textContent = entry.name;
      const count = document.createElement("span");
      count.className = "item-count";
      count.textContent = entry.count;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = entry.button;
      button.disabled = Boolean(entry.disabled);
      if (entry.action) button.addEventListener("click", entry.action);
      card.append(icon, name, count, button);
      card.addEventListener("dragstart", event => {
        event.dataTransfer.setData("text/plain", entry.key);
        event.dataTransfer.effectAllowed = "move";
      });
      card.addEventListener("dragover", event => {
        event.preventDefault();
        card.classList.add("drag-over");
      });
      card.addEventListener("dragleave", () => card.classList.remove("drag-over"));
      card.addEventListener("drop", event => {
        event.preventDefault();
        card.classList.remove("drag-over");
        const dragged = event.dataTransfer.getData("text/plain");
        if (!dragged || dragged === entry.key) return;
        const keys = entries.map(item => item.key);
        const first = keys.indexOf(dragged);
        const second = keys.indexOf(entry.key);
        if (first < 0 || second < 0) return;
        [keys[first], keys[second]] = [keys[second], keys[first]];
        inventoryOrder = keys;
        localStorage.setItem("voxel-inventory-order", JSON.stringify(inventoryOrder));
        renderInventory();
      });
      inventoryList.appendChild(card);
    });
    if (!inventoryList.childElementCount) {
      const emptyInventory = document.createElement("p");
      emptyInventory.className = "inventory-empty";
      emptyInventory.textContent = query ? "No hay objetos con esa búsqueda" : "Inventario vacío";
      inventoryList.appendChild(emptyInventory);
    }
  }

  function updateViewModel() {
    while (viewModel.children.length) {
      const object = viewModel.children[0];
      viewModel.remove(object);
      if (object.geometry !== cube) object.geometry.dispose();
      if (!Object.values(materials).includes(object.material) &&
          !Object.values(toolMaterials).includes(object.material) &&
          !Object.values(firearmMaterials).includes(object.material)) object.material.dispose();
    }
    if (selectedPickaxeRecipe) {
      const headMaterial = selectedPickaxeRecipe === 14 ? toolMaterials.wood
        : selectedPickaxeRecipe === 15 ? toolMaterials.stone : toolMaterials.iron;
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.055), toolMaterials.handle);
      handle.rotation.z = -0.3;
      handle.position.set(0, -0.06, -0.15);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.07), toolMaterials.iron);
      collar.rotation.z = -0.3;
      collar.position.set(0, 0.095, -0.17);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.085, 0.08), headMaterial);
      head.rotation.z = -0.3;
      head.position.set(-0.02, 0.11, -0.19);
      viewModel.add(handle, collar, head);
      return;
    }
    if (selectedWeapon === "block") {
      if (JSON.parse(window.voxelInventory())[selectedBlockType] <= 0) return;
      const block = new THREE.Mesh(cube, materials[selectedBlockType]);
      block.scale.setScalar(0.22);
      viewModel.add(block);
      return;
    }
    const rifle = selectedWeapon === "rifle" || selectedWeapon === "smg" ||
      selectedWeapon === "sniper";
    const sniper = selectedWeapon === "sniper";
    const shotgun = selectedWeapon === "shotgun";
    const pistol = selectedWeapon === "pistol";
    const length = sniper ? 0.82 : shotgun ? 0.7 : rifle ? 0.62 : pistol ? 0.34 : 0.48;
    const bodyLength = length * 0.58;
    const barrelLength = length * (shotgun ? 0.78 : 0.88);
    const barrelCenterZ = -bodyLength * 0.5 - barrelLength * 0.5;
    const muzzleZ = barrelCenterZ - barrelLength * 0.5;
    viewModel.userData.muzzleZ = muzzleZ - (window.voxelHasCrafted(17) ? 0.2 : 0);
    const addBox = (width, height, depth, x, y, z, material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      mesh.position.set(x, y, z);
      viewModel.add(mesh);
      return mesh;
    };
    addBox(0.15, 0.12, bodyLength, 0, -0.005, -0.015, firearmMaterials.receiver);
    addBox(0.12, 0.045, bodyLength * 0.92, 0, 0.075, -0.025, firearmMaterials.steel);
    addBox(0.12, 0.08, length * 0.34, 0, -0.03, -bodyLength * 0.55, firearmMaterials.polymer);
    addBox(0.06, 0.025, bodyLength * 0.9, 0, 0.11, -0.04, firearmMaterials.steel);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.021, 0.024, barrelLength, 10), firearmMaterials.steel
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.025, barrelCenterZ);
    viewModel.add(barrel);
    if (shotgun) {
      const secondBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.022, barrelLength, 10), firearmMaterials.steel
      );
      secondBarrel.rotation.x = Math.PI / 2;
      secondBarrel.position.set(0.042, 0.018, barrelCenterZ);
      viewModel.add(secondBarrel);
      addBox(0.15, 0.09, 0.18, 0, -0.025, -bodyLength * 0.7, firearmMaterials.polymer);
    }
    const muzzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.03, 0.065, 10), firearmMaterials.receiver
    );
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.025, muzzleZ - 0.025);
    viewModel.add(muzzle);
    addBox(0.075, 0.18, 0.1, 0, -0.13, 0.005, firearmMaterials.polymer);
    addBox(0.105, window.voxelHasCrafted(18) ? 0.3 : 0.2, 0.12,
      0, -0.2, -bodyLength * 0.28, firearmMaterials.polymer);
    addBox(0.12, 0.11, 0.19, 0, 0.0, 0.12, firearmMaterials.polymer);
    addBox(0.055, 0.035, 0.11, 0, 0.105, -bodyLength * 0.2, firearmMaterials.receiver);
    const trigger = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 5, 12), firearmMaterials.steel);
    trigger.position.set(0, -0.095, -0.04);
    viewModel.add(trigger);
    addBox(0.025, 0.035, 0.04, 0, -0.1, -0.04, firearmMaterials.steel);
    addBox(0.025, 0.065, 0.055, 0, 0.16, -0.06, firearmMaterials.steel);
    addBox(0.025, 0.045, 0.035, 0, 0.15, muzzleZ * 0.35, firearmMaterials.steel);
    if (rifle || shotgun) {
      addBox(0.105, 0.095, 0.18, 0, -0.005, 0.24, firearmMaterials.polymer);
      addBox(0.18, 0.018, length * 0.4, 0, 0.105, -0.12, firearmMaterials.receiver);
    }
    if (window.voxelHasCrafted(16) && (rifle || sniper || pistol)) {
      const optic = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, sniper ? 0.28 : 0.16, 10),
        firearmMaterials.optic
      );
      optic.rotation.x = Math.PI / 2;
      optic.position.set(0, 0.19, -0.12);
      viewModel.add(optic);
      addBox(0.075, 0.025, 0.07, 0, 0.155, -0.12, firearmMaterials.steel);
    }
    if (sniper) {
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.047, 0.047, 0.04, 12), firearmMaterials.optic
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 0.19, -0.27);
      viewModel.add(lens);
    }
    if (window.voxelHasCrafted(17)) {
      const suppressor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.2, 10), firearmMaterials.polymer
      );
      suppressor.rotation.x = Math.PI / 2;
      suppressor.position.set(0, 0.025, muzzleZ - 0.12);
      viewModel.add(suppressor);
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

  function setAiming(active) {
    aiming = Boolean(active && selectedWeapon !== "block" && !selectedPickaxeRecipe);
    camera.fov = aiming
      ? window.voxelHasCrafted(16) ? (selectedWeapon === "sniper" ? 34 : 48) : 58
      : 72;
    camera.updateProjectionMatrix();
    viewModel.position.set(aiming ? 0.1 : 0.38, aiming ? -0.25 : -0.32,
      aiming ? -0.48 : -0.62);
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

  function sendWorldSnapshot(targetPlayerId) {
    const edits = JSON.parse(window.voxelEditHistory());
    for (let index = 0; index < edits.length; index += 200) {
      send({ type: "edits", edits: edits.slice(index, index + 200), target: targetPlayerId });
    }
    send({ type: "pickup-history", ids: JSON.parse(window.voxelPickupHistory()), target: targetPlayerId });
    const drops = JSON.parse(window.voxelDrops());
    for (let index = 0; index < drops.length; index += 100) {
      send({ type: "drops", drops: drops.slice(index, index + 100), target: targetPlayerId });
    }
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
      connectionLabel.textContent = lanMode ? `● LAN ${lastRoomCount}/32`
        : dataChannel.isRelay ? `● Online ${lastRoomCount}/32` : "● P2P conectado";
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
        if (dataChannel.role === "host") sendWorldSnapshot(packet.playerId);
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
        connectionLabel.textContent = lanMode ? `● LAN ${lastRoomCount}/32`
          : `● Online ${lastRoomCount}/32`;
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
        const target = new THREE.Vector3(packet.x, packet.y - 1.65, packet.z);
        if (!avatar.visible) avatar.position.copy(target);
        avatar.userData.targetPosition = target;
        avatar.userData.targetYaw = packet.yaw;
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
          packet.blockType >= 1 && packet.blockType <= 16 &&
          (!packet.place || packet.blockType <= 6 || packet.blockType >= 10)) {
        window.voxelApplyEdit(packet.x, packet.y, packet.z, packet.place, packet.blockType);
        window.voxelRecordRemoteEdit(packet.x, packet.y, packet.z, packet.place, packet.blockType);
        renderWorld();
        updateWeaponHud();
      } else if (packet.type === "edits" && Array.isArray(packet.edits)) {
        packet.edits.forEach(edit => {
          if (edit && Number.isInteger(edit.x) && Number.isInteger(edit.y) &&
              Number.isInteger(edit.z) && typeof edit.place === "boolean" &&
              Number.isInteger(edit.type) && edit.type >= 1 && edit.type <= 16 &&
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
      } else if (packet.type === "drop" && packet.drop && Number.isInteger(packet.drop.id) &&
          Number.isFinite(packet.drop.x) && Number.isFinite(packet.drop.y) &&
          Number.isFinite(packet.drop.z) && Number.isInteger(packet.drop.type) &&
          packet.drop.type >= 1 && packet.drop.type <= 16 &&
          Number.isInteger(packet.drop.amount) && packet.drop.amount > 0 && packet.drop.amount <= 16) {
        const drop = packet.drop;
        window.voxelApplyDrop(drop.id, drop.x, drop.y, drop.z, drop.type, drop.amount);
        renderDrops();
      } else if (packet.type === "drops" && Array.isArray(packet.drops)) {
        packet.drops.filter(drop => drop && Number.isInteger(drop.id) &&
          Number.isFinite(drop.x) && Number.isFinite(drop.y) && Number.isFinite(drop.z) &&
          Number.isInteger(drop.type) && drop.type >= 1 && drop.type <= 16 &&
          Number.isInteger(drop.amount) && drop.amount > 0 && drop.amount <= 16)
          .forEach(drop => window.voxelApplyDrop(drop.id, drop.x, drop.y, drop.z, drop.type, drop.amount));
        renderDrops();
      } else if (packet.type === "drop-collected" && Number.isInteger(packet.id)) {
        window.voxelApplyDropCollection(packet.id);
        renderDrops();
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
        toast("Sala online lista para 32 jugadores");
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
    if (creativeMode || selectedWeapon === "block" || ammo[selectedWeapon] === magazines[selectedWeapon] || reloadTimer) return;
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
  function useMedkit() {
    if (!window.voxelUseMedkit()) {
      toast(state.health >= 100 ? "Ya tienes la salud completa" : "No tienes botiquines");
      return;
    }
    state = JSON.parse(window.voxelTick(0, 0, yaw));
    document.querySelector("#health").textContent = `♥ ${state.health}`;
    toast("Botiquín usado · +40 salud");
    if (!inventoryPanel.classList.contains("hidden")) renderInventory();
  }

  function drawTracer(startPoint, endPoint, color) {
    const geometry = new THREE.BufferGeometry().setFromPoints([startPoint, endPoint]);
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
    if (!creativeMode) ammo[selectedWeapon] -= 1;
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
    camera.updateMatrixWorld(true);
    viewModel.updateMatrixWorld(true);
    const muzzleStart = viewModel.localToWorld(new THREE.Vector3(0, 0,
      viewModel.userData.muzzleZ ?? -0.35));
    const tracerColor = window.voxelHasCrafted(17) ? 0xb9cbbf
      : selectedWeapon === "shotgun" ? 0xffc777 : 0xffedb5;
    drawTracer(muzzleStart.clone(), tracerEnd, tracerColor);
    muzzleFlash.position.copy(muzzleStart);
    muzzleFlash.visible = true;
    clearTimeout(muzzleFlash.timeout);
    muzzleFlash.timeout = setTimeout(() => { muzzleFlash.visible = false; }, 45);
    if (hitPlayer) {
      send({ type: "shot", weapon: weapon.id, target: targetPlayerId });
      toast(`${weapon.label}: impacto`);
    }
  }

  function editBlock(event) {
    const remove = event.button === 0;
    if (remove) {
      if (pendingBreakTimer) return;
      raycaster.setFromCamera(center, camera);
      const hit = raycaster.intersectObjects(blockGroup.children, false)[0];
      if (!hit || hit.distance > 6) return;
      const block = hit.object.userData.blocks[hit.instanceId];
      miningTarget = { x: block.x, y: block.y, z: block.z, t: block.t };
      miningStartedAt = performance.now();
      miningOverlay.position.set(block.x + 0.5, block.y + 0.5, block.z + 0.5);
      miningOverlay.visible = true;
      toast("Rompiendo bloque…");
      pendingBreakTimer = setTimeout(() => {
        const target = miningTarget;
        pendingBreakTimer = null;
        miningTarget = null;
        miningOverlay.visible = false;
        applyBlockEdit(true, target);
      }, 500);
      return;
    }
    applyBlockEdit(false);
  }

  function spawnBreakAnimation(block) {
    const palette = textureColors[textureNames[block.t]] || ["#a3a998"];
    for (let index = 0; index < 8; index++) {
      const fragment = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13),
        new THREE.MeshStandardMaterial({ color: palette[index % palette.length], roughness: 1 }));
      fragment.position.set(block.x + 0.5, block.y + 0.5, block.z + 0.5);
      fragment.userData.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 4, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 4
      );
      fragment.userData.life = 0.42 + Math.random() * 0.18;
      scene.add(fragment);
      breakParticles.push(fragment);
    }
  }

  function updateBreakAnimation(dt) {
    for (let index = breakParticles.length - 1; index >= 0; index--) {
      const fragment = breakParticles[index];
      const velocity = fragment.userData.velocity;
      fragment.userData.life -= dt;
      velocity.y -= 12 * dt;
      fragment.position.addScaledVector(velocity, dt);
      fragment.rotation.x += dt * 7;
      fragment.rotation.y += dt * 9;
      if (fragment.userData.life > 0) continue;
      scene.remove(fragment);
      fragment.geometry.dispose();
      fragment.material.dispose();
      breakParticles.splice(index, 1);
    }
  }

  function applyBlockEdit(remove, target = null) {
    let block = target;
    let normal;
    if (!block) {
      raycaster.setFromCamera(center, camera);
      const hit = raycaster.intersectObjects(blockGroup.children, false)[0];
      if (!hit || hit.distance > 6) return;
      block = hit.object.userData.blocks[hit.instanceId];
      normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    }
    const bx = remove ? block.x : block.x + Math.round(normal.x);
    const by = remove ? block.y : block.y + Math.round(normal.y);
    const bz = remove ? block.z : block.z + Math.round(normal.z);
    const blockType = remove ? block.t : selectedBlockType;
    if (remove && !window.voxelCanMine(blockType)) {
      const required = blockType === 7 ? "pico de hierro"
        : blockType === 8 ? "pico de piedra" : "pico de madera";
      toast(`Necesitas un ${required} equipado`);
      return;
    }
    if (window.voxelEdit(bx, by, bz, !remove, blockType)) {
      if (remove) spawnBreakAnimation(block);
      worldSignature = "";
      renderWorld();
      send({ type: "edit", x: bx, y: by, z: bz, place: !remove, blockType });
      if (remove) {
        const drop = JSON.parse(window.voxelLatestDrop());
        if (drop) send({ type: "drop", drop });
      }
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
  creativeModeInput.addEventListener("change", () => {
    creativeMode = creativeModeInput.checked;
    try {
      localStorage.setItem("voxel-creative-mode", String(creativeMode));
    } catch (error) {
      console.error("No se pudo guardar el modo creativo.", error);
    }
    window.voxelSetCreative(creativeMode);
    applyWeaponAccessories();
    ammoWeaponNames.forEach(weapon => {
      ammo[weapon] = creativeMode ? magazines[weapon] : 0;
      reserveAmmo[weapon] = creativeMode ? 999 : 0;
    });
    updateWeaponHud();
    if (!inventoryPanel.classList.contains("hidden")) renderInventory();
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
  document.querySelector("#craft-preview-result").addEventListener("click", () => {
    const craftButton = craftList.querySelector(`[data-recipe-id="${selectedRecipeId}"]`);
    if (craftButton && !craftButton.disabled) craftButton.click();
  });
    inventorySearch.addEventListener("input", renderInventory);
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
    if (action === "medkit") {
      useMedkit();
      return;
    }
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
    setAiming(false);
  });

  document.addEventListener("mousedown", event => {
    if (document.pointerLockElement !== world) return;
    if (event.button === 2) {
      if (selectedWeapon === "block") editBlock(event);
      else setAiming(true);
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
  document.addEventListener("mouseup", event => {
    if (event.button === 0) firing = false;
    if (event.button === 2) setAiming(false);
  });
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
        else if (action === "medkit") useMedkit();
        else if (action === "aim") setAiming(true);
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
        if (action === "aim") setAiming(false);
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
  let fpsSampleStart = previous;
  let fpsFrames = 0;
  function collectNearbyPickups() {
    Array.from(pickupMeshes.entries()).forEach(([id, mesh]) => {
      const dx = mesh.position.x - state.x;
      const dy = mesh.position.y - (state.y - 1.65);
      const dz = mesh.position.z - state.z;
      if (dx * dx + dy * dy + dz * dz > 2.25) return;
      const collected = window.voxelCollectPickup(id);
      if (!collected) return;
      if (collected < 0) {
        state = JSON.parse(window.voxelTick(0, 0, yaw));
        toast("Botiquín recogido");
        updateWeaponHud();
        if (!inventoryPanel.classList.contains("hidden")) renderInventory();
        send({ type: "pickup", id });
        renderWorld();
        return;
      }
      const weapon = ammoWeaponNames[Math.floor(collected / 100) - 1];
      const amount = collected % 100;
      reserveAmmo[weapon] = Math.min(999, reserveAmmo[weapon] + amount);
      send({ type: "pickup", id });
      renderWorld();
      updateWeaponHud();
      toast(`Caja recogida: +${amount} ${weaponSettings[weapon].label.toLowerCase()}`);
    });
  }

  function collectNearbyDrops() {
    Array.from(dropMeshes.entries()).forEach(([id, mesh]) => {
      if (performance.now() - mesh.userData.createdAt < 800) return;
      const dx = mesh.position.x - state.x;
      const dy = mesh.position.y - (state.y - 1.65);
      const dz = mesh.position.z - state.z;
      if (dx * dx + dy * dy + dz * dz > 2.25) return;
      let type = 0;
      let amount = 0;
      mesh.userData.drops.forEach(drop => {
        const collected = window.voxelCollectDrop(drop.id);
        if (!collected) return;
        type = Math.floor(collected / 100);
        amount += collected % 100;
        send({ type: "drop-collected", id: drop.id });
      });
      if (!amount) return;
      renderWorld();
      updateWeaponHud();
      if (!inventoryPanel.classList.contains("hidden")) renderInventory();
      const block = blockTypes.find(item => item.id === type);
      const resource = type === 7 ? "Hierro" : type === 8 ? "Cobre" : type === 9 ? "Carbón"
        : block ? block.name : "objeto";
      toast(`Recogido: ${resource}${amount > 1 ? ` ×${amount}` : ""}`);
    });
  }

  function frame(now) {
    const dt = Math.min((now - previous) / 1000, 0.05);
    previous = now;
    fpsFrames++;
    if (now - fpsSampleStart >= 500) {
      document.querySelector("#fps").textContent =
        `${Math.round(fpsFrames * 1000 / (now - fpsSampleStart))} FPS`;
      fpsFrames = 0;
      fpsSampleStart = now;
    }
    if (miningTarget && pendingBreakTimer) {
      const progress = Math.min(1, (now - miningStartedAt) / 500);
      miningOverlay.scale.setScalar(1 + progress * 0.06);
      miningOverlay.material.opacity = 0.16 + progress * 0.48;
    }
    updateBreakAnimation(dt);
    dropMeshes.forEach(mesh => {
      mesh.rotation.y += dt * 0.9;
      mesh.position.y = mesh.userData.baseY + Math.sin(now * 0.003 + mesh.userData.seed) * 0.07;
    });
    remotePlayers.forEach(avatar => {
      if (!avatar.visible || !avatar.userData.targetPosition) return;
      avatar.position.lerp(avatar.userData.targetPosition, Math.min(1, dt * 12));
      const targetYaw = avatar.userData.targetYaw || 0;
      const yawDelta = Math.atan2(Math.sin(targetYaw - avatar.rotation.y),
        Math.cos(targetYaw - avatar.rotation.y));
      avatar.rotation.y += yawDelta * Math.min(1, dt * 12);
    });
    state = JSON.parse(window.voxelTick(dt, inputMask(), yaw));
    renderWorld();
    renderFallingBlocks(dt);
    look();
    camera.position.set(state.x, state.y, state.z);
    collectNearbyPickups();
    collectNearbyDrops();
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
    window.voxelSetCreative(creativeMode);
    applyWeaponAccessories();
    ammoWeaponNames.forEach(weapon => {
      ammo[weapon] = creativeMode ? magazines[weapon] : 0;
      reserveAmmo[weapon] = creativeMode ? 999 : 0;
    });
    renderWorld();
    renderBindings();
    updateWeaponHud();
    updateViewModel();
    loadSavedSkin();
    requestAnimationFrame(frame);
  };
})();
=======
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
>>>>>>> e4cc6d74b51273e929ed5a239b44a0d7edd3633b
