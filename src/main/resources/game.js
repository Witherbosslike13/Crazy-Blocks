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
  scene.fog = new THREE.Fog(0x9cc8d2, 65, 130);
  const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 145);
  const renderer = new THREE.WebGLRenderer({ antialias: !isTouchDevice, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isTouchDevice ? 1 : 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.querySelector("#world").appendChild(renderer.domElement);

  const hemisphere = new THREE.HemisphereLight(0xe5f4ff, 0x49513a, 2.0);
  scene.add(hemisphere);
  const daySky = new THREE.Color(0x9cc8d2);
  const nightSky = new THREE.Color(0x101a32);
  let isNightTime = false;
  const sun = new THREE.DirectionalLight(0xffefcf, 2.25);
  sun.position.set(-14, 32, 16);
  scene.add(sun);

  const texturePaths = {
    grass: "", dirt: "", stone: "", wood: "", sand: "", leaves: "",
    iron: "", copper: "", coal: "", craftingTable: "", planks: "",
    cobblestone: "", brick: "", glass: "", gravel: "", crystal: "",
    tin: "", lead: "", uranium: ""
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
    { id: 16, name: "Cristal", icon: "◇" },
    { id: 24, name: "Antorcha", icon: "♨" },
    { id: 25, name: "Linterna", icon: "▣" },
    { id: 32, name: "Puerta", icon: "🚪" },
    { id: 34, name: "Forja", icon: "⚒" },
    { id: 35, name: "Cofre", icon: "🧰" }
  ];

  const textureLoader = new THREE.TextureLoader();
  const textureNames = {
    1: "grass", 2: "dirt", 3: "stone", 4: "wood", 5: "sand", 6: "leaves",
    7: "iron", 8: "copper", 9: "coal", 10: "craftingTable",
    11: "planks", 12: "cobblestone", 13: "brick", 14: "glass", 15: "gravel", 16: "crystal",
    17: "tin", 18: "lead", 19: "uranium", 24: "torch", 25: "lantern",
    32: "door", 33: "openDoor", 34: "forge", 35: "chest", 36: "crop", 37: "fruitBush", 38: "grave"
  };

  const textureColors = {
    grass: [[102, 146, 72], [116, 158, 82], [89, 130, 65]],
    dirt: [[126, 94, 67], [138, 104, 74], [112, 82, 58]],
    stone: [[122, 128, 125], [134, 140, 136], [108, 114, 111]],
    wood: [[138, 96, 58], [154, 110, 68], [114, 78, 48]],
    sand: [[206, 186, 132], [218, 198, 145], [190, 170, 118]],
    leaves: [[76, 120, 66], [92, 138, 76], [62, 102, 56]],
    iron: [[128, 130, 126], [142, 142, 136], [110, 114, 110]],
    copper: [[134, 126, 118], [150, 138, 128], [114, 110, 104]],
    coal: [[112, 118, 115], [124, 130, 126], [96, 102, 100]],
    craftingTable: [[154, 112, 68], [172, 128, 80], [126, 88, 52]],
    planks: [[176, 134, 84], [190, 148, 96], [156, 114, 68]],
    cobblestone: [[108, 114, 110], [124, 129, 125], [92, 98, 94]],
    brick: [[152, 84, 66], [168, 98, 78], [128, 70, 55]],
    glass: [[182, 220, 222], [208, 236, 234], [148, 192, 198]],
    gravel: [[140, 134, 124], [156, 150, 138], [120, 115, 106]],
    crystal: [[98, 218, 214], [156, 245, 235], [70, 168, 196]],
    tin: [[134, 142, 140], [148, 156, 152], [114, 122, 120]],
    lead: [[112, 124, 132], [128, 140, 148], [96, 108, 116]],
    uranium: [[118, 136, 102], [134, 154, 114], [98, 118, 88]],
    torch: [[240, 168, 74], [255, 214, 112], [182, 92, 42]],
    lantern: [[214, 170, 80], [255, 226, 148], [138, 98, 48]],
    door: [[148, 102, 58], [166, 118, 70], [116, 78, 42]],
    openDoor: [[148, 102, 58], [166, 118, 70], [116, 78, 42]],
    forge: [[94, 98, 96], [114, 118, 114], [68, 72, 70]],
    chest: [[164, 116, 62], [182, 134, 74], [126, 86, 44]],
    crop: [[86, 148, 62], [112, 176, 76], [64, 114, 46]],
    fruitBush: [[72, 132, 58], [204, 68, 58], [54, 98, 44]],
    grave: [[80, 82, 78], [102, 102, 96], [56, 58, 56]]
  };

  // Smooth bilinear 2D value noise (zero harsh 1px static grain)
  function createNoiseSampler(seedInit) {
    const hash = (ix, iy) => {
      let h = (ix * 374761393 + iy * 668265263 + seedInit * 1442695041) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const smooth = t => t * t * (3 - 2 * t);
    const val = (x, y) => {
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const tx = smooth(x - x0);
      const ty = smooth(y - y0);
      const a = hash(x0, y0);
      const b = hash(x0 + 1, y0);
      const c = hash(x0, y0 + 1);
      const d = hash(x0 + 1, y0 + 1);
      return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
    };
    return (x, y, octaves = 3) => {
      let sum = 0;
      let amp = 0.55;
      let norm = 0;
      let freq = 1;
      for (let i = 0; i < octaves; i++) {
        sum += val(x * freq, y * freq) * amp;
        norm += amp;
        amp *= 0.45;
        freq *= 2.05;
      }
      return sum / norm;
    };
  }

  function makeBlockTexture(name) {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const pal = textureColors[name] || [[138, 145, 136], [154, 160, 150], [116, 122, 114]];
    const seed = name.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);
    const fbm = createNoiseSampler(seed);

    const img = ctx.createImageData(size, size);
    const data = img.data;
    const isWood = name === "wood" || name === "planks" || name === "craftingTable";
    const isStone = ["stone", "cobblestone", "iron", "copper", "coal", "tin", "lead", "uranium"].includes(name);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let n;
        if (isWood) {
          const warp = fbm(x * 0.025, y * 0.025, 2) * 0.6;
          n = fbm(x * 0.018, (y + warp * 18) * 0.09, 3);
        } else if (isStone) {
          n = fbm(x * 0.032, y * 0.032, 3);
        } else {
          n = fbm(x * 0.028, y * 0.028, 3);
        }
        // Subtle smooth tonal blend between pal[2], pal[0], pal[1]
        const t = Math.max(0, Math.min(1, (n - 0.25) / 0.55));
        const r = Math.round(pal[2][0] * (1 - t) + pal[1][0] * t);
        const g = Math.round(pal[2][1] * (1 - t) + pal[1][1] * t);
        const b = Math.round(pal[2][2] * (1 - t) + pal[1][2] * t);
        const idx = (y * size + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (name === "grave") {
      ctx.fillStyle = "#292b2a";
      ctx.fillRect(112, 52, 32, 152);
      ctx.fillRect(72, 92, 112, 28);
      ctx.strokeStyle = "rgba(220,220,205,.24)";
      ctx.lineWidth = 5;
      ctx.strokeRect(12, 12, size - 24, size - 24);
    }

    let rngState = seed >>> 0;
    const rnd = () => {
      rngState = (rngState * 1664525 + 1013904223) >>> 0;
      return rngState / 4294967296;
    };

    const softBlob = (color, x, y, r, alpha) => {
      const grad = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    if (name === "grass") {
      for (let i = 0; i < 16; i++) {
        softBlob(i % 2 ? "rgba(176,204,122,0.5)" : "rgba(68,108,52,0.45)", rnd() * size, rnd() * size, 26 + rnd() * 34, 0.22);
      }
    } else if (name === "dirt" || name === "sand") {
      for (let i = 0; i < 14; i++) {
        softBlob(name === "sand" ? "rgba(244,228,176,0.45)" : "rgba(96,68,46,0.4)", rnd() * size, rnd() * size, 22 + rnd() * 28, 0.18);
      }
    } else if (name === "gravel") {
      for (let i = 0; i < 42; i++) {
        const px = rnd() * size;
        const py = rnd() * size;
        const rx = 10 + rnd() * 16;
        const ry = 7 + rnd() * 12;
        const shade = Math.round(118 + rnd() * 44);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rnd() * Math.PI);
        const grad = ctx.createLinearGradient(-rx, -ry, rx, ry);
        grad.addColorStop(0, `rgba(${shade + 16},${shade + 12},${shade + 6},0.42)`);
        grad.addColorStop(1, `rgba(${shade - 18},${shade - 20},${shade - 22},0.42)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (name === "leaves") {
      for (let i = 0; i < 48; i++) {
        const px = rnd() * size;
        const py = rnd() * size;
        const rad = 14 + rnd() * 22;
        softBlob(i % 2 ? "rgba(110,164,84,0.65)" : "rgba(44,78,42,0.6)", px, py, rad, 0.35);
      }
    } else if (name === "stone") {
      for (let i = 0; i < 10; i++) {
        softBlob(i % 2 ? "rgba(165,172,168,0.28)" : "rgba(72,78,76,0.28)", rnd() * size, rnd() * size, 28 + rnd() * 34, 0.25);
      }
    } else if (name === "cobblestone") {
      ctx.strokeStyle = "rgba(58,64,62,0.42)";
      ctx.lineWidth = 4;
      for (let row = 0; row < 4; row++) {
        const y0 = row * 64;
        const offset = row % 2 ? 32 : 0;
        for (let col = 0; col < 4; col++) {
          const x0 = (col * 64 + offset) % size;
          const grad = ctx.createLinearGradient(x0, y0, x0 + 60, y0 + 60);
          grad.addColorStop(0, "rgba(255,255,255,0.10)");
          grad.addColorStop(1, "rgba(0,0,0,0.14)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x0 + 3, y0 + 3, 58, 58, 12);
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (name === "brick") {
      const mortar = "rgba(202,192,178,0.48)";
      ctx.fillStyle = mortar;
      for (let y = 0; y < size; y += 64) ctx.fillRect(0, y - 3, size, 6);
      for (let row = 0; row < 4; row++) {
        const offset = row % 2 ? 64 : 0;
        for (let x = offset; x < size; x += 128) {
          ctx.fillRect(x - 3, row * 64, 6, 64);
        }
        for (let col = 0; col < 2; col++) {
          const bx = (col * 128 + offset) % size;
          const grad = ctx.createLinearGradient(bx, row * 64, bx, (row + 1) * 64);
          grad.addColorStop(0, "rgba(255,235,215,0.10)");
          grad.addColorStop(1, "rgba(0,0,0,0.16)");
          ctx.fillStyle = grad;
          ctx.fillRect(bx + 3, row * 64 + 3, 122, 58);
        }
      }
    } else if (name === "wood" || name === "planks" || name === "craftingTable") {
      const planks = name === "wood" ? 4 : 4;
      ctx.strokeStyle = "rgba(62,40,24,0.34)";
      ctx.lineWidth = 3;
      for (let i = 1; i < planks; i++) {
        const y = (i * size) / planks;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
      if (name === "craftingTable") {
        ctx.strokeStyle = "rgba(56,36,22,0.5)";
        ctx.lineWidth = 8;
        ctx.strokeRect(8, 8, size - 16, size - 16);
        ctx.fillStyle = "rgba(92,126,104,0.35)";
        ctx.fillRect(46, 46, size - 92, size - 92);
      }
    } else if (name === "glass") {
      ctx.strokeStyle = "rgba(240,252,250,0.65)";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, size - 10, size - 10);
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      ctx.moveTo(28, 18); ctx.lineTo(74, 18); ctx.lineTo(28, 110); ctx.closePath();
      ctx.fill();
    } else if (name === "crystal") {
      for (let i = 0; i < 8; i++) {
        const px = rnd() * size;
        const py = rnd() * size;
        const rad = 28 + rnd() * 32;
        const grad = ctx.createLinearGradient(px - rad, py - rad, px + rad, py + rad);
        grad.addColorStop(0, "rgba(225,255,252,0.5)");
        grad.addColorStop(1, "rgba(42,148,170,0.1)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(px, py - rad);
        ctx.lineTo(px + rad * 0.65, py + rad * 0.5);
        ctx.lineTo(px - rad * 0.65, py + rad * 0.4);
        ctx.closePath();
        ctx.fill();
      }
    } else if (name === "torch" || name === "lantern") {
      softBlob("rgba(255,244,185,0.85)", size / 2, size / 2, 74, 0.55);
    } else if (name === "chest") {
      ctx.strokeStyle = "#3d2a16";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, size - 10, size - 10);
      ctx.fillStyle = "#2b2f2e";
      ctx.fillRect(0, size * 0.34, size, 12);
      ctx.fillStyle = "#d9c27a";
      ctx.fillRect(size * 0.44, size * 0.31, size * 0.12, 26);
    } else if (name === "forge") {
      ctx.strokeStyle = "#2f3332";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, size - 10, size - 10);
      ctx.fillStyle = "#1c1f1e";
      ctx.fillRect(size * 0.24, size * 0.52, size * 0.52, size * 0.36);
      softBlob("rgba(255,126,38,0.95)", size * 0.5, size * 0.72, 46, 0.85);
    }

    const orePalettes = {
      iron: ["#e0c4a6", "#a88f76"],
      copper: ["#e69666", "#a85b3b"],
      coal: ["#353a39", "#1d2221"],
      tin: ["#dce5e0", "#99a7a2"],
      lead: ["#8da1ad", "#556873"],
      uranium: ["#c8e86b", "#649e3e"]
    };
    if (orePalettes[name]) {
      const [lightOre, darkOre] = orePalettes[name];
      for (let i = 0; i < 9; i++) {
        const ox = 24 + rnd() * (size - 48);
        const oy = 24 + rnd() * (size - 48);
        const rx = 12 + rnd() * 14;
        const ry = 8 + rnd() * 10;
        const grad = ctx.createLinearGradient(ox - rx, oy - ry, ox + rx, oy + ry);
        grad.addColorStop(0, lightOre);
        grad.addColorStop(1, darkOre);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(rnd() * Math.PI);
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

  function makeToolTexture(kind) {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const palettes = {
      handle: [[116, 78, 46], [148, 102, 62], [92, 60, 34]],
      stone: [[116, 122, 118], [144, 150, 146], [88, 94, 92]],
      iron: [[164, 174, 172], [214, 222, 220], [116, 126, 126]]
    };
    const pal = palettes[kind] || palettes.iron;
    const fbm = createNoiseSampler(kind.charCodeAt(0) * 97);
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = kind === "handle"
          ? fbm(x * 0.018, y * 0.11, 3)
          : kind === "iron"
            ? fbm(x * 0.08, y * 0.015, 2)
            : fbm(x * 0.035, y * 0.035, 3);
        const t = Math.max(0, Math.min(1, (n - 0.25) / 0.5));
        const idx = (y * size + x) * 4;
        data[idx] = Math.round(pal[2][0] * (1 - t) + pal[1][0] * t);
        data[idx + 1] = Math.round(pal[2][1] * (1 - t) + pal[1][1] * t);
        data[idx + 2] = Math.round(pal[2][2] * (1 - t) + pal[1][2] * t);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    if (kind === "iron") {
      const sheen = ctx.createLinearGradient(0, 0, size, size);
      sheen.addColorStop(0, "rgba(255,255,255,0.18)");
      sheen.addColorStop(0.5, "rgba(255,255,255,0)");
      sheen.addColorStop(1, "rgba(0,0,0,0.14)");
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, size, size);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    return texture;
  }

  const materials = {};
  Object.keys(textureNames).forEach(id => {
    const name = textureNames[id];
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: makeBlockTexture(name),
      emissive: name === "crystal" ? 0x167487 : name === "torch" ? 0xff8a22 : name === "lantern" ? 0xffc34d : 0x000000,
      emissiveIntensity: name === "crystal" ? 0.35 : name === "torch" ? 0.75 : name === "lantern" ? 0.58 : 0,
      roughness: name === "crystal" ? 0.28 : name === "glass" ? 0.14 : 0.86,
      metalness: ["iron", "tin", "lead"].includes(name) ? 0.15 : 0.02,
      transparent: name === "glass",
      opacity: name === "glass" ? 0.42 : 1,
      alphaTest: name === "leaves" ? 0.25 : 0,
      depthWrite: name !== "glass"
    });
    if (texturePaths[name]) {
      textureLoader.load(texturePaths[name], texture => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.magFilter = THREE.LinearFilter;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.generateMipmaps = true;
        if (material.map) material.map.dispose();
        material.map = texture;
        material.needsUpdate = true;
      });
    }
    materials[id] = material;
  });

  const specialDropMaterials = new Map();
  function getDropMaterial(type) {
    if (materials[type]) return materials[type];
    if (specialDropMaterials.has(type)) return specialDropMaterials.get(type);
    const color = type === 20 ? 0xe77973 : type === 21 ? 0xc6a36a
      : type === 22 ? 0x65b4cb : type === 23 ? 0x58654b
        : type === 27 ? 0xd95645 : type === 28 ? 0x4ca6cf
          : type === 29 ? 0xc8a463 : type === 39 ? 0xb4544a : type >= 80 ? 0x496d5e
            : type >= 69 ? 0x677b48 : type >= 40 ? 0x8b9290 : 0xe1c36a;
    const material = new THREE.MeshStandardMaterial({ color, metalness: type >= 40 ? 0.42 : 0.1, roughness: 0.55 });
    specialDropMaterials.set(type, material);
    return material;
  }

  const toolMaterials = {
    handle: new THREE.MeshStandardMaterial({ map: makeToolTexture("handle"), roughness: 0.78 }),
    wood: new THREE.MeshStandardMaterial({ map: makeToolTexture("handle"), roughness: 0.82 }),
    stone: new THREE.MeshStandardMaterial({ map: makeToolTexture("stone"), roughness: 0.84 }),
    iron: new THREE.MeshStandardMaterial({ map: makeToolTexture("iron"), metalness: 0.78, roughness: 0.28 }),
    knifeSteel: new THREE.MeshStandardMaterial({ color: 0xd9e1df, metalness: 0.9, roughness: 0.22 }),
    knifeEdge: new THREE.MeshStandardMaterial({ color: 0xf1f4ef, metalness: 0.92, roughness: 0.16 }),
    knifeHandle: new THREE.MeshStandardMaterial({ color: 0x292d2b, roughness: 0.78 }),
    gripWrap: new THREE.MeshStandardMaterial({ color: 0x3b2d22, roughness: 0.9 })
  };

  const firearmMaterials = {
    receiver: new THREE.MeshStandardMaterial({ color: 0x2b3130, metalness: 0.68, roughness: 0.32 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x697370, metalness: 0.85, roughness: 0.24 }),
    polymer: new THREE.MeshStandardMaterial({ color: 0x1e2422, metalness: 0.08, roughness: 0.74 }),
    woodStock: new THREE.MeshStandardMaterial({ map: makeToolTexture("handle"), roughness: 0.65 }),
    optic: new THREE.MeshStandardMaterial({ color: 0x26352f, metalness: 0.55, roughness: 0.28 }),
    lens: new THREE.MeshStandardMaterial({ color: 0x6ad6d0, metalness: 0.2, roughness: 0.12, transparent: true, opacity: 0.68 }),
    reticle: new THREE.MeshBasicMaterial({ color: 0xff463a }),
    laser: new THREE.MeshBasicMaterial({ color: 0xff2828, transparent: true, opacity: 0.55 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc2984e, metalness: 0.75, roughness: 0.26 })
  };

  const handMaterials = {
    skin: new THREE.MeshStandardMaterial({ color: 0xd9b28c, roughness: 0.72, metalness: 0.02 }),
    sleeve: new THREE.MeshStandardMaterial({ color: 0x326a56, roughness: 0.85 })
  };

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const blockGroup = new THREE.Group();
  scene.add(blockGroup);
  const miningOverlay = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({
    color: 0xf0f0d0, wireframe: true, transparent: true, opacity: 0.18, depthTest: true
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
  const vehicleWorldGroup = new THREE.Group();
  scene.add(vehicleWorldGroup);
  const mobGroup = new THREE.Group();
  scene.add(mobGroup);
  const mobs = [];
  let nextMobId = 1;
  const baseDefenses = [];
  let nextDefenseId = 1;
  let pendingDefenseType = 0;

  function makeMobTexture(kind) {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    const pal = kind === "zombie" ? [[76, 118, 68], [98, 145, 84], [54, 84, 50]]
      : kind === "deer" ? [[156, 108, 68], [178, 128, 84], [122, 82, 50]]
        : [[92, 70, 58], [112, 86, 72], [68, 50, 42]];
    const fbm = createNoiseSampler(kind.charCodeAt(0) * 53);
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = fbm(x * 0.04, y * 0.04, 3);
        const t = Math.max(0, Math.min(1, (n - 0.25) / 0.5));
        const idx = (y * size + x) * 4;
        img.data[idx] = Math.round(pal[2][0] * (1 - t) + pal[1][0] * t);
        img.data[idx + 1] = Math.round(pal[2][1] * (1 - t) + pal[1][1] * t);
        img.data[idx + 2] = Math.round(pal[2][2] * (1 - t) + pal[1][2] * t);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    return tex;
  }

  const mobTextures = {
    zombie: makeMobTexture("zombie"),
    deer: makeMobTexture("deer"),
    boar: makeMobTexture("boar")
  };

  function createMobMesh(kind, variant = "walker") {
    const g = new THREE.Group();
    g.userData.limbs = [];
    const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xf4f7f2 });
    const eyeDark = new THREE.MeshBasicMaterial({ color: 0x161918 });
    const zombieEye = new THREE.MeshBasicMaterial({ color: 0xd94438 });
    if (kind === "zombie") {
      const skin = new THREE.MeshStandardMaterial({ map: mobTextures.zombie, roughness: 0.78 });
      const shirtColor = variant === "brute" ? 0x633b39 : variant === "runner" ? 0x536047 : 0x3b4d47;
      const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.85 });
      const pants = new THREE.MeshStandardMaterial({ color: 0x2c3340, roughness: 0.88 });
      addBoxPart(g, 0.42, 0.42, 0.42, 0, 1.32, 0, skin);
      // Zombie face: glowing red eyes + dark mouth
      addBoxPart(g, 0.08, 0.06, 0.03, -0.10, 1.36, -0.215, zombieEye);
      addBoxPart(g, 0.08, 0.06, 0.03, 0.10, 1.36, -0.215, zombieEye);
      addBoxPart(g, 0.16, 0.06, 0.03, 0, 1.22, -0.215, eyeDark);
      addBoxPart(g, 0.52, 0.72, 0.30, 0, 0.75, 0, shirt);
      g.userData.limbs.push(addBoxPart(g, 0.20, 0.60, 0.20, -0.36, 0.85, -0.22, skin, -1.1));
      g.userData.limbs.push(addBoxPart(g, 0.20, 0.60, 0.20, 0.36, 0.85, -0.22, skin, -1.1));
      g.userData.limbs.push(addBoxPart(g, 0.22, 0.55, 0.24, -0.14, 0.28, 0, pants));
      g.userData.limbs.push(addBoxPart(g, 0.22, 0.55, 0.24, 0.14, 0.28, 0, pants));
      if (variant === "brute") g.scale.set(1.3, 1.35, 1.3);
      else if (variant === "runner") g.scale.set(0.88, 1.03, 0.88);
    } else if (kind === "deer") {
      const fur = new THREE.MeshStandardMaterial({ map: mobTextures.deer, roughness: 0.82 });
      addBoxPart(g, 0.46, 0.44, 0.92, 0, 0.68, 0, fur);
      addBoxPart(g, 0.24, 0.34, 0.28, 0, 1.02, -0.42, fur);
      // Deer face: eyes, nose, ears
      addBoxPart(g, 0.05, 0.05, 0.03, -0.09, 1.08, -0.565, eyeDark);
      addBoxPart(g, 0.05, 0.05, 0.03, 0.09, 1.08, -0.565, eyeDark);
      addBoxPart(g, 0.08, 0.06, 0.04, 0, 0.96, -0.57, eyeDark);
      addBoxPart(g, 0.06, 0.12, 0.04, -0.12, 1.24, -0.40, fur);
      addBoxPart(g, 0.06, 0.12, 0.04, 0.12, 1.24, -0.40, fur);
      [[-0.16, -0.32], [0.16, -0.32], [-0.16, 0.32], [0.16, 0.32]].forEach(([lx, lz]) => {
        g.userData.limbs.push(addBoxPart(g, 0.12, 0.48, 0.12, lx, 0.24, lz, fur));
      });
    } else {
      const fur = new THREE.MeshStandardMaterial({ map: mobTextures.boar, roughness: 0.84 });
      addBoxPart(g, 0.52, 0.40, 0.76, 0, 0.44, 0, fur);
      addBoxPart(g, 0.34, 0.28, 0.28, 0, 0.46, -0.44, fur);
      // Boar face: eyes, snout, tusks
      addBoxPart(g, 0.05, 0.05, 0.03, -0.10, 0.52, -0.585, eyeWhite);
      addBoxPart(g, 0.05, 0.05, 0.03, 0.10, 0.52, -0.585, eyeWhite);
      addBoxPart(g, 0.16, 0.10, 0.06, 0, 0.40, -0.60, eyeDark);
      addBoxPart(g, 0.04, 0.08, 0.04, -0.10, 0.40, -0.61, eyeWhite);
      addBoxPart(g, 0.04, 0.08, 0.04, 0.10, 0.40, -0.61, eyeWhite);
      [[-0.18, -0.24], [0.18, -0.24], [-0.18, 0.24], [0.18, 0.24]].forEach(([lx, lz]) => {
        g.userData.limbs.push(addBoxPart(g, 0.12, 0.26, 0.12, lx, 0.13, lz, fur));
      });
    }
    return g;
  }

  function disposeMobMesh(mob) {
    mobGroup.remove(mob.mesh);
    mob.mesh.traverse(node => {
      if (node.geometry) node.geometry.dispose();
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach(material => material?.dispose());
    });
  }

  function spawnMobs(count = isNightTime ? 22 : 14) {
    const ownedMobCount = () => mobs.reduce((total, mob) => total + (mob.ownerId === localPlayerId), 0);
    while (ownedMobCount() < count) {
      const zombieCount = mobs.reduce((total, mob) => total + (mob.ownerId === localPlayerId && mob.kind === "zombie"), 0);
      const isZombie = zombieCount < (isNightTime ? 16 : 8) && Math.random() < (isNightTime ? 0.82 : 0.58);
      const kind = isZombie ? "zombie" : (Math.random() < 0.5 ? "deer" : "boar");
      const variant = kind !== "zombie" ? "" : isNightTime && Math.random() < 0.18
        ? (Math.random() < 0.7 ? "runner" : "brute") : "walker";
      const angle = Math.random() * Math.PI * 2;
      const dist = (isZombie ? 16 : 10) + Math.random() * 34;
      const mx = state.x + Math.cos(angle) * dist;
      const mz = state.z + Math.sin(angle) * dist;
      const my = window.voxelGroundAt ? window.voxelGroundAt(mx, mz, 60) : 10;
      const mesh = createMobMesh(kind, variant);
      mesh.position.set(mx, my, mz);
      mobGroup.add(mesh);
      mobs.push({
        id: `${localPlayerId}:${nextMobId++}`, ownerId: localPlayerId,
        kind, variant, x: mx, y: my, z: mz, yaw: Math.random() * Math.PI * 2,
        hp: kind === "zombie" ? (variant === "brute" ? 180 : variant === "runner" ? 58 : 75) : 40,
        wanderTimer: 1 + Math.random() * 3,
        attackCooldown: 0, fleeTimer: 0, walkPhase: Math.random() * Math.PI * 2, mesh
      });
    }
  }

  let lastZombieWaveCycle = -1;
  function spawnZombieWave(cycle) {
    lastZombieWaveCycle = cycle;
    const ownedCount = mobs.reduce((total, mob) => total + (mob.ownerId === localPlayerId), 0);
    const waveCount = Math.min(10 + Math.floor(cycle / 8), 16);
    let excess = Math.max(0, ownedCount + waveCount - 60);
    const distantMobs = mobs.filter(mob => mob.ownerId === localPlayerId)
      .sort((a, b) => Math.hypot(b.x - state.x, b.z - state.z) - Math.hypot(a.x - state.x, a.z - state.z));
    for (const mob of distantMobs) {
      if (excess <= 0) break;
      disposeMobMesh(mob);
      const index = mobs.indexOf(mob);
      if (index >= 0) mobs.splice(index, 1);
      excess--;
    }
    for (let index = 0; index < waveCount; index++) {
      const roll = Math.random();
      const variant = roll < 0.26 ? "brute" : roll < 0.68 ? "runner" : "walker";
      const angle = Math.PI * 2 * index / waveCount + (Math.random() - 0.5) * 0.24;
      const distance = 28 + Math.random() * 16;
      const mx = state.x + Math.cos(angle) * distance;
      const mz = state.z + Math.sin(angle) * distance;
      const my = window.voxelGroundAt ? window.voxelGroundAt(mx, mz, 60) : 10;
      const mesh = createMobMesh("zombie", variant);
      mesh.position.set(mx, my, mz);
      mobGroup.add(mesh);
      mobs.push({
        id: `${localPlayerId}:${nextMobId++}`, ownerId: localPlayerId,
        kind: "zombie", variant, x: mx, y: my, z: mz,
        yaw: Math.atan2(state.x - mx, state.z - mz),
        hp: variant === "brute" ? 180 : variant === "runner" ? 58 : 90,
        isWave: true, wanderTimer: 0, attackCooldown: 0, fleeTimer: 0, walkPhase: Math.random() * Math.PI * 2, mesh
      });
    }
    toast(`¡Oleada ${Math.floor(cycle / 4)}! ${waveCount} zombis vienen a por ti`);
    sendMobSnapshot();
  }

  function damageMob(mob, dmg, fromNetwork = false) {
    if (mob.ownerId !== localPlayerId && !fromNetwork) {
      send({ type: "mob-hit", mobId: mob.id, damage: Math.max(1, Math.round(dmg * (state.attackMultiplier ?? 1.0))) });
      return;
    }
    const scale = fromNetwork ? 1 : (state.attackMultiplier ?? 1.0);
    mob.hp -= Math.max(1, Math.round(dmg * scale));
    if (mob.kind !== "zombie") mob.fleeTimer = 5.0;
    playSound("mine");
    if (mob.hp <= 0) {
      disposeMobMesh(mob);
      const idx = mobs.indexOf(mob);
      if (idx >= 0) mobs.splice(idx, 1);
      if (mob.kind === "zombie") {
        const loot = Math.random();
        if (loot < 0.42) spawnEntityDrop(mob, 7, 1 + (Math.random() < 0.2 ? 1 : 0));
        else if (loot < 0.78) spawnEntityDrop(mob, 29, 45 + Math.floor(Math.random() * 45));
        else if (loot < 0.90) spawnEntityDrop(mob, 21, 1);
        else spawnEntityDrop(mob, 30, 1);
        toast("Zombie eliminado · recursos en el suelo");
      } else {
        spawnEntityDrop(mob, 39, 1 + Math.floor(Math.random() * 3));
        toast("Animal cazado · carne fresca en el suelo");
      }
      if (!inventoryPanel.classList.contains("hidden")) renderInventory();
      spawnMobs();
      sendMobSnapshot();
    }
  }

  function spawnEntityDrop(mob, type, amount) {
    const drop = JSON.parse(window.voxelSpawnDrop(type, amount, mob.x, mob.y + 0.4, mob.z));
    if (drop) send({ type: "drop", drop });
  }

  function updateMobs(dt) {
    for (let i = mobs.length - 1; i >= 0; i--) {
      const m = mobs[i];
      if (m.ownerId !== localPlayerId) {
        const blend = 1 - Math.exp(-dt * 14);
        m.x += ((m.targetX ?? m.x) - m.x) * blend;
        m.y += ((m.targetY ?? m.y) - m.y) * blend;
        m.z += ((m.targetZ ?? m.z) - m.z) * blend;
        const remoteYaw = m.targetYaw ?? m.yaw;
        m.yaw += Math.atan2(Math.sin(remoteYaw - m.yaw), Math.cos(remoteYaw - m.yaw)) * blend;
        m.walkPhase += dt * (m.kind === "zombie" ? 10 : 7);
        m.mesh.position.set(m.x, m.y, m.z);
        m.mesh.rotation.y = m.yaw;
        m.mesh.userData.limbs?.forEach((limb, index) => {
          limb.rotation.x = Math.sin(m.walkPhase + ((index % 2) ? Math.PI : 0)) * 0.42;
        });
        continue;
      }
      const dx = state.x - m.x;
      const dz = state.z - m.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 68) {
        disposeMobMesh(m);
        mobs.splice(i, 1);
        continue;
      }
      m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      m.fleeTimer = Math.max(0, m.fleeTimer - dt);
      m.turnCooldown = Math.max(0, (m.turnCooldown || 0) - dt);
      let speed = 1.6;
      const chaseRange = m.isWave ? 70 : m.variant === "runner" ? 52 : isNightTime ? 38 : 24;
      if (m.kind === "zombie" && dist < chaseRange && state.health > 0) {
        if (m.turnCooldown <= 0) m.yaw = Math.atan2(-dx, -dz);
        speed = m.variant === "runner" ? (isNightTime ? 6.1 : 4.8)
          : m.variant === "brute" ? (isNightTime ? 2.8 : 2.2) : (isNightTime ? 4.1 : 2.9);
        if (dist <= 1.05 && m.attackCooldown <= 0 && !activeVehicleId) {
          m.attackCooldown = isNightTime ? 0.78 : 1.25;
          if (window.voxelTakeMobDamage) window.voxelTakeMobDamage(m.variant === "brute" ? 24 : m.variant === "runner" ? 12 : isNightTime ? 16 : 10);
          playSound("warning");
          toast("¡Un zombie te ha golpeado!");
        }
      } else if (m.fleeTimer > 0) {
        if (m.turnCooldown <= 0) m.yaw = Math.atan2(dx, dz);
        speed = 4.2;
      } else {
        m.wanderTimer -= dt;
        if (m.wanderTimer <= 0) {
          m.yaw += (Math.random() - 0.5) * 2.0;
          m.wanderTimer = 2.5 + Math.random() * 3.5;
        }
      }
      const nx = m.x - Math.sin(m.yaw) * speed * dt;
      const nz = m.z - Math.cos(m.yaw) * speed * dt;
      const blocked = window.voxelIsSolidAt && window.voxelIsSolidAt(nx, m.y + 0.8, nz);
      const ny = window.voxelGroundAt ? window.voxelGroundAt(nx, nz, m.y + 1.5) : m.y;
      if (!blocked && Math.abs(ny - m.y) <= 1.5) {
        m.x = nx; m.y = ny; m.z = nz;
      } else if (m.turnCooldown <= 0) {
        m.yaw += Math.PI * 0.65;
        m.turnCooldown = 0.85;
      }
      m.mesh.position.set(m.x, m.y, m.z);
      m.mesh.rotation.y = m.yaw;
      m.walkPhase += dt * (dist < chaseRange && m.kind === "zombie" ? 13 : 7);
      m.mesh.userData.limbs?.forEach((limb, index) => {
        const limbPhase = m.walkPhase + ((index % 2) ? Math.PI : 0);
        limb.rotation.x = Math.sin(limbPhase) * (dist > 2 ? 0.62 : 0.08);
      });
    }
    const targetCount = isNightTime ? 22 : 14;
    if (mobs.reduce((total, mob) => total + (mob.ownerId === localPlayerId), 0) < targetCount) spawnMobs(targetCount);
  }

  function sendMobSnapshot(targetPlayerId) {
    if (!channel || channel.readyState !== "open") return;
    const ownedMobs = mobs.filter(mob => mob.ownerId === localPlayerId).map(mob => ({
      id: mob.id, kind: mob.kind, x: mob.x, y: mob.y, z: mob.z, yaw: mob.yaw,
      variant: mob.variant, isWave: Boolean(mob.isWave), hp: mob.hp, walkPhase: mob.walkPhase
    }));
    send({ type: "mobs", ownerId: localPlayerId, mobs: ownedMobs, target: targetPlayerId });
  }

  function applyMobSnapshot(packet) {
    const ownerId = packet.ownerId || packet.playerId;
    if (typeof ownerId !== "string" || ownerId === localPlayerId || !Array.isArray(packet.mobs) || packet.mobs.length > 64) return;
    const seen = new Set();
    const maxRemoteMobs = 64;
    packet.mobs.forEach(data => {
      if (!data || typeof data.id !== "string" || !data.id.startsWith(`${ownerId}:`) ||
          !["zombie", "deer", "boar"].includes(data.kind) ||
          (data.kind === "zombie" && !["walker", "runner", "brute"].includes(data.variant)) ||
          ![data.x, data.y, data.z, data.yaw, data.hp].every(Number.isFinite) ||
          Math.hypot(data.x - state.x, data.z - state.z) > 80) return;
      seen.add(data.id);
      let mob = mobs.find(candidate => candidate.id === data.id);
      if (!mob) {
        if (mobs.reduce((total, candidate) => total + (candidate.ownerId !== localPlayerId), 0) >= maxRemoteMobs) return;
        const mesh = createMobMesh(data.kind, data.variant);
        mesh.position.set(data.x, data.y, data.z);
        mobGroup.add(mesh);
        mob = { id: data.id, ownerId, kind: data.kind, variant: data.variant, x: data.x, y: data.y, z: data.z,
          yaw: data.yaw, hp: data.hp, targetX: data.x, targetY: data.y, targetZ: data.z,
          targetYaw: data.yaw, walkPhase: data.walkPhase || 0, isWave: data.isWave === true, mesh };
        mobs.push(mob);
      } else {
        mob.targetX = data.x; mob.targetY = data.y; mob.targetZ = data.z;
        mob.targetYaw = data.yaw; mob.hp = data.hp; mob.isWave = data.isWave === true;
      }
    });
    for (let index = mobs.length - 1; index >= 0; index--) {
      const mob = mobs[index];
      if (mob.ownerId !== ownerId || seen.has(mob.id)) continue;
      disposeMobMesh(mob);
      mobs.splice(index, 1);
    }
  }

  function removeRemoteMobs(ownerId) {
    for (let index = mobs.length - 1; index >= 0; index--) {
      const mob = mobs[index];
      if (mob.ownerId === localPlayerId || (ownerId && mob.ownerId !== ownerId)) continue;
      disposeMobMesh(mob);
      mobs.splice(index, 1);
    }
  }

  function createDefenseMesh(kind) {
    const group = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: kind === "turret" ? 0x4c554f : 0x765437, roughness: 0.9 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x69716c, metalness: 0.72, roughness: 0.38 });
    const spike = new THREE.MeshStandardMaterial({ color: 0xb9b7a9, metalness: 0.6, roughness: 0.4 });
    const part = (geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = true;
      group.add(mesh);
      return mesh;
    };
    if (kind === "trap") {
      part(new THREE.BoxGeometry(1.05, 0.16, 1.05), wood, 0, 0.08, 0);
      [-0.36, 0, 0.36].forEach(x => [-0.34, 0.10, 0.34].forEach(z =>
        part(new THREE.ConeGeometry(0.13, 0.62, 4), spike, x, 0.45, z)));
    } else {
      part(new THREE.CylinderGeometry(0.55, 0.62, 0.22, 8), wood, 0, 0.11, 0);
      part(new THREE.CylinderGeometry(0.28, 0.34, 0.30, 8), metal, 0, 0.35, 0);
      part(new THREE.BoxGeometry(0.60, 0.30, 0.55), metal, 0, 0.61, 0);
      [-0.18, 0.18].forEach(x => part(new THREE.CylinderGeometry(0.055, 0.055, 0.72, 8),
        spike, x, 0.61, -0.53, Math.PI / 2, 0, 0));
    }
    return group;
  }

  function disposeDefenseMesh(defense) {
    scene.remove(defense.mesh);
    const geometries = new Set(), materials = new Set();
    defense.mesh.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      (Array.isArray(node.material) ? node.material : [node.material]).forEach(material => {
        if (material) materials.add(material);
      });
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
  }

  function addBaseDefense(data) {
    if (!data || typeof data.id !== "string" || !["trap", "turret"].includes(data.kind) ||
        ![data.x, data.y, data.z].every(Number.isFinite)) return null;
    let defense = baseDefenses.find(item => item.id === data.id);
    if (defense) return defense;
    if (data.ownerId === localPlayerId) {
      if (baseDefenses.filter(item => item.ownerId === localPlayerId).length >= 24) return null;
    } else if (baseDefenses.filter(item => item.ownerId !== localPlayerId).length >= 64 ||
        baseDefenses.filter(item => item.ownerId === data.ownerId).length >= 24) return null;
    defense = { id: data.id, ownerId: data.ownerId, kind: data.kind,
      x: data.x, y: data.y, z: data.z, cooldown: 0, mesh: createDefenseMesh(data.kind) };
    defense.mesh.position.set(data.x, data.y, data.z);
    scene.add(defense.mesh);
    baseDefenses.push(defense);
    return defense;
  }

  function sendBaseDefenseSnapshot(targetPlayerId) {
    send({ type: "base-defenses", ownerId: localPlayerId,
      defenses: baseDefenses.filter(defense => defense.ownerId === localPlayerId).map(({ id, kind, x, y, z }) => ({ id, kind, x, y, z })),
      target: targetPlayerId });
  }

  function applyBaseDefenseSnapshot(packet) {
    const ownerId = packet.ownerId || packet.playerId;
    if (typeof ownerId !== "string" || ownerId === localPlayerId || !Array.isArray(packet.defenses) || packet.defenses.length > 64) return;
    const seen = new Set();
    packet.defenses.forEach(data => {
      if (!data || Math.hypot(data.x - state.x, data.z - state.z) > 160) return;
      const defense = addBaseDefense({ ...data, ownerId });
      if (defense) seen.add(defense.id);
    });
    for (let index = baseDefenses.length - 1; index >= 0; index--) {
      const defense = baseDefenses[index];
      if (defense.ownerId !== ownerId || seen.has(defense.id)) continue;
      disposeDefenseMesh(defense);
      baseDefenses.splice(index, 1);
    }
  }

  function removeRemoteDefenses(ownerId) {
    for (let index = baseDefenses.length - 1; index >= 0; index--) {
      const defense = baseDefenses[index];
      if (defense.ownerId === localPlayerId || (ownerId && defense.ownerId !== ownerId)) continue;
      disposeDefenseMesh(defense);
      baseDefenses.splice(index, 1);
    }
  }

  function updateBaseDefenses(dt) {
    baseDefenses.forEach(defense => {
      if (defense.ownerId !== localPlayerId) return;
      defense.cooldown = Math.max(0, defense.cooldown - dt);
      const radius = defense.kind === "turret" ? 22 : 1.35;
      let target = null, nearest = radius;
      mobs.forEach(mob => {
        if (mob.kind !== "zombie") return;
        const distance = Math.hypot(mob.x - defense.x, mob.z - defense.z);
        if (distance < nearest) { nearest = distance; target = mob; }
      });
      if (!target || defense.cooldown > 0) return;
      defense.cooldown = defense.kind === "turret" ? 0.82 : 1.1;
      defense.mesh.rotation.y = Math.atan2(target.x - defense.x, target.z - defense.z);
      if (defense.kind === "turret") {
        drawTracer(new THREE.Vector3(defense.x, defense.y + 0.8, defense.z),
          new THREE.Vector3(target.x, target.y + 0.9, target.z), 0xffc66b);
        damageMob(target, 26);
      } else {
        damageMob(target, 36);
      }
    });
  }

  function placeBaseDefense(kind) {
    raycaster.setFromCamera(center, camera);
    const hit = raycaster.intersectObjects(blockGroup.children, false)[0];
    if (!hit || hit.distance > 12 || hit.face.normal.y < 0.65) {
      toast("Apunta a una superficie de suelo cercana para colocar la defensa");
      return false;
    }
    if (baseDefenses.filter(defense => defense.ownerId === localPlayerId).length >= 24) {
      toast("Tu base ya tiene el máximo de 24 defensas");
      return false;
    }
    const x = Math.floor(hit.point.x) + 0.5;
    const z = Math.floor(hit.point.z) + 0.5;
    const y = window.voxelGroundMaxInBox
      ? window.voxelGroundMaxInBox(x, z, 0.35, 0.35, hit.point.y + 2.5) + 0.02
      : hit.point.y + 0.02;
    const type = kind === "trap" ? 1 : 2;
    if (!window.voxelBuildDefense(type)) {
      pendingDefenseType = 0;
      basePlacementStatus.textContent = "Elige una defensa y apunta al suelo para colocarla.";
      toast("No tienes materiales suficientes para construir esa defensa");
      return false;
    }
    const defense = addBaseDefense({ id: `${localPlayerId}:defense:${nextDefenseId++}`,
      ownerId: localPlayerId, kind, x, y, z });
    if (defense) send({ type: "base-defense", defense: { id: defense.id, ownerId: localPlayerId, kind, x, y, z } });
    sendBaseDefenseSnapshot();
    pendingDefenseType = 0;
    basePlacementStatus.textContent = "Elige una defensa y apunta al suelo para colocarla.";
    basePanel.classList.add("hidden");
    toast(kind === "turret" ? "Torreta montada: ataca zombis cercanos" : "Trampa colocada: dañará a los zombis que la pisen");
    return true;
  }

  const fallingMeshes = new Map();
  const dropGeometry = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  const dropRingGeometry = new THREE.TorusGeometry(0.27, 0.018, 6, 24);
  const dropRingMaterial = new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.9 });
  const muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd98b, transparent: true, opacity: 0.9 }));
  muzzleFlash.visible = false;
  scene.add(muzzleFlash);

  const pickupMaterials = [
    new THREE.MeshStandardMaterial({ color: 0xe9c55d, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: 0x84b9a2, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: 0xe58b52, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: 0x6da968, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: 0xd89057, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: 0xe77973, roughness: 0.55 })
  ];
  const crateHardware = new THREE.MeshStandardMaterial({ color: 0x555d5b, metalness: 0.72, roughness: 0.42 });
  const crateMarking = new THREE.MeshStandardMaterial({ color: 0xf3ead1, roughness: 0.85 });
  const bulletGeometry = new THREE.CylinderGeometry(0.018, 0.022, 0.08, 6);
  const bulletMetal = new THREE.MeshStandardMaterial({ color: 0xcaa75a, metalness: 0.62, roughness: 0.45 });

  function makeAmmoCrate(pickup) {
    const group = new THREE.Group();
    const wood = materials[4];
    const planks = materials[11];
    const accent = pickup.weapon === 14 ? new THREE.MeshStandardMaterial({ color: 0xc29356, roughness: 0.5 })
      : pickup.weapon === 15 ? new THREE.MeshStandardMaterial({ color: 0xd14b3c, roughness: 0.5 })
        : pickup.weapon === 16 ? new THREE.MeshStandardMaterial({ color: 0x4b9fc8, roughness: 0.5 })
          : pickup.weapon >= 17 ? new THREE.MeshStandardMaterial({ color: 0x4b876e, roughness: 0.5 })
            : (pickupMaterials[pickup.weapon >= 8 ? pickup.weapon - 8 : pickup.weapon - 1] || pickupMaterials[0]);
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
    board(0.24, 0.16, 0.03, 0, 0.4, 0.35, accent);
    if (pickup.weapon === 6) {
      board(0.045, 0.12, 0.015, 0, 0.4, 0.37, crateMarking);
      board(0.12, 0.045, 0.015, 0, 0.4, 0.37, crateMarking);
    } else if (pickup.weapon === 7) {
      const grenadeMark = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), crateMarking);
      grenadeMark.position.set(0, 0.4, 0.38);
      group.add(grenadeMark);
    } else if (pickup.weapon === 14) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 10), crateHardware);
      can.position.set(0, 0.4, 0.38);
      group.add(can);
    } else if (pickup.weapon >= 15) {
      board(0.14, 0.12, 0.02, 0, 0.4, 0.37, crateMarking);
    } else {
      [-0.055, 0, 0.055].forEach(x => {
        const bullet = new THREE.Mesh(bulletGeometry, bulletMetal);
        bullet.position.set(x, 0.4, 0.37);
        bullet.rotation.x = Math.PI / 2;
        group.add(bullet);
      });
    }
    return group;
  }

  const pickupMeshes = new Map();
  const dropMeshes = new Map();
  let pickupRenderRevision = -1;
  let dropRenderRevision = -1;
  let dropMotionRevision = -1;
  let worldSignature = -1;
  const chunkRevisions = new Map();
  const chunkSlots = new Map();
  const terrainChunks = new Map();
  const blockMeshes = new Map();
  const nextBlockIndex = new Map();
  const freeBlockIndices = new Map();
  const zeroBlockMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  const minimap = document.querySelector("#minimap");
  const minimapContext = minimap.getContext("2d");
  const minimapColors = {
    1: "#709b50", 2: "#8a694b", 3: "#848b87", 4: "#a77a4e", 5: "#d3c18c",
    6: "#527a46", 7: "#8c8275", 8: "#a96040", 9: "#424746", 10: "#9b7045",
    11: "#b18450", 12: "#686f6b", 13: "#9b5543", 14: "#b2d8d6", 15: "#8d8779",
    16: "#62d9d4", 17: "#a6b2ad", 18: "#687781", 19: "#7ea63a"
  };
  let surface = new Map();

  function drawTerrainMap(blocks) {
    surface = new Map();
    blocks.forEach(block => {
      const key = `${block.x},${block.z}`;
      if (!surface.has(key) || block.y > surface.get(key).y) surface.set(key, block);
    });
    minimapCacheDirty = true;
  }

  function blockMatrix(block, transform) {
    if (block.t === 24) {
      transform.position.set(block.x + 0.5, block.y + 0.34, block.z + 0.5);
      transform.scale.set(0.16, 0.68, 0.16);
    } else if (block.t === 25) {
      transform.position.set(block.x + 0.5, block.y + 0.5, block.z + 0.5);
      transform.scale.set(0.56, 0.72, 0.56);
    } else if (block.t === 38) {
      transform.position.set(block.x + 0.5, block.y + 0.48, block.z + 0.5);
      transform.scale.set(0.72, 0.96, 0.24);
    } else if (block.t === 32) {
      transform.position.set(block.x + 0.5, block.y + 0.96, block.z + 0.5);
      transform.scale.set(0.94, 1.92, 0.24);
    } else if (block.t === 33) {
      transform.position.set(block.x + 0.14, block.y + 0.96, block.z + 0.85);
      transform.scale.set(0.22, 1.92, 0.92);
    } else if (block.t === 36 || block.t === 37) {
      transform.position.set(block.x + 0.5, block.y + 0.35, block.z + 0.5);
      transform.scale.set(0.62, 0.70, 0.62);
    } else {
      transform.position.set(block.x + 0.5, block.y + 0.5, block.z + 0.5);
      transform.scale.set(1, 1, 1);
    }
    transform.rotation.set(0, 0, 0);
    transform.updateMatrix();
    return transform.matrix;
  }

  function createBlockMesh(type, capacity) {
    const mesh = new THREE.InstancedMesh(cube, materials[type], capacity);
    mesh.count = 0;
    mesh.userData.blocks = Array(capacity).fill(null);
    blockMeshes.set(type, mesh);
    nextBlockIndex.set(type, 0);
    freeBlockIndices.set(type, []);
    blockGroup.add(mesh);
    return mesh;
  }

  function ensureBlockMeshCapacity(type, required) {
    let mesh = blockMeshes.get(type);
    if (!mesh) return createBlockMesh(type, Math.max(4096, required + 1024));
    const capacity = mesh.instanceMatrix.count;
    if (required <= capacity) return mesh;
    const grown = new THREE.InstancedMesh(cube, materials[type], Math.max(required, capacity * 2));
    grown.count = mesh.count;
    grown.userData.blocks = Array(grown.instanceMatrix.count).fill(null);
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < mesh.count; index++) {
      mesh.getMatrixAt(index, matrix);
      grown.setMatrixAt(index, matrix);
      grown.userData.blocks[index] = mesh.userData.blocks[index];
    }
    grown.instanceMatrix.needsUpdate = true;
    blockGroup.remove(mesh);
    blockGroup.add(grown);
    blockMeshes.set(type, grown);
    mesh.dispose();
    return grown;
  }

  function releaseChunkInstances(key) {
    const slots = chunkSlots.get(key) || [];
    slots.forEach(({ type, index }) => {
      const mesh = blockMeshes.get(type);
      if (!mesh) return;
      mesh.setMatrixAt(index, zeroBlockMatrix);
      mesh.userData.blocks[index] = null;
      freeBlockIndices.get(type).push(index);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingBox = null;
      mesh.boundingSphere = null;
    });
    chunkSlots.delete(key);
  }

  function addChunkInstances(key, blocks) {
    const groups = {};
    blocks.forEach(block => {
      const type = String(block.t);
      if (!groups[type]) groups[type] = [];
      groups[type].push(block);
    });
    const transform = new THREE.Object3D();
    const slots = [];
    Object.entries(groups).forEach(([type, entries]) => {
      let next = nextBlockIndex.get(type) || 0;
      const free = freeBlockIndices.get(type) || [];
      const mesh = ensureBlockMeshCapacity(type, next + Math.max(0, entries.length - free.length));
      entries.forEach(block => {
        const index = free.length ? free.pop() : next++;
        mesh.setMatrixAt(index, blockMatrix(block, transform));
        mesh.userData.blocks[index] = block;
        slots.push({ type, index });
        if (index >= mesh.count) mesh.count = index + 1;
      });
      nextBlockIndex.set(type, next);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingBox = null;
      mesh.boundingSphere = null;
    });
    chunkSlots.set(key, slots);
    terrainChunks.set(key, blocks);
  }

  function rebuildTerrainSurface() {
    surface = new Map();
    terrainChunks.forEach(blocks => blocks.forEach(block => {
      const key = `${block.x},${block.z}`;
      if (!surface.has(key) || block.y > surface.get(key).y) surface.set(key, block);
    }));
    minimapCacheDirty = true;
  }

  function initializeChunkMeshes(manifest) {
    const blocks = JSON.parse(window.voxelWorld());
    drawTerrainMap(blocks);
    const groups = {};
    blocks.forEach(block => {
      const type = String(block.t);
      if (!groups[type]) groups[type] = [];
      groups[type].push(block);
      const key = `${Math.floor(block.x / 16)},${Math.floor(block.z / 16)}`;
      if (!terrainChunks.has(key)) terrainChunks.set(key, []);
      terrainChunks.get(key).push(block);
    });
    const transform = new THREE.Object3D();
    Object.entries(groups).forEach(([type, entries]) => {
      const capacity = entries.length + Math.max(2048, Math.ceil(entries.length * 0.2));
      const mesh = createBlockMesh(type, capacity);
      mesh.count = entries.length;
      const allSlots = new Map();
      entries.forEach((block, index) => {
        mesh.setMatrixAt(index, blockMatrix(block, transform));
        mesh.userData.blocks[index] = block;
        const key = `${Math.floor(block.x / 16)},${Math.floor(block.z / 16)}`;
        if (!allSlots.has(key)) allSlots.set(key, []);
        allSlots.get(key).push({ type, index });
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingBox = null;
      mesh.boundingSphere = null;
      allSlots.forEach((slots, key) => {
        if (!chunkSlots.has(key)) chunkSlots.set(key, []);
        chunkSlots.get(key).push(...slots);
      });
      nextBlockIndex.set(type, entries.length);
    });
    manifest.forEach(chunk => chunkRevisions.set(`${chunk.x},${chunk.z}`, chunk.revision));
  }

  function renderWorld() {
    const revision = window.voxelChunkRevision();
    if (revision === worldSignature) return;
    const manifest = JSON.parse(window.voxelChunkManifest());
    if (!chunkRevisions.size) {
      initializeChunkMeshes(manifest);
    } else {
      const active = new Set(manifest.map(chunk => `${chunk.x},${chunk.z}`));
      let terrainChanged = false;
      Array.from(chunkRevisions.keys()).forEach(key => {
        if (active.has(key)) return;
        releaseChunkInstances(key);
        terrainChunks.delete(key);
        chunkRevisions.delete(key);
        terrainChanged = true;
      });
      manifest.forEach(chunk => {
        const key = `${chunk.x},${chunk.z}`;
        if (chunkRevisions.get(key) === chunk.revision) return;
        releaseChunkInstances(key);
        const blocks = JSON.parse(window.voxelChunkBlocks(chunk.x, chunk.z));
        addChunkInstances(key, blocks);
        chunkRevisions.set(key, chunk.revision);
        terrainChanged = true;
      });
      if (terrainChanged) rebuildTerrainSurface();
    }
    renderPickups();
    renderDrops();
    worldSignature = revision;
  }

  function renderFallingBlocks() {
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
    });
    Array.from(fallingMeshes.entries()).forEach(([id, mesh]) => {
      if (active.has(id)) return;
      fallingGroup.remove(mesh);
      fallingMeshes.delete(id);
    });
  }

  function renderPickups() {
    const revision = window.voxelPickupRevision();
    if (revision === pickupRenderRevision) return;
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
    pickupRenderRevision = revision;
  }

  function renderDrops() {
    const revision = window.voxelDropRevision();
    const motionRevision = window.voxelDropMotionRevision();
    if (revision === dropRenderRevision) {
      if (motionRevision === dropMotionRevision) return;
      const current = new Map(JSON.parse(window.voxelDrops()).map(drop => [drop.id, drop]));
      dropMeshes.forEach(group => {
        let x = 0, y = 0, z = 0, count = 0;
        group.userData.drops.forEach(drop => {
          const moved = current.get(drop.id);
          if (!moved) return;
          drop.x = moved.x; drop.y = moved.y; drop.z = moved.z;
          x += moved.x; y += moved.y; z += moved.z; count++;
        });
        if (count) group.position.set(x / count, y / count, z / count);
      });
      dropMotionRevision = motionRevision;
      return;
    }
    const previousCreatedAt = new Map(Array.from(dropMeshes.entries(),
      ([key, group]) => [key, group.userData.createdAt]));
    dropGroup.clear();
    dropMeshes.clear();
    const clusters = [];
    const bins = new Map();
    const cellSize = 1.5;
    JSON.parse(window.voxelDrops()).forEach(drop => {
      if (!Number.isInteger(drop.type) || drop.type < 1 || drop.type > 91) return;
      const cellX = Math.floor(drop.x / cellSize);
      const cellY = Math.floor(drop.y / cellSize);
      const cellZ = Math.floor(drop.z / cellSize);
      let cluster = null;
      for (let ox = -1; ox <= 1 && !cluster; ox++) {
        for (let oy = -1; oy <= 1 && !cluster; oy++) {
          for (let oz = -1; oz <= 1 && !cluster; oz++) {
            const candidates = bins.get(`${drop.type}:${cellX + ox}:${cellY + oy}:${cellZ + oz}`) || [];
            cluster = drop.type < 40 && drop.type !== 29 ? candidates.find(candidate => candidate.amount + drop.amount <= 64 &&
              (candidate.x - drop.x) ** 2 + (candidate.y - drop.y) ** 2 + (candidate.z - drop.z) ** 2 <= 2.25) || null : null;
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
        cluster = { key: drop.id, type: drop.type, amount: drop.amount, x: drop.x, y: drop.y, z: drop.z, items: [drop] };
        clusters.push(cluster);
      }
      const bucketKey = `${drop.type}:${cellX}:${cellY}:${cellZ}`;
      if (!bins.has(bucketKey)) bins.set(bucketKey, []);
      if (!bins.get(bucketKey).includes(cluster)) bins.get(bucketKey).push(cluster);
    });

    clusters.forEach(cluster => {
      const group = new THREE.Group();
      const visualItems = cluster.type === 29 ? 1 : Math.min(3, cluster.amount);
      for (let index = 0; index < visualItems; index++) {
        const item = new THREE.Mesh(dropGeometry, getDropMaterial(cluster.type));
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
      group.userData.createdAt = previousCreatedAt.get(cluster.key) ?? performance.now();
      dropMeshes.set(cluster.key, group);
      dropGroup.add(group);
    });
    dropRenderRevision = revision;
    dropMotionRevision = motionRevision;
  }

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: 0x607a4b, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.5;
  scene.add(ground);

  function makeAvatar(color) {
    const group = new THREE.Group();
    const bodySkinRegions = [[28, 20, 4, 12], [16, 20, 4, 12], [20, 16, 8, 4], [28, 16, 8, 4], [32, 20, 8, 12], [20, 20, 8, 12]];
    const headSkinRegions = [[0, 8, 8, 8], [16, 8, 8, 8], [8, 0, 8, 8], [16, 0, 8, 8], [24, 8, 8, 8], [8, 8, 8, 8]];
    const repeatedRegion = (x, y, width, height) => Array.from({ length: 6 }, () => [x, y, width, height]);
    const specs = [
      { size: [0.55, 0.8, 0.34], position: [0, 0.65, 0], color, regions: bodySkinRegions },
      { size: [0.43, 0.43, 0.43], position: [0, 1.28, 0], color: 0xd8b38a, regions: headSkinRegions },
      { size: [0.24, 0.74, 0.28], position: [-0.4, 0.82, 0], color, regions: repeatedRegion(40, 20, 4, 12) },
      { size: [0.24, 0.74, 0.28], position: [0.4, 0.82, 0], color, regions: repeatedRegion(32, 52, 4, 12) },
      { size: [0.25, 0.7, 0.3], position: [-0.15, 0.35, 0], color: 0x39443e, regions: repeatedRegion(0, 20, 4, 12) },
      { size: [0.25, 0.7, 0.3], position: [0.15, 0.35, 0], color: 0x39443e, regions: repeatedRegion(16, 52, 4, 12) }
    ];
    group.userData.skinParts = specs.map(spec => {
      const base = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.9 });
      const overlayBase = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false, roughness: 0.9 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...spec.size), base);
      const overlay = new THREE.Mesh(new THREE.BoxGeometry(spec.size[0] * 1.035, spec.size[1] * 1.025, spec.size[2] * 1.035), overlayBase);
      mesh.position.set(...spec.position);
      overlay.position.copy(mesh.position);
      group.add(mesh, overlay);
      return { mesh, overlay, base, overlayBase, regions: spec.regions };
    });
    group.userData.limbs = group.userData.skinParts.slice(2).map(part => [part.mesh, part.overlay]);
    // Remote player held item indicator on right arm
    const heldMarker = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.42), firearmMaterials.receiver);
    heldMarker.position.set(0.4, 0.78, -0.25);
    heldMarker.visible = false;
    group.add(heldMarker);
    group.userData.heldMarker = heldMarker;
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
      return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
    });
  }

  function applyAvatarSkin(image, avatar) {
    const skin = avatar.userData.skinMaterials;
    if (skin) skin.forEach(mats => mats.forEach(m => { m.map.dispose(); m.dispose(); }));
    avatar.userData.skinMaterials = null;
    avatar.userData.skinParts.forEach(part => { part.mesh.material = part.base; part.overlay.material = part.overlayBase; });
    if (!image) return;
    const mats = [];
    avatar.userData.skinParts.forEach(part => {
      const baseMats = skinMaterials(image, part.regions);
      const overlayMats = skinMaterials(image, part.regions, 0.35);
      mats.push(baseMats, overlayMats);
      part.mesh.material = baseMats;
      part.overlay.material = overlayMats;
    });
    avatar.userData.skinMaterials = mats;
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
      if (part.geometry) part.geometry.dispose();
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
  const flashlight = new THREE.SpotLight(0xffedc4, 38, 24, Math.PI / 7, 0.42, 1.5);
  flashlight.position.set(0, -0.02, -0.18);
  flashlight.target.position.set(0, -0.08, -1);
  flashlight.visible = false;
  camera.add(flashlight, flashlight.target);
  const flashlightMesh = new THREE.Group();
  const flashlightBody = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.24, 12),
    new THREE.MeshStandardMaterial({ color: 0x343b3c, metalness: 0.72, roughness: 0.34 }));
  flashlightBody.rotation.x = Math.PI / 2;
  flashlightBody.position.z = -0.14;
  flashlightMesh.add(flashlightBody);
  const flashlightLens = new THREE.Mesh(new THREE.CircleGeometry(0.034, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff0bf }));
  flashlightLens.position.set(0, 0, -0.266);
  flashlightMesh.add(flashlightLens);
  flashlightMesh.position.set(0.30, -0.25, -0.48);
  flashlightMesh.visible = false;
  camera.add(flashlightMesh);
  viewModel.position.set(0.36, -0.32, -0.58);

  // DOM References
  const keys = new Set();
  const raycaster = new THREE.Raycaster();
  const center = new THREE.Vector2(0, 0);
  const world = document.querySelector("#world");
  const welcome = document.querySelector("#welcome");
  const connectionLabel = document.querySelector("#connection");
  const hungerStat = document.querySelector("#hunger-stat");
  const thirstStat = document.querySelector("#thirst-stat");
  const armorStat = document.querySelector("#armor-stat");
  const malestarBadge = document.querySelector("#malestar-badge");
  const malestarTime = document.querySelector("#malestar-time");
  const vehicleHud = document.querySelector("#vehicle-hud");
  const vehicleNameStat = document.querySelector("#vehicle-name-stat");
  const fuelStatus = document.querySelector("#fuel-status");
  const batteryStatus = document.querySelector("#battery-status");
  const nearbyVehiclePrompt = document.querySelector("#nearby-vehicle-prompt");
  const nearbyVehicleLabel = document.querySelector("#nearby-vehicle-label");
  const graphicsQuality = document.querySelector("#graphics-quality");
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
  const quickbar = document.querySelector("#quickbar");
  const utilityMedkit = document.querySelector("#utility-medkit");
  const utilityGrenade = document.querySelector("#utility-grenade");
  const inventoryCapacity = document.querySelector("#inventory-capacity");
  const inventoryOverflow = document.querySelector("#inventory-overflow");
  const recipeDiscovery = document.querySelector("#recipe-discovery");
  const deathPanel = document.querySelector("#death-panel");
  const multiplayerPanel = document.querySelector("#multiplayer-panel");
  const attachmentsPanel = document.querySelector("#attachments-panel");
  const trunkPanel = document.querySelector("#trunk-panel");
  const forgePanel = document.querySelector("#forge-panel");
  const chestPanel = document.querySelector("#chest-panel");
  const skillsPanel = document.querySelector("#skills-panel");
  const basePanel = document.querySelector("#base-panel");
  const basePlacementStatus = document.querySelector("#base-placement-status");
  const sniperScopeOverlay = document.querySelector("#sniper-scope-overlay");
  if (sniperScopeOverlay) sniperScopeOverlay.hidden = true;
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
    console.error("No se pudo leer el modo creativo.", error);
  }

  // Player & World State
  let yaw = 0;
  let pitch = 0;
  let flashlightOn = false;
  let state = { x: WORLD_SIZE / 2, y: 8, z: WORLD_DEPTH / 2, health: 100, hunger: 100, thirst: 100, malestar: 0, attackMultiplier: 1 };
  let peer = null;
  let channel = null;
  let pingInterval = null;
  let lastPacket = 0;
  let lastVehiclePacket = 0;
  let lastMobPacket = 0;
  let lastCityVehicleScan = 0;
  let lastRoomCount = 1;
  let selectedWeapon = "hand"; // "hand" | "block" | "pistol" | "rifle" | "shotgun" | "smg" | "sniper" | "canned" | "fuel" | "battery"
  let selectedPickaxeRecipe = 0;
  let selectedBlockType = 0;
  let selectedCannedIndex = -1;
  let aiming = false;
  let firing = false;
  let nextShotAt = 0;
  let reloadTimer = null;
  let waitingForBinding = null;
  let controlsReturnToWelcome = false;
  let controlsReturnToGame = false;
  let multiplayerReturnToWelcome = false;
  let hasEnteredGame = false;
  let deathScreenShown = false;
  let selectedRecipeId = 1;
  let activeInviteCode = null;
  let playerSkinData = null;
  let pendingBreakTimer = null;
  let miningStartedAt = 0;
  let miningTarget = null;
  let miningMouseHeld = false;
  let touchMiningActive = false;
  let lastMeleeAt = 0;
  let handSwing = 0;
  let recoilKick = 0;

  let quickbarItemKeys = Array(5).fill("");
  let inventoryLayout = {};
  try {
    const savedQuickbar = JSON.parse(localStorage.getItem("voxel-quickbar-items") || "null");
    if (Array.isArray(savedQuickbar)) quickbarItemKeys = Array.from({ length: 5 }, (_, i) => savedQuickbar[i] || "");
    const savedLayout = JSON.parse(localStorage.getItem("voxel-inventory-layout") || "{}");
    if (savedLayout && typeof savedLayout === "object") inventoryLayout = savedLayout;
  } catch (error) {
    quickbarItemKeys = Array(5).fill("");
    inventoryLayout = {};
  }
  let inventoryEntryCache = new Map();
  let selectedQuickSlot = 0;

  // Weapons & Attachments (COD / Unturned / DayZ)
  const weaponCondition = { pistol: 100, rifle: 100, shotgun: 100, smg: 100, sniper: 100 };
  const ammo = { pistol: 0, rifle: 0, shotgun: 0, smg: 0, sniper: 0 };
  const reserveAmmo = { pistol: 0, rifle: 0, shotgun: 0, smg: 0, sniper: 0 };
  const baseMagazines = { pistol: 12, rifle: 30, shotgun: 6, smg: 24, sniper: 5 };
  const magazines = { ...baseMagazines };
  const ammoWeaponNames = ["pistol", "rifle", "shotgun", "smg", "sniper"];
  const weaponSettings = {
    pistol: { id: 1, recipe: 5, label: "Pistola", interval: 340, range: 34, reload: 700, automatic: false, baseDamage: 34, baseControl: 78, baseMobility: 92 },
    rifle: { id: 2, recipe: 6, label: "Rifle de asalto", interval: 105, range: 50, reload: 1100, automatic: true, baseDamage: 56, baseControl: 64, baseMobility: 68 },
    shotgun: { id: 3, recipe: 7, label: "Escopeta", interval: 760, range: 16, reload: 1050, automatic: false, baseDamage: 88, baseControl: 48, baseMobility: 72 },
    smg: { id: 4, recipe: 12, label: "Subfusil", interval: 78, range: 28, reload: 920, automatic: true, baseDamage: 40, baseControl: 72, baseMobility: 88 },
    sniper: { id: 5, recipe: 13, label: "Rifle de precisión", interval: 940, range: 82, reload: 1450, automatic: false, baseDamage: 95, baseControl: 52, baseMobility: 50 }
  };

  const attachmentCatalog = [
    { index: 0, recipe: 16, id: "red_dot", slot: "optic", name: "Mira punto rojo", icon: "⌖", summary: "+Zoom 50° · +Precisión · +Manejo", compat: ["pistol", "rifle", "shotgun", "smg", "sniper"], fov: 50, rangeBonus: 4, controlBonus: 6, mobilityBonus: 4, damageBonus: 0, magMult: 1 },
    { index: 3, recipe: 36, id: "holo", slot: "optic", name: "Mira holográfica", icon: "◎", summary: "+Zoom 48° · +Control · Visión clara", compat: ["rifle", "shotgun", "smg"], fov: 48, rangeBonus: 5, controlBonus: 8, mobilityBonus: 2, damageBonus: 0, magMult: 1 },
    { index: 4, recipe: 37, id: "acog", slot: "optic", name: "Mira táctica 4×", icon: "⊕", summary: "+Zoom 34° · +Alcance +14m", compat: ["rifle", "smg", "sniper"], fov: 34, rangeBonus: 14, controlBonus: 4, mobilityBonus: -4, damageBonus: 4, magMult: 1 },
    { index: 5, recipe: 38, id: "sniper_scope", slot: "optic", name: "Visor telescópico 8×", icon: "⊗", summary: "+Zoom 20° · Retícula · +Alcance +26m", compat: ["sniper", "rifle"], fov: 20, rangeBonus: 26, controlBonus: 6, mobilityBonus: -10, damageBonus: 8, magMult: 1 },
    { index: 1, recipe: 17, id: "suppressor", slot: "muzzle", name: "Silenciador táctico", icon: "▬", summary: "Sigilo · Sin fogonazo · +Control", compat: ["pistol", "rifle", "shotgun", "smg", "sniper"], rangeBonus: 2, controlBonus: 10, mobilityBonus: -3, damageBonus: 0, magMult: 1, silenced: true },
    { index: 6, recipe: 39, id: "compensator", slot: "muzzle", name: "Compensador", icon: "▥", summary: "+Control +16 · +Alcance +4m", compat: ["pistol", "rifle", "smg", "sniper"], rangeBonus: 4, controlBonus: 16, mobilityBonus: -2, damageBonus: 3, magMult: 1 },
    { index: 7, recipe: 40, id: "vertical_grip", slot: "underbarrel", name: "Empuñadura vertical", icon: "┴", summary: "+Control +15 · -Retroceso", compat: ["rifle", "shotgun", "smg", "sniper"], rangeBonus: 2, controlBonus: 15, mobilityBonus: -2, damageBonus: 0, magMult: 1 },
    { index: 8, recipe: 41, id: "angled_grip", slot: "underbarrel", name: "Empuñadura angular", icon: "⟋", summary: "+Manejo +12 · +Control +8", compat: ["rifle", "smg", "sniper"], rangeBonus: 0, controlBonus: 8, mobilityBonus: 12, damageBonus: 0, magMult: 1 },
    { index: 9, recipe: 42, id: "laser_sight", slot: "underbarrel", name: "Puntero láser táctico", icon: "✦", summary: "Haz láser rojo · +Precisión cadera", compat: ["pistol", "rifle", "shotgun", "smg", "sniper"], rangeBonus: 3, controlBonus: 7, mobilityBonus: 8, damageBonus: 0, magMult: 1 },
    { index: 2, recipe: 18, id: "extended_mag", slot: "magazine", name: "Cargador extendido", icon: "▤", summary: "+50% capacidad del cargador", compat: ["pistol", "rifle", "shotgun", "smg", "sniper"], rangeBonus: 0, controlBonus: -2, mobilityBonus: -4, damageBonus: 0, magMult: 1.5 },
    { index: 10, recipe: 43, id: "drum_mag", slot: "magazine", name: "Cargador de tambor", icon: "●", summary: "+100% capacidad del cargador", compat: ["rifle", "smg", "shotgun"], rangeBonus: 0, controlBonus: -6, mobilityBonus: -10, damageBonus: 0, magMult: 2.0 },
    { index: 11, recipe: 44, id: "tactical_stock", slot: "stock", name: "Culata táctica", icon: "⊐", summary: "+Control +14 · +Estabilidad", compat: ["rifle", "shotgun", "smg", "sniper"], rangeBonus: 3, controlBonus: 14, mobilityBonus: 4, damageBonus: 0, magMult: 1 }
  ];

  const slotLabels = {
    optic: "Óptica / Mira",
    muzzle: "Boca / Cañón",
    underbarrel: "Acople / Raíl",
    magazine: "Cargador",
    stock: "Culata"
  };

  const weaponLoadouts = {
    pistol: { optic: null, muzzle: null, underbarrel: null, magazine: null, stock: null },
    rifle: { optic: null, muzzle: null, underbarrel: null, magazine: null, stock: null },
    shotgun: { optic: null, muzzle: null, underbarrel: null, magazine: null, stock: null },
    smg: { optic: null, muzzle: null, underbarrel: null, magazine: null, stock: null },
    sniper: { optic: null, muzzle: null, underbarrel: null, magazine: null, stock: null }
  };
  let gunsmithSelectedWeapon = "rifle";

  function getAttachmentById(id) {
    return attachmentCatalog.find(item => item.id === id) || null;
  }

  function getEquippedAttachments(weapon) {
    const loadout = weaponLoadouts[weapon];
    if (!loadout) return [];
    return Object.values(loadout).filter(Boolean).map(getAttachmentById).filter(Boolean);
  }

  function getWeaponEffectiveStats(weapon) {
    const base = weaponSettings[weapon];
    if (!base) return null;
    const equipped = getEquippedAttachments(weapon);
    let range = base.range;
    let control = base.baseControl;
    let mobility = base.baseMobility;
    let damage = base.baseDamage;
    let magMult = 1;
    let fov = 58;
    let silenced = false;
    let hasLaser = false;
    let hasSniperScope = false;
    equipped.forEach(att => {
      range += att.rangeBonus;
      control += att.controlBonus;
      mobility += att.mobilityBonus;
      damage += att.damageBonus;
      if (att.magMult > magMult) magMult = att.magMult;
      if (att.fov && att.fov < fov) fov = att.fov;
      if (att.silenced) silenced = true;
      if (att.id === "laser_sight") hasLaser = true;
      if (att.id === "sniper_scope") hasSniperScope = true;
    });
    if (weapon === "sniper" && !equipped.some(a => a.slot === "optic")) fov = 42;
    return {
      damage: Math.max(10, Math.min(100, damage)),
      range: Math.max(10, range),
      control: Math.max(10, Math.min(100, control)),
      mobility: Math.max(15, Math.min(100, mobility)),
      magCapacity: Math.round(baseMagazines[weapon] * magMult),
      fov,
      silenced,
      hasLaser,
      hasSniperScope
    };
  }

  function applyWeaponAccessories() {
    ammoWeaponNames.forEach(weapon => {
      const stats = getWeaponEffectiveStats(weapon);
      magazines[weapon] = stats.magCapacity;
      ammo[weapon] = Math.min(ammo[weapon], magazines[weapon]);
      if (creativeMode) ammo[weapon] = magazines[weapon];
    });
  }

  // Crafting Recipes (matching Game.java IDs 1..44)
  const craftRecipes = [
    { id: 1, name: "Mesa de creación", cost: "4 troncos" },
    { id: 2, name: "Espada de hierro", cost: "2 hierro · 1 tronco" },
    { id: 14, name: "Pico de madera", cost: "3 tablones · 2 troncos" },
    { id: 15, name: "Pico de piedra", cost: "3 adoquines · 2 troncos" },
    { id: 3, name: "Pico de hierro", cost: "3 hierro · 2 troncos" },
    { id: 4, name: "Hacha de hierro", cost: "3 hierro · 2 troncos" },
    { id: 5, name: "Pistola", cost: "4 hierro · 2 cobre · 1 tronco" },
    { id: 6, name: "Rifle de asalto", cost: "7 hierro · 4 cobre · 2 carbón · 2 troncos" },
    { id: 7, name: "Escopeta", cost: "6 hierro · 2 cobre · 1 carbón · 2 troncos" },
    { id: 8, name: "4 tablones", cost: "1 tronco" },
    { id: 9, name: "4 adoquines", cost: "4 piedras" },
    { id: 10, name: "4 ladrillos", cost: "4 piedras · 1 carbón" },
    { id: 11, name: "4 bloques de vidrio", cost: "4 arenas · 1 carbón" },
    { id: 12, name: "Subfusil", cost: "5 hierro · 3 cobre · 2 carbón · 2 troncos" },
    { id: 13, name: "Rifle de precisión", cost: "8 hierro · 5 cobre · 3 carbón · 2 troncos" },
    { id: 34, name: "Bidón de gasolina", cost: "2 cobre · 2 carbón" },
    { id: 35, name: "Batería de vehículo", cost: "2 cobre · 2 plomo · 1 carbón" },
    { id: 16, name: "Mira punto rojo", cost: "2 hierro · 1 cobre" },
    { id: 36, name: "Mira holográfica", cost: "2 hierro · 2 cobre" },
    { id: 37, name: "Mira táctica 4×", cost: "3 hierro · 2 cobre · 1 carbón" },
    { id: 38, name: "Visor telescópico 8×", cost: "4 hierro · 2 cobre · 1 vidrio" },
    { id: 17, name: "Silenciador táctico", cost: "3 hierro · 1 carbón" },
    { id: 39, name: "Compensador", cost: "2 hierro · 1 estaño" },
    { id: 40, name: "Empuñadura vertical", cost: "2 hierro · 1 tablón" },
    { id: 41, name: "Empuñadura angular", cost: "2 hierro · 1 tronco" },
    { id: 42, name: "Puntero láser táctico", cost: "2 cobre · 1 carbón" },
    { id: 18, name: "Cargador extendido", cost: "2 hierro · 2 cobre" },
    { id: 43, name: "Cargador de tambor", cost: "4 hierro · 2 cobre" },
    { id: 44, name: "Culata táctica", cost: "2 hierro · 2 tablones" },
    { id: 19, name: "Espada de madera", cost: "2 tablones · 1 tronco" },
    { id: 20, name: "Espada de piedra", cost: "2 adoquines · 1 tronco" },
    { id: 21, name: "Hacha de madera", cost: "3 tablones · 1 tronco" },
    { id: 22, name: "Hacha de piedra", cost: "3 adoquines · 1 tronco" },
    { id: 23, name: "Pala de madera", cost: "1 tablón · 1 tronco" },
    { id: 24, name: "Pala de piedra", cost: "1 adoquín · 1 tronco" },
    { id: 25, name: "Pala de hierro", cost: "2 hierro · 1 tronco" },
    { id: 26, name: "Azada de madera", cost: "2 tablones · 1 tronco" },
    { id: 27, name: "Azada de piedra", cost: "2 adoquines · 1 tronco" },
    { id: 28, name: "Azada de hierro", cost: "2 hierro · 1 tronco" },
    { id: 29, name: "Chaleco de lona", cost: "4 cobre · 1 carbón · 2 troncos" },
    { id: 30, name: "Chaleco de chatarra", cost: "6 hierro · 2 cobre · 2 troncos" },
    { id: 31, name: "Armadura reforzada", cost: "8 hierro · 1 uranio · 2 troncos" },
    { id: 32, name: "4 palos", cost: "2 tablones · sin mesa" },
    { id: 33, name: "4 antorchas", cost: "1 palo · 1 carbón · sin mesa" },
    { id: 45, name: "Mochila pequeña (+8 esp.)", cost: "4 troncos · 2 cobre" },
    { id: 46, name: "Mochila táctica (+16 esp.)", cost: "4 hierro · 2 cobre · 2 tablones" },
    { id: 48, name: "Hoguera (hervir agua)", cost: "4 palos · 2 carbón · sin mesa" },
    { id: 49, name: "Puerta", cost: "4 tablones · sin mesa" },
    { id: 50, name: "Forja (reparar y forjar)", cost: "8 piedras · sin mesa" },
    { id: 51, name: "Cofre (40 espacios)", cost: "6 tablones · sin mesa" }
  ];

  // Vehicles: Motorcycles (Scooter ~15 slots, Sport Bike ~30 slots) & Cars (Compact ~20 slots, Sport/SUV ~50 slots)
  const vehicleCatalog = {
    scooter: { kind: "scooter", name: "Scooter Urbana", category: "moto", speed: 9.5, trunkMin: 13, trunkMax: 17, color: 0x3b8f7a, fuelRate: 0.85, batteryRate: 0.45 },
    sport_bike: { kind: "sport_bike", name: "Moto Deportiva", category: "moto", speed: 15.8, trunkMin: 27, trunkMax: 33, color: 0xc93b33, fuelRate: 1.25, batteryRate: 0.6 },
    compact_car: { kind: "compact_car", name: "Coche Compacto", category: "car", speed: 12.6, trunkMin: 18, trunkMax: 22, color: 0xd9aa45, fuelRate: 1.05, batteryRate: 0.5 },
    sport_car: { kind: "sport_car", name: "Deportivo Coupé", category: "car", speed: 17.8, trunkMin: 47, trunkMax: 53, color: 0x356cc2, fuelRate: 1.55, batteryRate: 0.7 },
    suv: { kind: "suv", name: "SUV Todoterreno 4×4", category: "car", speed: 14.2, trunkMin: 47, trunkMax: 53, color: 0x4b5c49, fuelRate: 1.35, batteryRate: 0.55 }
  };

  const vehicles = new Map();
  let activeVehicleId = null;
  let nearbyVehicleId = null;
  let openTrunkVehicleId = null;

  function rollVehicleTrunkCapacity(kind) {
    const spec = vehicleCatalog[kind];
    if (!spec) return 15;
    return spec.trunkMin + Math.floor(Math.random() * (spec.trunkMax - spec.trunkMin + 1));
  }

  function createVehicleMesh(vehicle) {
    const spec = vehicleCatalog[vehicle.kind] || vehicleCatalog.compact_car;
    const group = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: spec.color, metalness: 0.48, roughness: 0.36 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x262b2a, metalness: 0.65, roughness: 0.42 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x243b42, metalness: 0.35, roughness: 0.16, transparent: true, opacity: 0.8 });
    const tire = new THREE.MeshStandardMaterial({ color: 0x161918, roughness: 0.9 });
    const rim = new THREE.MeshStandardMaterial({ color: 0xbec6c3, metalness: 0.8, roughness: 0.25 });
    const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfff0b5 });
    const taillightMat = new THREE.MeshBasicMaterial({ color: 0xe63b32 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1f1d1b, roughness: 0.88 });

    const addPart = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, py, pz);
      m.rotation.set(rx, ry, rz);
      group.add(m);
      return m;
    };
    const addWheel = (wx, wy, wz, radius, width) => {
      addPart(new THREE.CylinderGeometry(radius, radius, width, 14), tire, wx, wy, wz, 0, 0, Math.PI / 2);
      addPart(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 10), rim, wx, wy, wz, 0, 0, Math.PI / 2);
    };

    if (vehicle.kind === "scooter") {
      addWheel(0, 0.26, -0.68, 0.26, 0.14);
      addWheel(0, 0.26, 0.66, 0.26, 0.14);
      addPart(new THREE.BoxGeometry(0.42, 0.14, 1.05), paint, 0, 0.34, 0.02);
      addPart(new THREE.BoxGeometry(0.44, 0.58, 0.22), paint, 0, 0.68, -0.48, -0.18, 0, 0);
      addPart(new THREE.BoxGeometry(0.58, 0.06, 0.06), darkMetal, 0, 1.02, -0.44);
      addPart(new THREE.BoxGeometry(0.36, 0.14, 0.52), seatMat, 0, 0.66, 0.22);
      addPart(new THREE.BoxGeometry(0.44, 0.24, 0.42), paint, 0, 0.50, 0.48);
      // Rear cargo box (maletero)
      addPart(new THREE.BoxGeometry(0.40, 0.28, 0.36), darkMetal, 0, 0.80, 0.72);
      addPart(new THREE.BoxGeometry(0.16, 0.12, 0.06), headlightMat, 0, 0.84, -0.60);
    } else if (vehicle.kind === "sport_bike") {
      addWheel(0, 0.32, -0.82, 0.32, 0.18);
      addWheel(0, 0.32, 0.82, 0.32, 0.22);
      addPart(new THREE.BoxGeometry(0.40, 0.34, 1.28), darkMetal, 0, 0.50, 0);
      addPart(new THREE.BoxGeometry(0.46, 0.38, 0.68), paint, 0, 0.72, -0.46, 0.22, 0, 0);
      addPart(new THREE.BoxGeometry(0.38, 0.28, 0.36), glass, 0, 0.96, -0.60, 0.52, 0, 0);
      addPart(new THREE.BoxGeometry(0.42, 0.24, 0.46), paint, 0, 0.84, -0.12);
      addPart(new THREE.BoxGeometry(0.34, 0.12, 0.56), seatMat, 0, 0.78, 0.34);
      // Saddlebags & tail fairing
      addPart(new THREE.BoxGeometry(0.58, 0.24, 0.44), darkMetal, 0, 0.70, 0.66);
      addPart(new THREE.CylinderGeometry(0.05, 0.06, 0.52, 8), rim, -0.22, 0.42, 0.65, Math.PI / 2 - 0.15, 0, 0);
      addPart(new THREE.CylinderGeometry(0.05, 0.06, 0.52, 8), rim, 0.22, 0.42, 0.65, Math.PI / 2 - 0.15, 0, 0);
      addPart(new THREE.BoxGeometry(0.24, 0.09, 0.06), headlightMat, 0, 0.78, -0.82);
    } else if (vehicle.kind === "compact_car") {
      [-0.78, 0.78].forEach(wx => [-0.95, 0.95].forEach(wz => addWheel(wx, 0.30, wz, 0.30, 0.20)));
      addPart(new THREE.BoxGeometry(1.56, 0.52, 2.75), paint, 0, 0.54, 0);
      addPart(new THREE.BoxGeometry(1.36, 0.54, 1.48), paint, 0, 1.04, 0.16);
      addPart(new THREE.BoxGeometry(1.38, 0.42, 1.32), glass, 0, 1.04, 0.14);
      [-0.52, 0.52].forEach(hx => {
        addPart(new THREE.BoxGeometry(0.24, 0.14, 0.06), headlightMat, hx, 0.58, -1.39);
        addPart(new THREE.BoxGeometry(0.24, 0.14, 0.06), taillightMat, hx, 0.58, 1.39);
      });
    } else if (vehicle.kind === "sport_car") {
      [-0.90, 0.90].forEach(wx => [-1.25, 1.22].forEach(wz => addWheel(wx, 0.33, wz, 0.33, 0.24)));
      addPart(new THREE.BoxGeometry(1.82, 0.44, 3.65), paint, 0, 0.48, 0);
      addPart(new THREE.BoxGeometry(1.50, 0.42, 1.65), glass, 0, 0.88, 0.12);
      addPart(new THREE.BoxGeometry(1.44, 0.12, 1.10), paint, 0, 1.10, 0.22);
      // Rear spoiler & dual exhaust
      addPart(new THREE.BoxGeometry(1.66, 0.06, 0.26), darkMetal, 0, 0.92, 1.66);
      addPart(new THREE.BoxGeometry(0.08, 0.24, 0.14), darkMetal, -0.58, 0.79, 1.66);
      addPart(new THREE.BoxGeometry(0.08, 0.24, 0.14), darkMetal, 0.58, 0.79, 1.66);
      [-0.62, 0.62].forEach(hx => {
        addPart(new THREE.BoxGeometry(0.32, 0.10, 0.06), headlightMat, hx, 0.52, -1.84);
        addPart(new THREE.BoxGeometry(0.36, 0.10, 0.06), taillightMat, hx, 0.54, 1.84);
      });
    } else {
      // SUV 4x4
      [-0.92, 0.92].forEach(wx => [-1.25, 1.25].forEach(wz => addWheel(wx, 0.38, wz, 0.38, 0.26)));
      addPart(new THREE.BoxGeometry(1.84, 0.62, 3.65), paint, 0, 0.66, 0);
      addPart(new THREE.BoxGeometry(1.70, 0.62, 2.28), paint, 0, 1.24, 0.34);
      addPart(new THREE.BoxGeometry(1.72, 0.48, 2.10), glass, 0, 1.24, 0.32);
      // Roof rack & front bullbar & spare tire on rear
      addPart(new THREE.BoxGeometry(1.52, 0.08, 1.90), darkMetal, 0, 1.59, 0.35);
      addPart(new THREE.BoxGeometry(1.64, 0.28, 0.12), darkMetal, 0, 0.62, -1.88);
      addWheel(0, 0.88, 1.92, 0.32, 0.22);
      [-0.64, 0.64].forEach(hx => {
        addPart(new THREE.BoxGeometry(0.28, 0.16, 0.06), headlightMat, hx, 0.74, -1.84);
        addPart(new THREE.BoxGeometry(0.24, 0.18, 0.06), taillightMat, hx, 0.74, 1.84);
      });
    }
    return group;
  }

  function spawnInitialVehicles() {
    // Called periodically as the player explores; city-cell IDs keep each roll unique.
    const minCellX = Math.floor((state.x - 72) / 18);
    const maxCellX = Math.floor((state.x + 72) / 18);
    const minCellZ = Math.floor((state.z - 72) / 18);
    const maxCellZ = Math.floor((state.z + 72) / 18);
    const kinds = Object.keys(vehicleCatalog);
    let spawned = 0;
    for (let cellX = minCellX; cellX <= maxCellX && spawned < 8; cellX++) {
      for (let cellZ = minCellZ; cellZ <= maxCellZ && spawned < 8; cellZ++) {
        const seed = Math.imul(cellX, 73856093) ^ Math.imul(cellZ, 19349663);
        const roll = (Math.imul(seed ^ 0x5bd1e995, 2654435761) >>> 0) / 4294967296;
        if (roll >= 0.30) continue;
        const bx = cellX * 18 + 9, bz = cellZ * 18 + 9;
        if (!window.voxelBiomeAt || window.voxelBiomeAt(bx, bz) !== 0) continue;
        const kind = kinds[(seed >>> 0) % kinds.length];
        const side = (seed & 1) ? 1 : -1;
        const vx = bx + side * (6 + ((seed >>> 3) & 1));
        const vz = bz + ((seed >>> 4) & 3) - 1;
        const id = `city_${cellX}_${cellZ}`;
        if (vehicles.has(id)) continue;
        const isMoto = vehicleCatalog[kind]?.category === "moto";
      const halfW = isMoto ? 0.35 : 0.90;
      const halfD = isMoto ? 0.85 : 1.50;
        const baseTop = window.voxelTerrainHeightAt ? window.voxelTerrainHeightAt(vx, vz) + 1 : 10;
      const vy = window.voxelGroundMaxInBox
        ? window.voxelGroundMaxInBox(vx + 0.5, vz + 0.5, halfW, halfD, baseTop + 4)
        : baseTop;
      const v = {
          id, kind,
        x: vx + 0.5,
        y: vy + 0.02,
        z: vz + 0.5,
        yaw: side < 0 ? Math.PI / 2 : -Math.PI / 2,
          fuel: 12 + ((seed >>> 7) % 89),
          battery: 8 + ((seed >>> 15) % 93),
          trunkCapacity: rollVehicleTrunkCapacity(kind),
        trunkItems: [],
        driverId: null
      };
      vehicles.set(v.id, v);
      const mesh = createVehicleMesh(v);
      mesh.position.set(v.x, v.y, v.z);
      mesh.rotation.y = v.yaw;
      v.mesh = mesh;
      vehicleWorldGroup.add(mesh);
          spawned++;
      }
    }
  }

  function updateVehicleWorldPositions(dt = 0) {
    let closest = null;
    let closestDist = 4.6;
    vehicles.forEach(v => {
      if (!v.mesh) {
        v.mesh = createVehicleMesh(v);
        vehicleWorldGroup.add(v.mesh);
      }
      if (v.id === activeVehicleId) {
        v.x = state.x;
        v.y = state.y - 1.65;
        v.z = state.z;
        v.yaw = yaw;
        v.mesh.visible = false;
      } else {
        v.mesh.visible = true;
        if (Number.isFinite(v.targetX) && dt > 0) {
          const blend = 1 - Math.exp(-dt * 14);
          v.x += (v.targetX - v.x) * blend;
          v.y += (v.targetY - v.y) * blend;
          v.z += (v.targetZ - v.z) * blend;
          const yawDelta = Math.atan2(Math.sin(v.targetYaw - v.yaw), Math.cos(v.targetYaw - v.yaw));
          v.yaw += yawDelta * blend;
          if (Math.abs(v.targetX - v.x) + Math.abs(v.targetY - v.y) + Math.abs(v.targetZ - v.z) < 0.01 && Math.abs(yawDelta) < 0.002) {
            v.x = v.targetX;
            v.y = v.targetY;
            v.z = v.targetZ;
            v.yaw = v.targetYaw;
            v.targetX = v.targetY = v.targetZ = undefined;
          }
          v.mesh.position.set(v.x, v.y, v.z);
          v.mesh.rotation.y = v.yaw;
        }
        const d = Math.hypot(v.x - state.x, v.z - state.z);
        if (d < closestDist && Math.abs(v.y - (state.y - 1.65)) < 3.0) {
          closestDist = d;
          closest = v.id;
        }
      }
    });
    nearbyVehicleId = activeVehicleId ? null : closest;
  }

  function toggleVehicleDrive(forceExit = false) {
    if (activeVehicleId) {
      const v = vehicles.get(activeVehicleId);
      if (v) {
        v.driverId = null;
        v.x = state.x;
        v.y = state.y - 1.65;
        v.z = state.z;
        v.yaw = yaw;
        if (v.mesh) {
          v.mesh.visible = true;
          v.mesh.position.set(v.x, v.y, v.z);
          v.mesh.rotation.y = v.yaw;
        }
        send({ type: "vehicle", vehicle: serializeVehicle(v) });
      }
      activeVehicleId = null;
      window.voxelSetVehicleState(false, 10);
      updateSurvivalHud();
      updateViewModel();
      toast("Has salido del vehículo");
      return;
    }
    if (forceExit) return;
    if (!nearbyVehicleId) {
      toast("Acércate a una moto o coche para subir (V)");
      return;
    }
    const v = vehicles.get(nearbyVehicleId);
    if (!v) return;
    if (v.driverId && v.driverId !== localPlayerId) {
      toast("Este vehículo ya tiene conductor");
      return;
    }
    activeVehicleId = v.id;
    v.driverId = localPlayerId;
    const spec = vehicleCatalog[v.kind];
    const canMove = v.fuel > 0 && v.battery > 0;
    window.voxelSetVehicleState(true, canMove ? spec.speed : 0.01);
    updateSurvivalHud();
    updateViewModel();
    playSound("pickup");
    if (!canMove) {
      toast(`${spec.name}: necesita gasolina y batería (>0%) para arrancar`);
    } else {
      toast(`Conduciendo ${spec.name} · Gas ${Math.round(v.fuel)}% · Bat ${Math.round(v.battery)}%`);
    }
  }

  function serializeVehicle(v) {
    return {
      id: v.id, kind: v.kind, x: v.x, y: v.y, z: v.z, yaw: v.yaw,
      fuel: Math.round(v.fuel * 10) / 10, battery: Math.round(v.battery * 10) / 10,
      trunkCapacity: v.trunkCapacity, driverId: v.driverId
    };
  }

  function applyRemoteVehicle(data) {
    if (!data || typeof data.id !== "string" || !vehicleCatalog[data.kind]) return;
    let v = vehicles.get(data.id);
    if (!v) {
      v = {
        id: data.id, kind: data.kind,
        x: data.x, y: data.y, z: data.z, yaw: data.yaw || 0,
        targetX: undefined, targetY: undefined, targetZ: undefined, targetYaw: data.yaw || 0,
        fuel: data.fuel ?? 70, battery: data.battery ?? 70,
        trunkCapacity: data.trunkCapacity || rollVehicleTrunkCapacity(data.kind),
        trunkItems: [], driverId: data.driverId || null
      };
      vehicles.set(v.id, v);
      v.mesh = createVehicleMesh(v);
      v.mesh.position.set(v.x, v.y, v.z);
      v.mesh.rotation.y = v.yaw;
      vehicleWorldGroup.add(v.mesh);
    } else if (v.id !== activeVehicleId) {
      v.targetX = data.x; v.targetY = data.y; v.targetZ = data.z; v.targetYaw = data.yaw || 0;
      if (typeof data.fuel === "number") v.fuel = data.fuel;
      if (typeof data.battery === "number") v.battery = data.battery;
    }
    const previousDriverId = v.driverId;
    v.driverId = data.driverId || null;
    [previousDriverId, v.driverId].filter(Boolean).forEach(playerId => {
      const avatar = remotePlayers.get(playerId);
      if (!avatar) return;
      const isDriving = Array.from(vehicles.values()).some(vehicle => vehicle.driverId === playerId);
      avatar.visible = Boolean(avatar.userData.alive) && !isDriving;
    });
  }

  function toast(message) {
    notice.textContent = message;
    notice.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => notice.classList.remove("show"), 2600);
  }

  // Signaling & Network UI
  const defaultSignalingUrl = "https://bloques-salvajes-signaling.crazyblocks.workers.dev";
  try {
    signalingUrlInput.value = localStorage.getItem("voxel-signaling-url") || defaultSignalingUrl;
    const savedMode = localStorage.getItem("voxel-network-mode");
    if ((!savedMode || savedMode === "p2p") && !lanMode) {
      networkModeSelect.value = "relay";
    } else if (!lanMode) {
      if (savedMode && networkModeSelect.querySelector(`option[value="${savedMode}"]`)) {
        networkModeSelect.value = savedMode;
      }
    }
  } catch (error) {
    console.error("No se pudo leer la URL de señalización.", error);
    signalingUrlInput.value = defaultSignalingUrl;
    if (!lanMode) networkModeSelect.value = "relay";
  }

  if (lanMode) {
    document.querySelector("#signaling-settings").hidden = true;
    document.querySelector("#network-mode-setting").hidden = true;
    document.querySelector(".brand small").textContent = "CRAZY BLOCKS · LAN";
    document.querySelector("#multiplayer-title").textContent = "Partida en red local";
    document.querySelector("#multiplayer-help").textContent =
      "Todos deben abrir esta página desde la IP local del anfitrión. Admite hasta 32 jugadores.";
    document.querySelector("#signaling-help").textContent =
      "Retransmitido por el servidor Node.js local (hasta 32 jugadores).";
    document.querySelector("#invite-code-label").textContent = "Código de sala LAN (8 caracteres):";
    document.querySelector("#create-room").textContent = "Crear sala";
    document.querySelector("#join-room").textContent = "Unirse a sala";
    document.querySelector("#welcome-multiplayer").textContent = "Crear o unirse a partida LAN";
    document.querySelector("#multiplayer-open").textContent = "Multijugador LAN";
  } else {
    updateNetworkModeUi();
  }
  if (!lanMode) networkModeSelect.addEventListener("change", () => {
    try { localStorage.setItem("voxel-network-mode", networkModeSelect.value); } catch (error) {}
  });

  function updateNetworkModeUi() {
    const mode = networkModeSelect.value;
    const renderRelay = mode === "render-relay";
    const directBox = document.querySelector("#direct-p2p-box");
    const sigBox = document.querySelector("#signaling-settings");
    const inviteRow = document.querySelector("#invite-code");
    const peerActions = document.querySelector(".peer-actions");
    if (directBox) directBox.hidden = mode !== "direct";
    if (sigBox) sigBox.hidden = mode === "direct";
    if (inviteRow) inviteRow.hidden = mode === "direct";
    if (peerActions) peerActions.hidden = mode === "direct";
    document.querySelector("#multiplayer-title").textContent =
      mode === "direct" ? "Multijugador directo (Sin servidor)"
        : mode === "relay" ? "Partida online"
          : renderRelay ? "Partida online de prueba (WSS)" : "Partida P2P con Worker";
    document.querySelector("#multiplayer-help").textContent =
      mode === "direct" ? "Funciona en GitHub Pages sin desplegar nada: copia el código y pégalo con tu amigo."
        : mode === "relay" ? "Worker de clase: la sala retransmite la partida hasta 32 jugadores (anfitrión incluido)."
          : renderRelay ? "Prueba el relay WSS alojado en Render. Ambos jugadores deben usar la misma URL del servicio."
            : "Conexión directa WebRTC con Worker de señalización.";
    document.querySelector("#signaling-url-label").textContent = renderRelay
      ? "URL HTTPS del relay de Render:" : "URL del Worker de Cloudflare:";
    signalingUrlInput.placeholder = renderRelay
      ? "https://crazy-blocks-relay.onrender.com" : "https://tu-worker.tu-cuenta.workers.dev";
    document.querySelector("#signaling-help").textContent = renderRelay
      ? "Guarda la URL HTTPS del servicio Render. El juego usará WSS automáticamente; comparte el código de sala con tu compañero."
      : "Worker de clase precargado. Comparte el código de sala con hasta 31 compañeros; el anfitrión cuenta entre los 32 jugadores.";
  }

  async function encodeDirectDescription(description) {
    const json = JSON.stringify(description);
    if (typeof CompressionStream === "undefined") return btoa(json);
    const stream = new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return `CB1:${btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
  }

  async function decodeDirectDescription(code) {
    if (!code.startsWith("CB1:")) return JSON.parse(atob(code));
    const base64 = code.slice(4).replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(stream).text());
  }

  document.querySelector("#direct-create")?.addEventListener("click", async () => {
    try {
      if (peer && peer.connectionState !== "closed" && peer.connectionState !== "failed") {
        toast("Desconecta la partida actual primero");
        return;
      }
      const conn = createPeer("host");
      const dc = conn.createDataChannel("voxel-pvp", { ordered: true });
      dc.role = "host";
      connected(dc);
      await conn.setLocalDescription(await conn.createOffer());
      await waitForIceGathering(conn);
      const code = await encodeDirectDescription(conn.localDescription);
      const box = document.querySelector("#direct-sdp");
      box.value = code;
      try { await navigator.clipboard.writeText(code); } catch {}
      toast("Invitación copiada: envíasela a tu amigo y pega aquí su respuesta");
    } catch (e) {
      toast(`Error al crear invitación: ${e.message}`);
    }
  });

  document.querySelector("#direct-accept")?.addEventListener("click", async () => {
    try {
      const raw = document.querySelector("#direct-sdp").value.trim();
      if (!raw) { toast("Pega primero el código de invitación o respuesta"); return; }
      const desc = await decodeDirectDescription(raw);
      if (desc.type === "answer" && peer && peer.signalingState === "have-local-offer") {
        await peer.setRemoteDescription(desc);
        toast("¡Conectando directamente!");
        return;
      }
      if (desc.type === "offer") {
        const conn = createPeer("guest");
        await conn.setRemoteDescription(desc);
        await conn.setLocalDescription(await conn.createAnswer());
        await waitForIceGathering(conn);
        const ans = await encodeDirectDescription(conn.localDescription);
        document.querySelector("#direct-sdp").value = ans;
        try { await navigator.clipboard.writeText(ans); } catch {}
        toast("Respuesta generada y copiada: envíasela al anfitrión");
      }
    } catch (e) {
      toast(`Código inválido: ${e.message}`);
    }
  });

  // Key Bindings
  const defaultBindings = {
    forward: "KeyW", backward: "KeyS", left: "KeyA", right: "KeyD",
    jump: "Space", sprint: "ShiftLeft", melee: "KeyF", reload: "KeyR",
    inventory: "KeyE", attachments: "KeyZ", vehicle: "KeyV", trunk: "KeyB",
    drop: "KeyQ", medkit: "KeyG", grenade: "KeyT", flashlight: "KeyL",
    slot1: "Digit1", slot2: "Digit2", slot3: "Digit3", slot4: "Digit4", slot5: "Digit5"
  };
  const bindingLabels = {
    forward: "Avanzar", backward: "Retroceder", left: "Izquierda", right: "Derecha",
    jump: "Saltar", sprint: "Correr", melee: "Cuerpo a cuerpo", reload: "Recargar arma",
    inventory: "Abrir inventario", attachments: "Armero / Accesorios",
    vehicle: "Subir / Bajar de vehículo", trunk: "Abrir maletero",
    drop: "Soltar objeto", medkit: "Usar botiquín", grenade: "Lanzar granada",
    flashlight: "Encender / apagar linterna",
    slot1: "Barra rápida 1", slot2: "Barra rápida 2", slot3: "Barra rápida 3",
    slot4: "Barra rápida 4", slot5: "Barra rápida 5"
  };

  function loadBindings() {
    const loaded = { ...defaultBindings };
    try {
      const saved = JSON.parse(localStorage.getItem("voxel-bindings") || "null");
      if (!saved) return loaded;
      const used = new Set();
      Object.keys(defaultBindings).forEach(action => {
        const code = saved[action];
        if (typeof code === "string" && code && !used.has(code)) {
          loaded[action] = code;
          used.add(code);
        } else {
          used.add(loaded[action]);
        }
      });
    } catch (error) {}
    return loaded;
  }

  let bindings = loadBindings();
  function saveBindings() {
    try { localStorage.setItem("voxel-bindings", JSON.stringify(bindings)); } catch (error) {}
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
    Object.keys(bindingLabels).forEach(action => {
      const row = document.createElement("div");
      row.className = "binding-row";
      const label = document.createElement("span");
      label.textContent = bindingLabels[action];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "binding-key";
      button.textContent = waitingForBinding === action ? "Pulsa tecla…" : keyLabel(bindings[action]);
      button.addEventListener("click", () => { waitingForBinding = action; renderBindings(); });
      row.append(label, button);
      bindingList.appendChild(row);
    });
  }

  // Equipping / Unequipping & Visible Hand
  function unequipToHand() {
    selectedWeapon = "hand";
    selectedPickaxeRecipe = 0;
    selectedBlockType = 0;
    selectedCannedIndex = -1;
    window.voxelSelectPickaxe(0);
    if (aiming) setAiming(false);
    updateWeaponHud();
    updateViewModel();
  }

  function chooseWeapon(name) {
    selectedWeapon = name || "hand";
    if (aiming) setAiming(false);
    if (selectedWeapon !== "block") selectedBlockType = 0;
    if (selectedWeapon !== "tool") selectedPickaxeRecipe = 0;
    if (selectedWeapon !== "canned") selectedCannedIndex = -1;
    updateWeaponHud();
    updateViewModel();
  }

  function saveQuickbarItem(key, slot = 0) {
    if (key === "medkit" || key === "grenade") {
      toast("Botiquines (G) y granadas (T) están en el panel de utilidades");
      return;
    }
    const target = Math.max(0, Math.min(4, slot));
    quickbarItemKeys[target] = key || "";
    try { localStorage.setItem("voxel-quickbar-items", JSON.stringify(quickbarItemKeys)); } catch (error) {}
    updateHotbar();
    if (key) {
      toast(`${inventoryEntryCache.get(key)?.name || "Objeto"} asignado al espacio ${target + 1}`);
    } else {
      toast(`Espacio ${target + 1} limpiado (Mano)`);
      if (target === selectedQuickSlot) unequipToHand();
    }
  }

  function quickItemDescription(key) {
    if (!key) return null;
    const entry = inventoryEntryCache.get(key);
    if (!entry) return null;
    const counts = JSON.parse(window.voxelInventory());
    const resources = JSON.parse(window.voxelResources());
    if (key.startsWith("block-")) return counts[Number(key.slice(6))] > 0 ? entry : null;
    if (key.startsWith("resource-")) {
      const resourceIndex = { 7: 0, 8: 1, 9: 2, 17: 3, 18: 4, 19: 5 }[Number(key.slice(9))];
      return resourceIndex != null && resources[resourceIndex] > 0 ? entry : null;
    }
    if (key.startsWith("tool-") || key.startsWith("armor-") || key.startsWith("weapon-")) {
      const recipe = key.startsWith("weapon-")
        ? weaponSettings[key.slice(7)]?.recipe : Number(key.slice(key.indexOf("-") + 1));
      return recipe && window.voxelHasCrafted(recipe) ? entry : null;
    }
    if (key.startsWith("canned-")) {
      const cans = JSON.parse(window.voxelCannedFoods());
      const idx = Number(key.slice(7));
      return idx >= 0 && idx < cans.length ? entry : null;
    }
    if (key === "ration") return counts[21] > 0 ? entry : null;
    if (key === "water") return counts[22] > 0 ? entry : null;
    if (key === "sticks") return counts[26] > 0 ? entry : null;
    if (key === "fuel_can") return counts[27] > 0 ? entry : null;
    if (key === "battery") return counts[28] > 0 ? entry : null;
    return entry;
  }

  function assignEquippedToQuickbar(key) {
    if (!key) return;
    const existing = quickbarItemKeys.indexOf(key);
    if (existing >= 0) {
      selectedQuickSlot = existing;
    } else {
      quickbarItemKeys[selectedQuickSlot] = key;
      try { localStorage.setItem("voxel-quickbar-items", JSON.stringify(quickbarItemKeys)); } catch (e) {}
    }
    updateHotbar();
  }

  function clearEquippedFromQuickbar() {
    quickbarItemKeys[selectedQuickSlot] = "";
    try { localStorage.setItem("voxel-quickbar-items", JSON.stringify(quickbarItemKeys)); } catch (e) {}
    unequipToHand();
  }

  function toggleFlashlight() {
    const counts = JSON.parse(window.voxelInventory());
    if (!creativeMode && counts[25] <= 0) {
      toast("Necesitas una linterna en el inventario");
      return;
    }
    flashlightOn = !flashlightOn;
    flashlight.visible = flashlightOn && !activeVehicleId;
    flashlightMesh.visible = flashlight.visible;
    toast(flashlightOn ? "Linterna encendida" : "Linterna apagada");
  }

  function activateQuickSlot(slot) {
    selectedQuickSlot = slot;
    renderInventory();
    const key = quickbarItemKeys[slot];
    const item = quickItemDescription(key);
    if (!item) {
      unequipToHand();
      updateHotbar();
      return;
    }
    activateInventoryItem(item);
    updateHotbar();
  }

  function activateInventoryItem(item) {
    if (item.key === "flashlight") { toggleFlashlight(); return; }
    if (item.key.startsWith("block-")) {
      selectedPickaxeRecipe = 0;
      window.voxelSelectPickaxe(0);
      selectedBlockType = Number(item.key.slice(6));
      chooseWeapon("block");
      return;
    }
    if (item.key.startsWith("weapon-")) {
      selectedPickaxeRecipe = 0;
      window.voxelSelectPickaxe(0);
      selectBoundWeapon(item.key.slice(7));
      return;
    }
    if (item.key.startsWith("tool-")) {
      const recipe = Number(item.key.slice(5));
      if (window.voxelSelectPickaxe(recipe)) {
        selectedPickaxeRecipe = recipe;
        chooseWeapon("tool");
      }
      return;
    }
    if (item.key.startsWith("armor-")) {
      const recipe = Number(item.key.slice(6));
      const currentArmor = window.voxelArmorLevel();
      const targetLevel = recipe - 28;
      if (currentArmor === targetLevel) {
        window.voxelEquipArmor(0);
        toast(`${item.name} desequipado`);
      } else if (window.voxelEquipArmor(recipe)) {
        toast(`${item.name} equipado`);
      }
      updateSurvivalHud();
      renderInventory();
      return;
    }
    if (item.key.startsWith("canned-")) {
      selectedCannedIndex = Number(item.key.slice(7));
      chooseWeapon("canned");
      return;
    }
    if (item.key === "fuel_can") {
      chooseWeapon("fuel");
      return;
    }
    if (item.key === "battery") {
      chooseWeapon("battery");
      return;
    }
    if (item.key === "ration" || item.key === "water") {
      const kind = item.key === "ration" ? 1 : 2;
      if (window.voxelUseSupply(kind)) {
        state = JSON.parse(window.voxelTick(0, 0, yaw));
        updateSurvivalHud();
        renderInventory();
      }
      return;
    }
    unequipToHand();
    toast(`${item.name} · pulsa Q para soltar`);
  }

  function dropQuickItem() {
    renderInventory();
    const item = quickItemDescription(quickbarItemKeys[selectedQuickSlot]);
    if (!item) { toast("No hay objeto en este espacio para soltar"); return; }
    if (item.key.startsWith("canned-")) {
      const idx = Number(item.key.slice(7));
      if (window.voxelDropCannedFood(idx)) {
        const drop = JSON.parse(window.voxelLatestDrop());
        if (drop) send({ type: "drop", drop });
        unequipToHand();
        renderInventory();
        playSound("pickup");
        toast(`${item.name} soltada`);
      }
      return;
    }
    if (!item.dropCode || !window.voxelDropItem(item.dropCode, item.dropAmount || 1)) {
      toast("No se pudo soltar ese objeto");
      return;
    }
    const drop = JSON.parse(window.voxelLatestDrop());
    if (drop) send({ type: "drop", drop });
    if (item.key.startsWith("weapon-")) weaponCondition[item.key.slice(7)] = 0;
    if (item.key.startsWith("tool-") && selectedPickaxeRecipe === Number(item.key.slice(5))) selectedPickaxeRecipe = 0;
    unequipToHand();
    renderInventory();
    playSound("pickup");
    toast(`${item.name} soltado`);
  }

  function updateQuickbar() {
    const counts = JSON.parse(window.voxelInventory());
    const medkitCount = document.querySelector("#utility-medkit-count");
    const grenadeCount = document.querySelector("#utility-grenade-count");
    if (medkitCount) medkitCount.textContent = counts[20] || 0;
    if (grenadeCount) grenadeCount.textContent = counts[23] || 0;
    if (!quickbar) return;
    quickbar.querySelectorAll("[data-quick-slot]").forEach(button => {
      const slot = Number(button.dataset.quickSlot);
      const item = quickItemDescription(quickbarItemKeys[slot]);
      button.classList.toggle("selected", slot === selectedQuickSlot);
      button.classList.toggle("empty", !item);
      const icon = button.querySelector("b");
      const name = button.querySelector("em");
      const key = button.querySelector("small");
      if (icon) icon.textContent = item?.icon || "✋";
      if (name) name.textContent = item?.name || "Mano";
      button.title = item
        ? `${item.name} · Q para soltar · Clic derecho para vaciar`
        : `Espacio ${slot + 1}: Mano vacía (arrastra un objeto aquí)`;
      const binding = bindings[`slot${slot + 1}`];
      if (key) key.textContent = `${slot + 1}${binding ? `·${keyLabel(binding)}` : ""}`;
    });
  }

  function updateHotbar() {
    updateQuickbar();
  }

  function updateWeaponHud() {
    updateHotbar();
    if (selectedWeapon === "tool" && selectedPickaxeRecipe) {
      if (selectedPickaxeRecipe === 47) {
        ammoLabel.textContent = `Cuchillo de supervivencia · ${window.voxelEquipmentDurability(47)}/100`;
        return;
      }
      const tool = craftRecipes.find(recipe => recipe.id === selectedPickaxeRecipe);
      const maxDurability = ({ 14: 60, 19: 60, 21: 60, 23: 60, 26: 60, 15: 130, 20: 130, 22: 130, 24: 130, 27: 130, 3: 250, 25: 250, 28: 250 }[selectedPickaxeRecipe] || 180);
      ammoLabel.textContent = `${tool ? tool.name : "Herramienta"} · ${window.voxelEquipmentDurability(selectedPickaxeRecipe)}/${maxDurability}`;
      return;
    }
    if (selectedWeapon === "block" && selectedBlockType > 0) {
      const block = blockTypes.find(item => item.id === selectedBlockType);
      const counts = JSON.parse(window.voxelInventory());
      ammoLabel.textContent = counts[selectedBlockType] > 0
        ? `${block ? block.name : "Bloque"} · ${counts[selectedBlockType]}` : "Mano";
      return;
    }
    if (selectedWeapon === "canned") {
      const cans = JSON.parse(window.voxelCannedFoods());
      const cond = cans[selectedCannedIndex];
      ammoLabel.textContent = cond != null ? `Lata de comida · ${cond}% estado (Clic izq. comer)` : "Mano";
      return;
    }
    if (selectedWeapon === "fuel") {
      const counts = JSON.parse(window.voxelInventory());
      ammoLabel.textContent = `Bidón de gasolina · ×${counts[27] || 0}`;
      return;
    }
    if (selectedWeapon === "battery") {
      const counts = JSON.parse(window.voxelInventory());
      ammoLabel.textContent = `Batería · ×${counts[28] || 0}`;
      return;
    }
    if (weaponSettings[selectedWeapon]) {
      const stateLabel = `${weaponCondition[selectedWeapon] ?? 100}%`;
      const attNames = getEquippedAttachments(selectedWeapon).map(a => a.name.split(" ")[0]);
      const attSuffix = attNames.length ? ` [${attNames.join(", ")}]` : "";
      ammoLabel.textContent = creativeMode
        ? `${weaponSettings[selectedWeapon].label} · ${stateLabel} · ∞${attSuffix}`
        : `${weaponSettings[selectedWeapon].label} · ${stateLabel} · ${ammo[selectedWeapon]}/${magazines[selectedWeapon]} + ${reserveAmmo[selectedWeapon]}${attSuffix}`;
      return;
    }
    ammoLabel.textContent = state.malestar > 0 ? "Mano · ⚠ Malestar (-30% vel)" : "Mano";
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
    const armorLevel = window.voxelArmorLevel ? window.voxelArmorLevel() : 0;
    if (armorLevel > 0) {
      context.fillStyle = armorLevel === 3 ? "#4b6275" : armorLevel === 2 ? "#7a8580" : "#8f754e";
      context.fillRect(26, 36, 44, 44);
      context.fillStyle = armorLevel === 3 ? "#62d9d4" : "#d8dec8";
      context.fillRect(42, 48, 12, 12);
    }
    const helmetSlot = document.querySelector("#equip-slot-helmet");
    const vestSlot = document.querySelector("#equip-slot-vest");
    const handSlot = document.querySelector("#equip-slot-hand");
    if (helmetSlot) {
      helmetSlot.textContent = armorLevel > 0 ? "⛑" : "□";
      helmetSlot.classList.toggle("equipped", armorLevel > 0);
    }
    if (vestSlot) {
      vestSlot.textContent = armorLevel > 0 ? "▣" : "□";
      vestSlot.classList.toggle("equipped", armorLevel > 0);
      vestSlot.title = armorLevel > 0 ? `Armadura nivel ${armorLevel} (clic para quitar)` : "Sin armadura";
    }
    if (handSlot) {
      handSlot.textContent = selectedWeapon === "hand" ? "✋"
        : selectedWeapon === "block" ? "▦"
          : selectedWeapon === "tool" ? "⛏"
            : selectedWeapon === "canned" ? "🥫"
              : weaponSettings[selectedWeapon] ? "⌖" : "✋";
      handSlot.classList.toggle("equipped", selectedWeapon !== "hand");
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
      : recipe.name.includes("Pala") ? "♢" : recipe.name.includes("Azada") ? "⚒"
        : recipe.name.includes("Chaleco") || recipe.name.includes("Armadura") ? "▣"
          : recipe.name.includes("Espada") ? "⚔" : recipe.name.includes("Gasolina") || recipe.name.includes("Bidón") ? "⛽"
            : recipe.name.includes("Batería") ? "⚡" : recipe.name.includes("Mira") || recipe.name.includes("Visor") ? "⌖"
              : recipe.name.includes("Silenciador") || recipe.name.includes("Compensador") ? "▬"
                : recipe.name.includes("Cargador") ? "▤" : "◆";
    document.querySelector("#craft-preview-icon").textContent = icon;
    document.querySelector("#craft-preview-name").textContent = recipe.name;
    const isAttach = attachmentCatalog.some(a => a.recipe === recipe.id);
    const repeatableRecipe = recipe.id === 1 || (recipe.id >= 8 && recipe.id <= 11)
      || recipe.id === 32 || recipe.id === 33 || recipe.id === 34 || recipe.id === 35 || isAttach;
    const created = !repeatableRecipe && ((recipe.id >= 2 && recipe.id <= 7) || (recipe.id >= 12 && recipe.id <= 31))
      && window.voxelHasCrafted(recipe.id);
    const result = document.querySelector("#craft-preview-result");
    result.disabled = created || !window.voxelCanCraft(recipe.id);
    result.title = result.disabled ? "Reúne los materiales necesarios" : `Fabricar ${recipe.name}`;
  }

  function itemFootprint(entry) {
    const slots = Math.max(1, Math.min(32, entry.slots || 1));
    if (slots === 1) return [1, 1];
    if (slots <= 2) return [1, 2];
    if (slots <= 4) return [2, 2];
    if (slots <= 8) return [4, 2];
    if (slots <= 16) return [4, 4];
    return [8, 4];
  }

  function findInventoryPosition(occupied, preferred, width, height) {
    const fits = start => {
      if (!Number.isInteger(start) || start < 0 || start >= 32) return false;
      const row = Math.floor(start / 8);
      const col = start % 8;
      if (col + width > 8 || row + height > 4) return false;
      for (let y = row; y < row + height; y++)
        for (let x = col; x < col + width; x++) if (occupied[y * 8 + x]) return false;
      return true;
    };
    if (Number.isInteger(preferred) && preferred >= 0 && preferred < 32) {
      const clampedRow = Math.min(4 - height, Math.floor(preferred / 8));
      const clampedCol = Math.min(8 - width, preferred % 8);
      const clampedStart = clampedRow * 8 + clampedCol;
      if (fits(clampedStart)) return clampedStart;
    }
    for (let start = 0; start < 32; start++) if (fits(start)) return start;
    return -1;
  }

  function inventoryCellDrop(event, targetIndex, targetKey = "") {
    event.preventDefault();
    const key = event.dataTransfer.getData("text/plain");
    if (!key || key === targetKey) return;
    const oldPosition = inventoryLayout[key];
    if (targetKey && oldPosition != null) inventoryLayout[targetKey] = oldPosition;
    inventoryLayout[key] = targetIndex;
    try { localStorage.setItem("voxel-inventory-layout", JSON.stringify(inventoryLayout)); } catch (error) {}
    renderInventory();
  }

  function buildInventoryEntries() {
    const counts = JSON.parse(window.voxelInventory());
    const resources = JSON.parse(window.voxelResources());
    const cans = JSON.parse(window.voxelCannedFoods());
    const attachCounts = JSON.parse(window.voxelAttachments());
    const armorLevel = window.voxelArmorLevel();
    const entries = [];

    blockTypes.filter(block => block.id !== 25 && counts[block.id] > 0).forEach(block => {
      const isEq = selectedWeapon === "block" && selectedBlockType === block.id;
      entries.push({
        key: `block-${block.id}`, name: block.name, icon: block.icon,
        count: counts[block.id], slots: Math.max(1, Math.ceil(counts[block.id] / 64)),
        dropCode: block.id, dropAmount: counts[block.id], transferCode: block.id,
        equipped: isEq, button: isEq ? "Desequipar" : "Equipar", disabled: false,
        action: () => {
          if (isEq) { clearEquippedFromQuickbar(); } else {
            selectedPickaxeRecipe = 0; window.voxelSelectPickaxe(0);
            selectedBlockType = block.id; chooseWeapon("block");
            assignEquippedToQuickbar(`block-${block.id}`);
          }
          renderInventory();
        }
      });
    });

    if (counts[25] > 0 || creativeMode) entries.push({
      key: "flashlight", name: "Linterna", icon: "🔦", count: counts[25] || "∞",
      slots: 1, equipped: flashlightOn,
      button: flashlightOn ? "Apagar (L)" : "Encender (L)", action: toggleFlashlight
    });

    if ((counts[39] || 0) > 0) {
      const freshness = window.voxelMeatFreshness();
      entries.push({
        key: "fresh-meat", name: `Carne fresca · ${freshness}%`, icon: "🥩", count: counts[39],
        slots: Math.max(1, Math.ceil(counts[39] / 16)), dropCode: 39, dropAmount: 1, transferCode: 39,
        button: state.hunger >= 100 ? "Completo" : "Comer", disabled: state.hunger >= 100,
        action: () => {
          const result = window.voxelEatFreshMeat();
          if (!result) return;
          state = JSON.parse(window.voxelTick(0, 0, yaw));
          updateSurvivalHud();
          renderInventory();
          toast(result === 2 ? "La carne estaba pasada · te encuentras mal" : "Carne fresca consumida");
        }
      });
    }

    [
      { code: 7, name: "Hierro", count: resources[0], icon: "◆" },
      { code: 8, name: "Cobre", count: resources[1], icon: "◆" },
      { code: 9, name: "Carbón", count: resources[2], icon: "▪" },
      { code: 17, name: "Estaño", count: resources[3], icon: "◆" },
      { code: 18, name: "Plomo", count: resources[4], icon: "◆" },
      { code: 19, name: "Uranio", count: resources[5], icon: "☢" }
    ].filter(r => r.count > 0).forEach(r => entries.push({
      key: `resource-${r.code}`, name: r.name, icon: r.icon,
      count: r.count, slots: Math.max(1, Math.ceil(r.count / 99)),
      dropCode: r.code, dropAmount: r.count, transferCode: r.code,
      button: "Soltar (Q)", disabled: false,
      action: () => {
        if (window.voxelDropItem(r.code, r.count)) {
          const drop = JSON.parse(window.voxelLatestDrop());
          if (drop) send({ type: "drop", drop });
          renderInventory();
        }
      }
    }));

    if ((counts[26] || 0) > 0) entries.push({
      key: "sticks", name: "Palos", icon: "╱", count: counts[26],
      slots: Math.max(1, Math.ceil(counts[26] / 64)), dropCode: 26, dropAmount: counts[26], transferCode: 26,
      button: "Soltar", disabled: false,
      action: () => {
        if (window.voxelDropItem(26, counts[26])) {
          const drop = JSON.parse(window.voxelLatestDrop());
          if (drop) send({ type: "drop", drop });
          renderInventory();
        }
      }
    });

    if ((counts[27] || 0) > 0) {
      const isEq = selectedWeapon === "fuel";
      entries.push({
        key: "fuel_can", name: "Bidón de gasolina", icon: "⛽", count: counts[27],
        slots: Math.max(1, Math.ceil(counts[27] / 5)), dropCode: 27, dropAmount: 1, transferCode: 27,
        equipped: isEq, button: isEq ? "Desequipar" : "Equipar", disabled: false,
        action: () => { if (isEq) unequipToHand(); else chooseWeapon("fuel"); renderInventory(); }
      });
    }

    if ((counts[28] || 0) > 0) {
      const isEq = selectedWeapon === "battery";
      entries.push({
        key: "battery", name: "Batería vehículo", icon: "⚡", count: counts[28],
        slots: Math.max(1, Math.ceil(counts[28] / 2)), dropCode: 28, dropAmount: 1, transferCode: 28,
        equipped: isEq, button: isEq ? "Desequipar" : "Equipar", disabled: false,
        action: () => { if (isEq) unequipToHand(); else chooseWeapon("battery"); renderInventory(); }
      });
    }

    // Canned food (individual items with exact condition %)
    cans.forEach((cond, idx) => {
      const condClass = cond >= 70 ? "cond-good" : cond >= 45 ? "cond-warn" : "cond-bad";
      entries.push({
        key: `canned-${idx}`, name: "Comida enlatada", icon: "🥫",
        count: `${cond}% estado${cond < 45 ? " ⚠" : ""}`, countClass: condClass,
        cannedIndex: idx, cannedCondition: cond, slots: 1,
        button: "Comer", disabled: false,
        action: () => eatCannedFoodAt(idx)
      });
    });

    [
      { recipe: 29, name: "Chaleco de lona", level: 1 },
      { recipe: 30, name: "Chaleco de chatarra", level: 2 },
      { recipe: 31, name: "Armadura reforzada", level: 3 }
    ].filter(a => window.voxelHasCrafted(a.recipe)).forEach(armor => {
      const isEq = armorLevel === armor.level;
      entries.push({
        key: `armor-${armor.recipe}`, name: armor.name, icon: "▣",
        count: `Protección ${armor.level}`, slots: 4, dropCode: 40 + armor.recipe, dropAmount: 1, transferCode: 40 + armor.recipe,
        equipped: isEq, button: isEq ? "Desequipar" : "Equipar", disabled: false,
        action: () => {
          if (isEq) {
            window.voxelEquipArmor(0);
            toast(`${armor.name} desequipado`);
          } else if (window.voxelEquipArmor(armor.recipe)) {
            toast(`${armor.name} equipado`);
          }
          updateSurvivalHud();
          renderInventory();
        }
      });
    });

    [
      { recipe: 14, name: "Pico de madera", icon: "⛏" },
      { recipe: 15, name: "Pico de piedra", icon: "⛏" },
      { recipe: 3, name: "Pico de hierro", icon: "⛏" },
      { recipe: 2, name: "Espada de hierro", icon: "⚔" },
      { recipe: 4, name: "Hacha de hierro", icon: "⚒" },
      { recipe: 19, name: "Espada de madera", icon: "⚔" },
      { recipe: 20, name: "Espada de piedra", icon: "⚔" },
      { recipe: 21, name: "Hacha de madera", icon: "⚒" },
      { recipe: 22, name: "Hacha de piedra", icon: "⚒" },
      { recipe: 23, name: "Pala de madera", icon: "♢" },
      { recipe: 24, name: "Pala de piedra", icon: "♢" },
      { recipe: 25, name: "Pala de hierro", icon: "♢" },
      { recipe: 26, name: "Azada de madera", icon: "⚒" },
      { recipe: 27, name: "Azada de piedra", icon: "⚒" },
      { recipe: 28, name: "Azada de hierro", icon: "⚒" },
      { recipe: 47, name: "Cuchillo de supervivencia", icon: "🔪" }
    ].filter(t => window.voxelHasCrafted(t.recipe)).forEach(tool => {
      const isEq = selectedWeapon === "tool" && selectedPickaxeRecipe === tool.recipe;
      const maxDur = ({ 14: 60, 19: 60, 21: 60, 23: 60, 26: 60, 15: 130, 20: 130, 22: 130, 24: 130, 27: 130, 3: 250, 25: 250, 28: 250, 47: 100 }[tool.recipe] || 180);
      const curDur = window.voxelEquipmentDurability(tool.recipe);
      const broken = curDur <= 0;
      entries.push({
        key: `tool-${tool.recipe}`, name: tool.name, icon: tool.icon,
        count: broken ? `Roto (0/${maxDur})` : `Durab. ${curDur}/${maxDur}`,
        countClass: broken ? "cond-bad" : "",
        slots: 2, dropCode: 40 + tool.recipe, dropAmount: 1, transferCode: 40 + tool.recipe,
        equipped: isEq, button: broken ? "Roto (Forja)" : isEq ? "Desequipar" : "Equipar", disabled: broken,
        action: () => {
          if (broken) return;
          if (isEq) {
            clearEquippedFromQuickbar();
          } else if (window.voxelSelectPickaxe(tool.recipe)) {
            selectedPickaxeRecipe = tool.recipe;
            chooseWeapon("tool");
            assignEquippedToQuickbar(`tool-${tool.recipe}`);
          }
          renderInventory();
        }
      });
    });

    Object.keys(weaponSettings).forEach(weapon => {
      const recipe = weaponSettings[weapon].recipe;
      if (!window.voxelHasCrafted(recipe)) return;
      const isEq = selectedWeapon === weapon;
      entries.push({
        key: `weapon-${weapon}`, name: weaponSettings[weapon].label, icon: "⌖",
        count: `${weaponCondition[weapon] ?? 100}% · ${creativeMode ? "∞" : `${ammo[weapon]}/${magazines[weapon]} + ${reserveAmmo[weapon]}`}`,
        slots: 4, dropCode: 40 + recipe, dropAmount: Math.max(1, weaponCondition[weapon] ?? 100), transferCode: 40 + recipe,
        equipped: isEq, button: isEq ? "Desequipar" : "Equipar", disabled: false,
        action: () => {
          if (isEq) {
            clearEquippedFromQuickbar();
          } else {
            selectedPickaxeRecipe = 0; window.voxelSelectPickaxe(0);
            selectBoundWeapon(weapon);
            assignEquippedToQuickbar(`weapon-${weapon}`);
          }
          renderInventory();
        }
      });
    });

    attachmentCatalog.forEach(att => {
      const qty = attachCounts[att.index] || 0;
      if (qty <= 0) return;
      entries.push({
        key: `attach-${att.index}`, name: att.name, icon: att.icon,
        count: qty, slots: Math.max(1, Math.ceil(qty / 4)),
        dropCode: 80 + att.index, dropAmount: 1, transferCode: 80 + att.index,
        button: "Armero (Z)", disabled: false,
        action: () => { closeInventory(); openAttachments(); }
      });
    });

    if ((counts[23] || 0) > 0) {
      entries.push({
        key: "grenade", name: "Granada", icon: "◉", count: counts[23],
        slots: Math.max(1, Math.ceil(counts[23] / 5)), dropCode: 23, dropAmount: 1, transferCode: 23,
        button: "Lanzar (T)", disabled: false, action: useGrenade
      });
    }

    [
      { recipe: 45, name: "Mochila pequeña (+8)", bonus: 8 },
      { recipe: 46, name: "Mochila táctica (+16)", bonus: 16 }
    ].filter(bp => window.voxelHasCrafted(bp.recipe)).forEach(bp => {
      const isEq = window.voxelSelectedBackpack && window.voxelSelectedBackpack() === bp.recipe;
      entries.push({
        key: `backpack-${bp.recipe}`, name: bp.name, icon: "🎒",
        count: `+${bp.bonus} esp.`, slots: 1,
        equipped: isEq, button: isEq ? "Desequipar" : "Equipar", disabled: false,
        action: () => {
          window.voxelEquipBackpack(isEq ? 0 : bp.recipe);
          renderInventory();
          toast(isEq ? `${bp.name} desequipada` : `${bp.name} equipada`);
        }
      });
    });

    if ((counts[30] || 0) > 0) {
      entries.push({
        key: "dirty_water", name: "Agua no potable", icon: "🧪", count: counts[30],
        slots: Math.max(1, Math.ceil(counts[30] / 10)),
        button: state.thirst >= 100 ? "Sed llena" : "Beber ⚠", disabled: state.thirst >= 100,
        action: () => {
          const res = window.voxelUseDirtyWater();
          if (!res) return;
          state = JSON.parse(window.voxelTick(0, 0, yaw));
          updateSurvivalHud();
          renderInventory();
          toast(res === 2 ? "⚠ Agua contaminada: ¡Malestar!" : "Agua no potable bebida");
        }
      });
    }

    if ((counts[31] || 0) > 0) {
      entries.push({
        key: "campfire", name: "Hoguera", icon: "🔥", count: counts[31],
        slots: 1,
        button: (counts[30] || 0) > 0 ? "Hervir agua" : "Lista", disabled: (counts[30] || 0) <= 0,
        action: () => {
          if (window.voxelBoilWater()) {
            playSound("craft");
            renderInventory();
            toast("¡Agua hervida y potabilizada!");
          }
        }
      });
    }

    if ((counts[33] || 0) > 0) {
      const isEq = selectedWeapon === "veg";
      entries.push({
        key: "veg", name: "Vegetales", icon: "🥕", count: counts[33],
        slots: Math.max(1, Math.ceil(counts[33] / 16)), dropCode: 33, dropAmount: 1, transferCode: 33,
        equipped: isEq, button: isEq ? "Plantar (Clic der.)" : "Comer", disabled: false,
        action: () => {
          if (window.voxelUseProduce(1)) {
            state = JSON.parse(window.voxelTick(0, 0, yaw));
            updateSurvivalHud();
            renderInventory();
            toast("Vegetales consumidos (+hambre, +sed)");
          } else {
            chooseWeapon("veg");
            assignEquippedToQuickbar("veg");
            renderInventory();
          }
        }
      });
    }

    if ((counts[34] || 0) > 0) {
      const isEq = selectedWeapon === "fruit";
      entries.push({
        key: "fruit", name: "Fruta silvestre", icon: "🍎", count: counts[34],
        slots: Math.max(1, Math.ceil(counts[34] / 16)), dropCode: 34, dropAmount: 1, transferCode: 34,
        equipped: isEq, button: isEq ? "Plantar (Clic der.)" : "Comer", disabled: false,
        action: () => {
          if (window.voxelUseProduce(2)) {
            state = JSON.parse(window.voxelTick(0, 0, yaw));
            updateSurvivalHud();
            renderInventory();
            toast("Fruta consumida (+hambre, +sed)");
          } else {
            chooseWeapon("fruit");
            assignEquippedToQuickbar("fruit");
            renderInventory();
          }
        }
      });
    }

    [
      { key: "ration", name: "Comida industrial (no caduca)", icon: "▣", count: counts[21], kind: 1, stat: state.hunger, label: "Comer", dropCode: 21, transferCode: 21 },
      { key: "water", name: "Agua", icon: "◉", count: counts[22], kind: 2, stat: state.thirst, label: "Beber", dropCode: 22, transferCode: 22 }
    ].filter(item => item.count > 0).forEach(item => entries.push({
      key: item.key, name: item.name, icon: item.icon, count: item.count,
      slots: Math.max(1, Math.ceil(item.count / 10)), dropCode: item.dropCode, dropAmount: 1, transferCode: item.transferCode,
      button: item.stat >= 100 ? "Completo" : item.label, disabled: item.stat >= 100,
      action: () => {
        if (!window.voxelUseSupply(item.kind)) return;
        state = JSON.parse(window.voxelTick(0, 0, yaw));
        updateSurvivalHud();
        renderInventory();
      }
    }));

    if (counts[20] > 0) {
      entries.push({
        key: "medkit", name: "Botiquín", icon: "✚", count: counts[20],
        slots: Math.max(1, Math.ceil(counts[20] / 10)), dropCode: 20, dropAmount: 1, transferCode: 20,
        button: state.health >= 100 ? "Salud completa" : "Usar (G)", disabled: state.health >= 100,
        action: useMedkit
      });
    }

    return entries;
  }

  function eatCannedFoodAt(index) {
    const result = window.voxelEatCannedFood(index);
    if (!result) return;
    state = JSON.parse(window.voxelTick(0, 0, yaw));
    if (selectedWeapon === "canned") unequipToHand();
    playSound(result === 2 ? "warning" : "pickup");
    updateSurvivalHud();
    updateWeaponHud();
    renderInventory();
    if (result === 2) {
      toast("⚠ Lata en mal estado (<45%): ¡Malestar! Velocidad -30% y ataque debilitado");
    } else {
      toast("Comida enlatada consumida (+hambre)");
    }
  }

  function renderInventory() {
    lastRenderedFoodRevision = window.voxelFoodRevision();
    const counts = JSON.parse(window.voxelInventory());
    const resources = JSON.parse(window.voxelResources());
    const resourceList = document.querySelector("#resource-list");
    const craftList = document.querySelector("#craft-list");
    const craftingStatus = document.querySelector("#crafting-status");
    const query = inventorySearch.value.trim().toLocaleLowerCase("es");

    resourceList.replaceChildren();
    const resourceEntries = [
      ["Hierro", resources[0]], ["Cobre", resources[1]], ["Carbón", resources[2]],
      ["Estaño", resources[3]], ["Plomo", resources[4]], ["Uranio", resources[5]],
      ["Latas", counts[29]], ["Bidones", counts[27]], ["Baterías", counts[28]],
      ["Raciones", counts[21]], ["Agua", counts[22]], ["Botiquines", counts[20]], ["Granadas", counts[23]]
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

    [
      { kind: 1, label: "Crear ración · 1 tablón + 1 carbón", need: creativeMode || ((counts[11] || 0) >= 1 && resources[2] >= 1) },
      { kind: 2, label: "Crear agua · 1 vidrio + 1 arena", need: creativeMode || ((counts[14] || 0) >= 1 && (counts[5] || 0) >= 1) }
    ].forEach(supply => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = supply.label;
      button.disabled = (!window.voxelNearCraftingTable() && !creativeMode) || !supply.need;
      button.addEventListener("click", () => {
        if (window.voxelCraftSupply(supply.kind)) { playSound("craft"); renderInventory(); }
      });
      resourceList.appendChild(button);
    });

    const nearTable = window.voxelNearCraftingTable();
    craftingStatus.textContent = nearTable || creativeMode
      ? "Mesa de creación lista: fabrica herramientas, armas, accesorios y suministros."
      : "Coloca una mesa de creación (4 troncos) y acércate para fabricar equipo avanzado.";

    craftList.replaceChildren();
    const discoveredRecipes = craftRecipes.filter(recipe => window.voxelRecipeDiscovered(recipe.id));
    recipeDiscovery.textContent = `${discoveredRecipes.length} de ${craftRecipes.length} recetas descubiertas`;
    discoveredRecipes.forEach(recipe => {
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
      const isAttach = attachmentCatalog.some(a => a.recipe === recipe.id);
      const repeatableRecipe = recipe.id === 1 || (recipe.id >= 8 && recipe.id <= 11)
        || recipe.id === 32 || recipe.id === 33 || recipe.id === 34 || recipe.id === 35 || isAttach;
      const created = !repeatableRecipe && ((recipe.id >= 2 && recipe.id <= 7) || (recipe.id >= 12 && recipe.id <= 31))
        && window.voxelHasCrafted(recipe.id);
      craft.textContent = created ? "Creado" : recipe.id === 1 ? "Crear" : "Fabricar";
      craft.disabled = created || !window.voxelCanCraft(recipe.id);
      craft.addEventListener("click", () => {
        updateCraftPreview(recipe);
        if (!window.voxelCraft(recipe.id)) return;
        playSound("craft");
        applyWeaponAccessories();
        if ([2, 3, 4, 14, 15, ...Array.from({ length: 10 }, (_, i) => i + 19)].includes(recipe.id)) {
          window.voxelSelectPickaxe(recipe.id);
          selectedPickaxeRecipe = recipe.id;
          chooseWeapon("tool");
        }
        const weapon = Object.keys(weaponSettings).find(name => weaponSettings[name].recipe === recipe.id);
        if (weapon) { ammo[weapon] = magazines[weapon]; weaponCondition[weapon] = 100; }
        renderInventory();
        updateWeaponHud();
        updateViewModel();
        toast(`${recipe.name} fabricad${recipe.id === 1 ? "a" : "o"}`);
      });
      row.append(description, craft);
      craftList.appendChild(row);
    });
    updateCraftPreview(discoveredRecipes.find(r => r.id === selectedRecipeId) || discoveredRecipes[0]);

    const entries = buildInventoryEntries();
    inventoryEntryCache = new Map(entries.map(entry => [entry.key, entry]));
    drawInventoryAvatar();
    updateHotbar();

    const visibleEntries = entries.filter(entry => !query || entry.name.toLocaleLowerCase("es").includes(query));
    const visibleKeys = new Set(visibleEntries.map(entry => entry.key));
    inventoryList.replaceChildren();
    inventoryOverflow.replaceChildren();
    inventoryOverflow.hidden = true;

    const occupancy = Array(32).fill("");
    const cells = Array.from({ length: 32 }, (_, index) => {
      const cell = document.createElement("div");
      cell.className = "inventory-slot";
      cell.style.setProperty("--slot-row", String(Math.floor(index / 8) + 1));
      cell.style.setProperty("--slot-col", String(index % 8 + 1));
      cell.addEventListener("dragover", event => event.preventDefault());
      cell.addEventListener("drop", event => inventoryCellDrop(event, index, cell.dataset.itemKey || ""));
      inventoryList.appendChild(cell);
      return cell;
    });

    const overflow = [];
    entries.forEach(entry => {
      const [width, height] = itemFootprint(entry);
      const startIndex = findInventoryPosition(occupancy, Number(inventoryLayout[entry.key]), width, height);
      if (startIndex < 0) { overflow.push(entry); return; }
      inventoryLayout[entry.key] = startIndex;
      const row = Math.floor(startIndex / 8);
      const col = startIndex % 8;
      for (let y = row; y < row + height; y++) {
        for (let x = col; x < col + width; x++) {
          const idx = y * 8 + x;
          occupancy[idx] = entry.key;
          cells[idx].classList.add("occupied");
          cells[idx].dataset.itemKey = entry.key;
        }
      }
      if (!visibleKeys.has(entry.key)) return;
      const card = document.createElement("article");
      card.className = `inventory-item${entry.equipped ? " equipped-card" : ""}`;
      card.draggable = true;
      card.dataset.item = entry.key;
      card.style.setProperty("--item-col", String(col + 1));
      card.style.setProperty("--item-row", String(row + 1));
      card.style.setProperty("--item-width", String(width));
      card.style.setProperty("--item-height", String(height));

      const icon = document.createElement("span");
      icon.className = "item-icon";
      icon.textContent = entry.icon;
      const name = document.createElement("span");
      name.className = "item-name";
      name.textContent = entry.name;
      const count = document.createElement("span");
      count.className = `item-count ${entry.countClass || ""}`;
      count.textContent = typeof entry.count === "number" ? `×${entry.count}` : entry.count;
      const size = document.createElement("small");
      size.className = "item-size";
      const occupiedSpace = width * height;
      size.textContent = `${occupiedSpace} esp.`;

      const button = document.createElement("button");
      button.type = "button";
      button.textContent = entry.button || "Equipar";
      if (entry.equipped) button.classList.add("unequip-btn");
      button.disabled = Boolean(entry.disabled);
      if (entry.action) button.addEventListener("click", entry.action);

      card.append(icon, name, count, size, button);
      card.addEventListener("click", event => {
        if (event.target.closest("button")) return;
        if (entry.key === "medkit" || entry.key === "grenade") {
          toast("Botiquines (G) y granadas (T) se usan desde el panel izquierdo");
          return;
        }
        const emptySlot = quickbarItemKeys.findIndex(key => !key);
        saveQuickbarItem(entry.key, emptySlot >= 0 ? emptySlot : selectedQuickSlot);
      });
      card.addEventListener("dragstart", event => {
        event.dataTransfer.setData("text/plain", entry.key);
        event.dataTransfer.effectAllowed = "move";
      });
      card.addEventListener("dragover", event => { event.preventDefault(); card.classList.add("drag-over"); });
      card.addEventListener("dragleave", () => card.classList.remove("drag-over"));
      card.addEventListener("drop", event => {
        card.classList.remove("drag-over");
        inventoryCellDrop(event, startIndex, entry.key);
      });
      inventoryList.appendChild(card);
    });

    const maxSlots = window.voxelMaxInventorySlots ? window.voxelMaxInventorySlots() : 32;
    const used = Math.max(occupancy.filter(Boolean).length,
      window.voxelInventoryUsedSlots ? window.voxelInventoryUsedSlots() : 0);
    inventoryCapacity.textContent = creativeMode
      ? `${used} espacios usados · creativo`
      : `${used} / ${maxSlots} espacios${overflow.length ? ` · ${overflow.length} en exceso` : ""}`;
    const creativeBlocksBtn = document.querySelector("#creative-blocks-open");
    if (creativeBlocksBtn) creativeBlocksBtn.classList.toggle("hidden", !creativeMode);
    inventoryCapacity.classList.toggle("over-capacity", overflow.length > 0);
    if (overflow.length) {
      inventoryOverflow.hidden = false;
      inventoryOverflow.textContent = `Fuera de los 32 espacios: ${overflow.map(i => `${i.name} ×${i.count}`).join(" · ")}`;
    }
    if (!visibleEntries.length) {
      const emptyInventory = document.createElement("p");
      emptyInventory.className = "inventory-empty";
      emptyInventory.textContent = query ? "No hay objetos con esa búsqueda" : "Inventario vacío";
      emptyInventory.style.cssText = "grid-column:1/9;grid-row:1/5;z-index:2;place-self:center;pointer-events:none";
      inventoryList.appendChild(emptyInventory);
    }
    try { localStorage.setItem("voxel-inventory-layout", JSON.stringify(inventoryLayout)); } catch (error) {}
  }

  // First-Person Hand + Detailed 3D Models
  function createFirstPersonHand(withGrip = false) {
    const hand = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.28), handMaterials.sleeve);
    sleeve.position.set(0, 0, 0.16);
    const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.088, 0.12), handMaterials.skin);
    wrist.position.set(0, 0, -0.02);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.082, 0.11), handMaterials.skin);
    palm.position.set(0, 0, -0.10);
    hand.add(sleeve, wrist, palm);

    const fingerOffsets = [-0.034, -0.011, 0.012, 0.035];
    fingerOffsets.forEach(fx => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.028, 0.065), handMaterials.skin);
      f.position.set(fx, withGrip ? -0.015 : 0.008, -0.175);
      f.rotation.x = withGrip ? 0.85 : 0.25;
      hand.add(f);
    });
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.028, 0.055), handMaterials.skin);
    thumb.position.set(-0.055, 0.024, -0.11);
    thumb.rotation.set(0.2, 0.35, -0.4);
    hand.add(thumb);
    return hand;
  }

  function addBoxPart(parent, w, h, d, x, y, z, material, rx = 0, ry = 0, rz = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    parent.add(mesh);
    return mesh;
  }

  function addCylPart(parent, rt, rb, len, seg, x, y, z, material, rx = 0, ry = 0, rz = 0) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, len, seg), material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    parent.add(mesh);
    return mesh;
  }

  function buildToolViewModel(recipe) {
    const isWood = [14, 19, 21, 23, 26].includes(recipe);
    const isStone = [15, 20, 22, 24, 27].includes(recipe);
    const headMat = isWood ? toolMaterials.wood : isStone ? toolMaterials.stone : toolMaterials.iron;

    const hand = createFirstPersonHand(true);
    hand.position.set(0.02, -0.16, 0.04);
    hand.rotation.set(0.28, 0.15, 0.12);
    viewModel.add(hand);

    const tool = new THREE.Group();
    tool.position.set(0, -0.04, -0.16);
    tool.rotation.set(0.18, 0, -0.18);

    // Sculpted cylindrical haft + leather grip collar
    addCylPart(tool, 0.022, 0.025, 0.44, 10, 0, -0.02, 0, toolMaterials.handle);
    addCylPart(tool, 0.027, 0.027, 0.11, 10, 0, -0.14, 0, toolMaterials.gripWrap);
    addCylPart(tool, 0.032, 0.032, 0.045, 10, 0, 0.18, 0, toolMaterials.iron);

    if (recipe === 47) {
      addCylPart(tool, 0.029, 0.034, 0.17, 10, 0, -0.07, 0, toolMaterials.knifeHandle);
      addBoxPart(tool, 0.105, 0.018, 0.045, 0, 0.025, 0, toolMaterials.knifeSteel);
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.035, 0.035);
      bladeShape.lineTo(0.035, 0.035);
      bladeShape.lineTo(0.026, 0.22);
      bladeShape.lineTo(0, 0.32);
      bladeShape.lineTo(-0.012, 0.20);
      bladeShape.closePath();
      const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.012, bevelEnabled: true, bevelSegments: 1, steps: 1,
        bevelSize: 0.006, bevelThickness: 0.005
      }), toolMaterials.knifeSteel);
      blade.position.z = -0.006;
      tool.add(blade);
      addBoxPart(tool, 0.012, 0.20, 0.004, -0.023, 0.14, -0.014, toolMaterials.knifeEdge, 0, 0, -0.05);
    } else if ([2, 19, 20].includes(recipe)) {
      // Sword: pommel, sculpted crossguard, tapered blade + fuller
      addCylPart(tool, 0.032, 0.022, 0.05, 8, 0, -0.25, 0, toolMaterials.iron);
      addBoxPart(tool, 0.22, 0.032, 0.055, 0, 0.04, 0, toolMaterials.iron);
      addBoxPart(tool, 0.078, 0.34, 0.022, 0, 0.23, 0, headMat);
      addBoxPart(tool, 0.024, 0.28, 0.028, 0, 0.21, 0, toolMaterials.gripWrap);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.12, 4), headMat);
      tip.position.set(0, 0.46, 0);
      tip.rotation.y = Math.PI / 4;
      tool.add(tip);
    } else if ([4, 21, 22].includes(recipe)) {
      // Axe: socket + flared curved blade + poll
      addBoxPart(tool, 0.08, 0.095, 0.068, 0, 0.19, 0, headMat);
      addBoxPart(tool, 0.055, 0.075, 0.06, 0.06, 0.19, 0, headMat);
      addBoxPart(tool, 0.13, 0.14, 0.036, -0.09, 0.20, 0, headMat, 0, 0, 0.14);
      addBoxPart(tool, 0.04, 0.17, 0.016, -0.16, 0.21, 0, toolMaterials.iron, 0, 0, 0.14);
    } else if ([23, 24, 25].includes(recipe)) {
      // Shovel: D-handle + ferrule + curved pointed spade scoop
      addBoxPart(tool, 0.09, 0.025, 0.03, 0, -0.25, 0, toolMaterials.iron);
      addCylPart(tool, 0.028, 0.032, 0.07, 10, 0, 0.21, 0, toolMaterials.iron);
      addBoxPart(tool, 0.15, 0.16, 0.018, 0, 0.30, 0.015, headMat, -0.16, 0, 0);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.09, 4), headMat);
      tip.position.set(0, 0.41, 0.035);
      tip.rotation.set(-0.16, Math.PI / 4, 0);
      tool.add(tip);
    } else if ([26, 27, 28].includes(recipe)) {
      // Hoe: angled neck + broad curved tiller blade
      addBoxPart(tool, 0.14, 0.04, 0.05, -0.06, 0.20, 0, headMat);
      addBoxPart(tool, 0.04, 0.15, 0.075, -0.14, 0.14, 0, headMat, 0, 0, 0.22);
    } else {
      // Pickaxe: forged collar + arched tapered prongs
      addBoxPart(tool, 0.10, 0.085, 0.072, 0, 0.20, 0, headMat);
      addBoxPart(tool, 0.16, 0.055, 0.048, -0.12, 0.18, 0, headMat, 0, 0, 0.26);
      addBoxPart(tool, 0.15, 0.050, 0.044, 0.12, 0.18, 0, headMat, 0, 0, -0.26);
      const leftTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 4), headMat);
      leftTip.position.set(-0.22, 0.14, 0);
      leftTip.rotation.set(0, Math.PI / 4, Math.PI / 2 + 0.35);
      const rightTip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.08, 4), headMat);
      rightTip.position.set(0.21, 0.14, 0);
      rightTip.rotation.set(0, Math.PI / 4, -Math.PI / 2 - 0.35);
      tool.add(leftTip, rightTip);
    }
    viewModel.add(tool);
  }

  function buildFirearmViewModel(weapon) {
    const loadout = weaponLoadouts[weapon] || {};
    const rifle = weapon === "rifle";
    const sniper = weapon === "sniper";
    const shotgun = weapon === "shotgun";
    const smg = weapon === "smg";
    const pistol = weapon === "pistol";

    const hand = createFirstPersonHand(true);
    hand.position.set(0.01, -0.15, 0.09);
    hand.rotation.set(0.12, 0.08, 0);
    viewModel.add(hand);

    const gun = new THREE.Group();
    const barrelLen = sniper ? 0.62 : shotgun ? 0.48 : rifle ? 0.40 : smg ? 0.24 : 0.16;
    const bodyLen = sniper ? 0.38 : shotgun ? 0.32 : rifle ? 0.34 : smg ? 0.28 : 0.22;
    const bodyZ = -0.02;
    const barrelCenterZ = bodyZ - bodyLen * 0.5 - barrelLen * 0.5;
    const muzzleZ = barrelCenterZ - barrelLen * 0.5;
    viewModel.userData.muzzleZ = muzzleZ - (loadout.muzzle === "suppressor" ? 0.19 : 0);

    // Lower/Upper Receiver
    addBoxPart(gun, 0.085, 0.09, bodyLen, 0, 0, bodyZ, firearmMaterials.receiver);
    // Pistol grip + trigger guard
    addBoxPart(gun, 0.06, 0.15, 0.075, 0, -0.10, bodyZ + bodyLen * 0.28, firearmMaterials.polymer, 0.22, 0, 0);
    const tg = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 6, 12), firearmMaterials.steel);
    tg.position.set(0, -0.068, bodyZ + 0.02);
    gun.add(tg);

    if (pistol) {
      // Machined slide with serrations & iron sights
      addBoxPart(gun, 0.076, 0.055, bodyLen + 0.06, 0, 0.055, bodyZ - 0.03, firearmMaterials.steel);
      addBoxPart(gun, 0.018, 0.022, 0.02, 0, 0.09, bodyZ - bodyLen * 0.5 - 0.03, firearmMaterials.steel);
      addBoxPart(gun, 0.042, 0.02, 0.018, 0, 0.09, bodyZ + bodyLen * 0.42, firearmMaterials.steel);
      addCylPart(gun, 0.014, 0.015, barrelLen * 0.5, 10, 0, 0.045, muzzleZ + 0.05, firearmMaterials.steel, Math.PI / 2, 0, 0);
    } else if (shotgun) {
      // Wooden/polymer stock + tubular mag + ribbed pump forend
      addBoxPart(gun, 0.078, 0.10, 0.26, 0, -0.03, bodyZ + bodyLen * 0.5 + 0.12, firearmMaterials.woodStock, -0.12, 0, 0);
      addCylPart(gun, 0.022, 0.024, barrelLen, 12, 0, 0.036, barrelCenterZ, firearmMaterials.steel, Math.PI / 2, 0, 0);
      addCylPart(gun, 0.019, 0.019, barrelLen * 0.85, 10, 0, -0.015, barrelCenterZ + 0.03, firearmMaterials.receiver, Math.PI / 2, 0, 0);
      addBoxPart(gun, 0.092, 0.07, 0.20, 0, -0.022, barrelCenterZ + 0.06, firearmMaterials.woodStock);
    } else if (smg) {
      // Compact shroud, stick mag, folding wire stock
      addBoxPart(gun, 0.088, 0.068, 0.18, 0, 0.015, bodyZ - bodyLen * 0.5 - 0.08, firearmMaterials.polymer);
      addCylPart(gun, 0.016, 0.018, barrelLen, 10, 0, 0.02, barrelCenterZ, firearmMaterials.steel, Math.PI / 2, 0, 0);
      addBoxPart(gun, 0.064, 0.03, 0.22, 0, 0.01, bodyZ + bodyLen * 0.5 + 0.11, firearmMaterials.steel);
      addBoxPart(gun, 0.046, 0.13, 0.035, 0, -0.04, bodyZ + bodyLen * 0.5 + 0.21, firearmMaterials.polymer);
    } else if (rifle) {
      // Quad-rail handguard, gas block, front sight post, tactical stock
      addBoxPart(gun, 0.094, 0.078, 0.24, 0, 0.012, bodyZ - bodyLen * 0.5 - 0.11, firearmMaterials.polymer);
      addBoxPart(gun, 0.052, 0.018, bodyLen + 0.24, 0, 0.065, bodyZ - 0.10, firearmMaterials.steel);
      addCylPart(gun, 0.016, 0.018, barrelLen, 12, 0, 0.024, barrelCenterZ, firearmMaterials.steel, Math.PI / 2, 0, 0);
      addBoxPart(gun, 0.03, 0.06, 0.03, 0, 0.07, muzzleZ + 0.08, firearmMaterials.steel);
      addBoxPart(gun, 0.074, 0.11, 0.24, 0, -0.01, bodyZ + bodyLen * 0.5 + 0.12, firearmMaterials.polymer);
    } else if (sniper) {
      // Precision chassis, bolt handle, fluted barrel, folded bipod
      addBoxPart(gun, 0.082, 0.11, 0.28, 0, -0.015, bodyZ + bodyLen * 0.5 + 0.14, firearmMaterials.polymer);
      addBoxPart(gun, 0.07, 0.045, 0.14, 0, 0.055, bodyZ + bodyLen * 0.5 + 0.12, firearmMaterials.polymer);
      addCylPart(gun, 0.018, 0.022, barrelLen, 12, 0, 0.028, barrelCenterZ, firearmMaterials.steel, Math.PI / 2, 0, 0);
      addCylPart(gun, 0.008, 0.008, 0.07, 8, 0.055, 0.04, bodyZ + 0.05, firearmMaterials.steel, 0, 0, -0.9);
      addBoxPart(gun, 0.052, 0.018, bodyLen + 0.12, 0, 0.065, bodyZ - 0.05, firearmMaterials.steel);
      // Bipod legs
      addCylPart(gun, 0.011, 0.011, 0.20, 8, -0.05, -0.05, barrelCenterZ, firearmMaterials.steel, Math.PI / 2, 0, 0);
      addCylPart(gun, 0.011, 0.011, 0.20, 8, 0.05, -0.05, barrelCenterZ, firearmMaterials.steel, Math.PI / 2, 0, 0);
    }

    // Magazine slot (Standard, Extended, or Drum)
    if (!shotgun) {
      if (loadout.magazine === "drum_mag") {
        addCylPart(gun, 0.095, 0.095, 0.075, 16, 0, -0.14, bodyZ - bodyLen * 0.18, firearmMaterials.polymer, Math.PI / 2, 0, 0);
      } else {
        const magHeight = loadout.magazine === "extended_mag" ? 0.27 : 0.17;
        const magTilt = rifle ? -0.18 : smg ? 0.05 : -0.12;
        addBoxPart(gun, 0.052, magHeight, 0.072, 0, -0.08 - magHeight * 0.35, bodyZ - bodyLen * 0.18, firearmMaterials.polymer, magTilt, 0, 0);
      }
    }

    // Muzzle slot (Suppressor / Compensator)
    if (loadout.muzzle === "suppressor") {
      addCylPart(gun, 0.032, 0.032, 0.21, 14, 0, 0.026, muzzleZ - 0.10, firearmMaterials.polymer, Math.PI / 2, 0, 0);
    } else if (loadout.muzzle === "compensator") {
      addBoxPart(gun, 0.048, 0.048, 0.09, 0, 0.026, muzzleZ - 0.04, firearmMaterials.steel);
    } else if (!pistol) {
      addCylPart(gun, 0.023, 0.023, 0.055, 10, 0, 0.026, muzzleZ - 0.025, firearmMaterials.receiver, Math.PI / 2, 0, 0);
    }

    // Optic slot (Red Dot / Holo / ACOG / 8x Scope)
    const opticY = pistol ? 0.105 : 0.105;
    const opticZ = bodyZ - 0.02;
    if (loadout.optic === "red_dot") {
      addBoxPart(gun, 0.056, 0.018, 0.08, 0, opticY - 0.01, opticZ, firearmMaterials.steel);
      addBoxPart(gun, 0.052, 0.046, 0.056, 0, opticY + 0.022, opticZ, firearmMaterials.optic);
      addBoxPart(gun, 0.009, 0.009, 0.005, 0, opticY + 0.022, opticZ, firearmMaterials.reticle);
    } else if (loadout.optic === "holo") {
      addBoxPart(gun, 0.068, 0.062, 0.092, 0, opticY + 0.018, opticZ, firearmMaterials.optic);
      addBoxPart(gun, 0.012, 0.012, 0.005, 0, opticY + 0.024, opticZ, firearmMaterials.reticle);
    } else if (loadout.optic === "acog") {
      addCylPart(gun, 0.028, 0.024, 0.15, 12, 0, opticY + 0.025, opticZ - 0.02, firearmMaterials.optic, Math.PI / 2, 0, 0);
      addBoxPart(gun, 0.048, 0.026, 0.09, 0, opticY - 0.004, opticZ, firearmMaterials.steel);
    } else if (loadout.optic === "sniper_scope") {
      addCylPart(gun, 0.024, 0.024, 0.28, 14, 0, opticY + 0.032, opticZ - 0.04, firearmMaterials.optic, Math.PI / 2, 0, 0);
      addCylPart(gun, 0.038, 0.028, 0.07, 14, 0, opticY + 0.032, opticZ - 0.19, firearmMaterials.optic, Math.PI / 2, 0, 0);
      addCylPart(gun, 0.036, 0.036, 0.01, 14, 0, opticY + 0.032, opticZ - 0.225, firearmMaterials.lens, Math.PI / 2, 0, 0);
    }

    // Underbarrel slot (Vertical Grip / Angled Grip / Laser Sight)
    const railZ = bodyZ - bodyLen * 0.5 - 0.09;
    if (loadout.underbarrel === "vertical_grip") {
      addCylPart(gun, 0.024, 0.020, 0.13, 10, 0, -0.085, railZ, firearmMaterials.polymer);
    } else if (loadout.underbarrel === "angled_grip") {
      addBoxPart(gun, 0.045, 0.055, 0.13, 0, -0.045, railZ, firearmMaterials.polymer, -0.45, 0, 0);
    } else if (loadout.underbarrel === "laser_sight") {
      addBoxPart(gun, 0.038, 0.036, 0.085, 0.06, 0.01, railZ, firearmMaterials.receiver);
      addCylPart(gun, 0.004, 0.004, 2.2, 6, 0.06, 0.01, railZ - 1.15, firearmMaterials.laser, Math.PI / 2, 0, 0);
    }

    // Stock upgrade
    if (loadout.stock === "tactical_stock" && !pistol) {
      addBoxPart(gun, 0.072, 0.13, 0.26, 0, -0.02, bodyZ + bodyLen * 0.5 + 0.14, firearmMaterials.optic);
    }

    viewModel.add(gun);
  }

  function updateViewModel() {
    while (viewModel.children.length) {
      const object = viewModel.children[0];
      viewModel.remove(object);
      object.traverse(node => {
        if (node.isMesh && node.geometry && node.geometry !== cube) {
          node.geometry.dispose();
        }
      });
    }
    if (activeVehicleId) {
      // Subtle steering wheel / handlebar view when inside a vehicle
      const v = vehicles.get(activeVehicleId);
      const isMoto = v && vehicleCatalog[v.kind]?.category === "moto";
      const dash = new THREE.Group();
      dash.position.set(-0.36, -0.18, 0.05);
      if (isMoto) {
        addBoxPart(dash, 0.64, 0.04, 0.04, 0, -0.05, -0.06, firearmMaterials.receiver);
        addBoxPart(dash, 0.16, 0.08, 0.04, 0, 0.02, -0.08, firearmMaterials.optic, -0.35, 0, 0);
      } else {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 20), firearmMaterials.polymer);
        wheel.position.set(0, -0.06, -0.02);
        wheel.rotation.x = -0.35;
        dash.add(wheel);
      }
      viewModel.add(dash);
      return;
    }

    if (selectedWeapon === "tool" && selectedPickaxeRecipe) {
      buildToolViewModel(selectedPickaxeRecipe);
      return;
    }
    if (selectedWeapon === "block" && selectedBlockType > 0) {
      const counts = JSON.parse(window.voxelInventory());
      if (counts[selectedBlockType] > 0) {
        const hand = createFirstPersonHand(true);
        hand.position.set(0.02, -0.14, 0.05);
        hand.rotation.set(0.25, 0.15, 0);
        const block = new THREE.Mesh(cube, materials[selectedBlockType]);
        block.scale.setScalar(0.21);
        block.position.set(0, 0, -0.14);
        block.rotation.y = 0.45;
        viewModel.add(hand, block);
        return;
      }
    }
    if (selectedWeapon === "canned") {
      const hand = createFirstPersonHand(true);
      hand.position.set(0.02, -0.14, 0.05);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.13, 14), getDropMaterial(29));
      can.position.set(0, 0, -0.13);
      viewModel.add(hand, can);
      return;
    }
    if (selectedWeapon === "fuel" || selectedWeapon === "battery") {
      const hand = createFirstPersonHand(true);
      hand.position.set(0.02, -0.14, 0.05);
      const prop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.20, 0.12), getDropMaterial(selectedWeapon === "fuel" ? 27 : 28));
      prop.position.set(0, 0.02, -0.15);
      viewModel.add(hand, prop);
      return;
    }
    if (weaponSettings[selectedWeapon]) {
      buildFirearmViewModel(selectedWeapon);
      return;
    }
    // Empty hand visible! (Default / empty quickbar slot / unequipped)
    const bareHand = createFirstPersonHand(false);
    bareHand.position.set(0.02, -0.06, -0.04);
    bareHand.rotation.set(0.18, 0.22, -0.12);
    viewModel.add(bareHand);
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
    const isGun = Boolean(weaponSettings[selectedWeapon]);
    aiming = Boolean(active && isGun);
    const stats = isGun ? getWeaponEffectiveStats(selectedWeapon) : null;
    const optic = aiming ? getEquippedAttachments(selectedWeapon).find(att => att.slot === "optic") : null;
    camera.fov = aiming && stats ? stats.fov : 72;
    camera.updateProjectionMatrix();
    viewModel.position.set(aiming ? 0 : 0.36, aiming ? -0.105 : -0.32, aiming ? -0.34 : -0.58);
    if (sniperScopeOverlay) {
      const showOpticReticle = Boolean(aiming && isGun && optic);
      sniperScopeOverlay.hidden = !showOpticReticle;
      sniperScopeOverlay.querySelector(".scope-reticle").dataset.type = optic?.id || "";
      sniperScopeOverlay.setAttribute("aria-hidden", String(!showOpticReticle));
    }
  }

  let lastMinimapDrawAt = 0;
  let minimapCache = new Map();
  let minimapCacheDirty = true;
  function drawMinimap() {
    const now = performance.now();
    if (now - lastMinimapDrawAt < 125) return;
    lastMinimapDrawAt = now;
    minimapContext.clearRect(0, 0, MAP_SIZE, MAP_SIZE);
    minimapContext.fillStyle = "#48717a";
    minimapContext.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
    const radius = 48;
    const cell = MAP_SIZE / (radius * 2);
    const originX = Math.floor(state.x), originZ = Math.floor(state.z);
    if (minimapCacheDirty || minimapCache.originX !== originX || minimapCache.originZ !== originZ) {
      const tiles = new Map();
      for (let x = originX - radius; x <= originX + radius; x++) {
        for (let z = originZ - radius; z <= originZ + radius; z++) {
          const block = surface.get(`${x},${z}`);
          if (block) tiles.set(`${x},${z}`, block);
        }
      }
      minimapCache = { originX, originZ, tiles };
      minimapCacheDirty = false;
    }
    minimapCache.tiles.forEach(block => {
      const shade = Math.max(0.82, Math.min(1.12, 0.92 + block.y * 0.004));
      minimapContext.globalAlpha = shade;
      minimapContext.fillStyle = minimapColors[block.t] || "#59645b";
      minimapContext.fillRect(MAP_SIZE / 2 + (block.x - state.x) * cell,
        MAP_SIZE / 2 + (block.z - state.z) * cell, Math.ceil(cell), Math.ceil(cell));
    });
    minimapContext.globalAlpha = 1;
    // Draw vehicles on minimap
    vehicles.forEach(v => {
      if (Math.abs(v.x - state.x) > radius || Math.abs(v.z - state.z) > radius) return;
      minimapContext.fillStyle = vehicleCatalog[v.kind]?.category === "moto" ? "#66e2ff" : "#ffd66b";
      minimapContext.fillRect(MAP_SIZE / 2 + (v.x - state.x) * cell - 2.5,
        MAP_SIZE / 2 + (v.z - state.z) * cell - 2.5, 5, 5);
    });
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

  // Multiplayer & Connectivity Fixes
  function send(packet) {
    if (channel && channel.readyState === "open") {
      try { channel.send(JSON.stringify(packet)); } catch (error) {}
    }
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
    vehicles.forEach(v => send({ type: "vehicle", vehicle: serializeVehicle(v), target: targetPlayerId }));
    sendMobSnapshot(targetPlayerId);
    sendBaseDefenseSnapshot(targetPlayerId);
  }

  function sendPlayerState() {
    send({
      type: "state",
      playerId: localPlayerId,
      x: state.x, y: state.y, z: state.z, yaw,
      health: state.health,
      held: selectedWeapon !== "hand",
      world: worldDimensions
    });
  }

  function connected(dataChannel) {
    channel = dataChannel;
    const onOpenHandler = () => {
      if (channel !== dataChannel) return;
      const previousLocalPlayerId = localPlayerId;
      localPlayerId = dataChannel.playerId || (dataChannel.role === "host" ? "p2p-host" : "p2p-guest");
      if (previousLocalPlayerId !== localPlayerId) {
        mobs.forEach(mob => {
          if (mob.ownerId !== previousLocalPlayerId) return;
          mob.ownerId = localPlayerId;
          mob.id = `${localPlayerId}:${mob.id.slice(mob.id.lastIndexOf(":") + 1)}`;
        });
        baseDefenses.forEach(defense => {
          if (defense.ownerId === previousLocalPlayerId) {
            defense.ownerId = localPlayerId;
            defense.id = `${localPlayerId}:defense:${nextDefenseId++}`;
          }
        });
      }
      lastRoomCount = dataChannel.peerCount || 1;
      connectionLabel.textContent = lanMode ? `● LAN ${lastRoomCount}/32`
        : dataChannel.isRelay ? `● Online ${lastRoomCount}/32` : "● P2P conectado";
      connectionLabel.style.color = "#bce77b";
      toast(lanMode ? "Conexión LAN establecida"
        : dataChannel.isRelay ? "Conexión online establecida" : "Conexión directa P2P establecida");
      if (!dataChannel.isRelay && dataChannel.role === "host") sendWorldSnapshot();
      sendMobSnapshot();
      sendBaseDefenseSnapshot();
      sendPlayerState();
      if (playerSkinData) send({ type: "skin", data: playerSkinData });
      clearInterval(pingInterval);
      pingInterval = setInterval(() => {
        if (channel && channel.readyState === "open") send({ type: "ping" });
      }, 25_000);
    };
    channel.onopen = onOpenHandler;
    channel.onclose = () => {
      clearInterval(pingInterval);
      pingInterval = null;
      connectionLabel.textContent = "● Solo";
      connectionLabel.style.color = "";
      clearRemotePlayers();
      removeRemoteMobs();
      removeRemoteDefenses();
      if (channel === dataChannel) channel = null;
      if (peer && (peer === dataChannel || peer.connectionState === "closed" || peer.connectionState === "failed")) {
        peer = null;
      }
    };
    channel.onmessage = event => {
      if (typeof event.data !== "string" || event.data.length > 150_000) return;
      let packet;
      try { packet = JSON.parse(event.data); } catch { return; }
      if (!packet || typeof packet !== "object" || packet.type === "ping") return;

      if (packet.type === "player-joined" && typeof packet.playerId === "string") {
        if (dataChannel.role === "host") sendWorldSnapshot(packet.playerId);
        else {
          sendMobSnapshot(packet.playerId);
          sendBaseDefenseSnapshot(packet.playerId);
        }
        sendPlayerState();
        if (playerSkinData) send({ type: "skin", data: playerSkinData });
        return;
      }
      if (packet.type === "player-left" && typeof packet.playerId === "string") {
        removeRemotePlayer(packet.playerId);
        removeRemoteMobs(packet.playerId);
        removeRemoteDefenses(packet.playerId);
        return;
      }
      if (packet.type === "room-count" && Number.isInteger(packet.count)) {
        lastRoomCount = packet.count;
        connectionLabel.textContent = lanMode ? `● LAN ${lastRoomCount}/32` : `● Online ${lastRoomCount}/32`;
        return;
      }
      if (packet.type === "mobs") {
        applyMobSnapshot(packet);
      } else if (packet.type === "base-defense" && packet.defense) {
        const ownerId = packet.defense.ownerId || packet.playerId;
        if (ownerId !== localPlayerId && Math.hypot(packet.defense.x - state.x, packet.defense.z - state.z) <= 160) {
          addBaseDefense({ ...packet.defense, ownerId });
        }
      } else if (packet.type === "base-defenses") {
        applyBaseDefenseSnapshot(packet);
      } else if (packet.type === "mob-hit" && typeof packet.mobId === "string" && Number.isFinite(packet.damage)) {
        const mob = mobs.find(candidate => candidate.id === packet.mobId && candidate.ownerId === localPlayerId);
        if (mob) damageMob(mob, packet.damage, true);
      } else if (packet.type === "state" && Number.isFinite(packet.x) && Number.isFinite(packet.y) &&
          Number.isFinite(packet.z) && Number.isFinite(packet.yaw)) {
        if (Array.isArray(packet.world) && packet.world.some((size, index) => size !== worldDimensions[index])) {
          toast("El otro jugador usa otro tamaño de mundo; entrad con la misma dimensión.");
          return;
        }
        const playerId = packet.playerId || "peer";
        const avatar = getRemotePlayer(playerId);
        const target = new THREE.Vector3(packet.x, packet.y - 1.65, packet.z);
        if (!avatar.visible) avatar.position.copy(target);
        avatar.userData.targetPosition = target;
        avatar.userData.targetYaw = packet.yaw;
        if (avatar.userData.heldMarker) avatar.userData.heldMarker.visible = Boolean(packet.held);
        avatar.userData.alive = packet.health !== 0;
        avatar.visible = avatar.userData.alive && !Array.from(vehicles.values()).some(vehicle => vehicle.driverId === playerId);
      } else if (packet.type === "vehicle" && packet.vehicle) {
        applyRemoteVehicle(packet.vehicle);
      } else if (packet.type === "vehicle-hit" && Number.isInteger(packet.damage) &&
          (packet.target === localPlayerId || (!packet.playerId && !lanMode && packet.target === "peer"))) {
        if (window.voxelVehicleHit) window.voxelVehicleHit(packet.damage);
      } else if (packet.type === "melee" && Number.isFinite(packet.x) && Number.isFinite(packet.y) &&
          Number.isFinite(packet.z) && (packet.target === localPlayerId || (!packet.playerId && !lanMode && packet.target === "peer"))) {
        const scale = Number.isFinite(packet.damageScale) ? packet.damageScale : 1.0;
        if (window.voxelMeleeHitScaled) window.voxelMeleeHitScaled(packet.x, packet.y, packet.z, packet.sword === true, scale);
        else window.voxelMeleeHit(packet.x, packet.y, packet.z, packet.sword === true);
      } else if (packet.type === "grenade" && Number.isFinite(packet.x) && Number.isFinite(packet.y) &&
          Number.isFinite(packet.z) && (packet.target === localPlayerId || (!packet.playerId && !lanMode && packet.target === "peer"))) {
        window.voxelGrenadeHit(packet.x, packet.y, packet.z);
      } else if (packet.type === "shot" && Number.isInteger(packet.weapon) && packet.weapon >= 1 && packet.weapon <= 5 &&
          (packet.target === localPlayerId || (!packet.playerId && !lanMode && packet.target === "peer"))) {
        const scale = Number.isFinite(packet.damageScale) ? packet.damageScale : 1.0;
        if (window.voxelWeaponHitScaled) window.voxelWeaponHitScaled(packet.weapon, scale);
        else window.voxelWeaponHit(packet.weapon);
      } else if (packet.type === "edit" && Number.isInteger(packet.x) && Number.isInteger(packet.y) &&
          Number.isInteger(packet.z) && typeof packet.place === "boolean" && Number.isInteger(packet.blockType) &&
          packet.blockType >= 1 && packet.blockType <= 25) {
        window.voxelApplyEdit(packet.x, packet.y, packet.z, packet.place, packet.blockType);
        window.voxelRecordRemoteEdit(packet.x, packet.y, packet.z, packet.place, packet.blockType);
        renderWorld();
        updateWeaponHud();
      } else if (packet.type === "edits" && Array.isArray(packet.edits)) {
        packet.edits.forEach(edit => {
          if (edit && Number.isInteger(edit.x) && Number.isInteger(edit.y) &&
              Number.isInteger(edit.z) && typeof edit.place === "boolean" &&
              Number.isInteger(edit.type) && edit.type >= 1 && edit.type <= 25) {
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
          Number.isFinite(packet.drop.x) && Number.isFinite(packet.drop.y) && Number.isFinite(packet.drop.z) &&
          Number.isInteger(packet.drop.type) && packet.drop.type >= 1 && packet.drop.type <= 91 &&
          Number.isInteger(packet.drop.amount) && packet.drop.amount > 0 && packet.drop.amount <= 999) {
        const drop = packet.drop;
        window.voxelApplyDrop(drop.id, drop.x, drop.y, drop.z, drop.type, drop.amount);
        renderDrops();
      } else if (packet.type === "drops" && Array.isArray(packet.drops)) {
        packet.drops.filter(d => d && Number.isInteger(d.id) && Number.isFinite(d.x) &&
          Number.isFinite(d.y) && Number.isFinite(d.z) && Number.isInteger(d.type) &&
          d.type >= 1 && d.type <= 91 && Number.isInteger(d.amount) && d.amount > 0 && d.amount <= 999)
          .forEach(d => window.voxelApplyDrop(d.id, d.x, d.y, d.z, d.type, d.amount));
        renderDrops();
      } else if (packet.type === "drop-collected" && Number.isInteger(packet.id)) {
        window.voxelApplyDropCollection(packet.id);
        renderDrops();
      } else if (packet.type === "skin" && typeof packet.data === "string" &&
          packet.data.startsWith("data:image/png;base64,") && packet.data.length <= 100_000) {
        const avatar = getRemotePlayer(packet.playerId || "peer");
        loadSkinImage(packet.data).then(image => {
          if (image.width !== 64 || (image.height !== 64 && image.height !== 32)) throw new Error("Tamaño inválido");
          applyAvatarSkin(image, avatar);
        }).catch(() => {});
      } else if (packet.type === "skin" && packet.data === null) {
        applyAvatarSkin(null, getRemotePlayer(packet.playerId || "peer"));
      }
    };
    if (dataChannel.readyState === "open") {
      onOpenHandler();
    }
  }

  function getSignalingBase() {
    const value = signalingUrlInput.value.trim().replace(/\/+$/, "");
    if (!value) throw new Error("Configura primero la URL del Worker");
    const url = new URL(value);
    const isLocalHost = ["localhost", "127.0.0.1"].includes(url.hostname) ||
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(url.hostname);
    if (url.protocol !== "https:" && !(url.protocol === "http:" && isLocalHost)) {
      throw new Error("La URL del Worker debe usar HTTPS");
    }
    if (url.pathname !== "/" || url.search || url.hash) {
      throw new Error("Introduce la URL base del Worker, sin rutas ni parámetros");
    }
    return url.origin;
  }

  function getRenderRelayUrl() {
    const value = signalingUrlInput.value.trim();
    if (!value) throw new Error("Introduce la URL del servicio Render");
    const url = new URL(value);
    const localHost = ["localhost", "127.0.0.1"].includes(url.hostname);
    const secure = url.protocol === "https:" || url.protocol === "wss:";
    const local = localHost && (url.protocol === "http:" || url.protocol === "ws:");
    if (!secure && !local) throw new Error("El relay público debe usar HTTPS/WSS");
    if (url.search || url.hash || (url.pathname !== "/" && url.pathname !== "/relay")) {
      throw new Error("Introduce solo el dominio del servicio Render, sin parámetros ni rutas adicionales");
    }
    url.protocol = url.protocol === "https:" ? "wss:" : url.protocol === "http:" ? "ws:" : url.protocol;
    url.pathname = "/relay";
    return url;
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
      let hasCandidate = false;
      let settleTimer = null;
      const cleanup = () => {
        clearTimeout(hardTimeout);
        clearTimeout(settleTimer);
        connection.removeEventListener("icegatheringstatechange", onStateChange);
        connection.removeEventListener("icecandidate", onCandidate);
      };
      const hardTimeout = setTimeout(() => {
        cleanup();
        if (hasCandidate || connection.localDescription) resolve();
        else reject(new Error("La recopilación de conexión P2P tardó demasiado"));
      }, 10_000);
      function onCandidate(e) {
        if (e.candidate) {
          hasCandidate = true;
          clearTimeout(settleTimer);
          settleTimer = setTimeout(() => { cleanup(); resolve(); }, 1800);
        }
      }
      function onStateChange() {
        if (connection.iceGatheringState !== "complete") return;
        cleanup();
        resolve();
      }
      connection.addEventListener("icegatheringstatechange", onStateChange);
      connection.addEventListener("icecandidate", onCandidate);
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
    };
    poll().catch(error => {
      console.error("Falló la señalización.", error);
      toast(error.message);
    });
  }

  function createPeer(role) {
    const connection = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun.cloudflare.com:3478" }
      ]
    });
    peer = connection;
    connection.ondatachannel = event => {
      event.channel.role = role;
      connected(event.channel);
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "failed" || connection.connectionState === "closed") {
        if (peer === connection) peer = null;
        if (connection.connectionState === "failed") toast("Conexión P2P caída. Usa Online con relay o crea otra invitación.");
      }
    };
    return connection;
  }

  function createRelayPeer(socketUrl, role) {
    const socket = new WebSocket(socketUrl);
    let peerReady = false;
    let roomSettled = false;
    let resolveRoom;
    let rejectRoomPromise;
    const roomReady = new Promise((resolve, reject) => {
      resolveRoom = resolve;
      rejectRoomPromise = reject;
    });
    const dataChannel = {
      onopen: null, onclose: null, onmessage: null, roomReady,
      role, isRelay: true, playerId: null, peerCount: 0,
      send(data) { if (this.readyState === "open") socket.send(data); },
      close() { socket.close(); },
      get readyState() {
        if (socket.readyState === WebSocket.CLOSING || socket.readyState === WebSocket.CLOSED) return "closed";
        return peerReady ? "open" : "connecting";
      },
      get connectionState() {
        if (socket.readyState === WebSocket.CLOSING || socket.readyState === WebSocket.CLOSED) return "closed";
        return peerReady ? "connected" : "connecting";
      }
    };
    peer = dataChannel;

    const settleReject = error => {
      if (roomSettled) return;
      roomSettled = true;
      rejectRoomPromise(error);
    };
    const connectTimeout = setTimeout(() => {
      if (socket.readyState !== WebSocket.CONNECTING) return;
      settleReject(new Error("Tiempo agotado al conectar con el servidor de partida"));
      socket.close();
    }, 10_000);

    socket.addEventListener("open", () => clearTimeout(connectTimeout));
    socket.addEventListener("message", event => {
      let packet;
      try { packet = JSON.parse(event.data); } catch {
        dataChannel.onmessage?.({ data: event.data });
        return;
      }
      if (packet && packet._relay === "pong") return;
      if (packet && packet._relay === "room") {
        dataChannel.playerId = packet.id;
        dataChannel.peerCount = packet.count || 1;
        peerReady = true;
        dataChannel.onopen?.();
        if (!roomSettled) { roomSettled = true; resolveRoom(packet.code); }
      } else if (packet && packet._relay === "open") {
        dataChannel.playerId = packet.id;
        dataChannel.peerCount = packet.count || 1;
        peerReady = true;
        dataChannel.onopen?.();
        if (!roomSettled) { roomSettled = true; resolveRoom(packet.id); }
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
        dataChannel.onmessage?.({ data: JSON.stringify({ ...packet.packet, playerId: packet.playerId }) });
      } else if (packet && packet._relay === "error") {
        settleReject(new Error(packet.message || "El servidor rechazó la conexión"));
        socket.close();
      } else {
        dataChannel.onmessage?.({ data: event.data });
      }
    });
    socket.addEventListener("close", () => {
      clearTimeout(connectTimeout);
      peerReady = false;
      settleReject(new Error("Se cerró la conexión con la sala (código inválido o anfitrión desconectado)"));
      if (peer === dataChannel) peer = null;
      dataChannel.onclose?.();
    });
    socket.addEventListener("error", () => {
      settleReject(new Error("No se pudo conectar con el servidor de partida"));
      socket.close();
    });
    return dataChannel;
  }

  function createLanPeer(role, code) {
    const url = new URL("/relay", location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    url.searchParams.set("role", role);
    if (code) url.searchParams.set("code", code);
    return createRelayPeer(url.toString(), role);
  }

  function createCloudflarePeer(role, code) {
    const base = getSignalingBase();
    const url = new URL(`/game-rooms/${code}/relay`, base);
    url.protocol = url.protocol === "http:" ? "ws:" : "wss:";
    url.searchParams.set("role", role);
    return createRelayPeer(url.toString(), role);
  }

  function createRenderRelayPeer(role, code) {
    const url = getRenderRelayUrl();
    url.searchParams.set("role", role);
    if (code) url.searchParams.set("code", code);
    return createRelayPeer(url.toString(), role);
  }

  async function createOffer() {
    let connection = null;
    try {
      if (peer && peer.connectionState !== "closed" && peer.connectionState !== "failed") {
        toast("Ya hay una conexión en curso o activa. Desconéctala primero.");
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
        toast("Sala online lista (hasta 32 jugadores)");
        return;
      }
      if (networkModeSelect.value === "render-relay") {
        getRenderRelayUrl();
        connection = createRenderRelayPeer("host");
        activeInviteCode = null;
        inviteCodeInput.value = "";
        connected(connection);
        const roomCode = await connection.roomReady;
        if (peer !== connection) return;
        activeInviteCode = roomCode;
        inviteCodeInput.value = roomCode;
        toast("Sala WSS de prueba lista: comparte el código");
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
      toast("Código P2P listo: compártelo");
      pollForAnswer(result.code, connection);
    } catch (error) {
      activeInviteCode = null;
      if (connection) { try { connection.close(); } catch {} }
      if (peer === connection) peer = null;
      channel = null;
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
      if (peer && peer.connectionState !== "closed" && peer.connectionState !== "failed") {
        throw new Error("Desconecta la partida actual antes de unirte a otra");
      }
      if (lanMode) {
        connection = createLanPeer("join", code);
        activeInviteCode = code;
        inviteCodeInput.value = code;
        connected(connection);
        toast("Conectando a la sala LAN…");
        await connection.roomReady;
        return;
      }
      if (networkModeSelect.value === "relay") {
        getSignalingBase();
        connection = createCloudflarePeer("join", code);
        activeInviteCode = code;
        inviteCodeInput.value = code;
        connected(connection);
        toast("Conectando a la sala online…");
        await connection.roomReady;
        return;
      }
      if (networkModeSelect.value === "render-relay") {
        getRenderRelayUrl();
        connection = createRenderRelayPeer("join", code);
        activeInviteCode = code;
        inviteCodeInput.value = code;
        connected(connection);
        toast("Conectando al relay WSS de prueba…");
        await connection.roomReady;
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
      toast("Respuesta enviada. Conectando P2P…");
    } catch (error) {
      activeInviteCode = null;
      if (connection) { try { connection.close(); } catch {} }
      if (peer === connection) peer = null;
      channel = null;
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
      toast("Código copiado");
    } catch (error) {
      toast(`No se pudo copiar: ${error.message}`);
    }
  }

  async function setPlayerSkin(data, persist) {
    if (typeof data !== "string" || !data.startsWith("data:image/png;base64,") || data.length > 100_000) {
      throw new Error("La skin PNG no es válida");
    }
    const image = await loadSkinImage(data);
    if (image.width !== 64 || (image.height !== 64 && image.height !== 32)) {
      throw new Error("La imagen debe medir 64×64 o 64×32");
    }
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
        reader.onerror = () => reject(new Error("No se pudo leer el PNG"));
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
      toast("Skin guardada");
    } catch (error) {
      toast(`No se pudo importar: ${error.message}`);
    } finally {
      skinFileInput.value = "";
    }
  }

  async function loadSavedSkin() {
    try {
      const saved = localStorage.getItem("voxel-player-skin");
      if (saved) await setPlayerSkin(saved, false);
    } catch (error) {}
  }

  function resetPlayerSkin() {
    try {
      localStorage.removeItem("voxel-player-skin");
      playerSkinData = null;
      skinPreview.removeAttribute("src");
      skinPreview.hidden = true;
      send({ type: "skin", data: null });
      toast("Skin predeterminada restaurada");
    } catch (error) {}
  }

  function saveSignalingUrl() {
    try {
      const base = networkModeSelect.value === "render-relay"
        ? getRenderRelayUrl().origin.replace(/^wss:/, "https:").replace(/^ws:/, "http:")
        : getSignalingBase();
      localStorage.setItem("voxel-signaling-url", base);
      signalingUrlInput.value = base;
      toast(networkModeSelect.value === "render-relay" ? "URL del relay Render guardada" : "URL del Worker guardada");
    } catch (error) {
      toast(`URL no válida: ${error.message}`);
    }
  }

  // Modal Open/Close Handlers
  function closeAllModals() {
    inventoryPanel.classList.add("hidden");
    controlsPanel.classList.add("hidden");
    multiplayerPanel.classList.add("hidden");
    attachmentsPanel.classList.add("hidden");
    trunkPanel.classList.add("hidden");
    if (forgePanel) forgePanel.classList.add("hidden");
    if (chestPanel) chestPanel.classList.add("hidden");
    if (skillsPanel) skillsPanel.classList.add("hidden");
    if (basePanel) basePanel.classList.add("hidden");
  }

  function openMultiplayer() {
    multiplayerReturnToWelcome = !welcome.classList.contains("hidden");
    closeAllModals();
    welcome.classList.add("hidden");
    document.exitPointerLock();
    keys.clear();
    firing = false;
    multiplayerPanel.classList.remove("hidden");
  }

  function openBasePanel() {
    if (!hasEnteredGame) return;
    closeAllModals();
    welcome.classList.add("hidden");
    document.exitPointerLock();
    keys.clear();
    firing = false;
    basePanel.classList.remove("hidden");
  }

  function startDefensePlacement(kind) {
    const type = kind === "trap" ? 1 : 2;
    if (!window.voxelCanBuildDefense(type)) {
      toast("No tienes materiales suficientes; consulta los costes en el panel de base");
      return;
    }
    pendingDefenseType = type;
    basePlacementStatus.textContent = `Colocación activa: haz clic izquierdo sobre el terreno para ${kind === "trap" ? "poner la trampa" : "montar la torreta"}. Esc cancela.`;
    basePanel.classList.add("hidden");
    toast(kind === "trap" ? "Apunta al suelo y pulsa clic izquierdo para poner la trampa" : "Apunta al suelo y pulsa clic izquierdo para montar la torreta");
    lockPointer();
  }

  function closeMultiplayer() {
    multiplayerPanel.classList.add("hidden");
    if (multiplayerReturnToWelcome) welcome.classList.remove("hidden");
    else if (hasEnteredGame) lockPointer();
  }

  function disconnectPeer() {
    clearInterval(pingInterval);
    pingInterval = null;
    activeInviteCode = null;
    if (peer) { try { peer.close(); } catch {} }
    peer = null;
    channel = null;
    clearRemotePlayers();
    localPlayerId = "self";
    connectionLabel.textContent = "● Solo";
    connectionLabel.style.color = "";
    toast("Partida desconectada");
  }

  function openInventory() {
    if (!hasEnteredGame) return;
    closeAllModals();
    welcome.classList.add("hidden");
    document.exitPointerLock();
    keys.clear();
    firing = false;
    renderInventory();
    inventoryPanel.classList.remove("hidden");
  }

  function closeInventory() {
    inventoryPanel.classList.add("hidden");
    if (hasEnteredGame) lockPointer();
  }

  function showControls() {
    controlsReturnToWelcome = !welcome.classList.contains("hidden");
    controlsReturnToGame = hasEnteredGame && !controlsReturnToWelcome;
    closeAllModals();
    welcome.classList.add("hidden");
    document.exitPointerLock();
    keys.clear();
    firing = false;
    controlsPanel.classList.remove("hidden");
    renderBindings();
  }

  function closeControls() {
    controlsPanel.classList.add("hidden");
    if (controlsReturnToWelcome) welcome.classList.remove("hidden");
    else if (controlsReturnToGame) lockPointer();
  }

  // Z Gunsmith UI (COD / Unturned / DayZ)
  function renderAttachmentsPanel() {
    const tabs = document.querySelector("#gunsmith-weapon-tabs");
    const slotsEl = document.querySelector("#gunsmith-slots");
    const statsEl = document.querySelector("#gunsmith-stats");
    const availEl = document.querySelector("#gunsmith-available");
    const wNameEl = document.querySelector("#gunsmith-weapon-name");
    const wMetaEl = document.querySelector("#gunsmith-weapon-meta");
    const equipBtn = document.querySelector("#gunsmith-equip-weapon");

    if (weaponSettings[selectedWeapon]) gunsmithSelectedWeapon = selectedWeapon;
    const ownedWeapons = ammoWeaponNames.filter(w => window.voxelHasCrafted(weaponSettings[w].recipe));
    if (ownedWeapons.length && !ownedWeapons.includes(gunsmithSelectedWeapon)) {
      gunsmithSelectedWeapon = ownedWeapons[0];
    }

    tabs.replaceChildren();
    ammoWeaponNames.forEach(w => {
      const owned = window.voxelHasCrafted(weaponSettings[w].recipe);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `gunsmith-tab${w === gunsmithSelectedWeapon ? " active" : ""}`;
      btn.textContent = `${weaponSettings[w].label}${owned ? "" : " (bloqueada)"}`;
      btn.addEventListener("click", () => {
        gunsmithSelectedWeapon = w;
        renderAttachmentsPanel();
      });
      tabs.appendChild(btn);
    });

    const wSpec = weaponSettings[gunsmithSelectedWeapon];
    const owned = window.voxelHasCrafted(wSpec.recipe);
    wNameEl.textContent = wSpec.label;
    wMetaEl.textContent = owned
      ? `Estado ${weaponCondition[gunsmithSelectedWeapon] ?? 100}% · Cargador ${magazines[gunsmithSelectedWeapon]}`
      : "Fabrica o encuentra esta arma para equiparla.";
    equipBtn.disabled = !owned;
    equipBtn.textContent = selectedWeapon === gunsmithSelectedWeapon ? "Equipada" : "Equipar arma";
    equipBtn.onclick = () => {
      if (!owned) return;
      selectBoundWeapon(gunsmithSelectedWeapon);
      renderAttachmentsPanel();
    };

    const loadout = weaponLoadouts[gunsmithSelectedWeapon];
    slotsEl.replaceChildren();
    Object.keys(slotLabels).forEach(slotKey => {
      const row = document.createElement("div");
      row.className = "gunsmith-slot-row";
      const left = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = slotLabels[slotKey];
      const val = document.createElement("span");
      const att = loadout[slotKey] ? getAttachmentById(loadout[slotKey]) : null;
      val.textContent = att ? `${att.icon} ${att.name}` : "Ranura vacía";
      left.append(title, val);
      row.appendChild(left);
      if (att) {
        const rm = document.createElement("button");
        rm.type = "button";
        rm.textContent = "Quitar";
        rm.addEventListener("click", () => {
          if (!creativeMode && !window.voxelAddAttachment(att.index, 1)) {
            toast("Inventario lleno (32 espacios) para guardar el accesorio");
            return;
          }
          loadout[slotKey] = null;
          applyWeaponAccessories();
          updateWeaponHud();
          updateViewModel();
          renderAttachmentsPanel();
          toast(`${att.name} quitado`);
        });
        row.appendChild(rm);
      }
      slotsEl.appendChild(row);
    });

    const stats = getWeaponEffectiveStats(gunsmithSelectedWeapon);
    statsEl.replaceChildren();
    [
      ["Daño", stats.damage, 100],
      ["Alcance", stats.range, 110],
      ["Control", stats.control, 100],
      ["Manejo", stats.mobility, 100],
      ["Cargador", stats.magCapacity, 65]
    ].forEach(([label, val, maxVal]) => {
      const row = document.createElement("div");
      row.className = "stat-bar-row";
      const l = document.createElement("span");
      l.textContent = label;
      const track = document.createElement("div");
      track.className = "stat-track";
      const fill = document.createElement("div");
      fill.className = "stat-fill";
      fill.style.width = `${Math.min(100, Math.round((val / maxVal) * 100))}%`;
      track.appendChild(fill);
      const num = document.createElement("strong");
      num.textContent = String(val);
      row.append(l, track, num);
      statsEl.appendChild(row);
    });

    const attachCounts = JSON.parse(window.voxelAttachments());
    availEl.replaceChildren();
    const compatible = attachmentCatalog.filter(att =>
      att.compat.includes(gunsmithSelectedWeapon) && (creativeMode || attachCounts[att.index] > 0)
    );
    if (!compatible.length) {
      const empty = document.createElement("p");
      empty.className = "inventory-empty";
      empty.textContent = "No tienes accesorios compatibles en tu inventario. Fabrícalos en una mesa o encuéntralos en cajas.";
      availEl.appendChild(empty);
    } else {
      compatible.forEach(att => {
        const card = document.createElement("div");
        card.className = "attach-card";
        const info = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = `${att.icon} ${att.name} (${creativeMode ? "∞" : `×${attachCounts[att.index]}`})`;
        const desc = document.createElement("small");
        desc.textContent = `${slotLabels[att.slot]} · ${att.summary}`;
        info.append(title, desc);
        const btn = document.createElement("button");
        btn.type = "button";
        const already = loadout[att.slot] === att.id;
        btn.textContent = already ? "Instalado" : loadout[att.slot] ? "Reemplazar" : "Añadir";
        btn.disabled = already || !owned;
        btn.addEventListener("click", () => {
          if (!owned) return;
          if (!creativeMode && !window.voxelAddAttachment(att.index, -1)) {
            toast("No te quedan unidades de este accesorio");
            return;
          }
          const prev = loadout[att.slot] ? getAttachmentById(loadout[att.slot]) : null;
          if (prev && !creativeMode) window.voxelAddAttachment(prev.index, 1);
          loadout[att.slot] = att.id;
          applyWeaponAccessories();
          updateWeaponHud();
          updateViewModel();
          renderAttachmentsPanel();
          toast(`${att.name} equipado en ${wSpec.label}`);
        });
        card.append(info, btn);
        availEl.appendChild(card);
      });
    }
  }

  function openAttachments() {
    if (!hasEnteredGame) return;
    closeAllModals();
    welcome.classList.add("hidden");
    document.exitPointerLock();
    keys.clear();
    firing = false;
    setAiming(false);
    renderAttachmentsPanel();
    attachmentsPanel.classList.remove("hidden");
  }

  function closeAttachments() {
    attachmentsPanel.classList.add("hidden");
    if (hasEnteredGame) lockPointer();
  }

  // Vehicle Trunk UI (B key)
  function trunkUsedSpaces(v) {
    return v.trunkItems.reduce((sum, item) => sum + (item.slots || 1), 0);
  }

  function renderTrunkPanel() {
    const v = vehicles.get(openTrunkVehicleId);
    if (!v) { closeTrunk(); return; }
    const spec = vehicleCatalog[v.kind];
    document.querySelector("#trunk-title").textContent = `${spec.name} · Maletero (${v.trunkCapacity} esp.)`;
    const fuelPct = Math.round(v.fuel);
    const batPct = Math.round(v.battery);
    document.querySelector("#trunk-fuel-text").textContent = `${fuelPct}%`;
    document.querySelector("#trunk-fuel-fill").style.width = `${fuelPct}%`;
    document.querySelector("#trunk-battery-text").textContent = `${batPct}%`;
    document.querySelector("#trunk-battery-fill").style.width = `${batPct}%`;

    const counts = JSON.parse(window.voxelInventory());
    const refuelBtn = document.querySelector("#trunk-refuel-btn");
    refuelBtn.disabled = v.fuel >= 100 || (!creativeMode && (counts[27] || 0) <= 0);
    refuelBtn.textContent = creativeMode ? "Llenar gasolina (Creativo)" : `Rellenar +50% (Bidones: ${counts[27] || 0})`;

    const batBtn = document.querySelector("#trunk-battery-btn");
    batBtn.disabled = v.battery >= 100 || (!creativeMode && (counts[28] || 0) <= 0);
    batBtn.textContent = creativeMode ? "Cargar batería (Creativo)" : `Poner batería +100% (Baterías: ${counts[28] || 0})`;

    const used = trunkUsedSpaces(v);
    document.querySelector("#trunk-capacity-badge").textContent = `${used} / ${v.trunkCapacity} espacios`;

    const trunkList = document.querySelector("#trunk-items-list");
    trunkList.replaceChildren();
    if (!v.trunkItems.length) {
      const empty = document.createElement("p");
      empty.className = "inventory-empty";
      empty.textContent = "Maletero vacío";
      trunkList.appendChild(empty);
    } else {
      v.trunkItems.forEach((item, idx) => {
        const row = document.createElement("div");
        row.className = "trunk-row";
        const info = document.createElement("div");
        const titleEl = document.createElement("strong");
        titleEl.textContent = `${item.icon} ${item.name}`;
        const metaEl = document.createElement("small");
        metaEl.textContent = `${item.amountLabel} · ${item.slots} esp.`;
        info.append(titleEl, metaEl);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Sacar";
        btn.addEventListener("click", () => {
          if (item.cannedCondition != null) {
            if (!window.voxelAddCannedFood(item.cannedCondition)) {
              toast("Tu inventario no tiene espacio");
              return;
            }
          } else if (!window.voxelTransferItemDelta(item.transferCode, item.transferAmount)) {
            toast("Tu inventario no tiene espacio suficiente");
            return;
          }
          v.trunkItems.splice(idx, 1);
          playSound("pickup");
          renderTrunkPanel();
          updateWeaponHud();
        });
        row.append(info, btn);
        trunkList.appendChild(row);
      });
    }

    const playerList = document.querySelector("#trunk-player-list");
    playerList.replaceChildren();
    const entries = buildInventoryEntries().filter(e => e.transferCode || e.cannedCondition != null);
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "inventory-empty";
      empty.textContent = "No tienes objetos para guardar";
      playerList.appendChild(empty);
    } else {
      entries.forEach(entry => {
        const row = document.createElement("div");
        row.className = "trunk-row";
        const info = document.createElement("div");
        const slots = entry.cannedCondition != null ? 1 : (entry.slots || 1);
        const label = entry.cannedCondition != null ? `${entry.cannedCondition}% estado` : String(entry.count);
        const titleEl = document.createElement("strong");
        titleEl.textContent = `${entry.icon} ${entry.name}`;
        const metaEl = document.createElement("small");
        metaEl.textContent = `${label} · ${slots} esp.`;
        info.append(titleEl, metaEl);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Guardar";
        btn.disabled = used + slots > v.trunkCapacity;
        btn.addEventListener("click", () => {
          if (used + slots > v.trunkCapacity) {
            toast("El maletero está lleno");
            return;
          }
          if (entry.cannedCondition != null) {
            const cond = window.voxelRemoveCannedFood(entry.cannedIndex);
            if (!cond) return;
            v.trunkItems.push({
              name: "Comida enlatada", icon: "🥫", slots: 1,
              cannedCondition: cond, amountLabel: `${cond}% estado`
            });
          } else {
            const amt = typeof entry.count === "number" ? entry.count : (entry.dropAmount || 1);
            if (!window.voxelTransferItemDelta(entry.transferCode, -amt)) return;
            if (entry.key.startsWith("weapon-") && selectedWeapon === entry.key.slice(7)) unequipToHand();
            if (entry.key.startsWith("tool-") && selectedPickaxeRecipe === Number(entry.key.slice(5))) unequipToHand();
            if (entry.key.startsWith("block-") && selectedBlockType === Number(entry.key.slice(6))) unequipToHand();
            v.trunkItems.push({
              name: entry.name, icon: entry.icon, slots,
              transferCode: entry.transferCode, transferAmount: amt,
              amountLabel: typeof entry.count === "number" ? `×${amt}` : String(entry.count)
            });
          }
          playSound("pickup");
          renderTrunkPanel();
          updateWeaponHud();
        });
        row.append(info, btn);
        playerList.appendChild(row);
      });
    }
  }

  function openTrunk() {
    if (!hasEnteredGame) return;
    const targetId = activeVehicleId || nearbyVehicleId;
    if (!targetId || !vehicles.has(targetId)) {
      toast("Acércate a un vehículo o súbete a uno para abrir su maletero (B)");
      return;
    }
    openTrunkVehicleId = targetId;
    closeAllModals();
    welcome.classList.add("hidden");
    document.exitPointerLock();
    keys.clear();
    firing = false;
    renderTrunkPanel();
    trunkPanel.classList.remove("hidden");
  }

  function closeTrunk() {
    trunkPanel.classList.add("hidden");
    openTrunkVehicleId = null;
    if (hasEnteredGame) lockPointer();
  }

  function lockPointer() {
    if (isTouchDevice) return;
    try {
      const request = world.requestPointerLock();
      if (request && request.catch) request.catch(() => {});
    } catch (error) {}
  }

  function findAction(code) {
    return Object.keys(bindings).find(action => bindings[action] === code);
  }

  function selectBoundWeapon(action) {
    if (action === "hand") { unequipToHand(); return; }
    if (!weaponSettings[action]) return;
    const recipe = weaponSettings[action].recipe;
    if (!window.voxelHasCrafted(recipe)) {
      toast(`Primero fabrica la ${weaponSettings[action].label.toLowerCase()} en una mesa`);
      return;
    }
    chooseWeapon(action);
  }

  function meleeAttack() {
    const now = performance.now();
    if (now - lastMeleeAt < 360) return;
    lastMeleeAt = now;
    handSwing = 1.0;
    const isKnife = selectedWeapon === "tool" && selectedPickaxeRecipe === 47;
    const isSword = selectedWeapon === "tool" && [2, 19, 20].includes(selectedPickaxeRecipe);
    const mobTarget = mobs.find(m => Math.hypot(m.x - state.x, m.z - state.z) <= 3.2);
    if (mobTarget) {
      const swordDamage = selectedPickaxeRecipe === 2 ? 48 : selectedPickaxeRecipe === 20 ? 32 : 20;
      damageMob(mobTarget, isSword ? swordDamage : isKnife ? 36 : 10);
      if (isKnife && window.voxelWearEquipment(47) <= 0) {
        clearEquippedFromQuickbar();
        toast("¡Cuchillo roto! Repáralo en una Forja");
      }
      return;
    }
    const target = Array.from(remotePlayers.entries()).find(([, avatar]) => {
      if (!avatar.visible) return false;
      const dx = avatar.position.x - state.x;
      const dy = avatar.position.y + 1.65 - state.y;
      const dz = avatar.position.z - state.z;
      return dx * dx + dy * dy + dz * dz <= 16;
    });
    if (!target) {
      toast(remotePlayers.size ? "Estás demasiado lejos" : "Golpe al aire");
      return;
    }
    const swordRecipe = [selectedPickaxeRecipe, 2, 20, 19].find(recipe =>
      [2, 19, 20].includes(recipe) && window.voxelHasCrafted(recipe));
    if (swordRecipe) {
      const durability = window.voxelWearEquipment(swordRecipe);
      if (durability <= 0) {
        if (selectedPickaxeRecipe === swordRecipe) unequipToHand();
        toast("La espada se ha roto");
      }
    }
    send({
      type: "melee", target: target[0],
      x: state.x, y: state.y, z: state.z,
      sword: window.voxelHasCrafted(2),
      damageScale: state.attackMultiplier ?? 1.0
    });
    toast(state.malestar > 0 ? "¡Golpe conectado! (debilitado por malestar)" : "¡Golpe conectado!");
  }

  function reloadWeapon() {
    if (creativeMode || !weaponSettings[selectedWeapon] || ammo[selectedWeapon] === magazines[selectedWeapon] || reloadTimer) return;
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

  // HUD Button Event Listeners
  utilityMedkit.addEventListener("mousedown", e => e.stopPropagation());
  utilityGrenade.addEventListener("mousedown", e => e.stopPropagation());
  utilityMedkit.addEventListener("click", useMedkit);
  utilityGrenade.addEventListener("click", useGrenade);
  document.querySelector("#vehicle-toggle").addEventListener("click", () => toggleVehicleDrive(true));
  document.querySelector("#vehicle-trunk-hud").addEventListener("click", openTrunk);
  document.querySelector("#nearby-vehicle-enter").addEventListener("click", () => toggleVehicleDrive(false));
  document.querySelector("#nearby-vehicle-trunk").addEventListener("click", openTrunk);
  document.querySelector("#attachments-open").addEventListener("click", openAttachments);
  document.querySelector("#attachments-close").addEventListener("click", closeAttachments);
  document.querySelector("#trunk-close").addEventListener("click", closeTrunk);

  document.querySelector("#trunk-refuel-btn").addEventListener("click", () => {
    const v = vehicles.get(openTrunkVehicleId);
    if (!v || v.fuel >= 100) return;
    if (!creativeMode && !window.voxelTransferItemDelta(27, -1)) {
      toast("Necesitas 1 bidón de gasolina");
      return;
    }
    v.fuel = Math.min(100, v.fuel + (creativeMode ? 100 : 50));
    if (v.id === activeVehicleId && v.fuel > 0 && v.battery > 0) {
      window.voxelSetVehicleState(true, vehicleCatalog[v.kind].speed);
    }
    send({ type: "vehicle", vehicle: serializeVehicle(v) });
    playSound("craft");
    renderTrunkPanel();
    updateSurvivalHud();
    toast("Gasolina rellenada");
  });

  document.querySelector("#trunk-battery-btn").addEventListener("click", () => {
    const v = vehicles.get(openTrunkVehicleId);
    if (!v || v.battery >= 100) return;
    if (!creativeMode && !window.voxelTransferItemDelta(28, -1)) {
      toast("Necesitas 1 batería de vehículo");
      return;
    }
    v.battery = 100;
    if (v.id === activeVehicleId && v.fuel > 0 && v.battery > 0) {
      window.voxelSetVehicleState(true, vehicleCatalog[v.kind].speed);
    }
    send({ type: "vehicle", vehicle: serializeVehicle(v) });
    playSound("craft");
    renderTrunkPanel();
    updateSurvivalHud();
    toast("Batería instalada al 100%");
  });

  document.querySelector("#equip-slot-vest").addEventListener("click", () => {
    if (window.voxelArmorLevel() > 0) {
      window.voxelEquipArmor(0);
      updateSurvivalHud();
      renderInventory();
      toast("Armadura desequipada");
    }
  });
  document.querySelector("#equip-slot-unequip").addEventListener("click", () => {
    unequipToHand();
    window.voxelEquipArmor(0);
    updateSurvivalHud();
    renderInventory();
    toast("Equipo desequipado (Mano vacía)");
  });

  function updateSurvivalHud() {
    hungerStat.textContent = `Hambre ${Math.round(state.hunger ?? 100)}%`;
    const thirstVal = Math.round(state.thirst ?? 100);
    thirstStat.childNodes[0].textContent = `Sed ${thirstVal}% `;
    const thirstFill = document.querySelector("#thirst-fill");
    if (thirstFill) thirstFill.style.width = `${thirstVal}%`;
    hungerStat.classList.toggle("critical", (state.hunger ?? 100) < 20);
    thirstStat.classList.toggle("critical", thirstVal < 20);
    armorStat.textContent = `Armadura ${window.voxelArmorLevel ? window.voxelArmorLevel() : 0}`;

    const malestarLeft = Math.ceil(state.malestar || 0);
    if (malestarBadge) {
      malestarBadge.classList.toggle("hidden", malestarLeft <= 0);
      if (malestarLeft > 0 && malestarTime) malestarTime.textContent = `${malestarLeft}s`;
    }

    // Hide Fuel & Battery HUD completely when outside a vehicle!
    const v = activeVehicleId ? vehicles.get(activeVehicleId) : null;
    if (v) {
      const spec = vehicleCatalog[v.kind];
      vehicleHud.classList.remove("hidden");
      vehicleNameStat.textContent = spec.name;
      const fuelPct = Math.round(v.fuel);
      const batPct = Math.round(v.battery);
      fuelStatus.textContent = `⛽ Gasolina ${fuelPct}%`;
      batteryStatus.textContent = `⚡ Batería ${batPct}%`;
      fuelStatus.classList.toggle("low", fuelPct <= 15);
      batteryStatus.classList.toggle("low", batPct <= 15);
    } else {
      vehicleHud.classList.add("hidden");
    }

    const nearV = !v && nearbyVehicleId ? vehicles.get(nearbyVehicleId) : null;
    if (nearV) {
      const spec = vehicleCatalog[nearV.kind];
      nearbyVehiclePrompt.classList.remove("hidden");
      nearbyVehicleLabel.textContent = `${spec.name} · ⛽ ${Math.round(nearV.fuel)}% · ⚡ ${Math.round(nearV.battery)}% · Maletero ${trunkUsedSpaces(nearV)}/${nearV.trunkCapacity}`;
    } else {
      nearbyVehiclePrompt.classList.add("hidden");
    }
  }

  function useGrenade() {
    if (!window.voxelUseGrenade()) { toast("No tienes granadas"); return; }
    raycaster.setFromCamera(center, camera);
    const hit = raycaster.intersectObjects(blockGroup.children, false)[0];
    const blast = hit && hit.distance < 18
      ? hit.point.clone()
      : camera.position.clone().add(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(12));
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: 0.82 }));
    orb.position.copy(blast);
    scene.add(orb);
    const started = performance.now();
    const animateBlast = now => {
      const t = (now - started) / 420;
      if (t >= 1) { scene.remove(orb); orb.geometry.dispose(); orb.material.dispose(); return; }
      orb.scale.setScalar(1 + t * 9);
      orb.material.opacity = 0.82 * (1 - t);
      requestAnimationFrame(animateBlast);
    };
    requestAnimationFrame(animateBlast);
    remotePlayers.forEach((avatar, id) => {
      if (!avatar.visible || avatar.position.distanceTo(blast) > 6) return;
      send({ type: "grenade", target: id, x: blast.x, y: blast.y, z: blast.z });
    });
    playSound("warning");
    updateWeaponHud();
    if (!inventoryPanel.classList.contains("hidden")) renderInventory();
    toast("Granada detonada");
  }

  function useMedkit() {
    if (!window.voxelUseMedkit()) {
      toast(state.health >= 100 ? "Ya tienes la salud completa" : "No tienes botiquines");
      return;
    }
    state = JSON.parse(window.voxelTick(0, 0, yaw));
    document.querySelector("#health").textContent = `♥ ${state.health}`;
    updateSurvivalHud();
    updateWeaponHud();
    toast("Botiquín usado · +40 salud");
    if (!inventoryPanel.classList.contains("hidden")) renderInventory();
  }

  function drawTracer(startPoint, endPoint, color) {
    const geometry = new THREE.BufferGeometry().setFromPoints([startPoint, endPoint]);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geometry, material);
    scene.add(line);
    setTimeout(() => { scene.remove(line); geometry.dispose(); material.dispose(); }, 90);
  }

  function shootWeapon(now) {
    if (!weaponSettings[selectedWeapon] || state.health <= 0 || now < nextShotAt) return;
    const weapon = weaponSettings[selectedWeapon];
    const stats = getWeaponEffectiveStats(selectedWeapon);
    if ((weaponCondition[selectedWeapon] || 0) <= 0) { toast("Arma rota; busca otra"); return; }
    if (ammo[selectedWeapon] <= 0) { reloadWeapon(); return; }
    if (!creativeMode) ammo[selectedWeapon] -= 1;
    weaponCondition[selectedWeapon] = Math.max(0, weaponCondition[selectedWeapon] - 1);
    nextShotAt = now + weapon.interval;
    recoilKick = Math.max(0.06, 0.18 * (1.2 - stats.control / 120));
    playSound(stats.silenced ? "pickup" : "shot");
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
    const hitPlayer = avatarHit && avatarHit.distance <= stats.range &&
      (!blockHit || avatarHit.distance < blockHit.distance);
    const tracerEnd = hitPlayer
      ? avatarHit.point
      : camera.position.clone().add(raycaster.ray.direction.clone().multiplyScalar(
        blockHit ? Math.min(blockHit.distance, stats.range) : stats.range
      ));
    camera.updateMatrixWorld(true);
    viewModel.updateMatrixWorld(true);
    const muzzleStart = viewModel.localToWorld(new THREE.Vector3(0, 0, viewModel.userData.muzzleZ ?? -0.35));
    const tracerColor = stats.silenced ? 0x9ab5a6 : selectedWeapon === "shotgun" ? 0xffc777 : 0xffedb5;
    drawTracer(muzzleStart.clone(), tracerEnd, tracerColor);
    if (!stats.silenced) {
      muzzleFlash.position.copy(muzzleStart);
      muzzleFlash.visible = true;
      clearTimeout(muzzleFlash.timeout);
      muzzleFlash.timeout = setTimeout(() => { muzzleFlash.visible = false; }, 45);
    }
    if (hitPlayer) {
      const dmgScale = (state.attackMultiplier ?? 1.0) * (stats.damage / weapon.baseDamage);
      send({ type: "shot", weapon: weapon.id, target: targetPlayerId, damageScale: Math.min(1.0, dmgScale) });
      toast(`${weapon.label}: impacto${state.malestar > 0 ? " (debilitado)" : ""}`);
    } else {
      const mobTarget = mobs.find(m => {
        const hit = raycaster.intersectObjects(m.mesh.children, false)[0];
        return hit && hit.distance <= stats.range && (!blockHit || hit.distance < blockHit.distance);
      });
      if (mobTarget) damageMob(mobTarget, stats.damage);
    }
  }

  function editBlock(event) {
    if (event.button === 0 && pendingDefenseType) {
      placeBaseDefense(pendingDefenseType === 1 ? "trap" : "turret");
      return;
    }
    if (event.button === 2) {
      raycaster.setFromCamera(center, camera);
      const tableHit = raycaster.intersectObjects(blockGroup.children, false)[0];
      if (tableHit && tableHit.distance <= 5) {
        const hitBlock = tableHit.object.userData.blocks[tableHit.instanceId];
        if (hitBlock.t === 10) { openInventory(); return; }
        if (hitBlock.t === 34) { openForge(); return; }
        if (hitBlock.t === 35) { openChest(hitBlock.x, hitBlock.y, hitBlock.z); return; }
        if ((hitBlock.t === 32 || hitBlock.t === 33) && window.voxelToggleDoor(hitBlock.x, hitBlock.y, hitBlock.z)) {
          worldSignature = "";
          renderWorld();
          playSound("tap");
          return;
        }
        if (selectedWeapon === "veg" || selectedWeapon === "fruit") {
          const kind = selectedWeapon === "fruit" ? 2 : 1;
          if (window.voxelPlantCrop(hitBlock.x, hitBlock.y + 1, hitBlock.z, kind)) {
            worldSignature = "";
            renderWorld();
            playSound("pickup");
            updateWeaponHud();
            toast(kind === 2 ? "Arbusto de fruta plantado" : "Cultivo de vegetales plantado");
            return;
          }
        }
      }
      if (selectedWeapon === "block" && selectedBlockType > 0) {
        applyBlockEdit(false);
      }
      return;
    }
    if (event.button === 0) {
      if (selectedWeapon === "tool" && [2, 19, 20, 47].includes(selectedPickaxeRecipe)) {
        meleeAttack();
        return;
      }
      if (selectedWeapon === "canned" && selectedCannedIndex >= 0) {
        eatCannedFoodAt(selectedCannedIndex);
        return;
      }
      if (pendingBreakTimer) return;
      handSwing = 1.0;
      raycaster.setFromCamera(center, camera);
      const hit = raycaster.intersectObjects(blockGroup.children, false)[0];
      if (!hit || hit.distance > 6) return;
      if (!miningMouseHeld && !touchMiningActive) return;
      const block = hit.object.userData.blocks[hit.instanceId];
      miningTarget = { x: block.x, y: block.y, z: block.z, t: block.t };
      miningStartedAt = performance.now();
      miningOverlay.position.set(block.x + 0.5, block.y + 0.5, block.z + 0.5);
      miningOverlay.visible = true;
      pendingBreakTimer = setTimeout(() => {
        const target = miningTarget;
        pendingBreakTimer = null;
        miningTarget = null;
        miningOverlay.visible = false;
        applyBlockEdit(true, target);
        if (miningMouseHeld || touchMiningActive) {
          setTimeout(() => { if (miningMouseHeld || touchMiningActive) editBlock({ button: 0 }); }, 35);
        }
      }, selectedPickaxeRecipe === 3 ? 270 : selectedPickaxeRecipe === 15 ? 340
        : selectedPickaxeRecipe === 14 ? 400 : 450);
    }
  }

  function spawnBreakAnimation(block) {
    playSound("mine");
    const pal = textureColors[textureNames[block.t]] || [[163, 169, 152]];
    const hex = `rgb(${pal[0][0]},${pal[0][1]},${pal[0][2]})`;
    for (let index = 0; index < 8; index++) {
      const fragment = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9 }));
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
    if (!remove && !blockType) return;
    if (remove && !window.voxelCanMine(blockType)) {
      const required = blockType === 7 || blockType === 16 || blockType === 19 ? "pico de hierro"
        : blockType === 8 || blockType === 18 ? "pico de piedra" : "pico de madera";
      toast(`Necesitas un ${required} equipado`);
      return;
    }
    if (window.voxelEdit(bx, by, bz, !remove, blockType)) {
      if (remove && selectedPickaxeRecipe) {
        const durability = window.voxelWearEquipment(selectedPickaxeRecipe);
        if (durability <= 0) {
          const brokenRecipe = selectedPickaxeRecipe;
          unequipToHand();
          toast(`${craftRecipes.find(r => r.id === brokenRecipe)?.name || "Herramienta"} se ha roto`);
        }
      }
      if (remove) spawnBreakAnimation(block);
      worldSignature = "";
      renderWorld();
      send({ type: "edit", x: bx, y: by, z: bz, place: !remove, blockType });
      if (remove) {
        const drop = JSON.parse(window.voxelLatestDrop());
        if (drop) send({ type: "drop", drop });
      }
      if (!remove && JSON.parse(window.voxelInventory())[blockType] <= 0) {
        unequipToHand();
      }
      updateWeaponHud();
      if (!inventoryPanel.classList.contains("hidden")) renderInventory();
    }
  }

  // Event Bindings
  world.addEventListener("contextmenu", event => event.preventDefault());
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
  document.querySelector("#world-size")?.addEventListener("change", event => {
    const parameters = new URLSearchParams(location.search);
    parameters.set("world", event.target.value);
    location.search = parameters.toString();
  });

  creativeModeInput.addEventListener("change", () => {
    creativeMode = creativeModeInput.checked;
    try { localStorage.setItem("voxel-creative-mode", String(creativeMode)); } catch (error) {}
    window.voxelSetCreative(creativeMode);
    if (!creativeMode) unequipToHand();
    applyWeaponAccessories();
    ammoWeaponNames.forEach(weapon => {
      ammo[weapon] = creativeMode ? magazines[weapon] : 0;
      reserveAmmo[weapon] = creativeMode ? 999 : 0;
    });
    updateWeaponHud();
    updateSurvivalHud();
    if (!inventoryPanel.classList.contains("hidden")) renderInventory();
  });

  networkModeSelect.addEventListener("change", updateNetworkModeUi);
  multiplayerPanel.addEventListener("mousedown", event => event.stopPropagation());
  document.querySelector("#multiplayer-open").addEventListener("mousedown", event => event.stopPropagation());
  document.querySelector("#multiplayer-open").addEventListener("click", openMultiplayer);
  document.querySelector("#welcome-multiplayer").addEventListener("click", openMultiplayer);
  document.querySelector("#multiplayer-close").addEventListener("click", closeMultiplayer);
  document.querySelector("#multiplayer-disconnect").addEventListener("click", disconnectPeer);
  document.querySelector("#controls-open").addEventListener("click", showControls);
  document.querySelector("#base-open").addEventListener("click", openBasePanel);
  document.querySelector("#base-close").addEventListener("click", () => basePanel.classList.add("hidden"));
  document.querySelector("#build-spike-trap").addEventListener("click", () => startDefensePlacement("trap"));
  document.querySelector("#build-turret").addEventListener("click", () => startDefensePlacement("turret"));
  document.querySelector("#controls-close").addEventListener("click", closeControls);
  document.querySelector("#controls-reset").addEventListener("click", () => {
    bindings = { ...defaultBindings };
    saveBindings();
    renderBindings();
    updateHotbar();
  });
  document.querySelector("#minimap-toggle").addEventListener("change", event => {
    minimapWrapper.classList.toggle("hidden", !event.target.checked);
  });
  document.querySelector("#inventory-close").addEventListener("click", closeInventory);
  document.querySelector("#craft-preview-result").addEventListener("click", () => {
    const craftButton = document.querySelector("#craft-list").querySelector(`[data-recipe-id="${selectedRecipeId}"]`);
    if (craftButton && !craftButton.disabled) craftButton.click();
  });
  inventorySearch.addEventListener("input", renderInventory);
  document.querySelector("#respawn").addEventListener("click", () => {
    if (activeVehicleId) toggleVehicleDrive(true);
    window.voxelRespawn();
    state = JSON.parse(window.voxelTick(0, 0, yaw));
    deathScreenShown = false;
    deathPanel.classList.add("hidden");
    updateSurvivalHud();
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
    pitch = Math.max(-1.56, Math.min(1.56, pitch - event.movementY * 0.0022));
  });

  document.addEventListener("keydown", event => {
    if (waitingForBinding) {
      event.preventDefault();
      if (event.code === "Escape") { waitingForBinding = null; renderBindings(); return; }
      const conflict = Object.keys(bindings).find(action => action !== waitingForBinding && bindings[action] === event.code);
      if (conflict) { toast(`Esa tecla ya está asignada a: ${bindingLabels[conflict]}`); return; }
      bindings[waitingForBinding] = event.code;
      waitingForBinding = null;
      saveBindings();
      renderBindings();
      updateHotbar();
      return;
    }
    if (event.code === "Escape") {
      if (pendingDefenseType) {
        pendingDefenseType = 0;
        basePlacementStatus.textContent = "Elige una defensa y apunta al suelo para colocarla.";
        toast("Colocación cancelada");
        return;
      }
      if (!inventoryPanel.classList.contains("hidden")) { closeInventory(); return; }
      if (!attachmentsPanel.classList.contains("hidden")) { closeAttachments(); return; }
      if (!trunkPanel.classList.contains("hidden")) { closeTrunk(); return; }
      if (forgePanel && !forgePanel.classList.contains("hidden")) { forgePanel.classList.add("hidden"); lockPointer(); return; }
      if (chestPanel && !chestPanel.classList.contains("hidden")) { chestPanel.classList.add("hidden"); lockPointer(); return; }
      if (skillsPanel && !skillsPanel.classList.contains("hidden")) { skillsPanel.classList.add("hidden"); lockPointer(); return; }
      if (basePanel && !basePanel.classList.contains("hidden")) { basePanel.classList.add("hidden"); lockPointer(); return; }
      if (!controlsPanel.classList.contains("hidden")) { closeControls(); return; }
      if (!multiplayerPanel.classList.contains("hidden")) { closeMultiplayer(); return; }
    }
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement) return;
    if (!hasEnteredGame || state.health <= 0 || !controlsPanel.classList.contains("hidden")) return;

    if (event.code === "KeyK" && !event.repeat) {
      if (skillsPanel && !skillsPanel.classList.contains("hidden")) {
        skillsPanel.classList.add("hidden"); lockPointer();
      } else openSkills();
      return;
    }
    if (event.code === "KeyH" && !event.repeat) {
      if (!basePanel.classList.contains("hidden")) {
        basePanel.classList.add("hidden");
        lockPointer();
      } else openBasePanel();
      return;
    }
    const action = findAction(event.code);
    if (!action) return;
    if (["forward", "backward", "left", "right", "jump", "sprint"].includes(action)) {
      keys.add(action);
      if (action === "jump") event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (action === "medkit") { useMedkit(); return; }
    if (action === "grenade") { useGrenade(); return; }
    if (action === "flashlight") { toggleFlashlight(); return; }
    if (action === "drop") { dropQuickItem(); return; }
    if (action === "vehicle") { toggleVehicleDrive(false); return; }
    if (action === "trunk") {
      if (!trunkPanel.classList.contains("hidden")) closeTrunk();
      else openTrunk();
      return;
    }
    if (action === "attachments") {
      if (!attachmentsPanel.classList.contains("hidden")) closeAttachments();
      else openAttachments();
      return;
    }
    if (action.startsWith("slot") && /^slot[1-5]$/.test(action)) {
      activateQuickSlot(Number(action.slice(4)) - 1);
      return;
    }
    if (action === "inventory") {
      event.preventDefault();
      if (inventoryPanel.classList.contains("hidden")) openInventory();
      else closeInventory();
      return;
    }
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
    if (activeVehicleId) return;
    const isGun = Boolean(weaponSettings[selectedWeapon]);
    if (event.button === 2) {
      if (isGun) setAiming(true);
      else editBlock(event);
      return;
    }
    if (event.button !== 0) return;
    miningMouseHeld = true;
    if (isGun) {
      firing = weaponSettings[selectedWeapon].automatic;
      shootWeapon(performance.now());
    } else {
      editBlock(event);
    }
  });
  document.addEventListener("mouseup", event => {
    if (event.button === 0) {
      firing = false;
      miningMouseHeld = false;
      if (pendingBreakTimer) clearTimeout(pendingBreakTimer);
      pendingBreakTimer = null;
      miningTarget = null;
      miningOverlay.visible = false;
    }
    if (event.button === 2) setAiming(false);
  });
  document.addEventListener("contextmenu", event => event.preventDefault());

  quickbar.querySelectorAll("[data-quick-slot]").forEach(button => {
    const slot = Number(button.dataset.quickSlot);
    button.addEventListener("mousedown", event => event.stopPropagation());
    button.addEventListener("click", () => activateQuickSlot(slot));
    button.addEventListener("contextmenu", event => {
      event.preventDefault();
      saveQuickbarItem("", slot);
    });
    button.addEventListener("dragover", event => { event.preventDefault(); button.classList.add("drag-over"); });
    button.addEventListener("dragleave", () => button.classList.remove("drag-over"));
    button.addEventListener("drop", event => {
      event.preventDefault();
      button.classList.remove("drag-over");
      const key = event.dataTransfer.getData("text/plain");
      if (inventoryEntryCache.has(key)) saveQuickbarItem(key, slot);
    });
  });

  // Touch Controls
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
    pitch = Math.max(-1.56, Math.min(1.56, pitch - (event.clientY - touchLookY) * 0.006));
    touchLookX = event.clientX;
    touchLookY = event.clientY;
  });
  const stopTouchLook = event => { if (event.pointerId === touchLookPointer) touchLookPointer = null; };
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
    movePad.addEventListener("pointermove", event => { if (event.pointerId === movementPointer) updateTouchMovement(event); });
    movePad.addEventListener("pointerup", resetTouchMovement);
    movePad.addEventListener("pointercancel", resetTouchMovement);

    document.querySelectorAll("[data-touch]").forEach(button => {
      const action = button.dataset.touch;
      button.addEventListener("pointerdown", event => {
        event.preventDefault();
        if (!hasEnteredGame || state.health <= 0) return;
        if (action === "inventory") openInventory();
        else if (action === "attachments") openAttachments();
        else if (action === "aim") setAiming(true);
        else if (action === "jump") keys.add("jump");
        else if (action === "fire" && weaponSettings[selectedWeapon]) {
          firing = weaponSettings[selectedWeapon].automatic;
          shootWeapon(performance.now());
        } else if (action === "break" && !weaponSettings[selectedWeapon]) {
          touchMiningActive = true;
          editBlock({ button: 0 });
        } else if (action === "place" && pendingDefenseType) placeBaseDefense(pendingDefenseType === 1 ? "trap" : "turret");
        else if (action === "place" && selectedWeapon === "block") applyBlockEdit(false);
        else if (action === "reload") reloadWeapon();
        else if (action === "melee") meleeAttack();
      });
      const release = event => {
        event.preventDefault();
        if (action === "jump") keys.delete("jump");
        if (action === "fire") firing = false;
        if (action === "aim") setAiming(false);
        if (action === "break") {
          touchMiningActive = false;
          if (pendingBreakTimer) clearTimeout(pendingBreakTimer);
          pendingBreakTimer = null;
          miningTarget = null;
          miningOverlay.visible = false;
        }
      };
      button.addEventListener("pointerup", release);
      button.addEventListener("pointercancel", release);
    });
  }

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  function collectNearbyPickups() {
    pickupMeshes.forEach((mesh, id) => {
      const dx = mesh.position.x - state.x;
      const dy = mesh.position.y - (state.y - 1.65);
      const dz = mesh.position.z - state.z;
      if (dx * dx + dy * dy + dz * dz > 2.25) return;
      const collected = window.voxelCollectPickup(id);
      if (!collected) return;
      if (collected <= -600) {
        const recipe = -collected - 600;
        const att = attachmentCatalog.find(a => a.recipe === recipe);
        toast(`Accesorio encontrado: ${att ? att.name : "Accesorio"} (Z para equipar)`);
      } else if (collected <= -500) {
        toast("Batería de vehículo recogida");
      } else if (collected <= -400) {
        toast("Bidón de gasolina recogido");
      } else if (collected <= -300) {
        const cond = -collected - 300;
        toast(`Comida enlatada recogida (${cond}% estado)`);
      } else if (collected <= -200) {
        toast("Linterna recogida");
      } else if (collected <= -100) {
        toast("Granada recogida");
      } else if (collected < 0) {
        toast("Botiquín recogido");
      } else if (collected >= 100000) {
        const recipe = Math.floor((collected - 100000) / 1000);
        const condition = (collected - 100000) % 1000;
        const weapon = Object.keys(weaponSettings).find(key => weaponSettings[key].recipe === recipe);
        if (weapon) {
          weaponCondition[weapon] = Math.max(1, Math.min(100, condition));
          reserveAmmo[weapon] = Math.min(999, reserveAmmo[weapon] + Math.max(5, Math.round(condition / 4)));
          toast(`Arma recuperada: ${weaponSettings[weapon].label} · ${weaponCondition[weapon]}%`);
        }
      } else {
        const weapon = ammoWeaponNames[Math.floor(collected / 100) - 1];
        const amount = collected % 100;
        if (weapon) {
          reserveAmmo[weapon] = Math.min(999, reserveAmmo[weapon] + amount);
          toast(`Munición +${amount} ${weaponSettings[weapon].label.toLowerCase()}`);
        }
      }
      send({ type: "pickup", id });
      renderWorld();
      updateWeaponHud();
      if (!inventoryPanel.classList.contains("hidden")) renderInventory();
    });
  }

  function collectNearbyDrops() {
    dropMeshes.forEach((mesh, id) => {
      if (performance.now() - mesh.userData.createdAt < 800) return;
      const dx = mesh.position.x - state.x;
      const dy = mesh.position.y - (state.y - 1.65);
      const dz = mesh.position.z - state.z;
      if (dx * dx + dy * dy + dz * dz > 2.25) return;
      let type = 0;
      let amount = 0;
      mesh.userData.drops.forEach(drop => {
        const collected = JSON.parse(window.voxelCollectDrop(drop.id));
        if (!collected) return;
        type = collected.type;
        amount += collected.amount;
        if (type >= 40 && type <= 71) {
          const recipe = type - 40;
          const weapon = Object.keys(weaponSettings).find(key => weaponSettings[key].recipe === recipe);
          if (weapon) weaponCondition[weapon] = Math.max(1, Math.min(100, collected.amount));
        }
        send({ type: "drop-collected", id: drop.id });
      });
      if (!amount) return;
      renderWorld();
      updateWeaponHud();
      if (!inventoryPanel.classList.contains("hidden")) renderInventory();
      const block = blockTypes.find(item => item.id === type);
      const label = type === 7 ? "Hierro" : type === 8 ? "Cobre" : type === 9 ? "Carbón"
        : type === 17 ? "Estaño" : type === 18 ? "Plomo" : type === 19 ? "Uranio"
          : type === 20 ? "Botiquín" : type === 21 ? "Ración" : type === 22 ? "Agua"
            : type === 23 ? "Granada" : type === 27 ? "Bidón" : type === 28 ? "Batería"
              : type === 29 ? `Comida enlatada (${amount}%)` : type >= 80 ? "Accesorio"
                : type >= 40 ? "Equipo" : block ? block.name : "Objeto";
      toast(`Recogido: ${label}${amount > 1 && type !== 29 ? ` ×${amount}` : ""}`);
    });
  }

  let previous = performance.now();
  let fpsSampleStart = previous;
  let fpsFrames = 0;
  let lastRenderedFoodRevision = -1;
  const healthHud = document.querySelector("#health");
  const fpsHud = document.querySelector("#fps");
  const dayPhaseHud = document.querySelector("#day-phase");

  function frame(now) {
    const dt = Math.min((now - previous) / 1000, 0.05);
    previous = now;
    if (now - lastCityVehicleScan > 5000) {
      spawnInitialVehicles();
      lastCityVehicleScan = now;
    }
    fpsFrames++;
    if (now - fpsSampleStart >= 500) {
      fpsHud.textContent = `${Math.round(fpsFrames * 1000 / (now - fpsSampleStart))} FPS`;
      fpsFrames = 0;
      fpsSampleStart = now;
    }

    const dayPhase = (now / 1000 / 480) % 1;
    const dayCycle = Math.floor(now / 480_000);
    const daylight = 0.08 + 0.92 * (0.5 + 0.5 * Math.cos(dayPhase * Math.PI * 2));
    isNightTime = dayPhase >= 0.25 && dayPhase < 0.75;
    if (isNightTime && dayCycle >= 4 && dayCycle % 4 === 0 && lastZombieWaveCycle !== dayCycle) {
      spawnZombieWave(dayCycle);
    }
    scene.background.copy(daySky).lerp(nightSky, 1 - daylight);
    scene.fog.color.copy(scene.background);
    sun.position.set(Math.cos(dayPhase * Math.PI * 2) * 28, Math.sin(dayPhase * Math.PI * 2) * 32, 16);
    sun.intensity = 0.08 + daylight * 2.17;
    hemisphere.intensity = 0.55 + daylight * 1.45;
    const dayLabel = dayPhaseHud;
    if (dayLabel) dayLabel.textContent = isNightTime
      ? `☾ Noche${lastZombieWaveCycle === dayCycle ? ` · Oleada ${Math.floor(dayCycle / 4)}` : ""}` : "☀ Día";

    if (miningTarget && pendingBreakTimer) {
      const progress = Math.min(1, (now - miningStartedAt) / 450);
      miningOverlay.scale.setScalar(1 + progress * 0.06);
      miningOverlay.material.opacity = 0.16 + progress * 0.48;
    }
    updateBreakAnimation(dt);
    dropMeshes.forEach(mesh => { mesh.rotation.y += dt * 0.9; });

    // Vehicle fuel + battery drain & propulsion gate
    const mask = inputMask();
    if (activeVehicleId) {
      const v = vehicles.get(activeVehicleId);
      if (v) {
        const spec = vehicleCatalog[v.kind];
        const moving = (mask & 15) !== 0;
        if (v.fuel > 0 && v.battery > 0) {
          if (moving && !creativeMode) {
            v.fuel = Math.max(0, v.fuel - spec.fuelRate * dt);
            v.battery = Math.max(0, v.battery - spec.batteryRate * dt);
          }
          if (moving && (!v.lastRamAt || now - v.lastRamAt > 900)) {
            remotePlayers.forEach((avatar, playerId) => {
              if (!avatar.visible) return;
              const d = Math.hypot(avatar.position.x - state.x, avatar.position.z - state.z);
              if (d <= 2.1 && Math.abs(avatar.position.y - (state.y - 1.65)) < 2.5) {
                v.lastRamAt = now;
                send({ type: "vehicle-hit", target: playerId, damage: 40 });
                playSound("warning");
                toast("¡Atropello! 40 de daño");
              }
            });
          }
          window.voxelSetVehicleState(true, (v.fuel > 0 && v.battery > 0) ? spec.speed : 0.01);
          if (v.fuel <= 0 || v.battery <= 0) {
            toast(v.fuel <= 0 && v.battery <= 0 ? "Vehículo sin gasolina ni batería"
              : v.fuel <= 0 ? "Vehículo sin gasolina" : "Vehículo sin batería");
          }
        } else {
          window.voxelSetVehicleState(true, 0.01);
        }
      }
    }

    remotePlayers.forEach(avatar => {
      if (!avatar.visible || !avatar.userData.targetPosition) return;
      const oldX = avatar.position.x, oldZ = avatar.position.z;
      avatar.position.lerp(avatar.userData.targetPosition, Math.min(1, dt * 12));
      const walking = Math.hypot(avatar.position.x - oldX, avatar.position.z - oldZ) > 0.0005;
      const gait = now * 0.012;
      avatar.userData.limbs?.forEach((pair, index) => {
        const swing = walking ? Math.sin(gait + (index % 2 ? Math.PI : 0)) * 0.55 : 0;
        pair.forEach(limb => { limb.rotation.x = swing; });
      });
      const targetYaw = avatar.userData.targetYaw || 0;
      const yawDelta = Math.atan2(Math.sin(targetYaw - avatar.rotation.y), Math.cos(targetYaw - avatar.rotation.y));
      avatar.rotation.y += yawDelta * Math.min(1, dt * 12);
    });

    const effectiveMask = activeVehicleId
      ? (() => {
          const v = vehicles.get(activeVehicleId);
          return v && v.fuel > 0 && v.battery > 0 ? mask : 0;
        })()
      : mask;
    state = JSON.parse(window.voxelTick(dt, effectiveMask, yaw));
    if (!inventoryPanel.classList.contains("hidden") &&
        window.voxelFoodRevision() !== lastRenderedFoodRevision) renderInventory();

    updateMobs(dt);
    updateBaseDefenses(dt);
    updateVehicleWorldPositions(dt);
    renderWorld();
    renderDrops();
    renderFallingBlocks();
    look();
    camera.position.set(state.x, state.y, state.z);
    flashlight.visible = flashlightOn && !activeVehicleId;
    flashlightMesh.visible = flashlight.visible;

    // Smooth first-person viewmodel bob, swing & recoil
    const walking = !activeVehicleId && (mask & 15) !== 0;
    const bob = walking ? Math.sin(now * 0.01) * 0.016 : Math.sin(now * 0.0025) * 0.004;
    handSwing = Math.max(0, handSwing - dt * 5.2);
    recoilKick = Math.max(0, recoilKick - dt * 1.4);
    const baseX = aiming ? 0 : 0.36;
    const baseY = aiming ? -0.105 : -0.32;
    const baseZ = aiming ? -0.34 : -0.58;
    viewModel.position.set(baseX, baseY + bob - handSwing * 0.05, baseZ - handSwing * 0.14 + recoilKick * 0.25);
    viewModel.rotation.set(-handSwing * 0.55 + recoilKick * 0.45, 0, 0);

    collectNearbyPickups();
    collectNearbyDrops();
    if (firing && weaponSettings[selectedWeapon] && weaponSettings[selectedWeapon].automatic &&
        state.health > 0 && !activeVehicleId) shootWeapon(now);

    if (channel && channel.readyState === "open") {
      if (now - lastPacket > 100) {
        sendPlayerState();
        lastPacket = now;
      }
      if (now - lastMobPacket > 140) {
        sendMobSnapshot();
        lastMobPacket = now;
      }
      if (activeVehicleId && now - lastVehiclePacket > 140) {
        const v = vehicles.get(activeVehicleId);
        if (v) send({ type: "vehicle", vehicle: serializeVehicle(v) });
        lastVehiclePacket = now;
      }
    }

    healthHud.textContent = `♥ ${state.health}`;
    updateSurvivalHud();
    if (state.health <= 0 && !deathScreenShown) {
      deathScreenShown = true;
      firing = false;
      keys.clear();
      const grave = JSON.parse(window.voxelCreateGrave());
      if (grave) {
        worldSignature = -1;
        renderWorld();
        send({ type: "edit", x: grave.x, y: grave.y, z: grave.z, place: true, blockType: 38 });
        toast("Tus objetos están en la tumba. Rómpela para recuperarlos.");
      }
      if (activeVehicleId) toggleVehicleDrive(true);
      document.exitPointerLock();
      deathPanel.classList.remove("hidden");
    }
    drawMinimap();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  const graphicsProfiles = {
    low: { chunks: 2, fogNear: 36, fogFar: 64, cameraFar: 75 },
    medium: { chunks: 2, fogNear: 46, fogFar: 82, cameraFar: 96 },
    high: { chunks: 3, fogNear: 70, fogFar: 130, cameraFar: 145 }
  };

  function applyGraphicsQuality(value, persist = true) {
    const selected = graphicsProfiles[value] ? value : "medium";
    const profile = graphicsProfiles[selected];
    graphicsQuality.value = selected;
    scene.fog.near = profile.fogNear;
    scene.fog.far = profile.fogFar;
    camera.far = profile.cameraFar;
    camera.updateProjectionMatrix();
    if (persist) {
      try { localStorage.setItem("voxel-graphics-quality", selected); } catch (error) {}
    }
    if (window.voxelSetRenderDistance) window.voxelSetRenderDistance(profile.chunks);
    worldSignature = -1;
    renderWorld();
  }

  graphicsQuality.addEventListener("change", () => applyGraphicsQuality(graphicsQuality.value));

  let audioContext = null;
  function playSound(kind = "tap") {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioContext ||= new AudioContextClass();
      if (audioContext.state === "suspended") audioContext.resume();
      const presets = { mine: [180, 0.07], craft: [520, 0.13], shot: [95, 0.09], pickup: [760, 0.08], warning: [250, 0.18] };
      const [frequency, duration] = presets[kind] || [320, 0.06];
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = kind === "shot" ? "sawtooth" : "triangle";
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(45, frequency * 0.58), audioContext.currentTime + duration);
      gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.07, audioContext.currentTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration + 0.01);
    } catch (error) {}
  }

  document.querySelector("#forge-close")?.addEventListener("click", () => {
    if (forgePanel) forgePanel.classList.add("hidden");
    if (hasEnteredGame) lockPointer();
  });

  function renderForgePanel() {
    if (!forgePanel) return;
    const repairList = document.querySelector("#forge-repair-list");
    const ammoList = document.querySelector("#forge-ammo-list");
    const craftListEl = document.querySelector("#forge-craft-list");
    repairList.replaceChildren();
    ammoList.replaceChildren();
    craftListEl.replaceChildren();

    const resources = JSON.parse(window.voxelResources());
    const canRepairMat = creativeMode || (resources[0] >= 1 && resources[2] >= 1);
    const durableRecipes = [
      { recipe: 47, name: "Cuchillo de supervivencia", max: 100 },
      { recipe: 3, name: "Pico de hierro", max: 250 },
      { recipe: 2, name: "Espada de hierro", max: 180 },
      { recipe: 4, name: "Hacha de hierro", max: 180 },
      { recipe: 25, name: "Pala de hierro", max: 250 },
      { recipe: 28, name: "Azada de hierro", max: 250 }
    ].filter(t => window.voxelHasCrafted(t.recipe) && window.voxelEquipmentDurability(t.recipe) < t.max);

    if (!durableRecipes.length) {
      const p = document.createElement("p");
      p.className = "menu-help";
      p.textContent = "Todo tu equipo está al 100% de durabilidad.";
      repairList.appendChild(p);
    } else {
      durableRecipes.forEach(item => {
        const cur = window.voxelEquipmentDurability(item.recipe);
        const row = document.createElement("div");
        row.className = "craft-row";
        row.innerHTML = `<span>${item.name}<small>${cur}/${item.max} · Coste: 1 hierro + 1 carbón</small></span>`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Reparar";
        btn.disabled = !canRepairMat;
        btn.addEventListener("click", () => {
          if (window.voxelRepairEquipment(item.recipe)) {
            playSound("craft");
            renderForgePanel();
            updateWeaponHud();
            toast(`${item.name} reparado al 100%`);
          }
        });
        row.appendChild(btn);
        repairList.appendChild(row);
      });
    }

    const canAmmoMat = creativeMode || (resources[1] >= 1 && resources[4] >= 1 && resources[2] >= 1);
    ammoWeaponNames.forEach(w => {
      const row = document.createElement("div");
      row.className = "craft-row";
      row.innerHTML = `<span>Balas de ${weaponSettings[w].label}<small>+15 balas · Coste: 1 cobre + 1 plomo + 1 carbón</small></span>`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Forjar";
      btn.disabled = !canAmmoMat;
      btn.addEventListener("click", () => {
        if (window.voxelForgeAmmo()) {
          reserveAmmo[w] = Math.min(999, reserveAmmo[w] + 15);
          playSound("craft");
          renderForgePanel();
          updateWeaponHud();
          toast(`+15 balas de ${weaponSettings[w].label}`);
        }
      });
      row.appendChild(btn);
      ammoList.appendChild(row);
    });

    const forgeRecipes = craftRecipes.filter(r =>
      [2, 3, 4, 5, 6, 7, 12, 13, 25, 28, 29, 30, 31].includes(r.id)
    );
    forgeRecipes.forEach(r => {
      const created = window.voxelHasCrafted(r.id);
      const row = document.createElement("div");
      row.className = "craft-row";
      row.innerHTML = `<span>${r.name}<small>${r.cost}</small></span>`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = created ? "Creado" : "Forjar";
      btn.disabled = created || !window.voxelCanCraft(r.id);
      btn.addEventListener("click", () => {
        if (window.voxelCraft(r.id)) {
          playSound("craft");
          applyWeaponAccessories();
          renderForgePanel();
          updateWeaponHud();
          toast(`${r.name} forjado`);
        }
      });
      row.appendChild(btn);
      craftListEl.appendChild(row);
    });
  }

  // Chests (40 slots single, 80 slots double) + Skills (K)
  const chestInventories = new Map();
  let openChestKeys = [];
  let openChestCapacity = 40;

  function ensureChestLoot(key) {
    if (chestInventories.has(key)) return;
    const items = [];
    if (Math.random() < 0.72) items.push({ name: "Bidón de gasolina", icon: "⛽", slots: 1, transferCode: 27, transferAmount: 1, amountLabel: "×1" });
    if (Math.random() < 0.65) items.push({ name: "Comida enlatada", icon: "🥫", slots: 1, cannedCondition: 35 + Math.floor(Math.random() * 60), amountLabel: "Lata" });
    if (Math.random() < 0.12) items.push({ name: "Comida industrial", icon: "▣", slots: 1, transferCode: 21, transferAmount: 1, amountLabel: "Ración" });
    if (Math.random() < 0.55) items.push({ name: "Botiquín", icon: "✚", slots: 1, transferCode: 20, transferAmount: 1, amountLabel: "×1" });
    chestInventories.set(key, items);
  }

  function renderChestPanel() {
    if (!chestPanel || !openChestKeys.length) return;
    const allItems = openChestKeys.flatMap(k => (chestInventories.get(k) || []).map((it, idx) => ({ it, k, idx })));
    const used = allItems.reduce((s, e) => s + (e.it.slots || 1), 0);
    document.querySelector("#chest-title").textContent = openChestKeys.length > 1
      ? `Cofre doble (${openChestCapacity} espacios)` : `Cofre (${openChestCapacity} espacios)`;
    document.querySelector("#chest-capacity-badge").textContent = `${used} / ${openChestCapacity} espacios`;

    const cList = document.querySelector("#chest-items-list");
    cList.replaceChildren();
    if (!allItems.length) {
      const p = document.createElement("p");
      p.className = "inventory-empty";
      p.textContent = "Cofre vacío";
      cList.appendChild(p);
    } else {
      allItems.forEach(({ it, k, idx }) => {
        const row = document.createElement("div");
        row.className = "trunk-row";
        row.innerHTML = `<div><strong>${it.icon} ${it.name}</strong><small>${it.amountLabel} · ${it.slots} esp.</small></div>`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Sacar";
        btn.addEventListener("click", () => {
          if (it.cannedCondition != null) {
            if (!window.voxelAddCannedFood(it.cannedCondition)) { toast("Inventario lleno"); return; }
          } else if (!window.voxelTransferItemDelta(it.transferCode, it.transferAmount)) {
            toast("Inventario lleno"); return;
          }
          chestInventories.get(k).splice(idx, 1);
          playSound("pickup");
          renderChestPanel();
          updateWeaponHud();
        });
        row.appendChild(btn);
        cList.appendChild(row);
      });
    }

    const pList = document.querySelector("#chest-player-list");
    pList.replaceChildren();
    buildInventoryEntries().filter(e => e.transferCode || e.cannedCondition != null).forEach(entry => {
      const row = document.createElement("div");
      row.className = "trunk-row";
      const slots = entry.cannedCondition != null ? 1 : (entry.slots || 1);
      row.innerHTML = `<div><strong>${entry.icon} ${entry.name}</strong><small>${entry.count} · ${slots} esp.</small></div>`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Guardar";
      btn.disabled = used + slots > openChestCapacity;
      btn.addEventListener("click", () => {
        const targetKey = openChestKeys[0];
        if (entry.cannedCondition != null) {
          const cond = window.voxelRemoveCannedFood(entry.cannedIndex);
          if (!cond) return;
          chestInventories.get(targetKey).push({ name: "Comida enlatada", icon: "🥫", slots: 1, cannedCondition: cond, amountLabel: `${cond}%` });
        } else {
          const amt = typeof entry.count === "number" ? entry.count : (entry.dropAmount || 1);
          if (!window.voxelTransferItemDelta(entry.transferCode, -amt)) return;
          chestInventories.get(targetKey).push({ name: entry.name, icon: entry.icon, slots, transferCode: entry.transferCode, transferAmount: amt, amountLabel: `×${amt}` });
        }
        playSound("pickup");
        renderChestPanel();
        updateWeaponHud();
      });
      row.appendChild(btn);
      pList.appendChild(row);
    });
  }

  function openChest(bx, by, bz) {
    if (!hasEnteredGame || !chestPanel) return;
    const baseKey = `${bx},${by},${bz}`;
    ensureChestLoot(baseKey);
    const keysFound = [baseKey];
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([ox, oz]) => {
      if (keysFound.length < 2 && window.voxelIsSolidAt && window.voxelIsSolidAt(bx + ox + 0.5, by + 0.5, bz + oz + 0.5)) {
        const adjKey = `${bx + ox},${by},${bz + oz}`;
        if (chestInventories.has(adjKey)) keysFound.push(adjKey);
      }
    });
    openChestKeys = keysFound;
    openChestCapacity = keysFound.length * 40;
    closeAllModals();
    welcome.classList.add("hidden");
    document.exitPointerLock();
    keys.clear();
    firing = false;
    renderChestPanel();
    chestPanel.classList.remove("hidden");
  }

  document.querySelector("#chest-close")?.addEventListener("click", () => {
    if (chestPanel) chestPanel.classList.add("hidden");
    if (hasEnteredGame) lockPointer();
  });

  function renderSkillsPanel() {
    if (!skillsPanel || !window.voxelSkillState) return;
    const data = JSON.parse(window.voxelSkillState());
    document.querySelector("#skills-xp-label").textContent = `XP disponible: ${data.xp}`;
    const list = document.querySelector("#skills-list");
    list.replaceChildren();
    const defs = [
      { idx: 0, name: "Fuerza", desc: "Aumenta el daño cuerpo a cuerpo" },
      { idx: 1, name: "Agilidad", desc: "+8% velocidad de movimiento por nivel" },
      { idx: 2, name: "Supervivencia", desc: "Mejora resistencia y curación" },
      { idx: 3, name: "Minería y Cultivo", desc: "Más recursos y cosecha extra" }
    ];
    defs.forEach(s => {
      const lvl = data.levels[s.idx] || 0;
      const cost = (lvl + 1) * 50;
      const row = document.createElement("div");
      row.className = "craft-row";
      row.innerHTML = `<span>${s.name} (Nv. ${lvl}/5)<small>${s.desc} · Coste: ${lvl >= 5 ? "MÁX" : `${cost} XP`}</small></span>`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = lvl >= 5 ? "Máx" : "Mejorar";
      btn.disabled = lvl >= 5 || (!creativeMode && data.xp < cost);
      btn.addEventListener("click", () => {
        if (window.voxelUpgradeSkill(s.idx)) {
          playSound("craft");
          renderSkillsPanel();
          toast(`${s.name} subida a nivel ${lvl + 1}`);
        }
      });
      row.appendChild(btn);
      list.appendChild(row);
    });
  }

  function openSkills() {
    if (!hasEnteredGame || !skillsPanel) return;
    closeAllModals();
    welcome.classList.add("hidden");
    document.exitPointerLock();
    keys.clear();
    firing = false;
    renderSkillsPanel();
    skillsPanel.classList.remove("hidden");
  }

  document.querySelector("#skills-open")?.addEventListener("click", openSkills);
  document.querySelector("#skills-close")?.addEventListener("click", () => {
    if (skillsPanel) skillsPanel.classList.add("hidden");
    if (hasEnteredGame) lockPointer();
  });

  function openForge() {
    if (!hasEnteredGame || !forgePanel) return;
    closeAllModals();
    welcome.classList.add("hidden");
    document.exitPointerLock();
    keys.clear();
    firing = false;
    renderForgePanel();
    forgePanel.classList.remove("hidden");
  }

  const creativeBlocksPanel = document.querySelector("#creative-blocks-panel");
  const creativeBlocksGrid = document.querySelector("#creative-blocks-grid");
  document.querySelector("#creative-blocks-open")?.addEventListener("click", () => {
    if (!creativeMode) return;
    creativeBlocksGrid.replaceChildren();
    blockTypes.forEach(b => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "creative-block-card";
      card.innerHTML = `<b>${b.icon}</b><span>${b.name}</span>`;
      card.addEventListener("click", () => {
        window.voxelAddBlocks(b.id, 64);
        selectedBlockType = b.id;
        chooseWeapon("block");
        saveQuickbarItem(`block-${b.id}`, selectedQuickSlot);
        creativeBlocksPanel.classList.add("hidden");
        renderInventory();
        toast(`${b.name} equipado`);
      });
      creativeBlocksGrid.appendChild(card);
    });
    creativeBlocksPanel.classList.remove("hidden");
  });
  document.querySelector("#creative-blocks-close")?.addEventListener("click", () => {
    creativeBlocksPanel.classList.add("hidden");
  });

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
    state = JSON.parse(window.voxelTick(0, 0, yaw));
    spawnInitialVehicles();
      spawnMobs();
    renderWorld();
    renderBindings();
    quickbarItemKeys = quickbarItemKeys.map(key => key === "tool-47" ? "" : key);
    try { localStorage.setItem("voxel-quickbar-items", JSON.stringify(quickbarItemKeys)); } catch (e) {}
    renderInventory();
    activateQuickSlot(0);
    updateSurvivalHud();
    loadSavedSkin();
    requestAnimationFrame(frame);
  };
})();
