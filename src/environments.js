import * as THREE from "three";

export const ENVIRONMENTS = [
  {
    id: "mercury", name: "MERCURY", title: "SCORCHED BATTLEFIELD", description: "Sun-blasted regolith, crater ridges, and a fractured forward outpost.",
    unlockKills: 180, difficulty: "HIGH", enemyBrief: "Rogues · Hunters · Heavy units", enemyPool: ["runner", "stalker", "brute"], bossName: "THE SUNWARDEN",
    visual: "desert", sky: 0x170d0a, fog: 0x28130b, fogDensity: 0.012, floor: 0x302018, grid: 0xb45a2e, light: 0xff9a52, accent: 0xff783f, bossPattern: "fan", phaseTwoPattern: "radial",
    planetBase: 0x6d4332, planetAlt: 0xd49a5e, hazard: { label: "SOLAR FLARE", type: "damage", damage: 12 },
  },
  {
    id: "venus", name: "VENUS", title: "VOLCANIC FRONT", description: "Sulfur haze rolls over lava vents and abandoned pressure stations.",
    unlockKills: 260, difficulty: "HIGH", enemyBrief: "Rogues · Heavy units · Drones", enemyPool: ["runner", "brute", "spitter"], bossName: "THE CINDER TITAN",
    visual: "volcanic", sky: 0x260d08, fog: 0x391409, fogDensity: 0.022, floor: 0x38170f, grid: 0xff5d24, light: 0xff8a30, accent: 0xff491d, bossPattern: "fan", phaseTwoPattern: "radial",
    planetBase: 0x9b491e, planetAlt: 0xe7a34d, hazard: { label: "LAVA ERUPTION", type: "damage", damage: 14 },
  },
  {
    id: "earth", name: "EARTH", title: "RUINED EARTH", description: "A shattered city perimeter under a restless blue atmosphere.",
    unlockKills: 0, difficulty: "STANDARD", enemyBrief: "All known enemy classes", enemyPool: ["runner", "stalker", "brute", "spitter"], bossName: "THE RAVAGER",
    visual: "temperate", sky: 0x07121b, fog: 0x101c22, fogDensity: 0.014, floor: 0x202823, grid: 0x4c9f8a, light: 0x79dcb5, accent: 0x69e4c4, bossPattern: "aimed", phaseTwoPattern: "fan",
    planetBase: 0x14568b, planetAlt: 0x5b9c50, hazard: { label: "DAY / NIGHT CYCLE", type: "cycle", damage: 0 },
  },
  {
    id: "mars", name: "MARS", title: "RED PLANET COMBAT ZONE", description: "Dust fronts sweep a canyon research site beneath Phobos and Deimos.",
    unlockKills: 120, difficulty: "STANDARD", enemyBrief: "Rogues · Hunters · Drones", enemyPool: ["runner", "stalker", "spitter"], bossName: "THE DUST REAVER",
    visual: "desert", sky: 0x1d0d0a, fog: 0x3a1810, fogDensity: 0.018, floor: 0x49271d, grid: 0xb35a3d, light: 0xff8055, accent: 0xff7a56, bossPattern: "fan", phaseTwoPattern: "aimed",
    planetBase: 0x8d3c28, planetAlt: 0xd77947, hazard: { label: "DUST FRONT", type: "storm", damage: 0 },
  },
  {
    id: "jupiter", name: "JUPITER ORBIT", title: "ORBITAL PLATFORM", description: "A fortified moon platform hangs beneath Jupiter's banded storm.",
    unlockKills: 600, difficulty: "HIGH", enemyBrief: "Rogues · Hunters · Drones · Heavy units", enemyPool: ["runner", "stalker", "spitter", "brute"], bossName: "THE RED SPOT",
    visual: "gas", sky: 0x0b1020, fog: 0x13182a, fogDensity: 0.008, floor: 0x222334, grid: 0x8176b8, light: 0xffc28a, accent: 0xffa962, bossPattern: "radial", phaseTwoPattern: "fan",
    planetBase: 0x885738, planetAlt: 0xe6bb83, hazard: { label: "ORBITAL DEBRIS", type: "damage", damage: 11 },
  },
  {
    id: "saturn", name: "SATURN RINGS", title: "RING-SIDE BATTLEFIELD", description: "Ice and rock sweep past a string of exposed orbital platforms.",
    unlockKills: 800, difficulty: "HIGH", enemyBrief: "Rogues · Hunters · Drones · Heavy units", enemyPool: ["runner", "spitter", "stalker", "brute"], bossName: "THE RING BREAKER",
    visual: "gas", sky: 0x0d111d, fog: 0x171b28, fogDensity: 0.008, floor: 0x28252b, grid: 0xc49b67, light: 0xf2d0a0, accent: 0xe5bd79, bossPattern: "radial", phaseTwoPattern: "aimed",
    planetBase: 0x9b7955, planetAlt: 0xd6c197, hazard: { label: "RING SHARDS", type: "damage", damage: 10 },
  },
  {
    id: "uranus", name: "URANUS", title: "FROZEN RESEARCH SITE", description: "Blue ice spires surround a silent station in a freezing haze.",
    unlockKills: 1050, difficulty: "EXPERT", enemyBrief: "Rogues · Hunters · Drones · Heavy units", enemyPool: ["runner", "stalker", "spitter", "brute"], bossName: "THE CRYO WARDEN",
    visual: "ice", sky: 0x071a22, fog: 0x0e2830, fogDensity: 0.018, floor: 0x19313a, grid: 0x5cc5d0, light: 0x8be9ef, accent: 0x63dce5, bossPattern: "fan", phaseTwoPattern: "radial",
    planetBase: 0x267d91, planetAlt: 0x8fd8d0, hazard: { label: "CRYO BURST", type: "slow", damage: 0 },
  },
  {
    id: "neptune", name: "NEPTUNE", title: "DEEP BLUE STORM", description: "A storm-wracked outpost faces the distant blue giant and its moons.",
    unlockKills: 1300, difficulty: "EXPERT", enemyBrief: "Drones · Hunters · Rogue soldiers", enemyPool: ["runner", "spitter", "stalker"], bossName: "THE DEEP CURRENT",
    visual: "ice", sky: 0x050b20, fog: 0x101b47, fogDensity: 0.02, floor: 0x121d38, grid: 0x4869df, light: 0x5f91ff, accent: 0x5482ff, bossPattern: "aimed", phaseTwoPattern: "radial",
    planetBase: 0x153994, planetAlt: 0x4b8ce0, hazard: { label: "DARK STORM", type: "storm", damage: 0 },
  },
  {
    id: "moon", name: "MOON BASE", title: "LUNAR MILITARY BASE", description: "A cratered landing zone with a rover, a shielded base, and Earthrise.",
    unlockKills: 100, difficulty: "STANDARD", enemyBrief: "Rogues · Drones · Hunters", enemyPool: ["runner", "spitter", "stalker"], bossName: "THE LUNAR EXECUTOR",
    visual: "crater", sky: 0x070b16, fog: 0x121722, fogDensity: 0.006, floor: 0x262b31, grid: 0x74818d, light: 0xc8d7e8, accent: 0x9bbbe0, bossPattern: "aimed", phaseTwoPattern: "fan",
    planetBase: 0x535960, planetAlt: 0xa2a8ad, hazard: { label: "LOW GRAVITY", type: "low-gravity", damage: 0 },
  },
  {
    id: "asteroids", name: "ASTEROID BELT", title: "MINING FRONTIER", description: "A mining route threads through drifting stone and broken machinery.",
    unlockKills: 420, difficulty: "HIGH", enemyBrief: "Rogues · Hunters · Drones · Heavy units", enemyPool: ["runner", "spitter", "brute", "stalker"], bossName: "THE MINING COLOSSUS",
    visual: "asteroid", sky: 0x080c17, fog: 0x101522, fogDensity: 0.006, floor: 0x20242d, grid: 0x697b9a, light: 0xa8c3e8, accent: 0x80aaff, bossPattern: "radial", phaseTwoPattern: "fan",
    planetBase: 0x29354a, planetAlt: 0x68758b, hazard: { label: "IMPACT ZONE", type: "damage", damage: 13 },
  },
  {
    id: "alien", name: "ALIEN PLANET", title: "BIOLUMINESCENT WILDS", description: "Ancient structures and luminous growth conceal a toxic ecosystem.",
    unlockKills: 1600, difficulty: "EXPERT", enemyBrief: "Rogues · Hunters · Drones · Heavy units", enemyPool: ["runner", "stalker", "spitter", "brute"], bossName: "THE ROOT MIND",
    visual: "alien", sky: 0x110b24, fog: 0x211431, fogDensity: 0.016, floor: 0x1d202c, grid: 0x9a56d2, light: 0xb786ff, accent: 0x73f0c4, bossPattern: "fan", phaseTwoPattern: "radial",
    planetBase: 0x42276e, planetAlt: 0x4ac99e, hazard: { label: "TOXIC BLOOM", type: "damage", damage: 10 },
  },
  {
    id: "blackhole", name: "BLACK HOLE", title: "EVENT HORIZON", description: "A derelict platform circles a singularity and its violent accretion disk.",
    unlockKills: 2400, difficulty: "NIGHTMARE", enemyBrief: "All known enemy classes", enemyPool: ["runner", "stalker", "brute", "spitter"], bossName: "THE HORIZON",
    visual: "blackhole", sky: 0x07030d, fog: 0x100718, fogDensity: 0.009, floor: 0x19111f, grid: 0x9b47ca, light: 0xc86dff, accent: 0xff69d4, bossPattern: "radial", phaseTwoPattern: "fan",
    planetBase: 0x190b23, planetAlt: 0x6c2b9e, hazard: { label: "TIDAL PULL", type: "gravity", damage: 0 },
  },
  {
    id: "station", name: "SPACE STATION", title: "ORBITAL SECURITY DECK", description: "A modular defense deck looks out across a crowded starfield.",
    unlockKills: 1900, difficulty: "EXPERT", enemyBrief: "Rogues · Drones · Heavy units", enemyPool: ["runner", "spitter", "brute"], bossName: "THE SECURITY CORE",
    visual: "station", sky: 0x050a14, fog: 0x101721, fogDensity: 0.008, floor: 0x1b252c, grid: 0x54aeb3, light: 0x75e3dd, accent: 0x64e4df, bossPattern: "fan", phaseTwoPattern: "radial",
    planetBase: 0x1c4268, planetAlt: 0x658bb0, hazard: { label: "SECURITY SWEEP", type: "damage", damage: 12 },
  },
];

export const ENVIRONMENT_BY_ID = Object.fromEntries(ENVIRONMENTS.map((environment) => [environment.id, environment]));

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function rgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function createPlanetTexture(environment) {
  const width = 256;
  const height = 128;
  const data = new Uint8Array(width * height * 4);
  const base = rgb(environment.planetBase);
  const alt = rgb(environment.planetAlt);
  const red = rgb(environment.visual === "gas" ? 0xb94f35 : environment.accent);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const v = y / height;
      const noise = Math.sin(u * 39 + Math.sin(v * 21) * 3) * 0.18
        + Math.cos(v * 57 + Math.sin(u * 13) * 2) * 0.14
        + Math.sin((u + v) * 91) * 0.1;
      let mix = Math.max(0, Math.min(1, 0.5 + noise));

      if (environment.visual === "gas") {
        mix = Math.max(0, Math.min(1, 0.48 + Math.sin(v * 82 + Math.sin(u * 12) * 2.8) * 0.34 + noise * 0.5));
        const stormX = (u - 0.7) / 0.105;
        const stormY = (v - 0.53) / 0.13;
        if (environment.id === "jupiter" && stormX * stormX + stormY * stormY < 1) {
          mix = 0.82;
        }
      } else if (environment.visual === "temperate") {
        mix = Math.sin(u * 15 + Math.sin(v * 19) * 2) + Math.cos(v * 24 + Math.sin(u * 11)) + noise > 0.65 ? 0.92 : 0.05;
        if (v < 0.11 || v > 0.89) mix = 0.8;
      } else if (environment.visual === "ice") {
        mix = Math.max(0.35, mix);
      } else if (environment.visual === "crater") {
        const crater = Math.sin(u * 37 + Math.sin(v * 23) * 2) * Math.cos(v * 44);
        mix = Math.max(0, Math.min(1, 0.36 + crater * 0.32 + noise * 0.6));
      }

      const offset = (y * width + x) * 4;
      const tint = environment.id === "jupiter" && mix > 0.78 ? red : alt;
      data[offset] = Math.round(base[0] * (1 - mix) + tint[0] * mix);
      data[offset + 1] = Math.round(base[1] * (1 - mix) + tint[1] * mix);
      data[offset + 2] = Math.round(base[2] * (1 - mix) + tint[2] * mix);
      data[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function addModule(group, x, z, color, size = 1) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.35 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.4 * size, 1 * size, 1.8 * size), material);
  hull.position.set(x, 0.5 * size, z);
  group.add(hull);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.9 * size, 0.14 * size, 0.8 * size), new THREE.MeshBasicMaterial({ color: 0x71f2dc }));
  top.position.set(x, 1.08 * size, z);
  group.add(top);
}

export class EnvironmentScene {
  constructor(environmentId, radius) {
    this.data = ENVIRONMENT_BY_ID[environmentId] || ENVIRONMENT_BY_ID.earth;
    this.radius = radius;
    this.root = new THREE.Group();
    this.skyRoot = new THREE.Group();
    this.planet = null;
    this.accents = [];
    this.orbitals = [];
    this.hazardZones = [];
    this.weather = null;
    this.createSky();
    this.createTerrain();
    this.createHazards();
  }

  createSky() {
    const random = seeded(this.data.id.length * 671 + this.data.unlockKills + 1);
    const positions = new Float32Array(560 * 3);
    for (let index = 0; index < 560; index += 1) {
      positions[index * 3] = (random() - 0.5) * 210;
      positions[index * 3 + 1] = (random() - 0.5) * 150;
      positions[index * 3 + 2] = -36 - random() * 95;
    }
    const starsGeometry = new THREE.BufferGeometry();
    starsGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(starsGeometry, new THREE.PointsMaterial({
      color: 0xd7e9ff,
      size: 0.3,
      transparent: true,
      opacity: 0.8,
      depthTest: false,
      fog: false,
      sizeAttenuation: true,
    }));
    stars.renderOrder = -20;
    this.skyRoot.add(stars);
    this.accents.push(stars);

    if (this.data.visual === "blackhole") {
      const voidSphere = new THREE.Mesh(
        new THREE.SphereGeometry(16, 36, 24),
        new THREE.MeshBasicMaterial({ color: 0x03010a, depthTest: false, depthWrite: false, fog: false }),
      );
      voidSphere.position.set(0, 15, -72);
      voidSphere.renderOrder = -10;
      this.skyRoot.add(voidSphere);
      this.planet = voidSphere;
      this.addSkyRing(19, 27, this.data.accent, 0.78, new THREE.Vector3(1.05, 0.1, 0.16));
      this.addSkyRing(29, 34, 0x7137b7, 0.35, new THREE.Vector3(0.95, -0.18, 0.3));
      return;
    }

    const planetGroup = new THREE.Group();
    const texture = createPlanetTexture(this.data);
    const radius = this.data.visual === "gas" ? 21 : 16;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 36, 24),
      new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.82,
        metalness: 0.02,
        emissive: 0xffffff,
        emissiveMap: texture,
        emissiveIntensity: 0.68,
        depthTest: false,
        depthWrite: false,
        fog: false,
      }),
    );
    sphere.renderOrder = -10;
    planetGroup.add(sphere);
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.08, 32, 20),
      new THREE.MeshBasicMaterial({
        color: this.data.accent,
        transparent: true,
        opacity: 0.12,
        side: THREE.BackSide,
        depthTest: false,
        depthWrite: false,
        fog: false,
      }),
    );
    atmosphere.renderOrder = -9;
    planetGroup.add(atmosphere);
    planetGroup.position.set(0, this.data.visual === "gas" ? 21 : 18, this.data.visual === "gas" ? -110 : -100);
    this.skyRoot.add(planetGroup);
    this.planet = planetGroup;
    this.accents.push(atmosphere);

    if (this.data.id === "saturn") this.addSkyRing(radius + 5, radius + 16, 0xd4c19b, 0.72, new THREE.Vector3(0.82, 0.2, 0.22));
    if (this.data.id === "mars") {
      this.addSkyMoon(-30, 2, -69, 2.2, 0xb88770);
      this.addSkyMoon(34, 27, -98, 1.15, 0x867c73);
    }
    if (this.data.id === "moon") this.addSkyMoon(29, 19, -94, 10, 0x438bd5, -7);
    if (this.data.id === "neptune") this.addSkyRing(25, 30, 0x7d9de8, 0.16, new THREE.Vector3(1.2, 0.2, 0.15));
  }

  addSkyMoon(x, y, z, radius, color, renderOrder = -11) {
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 16, 12),
      new THREE.MeshStandardMaterial({ color, roughness: 0.94, emissive: color, emissiveIntensity: 0.22, depthTest: false, depthWrite: false, fog: false }),
    );
    moon.position.set(x, y, z);
    moon.renderOrder = renderOrder;
    this.skyRoot.add(moon);
  }

  addSkyRing(inner, outer, color, opacity, rotation) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 96),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false }),
    );
    ring.position.copy(this.planet?.position || new THREE.Vector3(0, 15, -76));
    ring.rotation.set(rotation.x, rotation.y, rotation.z);
    ring.renderOrder = -8;
    this.skyRoot.add(ring);
    this.accents.push(ring);
  }

  createTerrain() {
    const random = seeded(this.data.id.length * 187 + this.data.unlockKills + 23);
    const rocks = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: this.data.floor, roughness: 0.95, metalness: 0.08 }),
      32,
    );
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const color = new THREE.Color();
    for (let index = 0; index < rocks.count; index += 1) {
      const angle = random() * Math.PI * 2;
      const distance = this.radius * (0.66 + random() * 0.27);
      position.set(Math.cos(angle) * distance, 0.2 + random() * 0.42, Math.sin(angle) * distance);
      scale.set(0.6 + random() * 1.6, 0.35 + random() * 1.35, 0.55 + random() * 1.5);
      euler.set(random() * 0.4, random() * Math.PI, random() * 0.4);
      rotation.setFromEuler(euler);
      matrix.compose(position, rotation, scale);
      rocks.setMatrixAt(index, matrix);
      color.setHex(this.data.visual === "ice" ? 0x7bbec5 : this.data.floor);
      color.offsetHSL(0, 0, (random() - 0.5) * 0.22);
      rocks.setColorAt(index, color);
    }
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    this.root.add(rocks);

    if (["temperate", "desert", "volcanic", "crater", "gas", "asteroid", "station"].includes(this.data.visual)) this.createOutpost(random);
    if (this.data.visual === "crater" || this.data.id === "mercury" || this.data.id === "mars") this.createCraters(random);
    if (this.data.visual === "ice") this.createIce();
    if (this.data.visual === "alien") this.createAlienGrowth(random);
    if (this.data.visual === "volcanic") this.createLava(random);
    if (this.data.visual === "gas" || this.data.visual === "asteroid") this.createOrbitDebris(random);
    if (this.data.visual === "station") this.createStation();
    if (this.data.visual === "temperate") this.createRuins();
    if (this.data.visual === "temperate") this.createVegetation(random);
    if (this.data.visual === "blackhole") this.createStation();
    if (this.data.hazard?.type === "storm") this.createWeather(random);
  }

  createOutpost(random) {
    for (let index = 0; index < 4; index += 1) {
      const angle = index * Math.PI / 2 + 0.4;
      const distance = this.radius * (0.78 + random() * 0.06);
      addModule(this.root, Math.cos(angle) * distance, Math.sin(angle) * distance, this.data.floor, 0.9 + random() * 0.45);
    }
  }

  createCraters(random) {
    const material = new THREE.MeshBasicMaterial({ color: this.data.accent, transparent: true, opacity: 0.12, side: THREE.DoubleSide });
    for (let index = 0; index < 7; index += 1) {
      const angle = random() * Math.PI * 2;
      const distance = 9 + random() * 15;
      const radius = 1.3 + random() * 2.3;
      const crater = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius, 36), material);
      crater.rotation.x = -Math.PI / 2;
      crater.position.set(Math.cos(angle) * distance, 0.025, Math.sin(angle) * distance);
      this.root.add(crater);
    }
  }

  createIce() {
    const mesh = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: this.data.accent, roughness: 0.28, metalness: 0.32, emissive: this.data.accent, emissiveIntensity: 0.14 }),
      20,
    );
    const random = seeded(this.data.unlockKills + 920);
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < mesh.count; index += 1) {
      const angle = random() * Math.PI * 2;
      const distance = 16 + random() * 11;
      const position = new THREE.Vector3(Math.cos(angle) * distance, 0.8 + random() * 1.6, Math.sin(angle) * distance);
      const scale = new THREE.Vector3(0.45 + random(), 0.8 + random() * 2.2, 0.45 + random());
      const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 0.2, random() * 6, random() * 0.2));
      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(index, matrix);
    }
    this.root.add(mesh);
  }

  createAlienGrowth(random) {
    const plant = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.5, 2.7, 6),
      new THREE.MeshStandardMaterial({ color: 0x553b83, roughness: 0.8, emissive: 0x2a1152, emissiveIntensity: 0.3 }),
      15,
    );
    const pods = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.38, 1),
      new THREE.MeshBasicMaterial({ color: 0x69f3c7 }),
      15,
    );
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < 15; index += 1) {
      const angle = random() * Math.PI * 2;
      const distance = 15 + random() * 12;
      const x = Math.cos(angle) * distance;
      const z = Math.sin(angle) * distance;
      matrix.compose(new THREE.Vector3(x, 1.1, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, random() * 6, 0)), new THREE.Vector3(0.8, 0.8 + random(), 0.8));
      plant.setMatrixAt(index, matrix);
      matrix.compose(new THREE.Vector3(x + 0.25, 2.2 + random() * 0.5, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
      pods.setMatrixAt(index, matrix);
    }
    this.root.add(plant, pods);
  }

  createLava(random) {
    const material = new THREE.MeshBasicMaterial({ color: this.data.accent, transparent: true, opacity: 0.22, side: THREE.DoubleSide });
    for (let index = 0; index < 5; index += 1) {
      const angle = random() * Math.PI * 2;
      const distance = 13 + random() * 12;
      const fissure = new THREE.Mesh(new THREE.CircleGeometry(1.5 + random() * 2.2, 20), material);
      fissure.rotation.x = -Math.PI / 2;
      fissure.scale.set(1.8, 0.65, 1);
      fissure.position.set(Math.cos(angle) * distance, 0.02, Math.sin(angle) * distance);
      this.root.add(fissure);
    }
  }

  createOrbitDebris(random) {
    const debris = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.7, 0),
      new THREE.MeshStandardMaterial({ color: 0x727078, roughness: 0.94, metalness: 0.2 }),
      18,
    );
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < debris.count; index += 1) {
      const angle = random() * Math.PI * 2;
      const distance = 15 + random() * 13;
      const pos = new THREE.Vector3(Math.cos(angle) * distance, 1.1 + random() * 3, Math.sin(angle) * distance);
      const scale = new THREE.Vector3(0.45 + random() * 0.9, 0.4 + random(), 0.45 + random());
      matrix.compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 6, random() * 6, random() * 6)), scale);
      debris.setMatrixAt(index, matrix);
    }
    this.root.add(debris);
    this.orbitals.push(debris);
  }

  createStation() {
    const spine = new THREE.Mesh(new THREE.BoxGeometry(13, 0.55, 2.4), new THREE.MeshStandardMaterial({ color: 0x46525c, metalness: 0.72, roughness: 0.43 }));
    spine.position.set(0, 3.4, -22);
    this.root.add(spine);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 7.5), new THREE.MeshStandardMaterial({ color: 0x263942, metalness: 0.68, roughness: 0.48 }));
      wing.position.set(side * 7.5, 2.8, -22);
      this.root.add(wing);
      const light = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 6.4), new THREE.MeshBasicMaterial({ color: this.data.accent }));
      light.position.set(side * 7.5, 3.02, -22);
      this.root.add(light);
    }
    this.accents.push(spine);
  }

  createRuins() {
    const random = seeded(441);
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({ color: 0x343b3c, roughness: 0.96, metalness: 0.12 });
    const buildings = new THREE.InstancedMesh(geometry, material, 12);
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < buildings.count; index += 1) {
      const angle = random() * Math.PI * 2;
      const distance = 14 + random() * 11;
      const pos = new THREE.Vector3(Math.cos(angle) * distance, 1 + random() * 1.6, Math.sin(angle) * distance);
      const scale = new THREE.Vector3(1.2 + random() * 2, 2 + random() * 4, 1.3 + random() * 2.2);
      matrix.compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, random() * 6, (random() - 0.5) * 0.18)), scale);
      buildings.setMatrixAt(index, matrix);
    }
    this.root.add(buildings);
  }

  createVegetation(random) {
    const trunks = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.09, 0.16, 1.4, 5),
      new THREE.MeshStandardMaterial({ color: 0x4f4432, roughness: 0.94 }),
      10,
    );
    const crowns = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.8, 2.5, 6),
      new THREE.MeshStandardMaterial({ color: 0x557c58, roughness: 0.88 }),
      10,
    );
    const matrix = new THREE.Matrix4();
    for (let index = 0; index < trunks.count; index += 1) {
      const angle = random() * Math.PI * 2;
      const distance = 15 + random() * 12;
      const x = Math.cos(angle) * distance;
      const z = Math.sin(angle) * distance;
      matrix.compose(new THREE.Vector3(x, 0.7, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
      trunks.setMatrixAt(index, matrix);
      matrix.compose(new THREE.Vector3(x, 2.4, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, random() * 6, 0)), new THREE.Vector3(0.75, 0.75 + random() * 0.6, 0.75));
      crowns.setMatrixAt(index, matrix);
    }
    this.root.add(trunks, crowns);
  }

  createWeather(random) {
    const positions = new Float32Array(120 * 3);
    for (let index = 0; index < 120; index += 1) {
      positions[index * 3] = (random() - 0.5) * 60;
      positions[index * 3 + 1] = random() * 15;
      positions[index * 3 + 2] = (random() - 0.5) * 60;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.weather = new THREE.Points(geometry, new THREE.PointsMaterial({
      color: this.data.accent,
      size: this.data.id === "mars" ? 0.17 : 0.11,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }));
    this.root.add(this.weather);
  }

  createHazards() {
    if (!this.data.hazard || this.data.hazard.type === "cycle" || this.data.hazard.type === "storm" || this.data.hazard.type === "low-gravity" || this.data.hazard.type === "gravity") return;
    const random = seeded(this.data.unlockKills + 231);
    const color = this.data.hazard.type === "slow" ? 0x6cdff0 : this.data.accent;
    for (let index = 0; index < 3; index += 1) {
      const angle = (index / 3) * Math.PI * 2 + random() * 0.7;
      const distance = 12 + random() * 8;
      const position = new THREE.Vector3(Math.cos(angle) * distance, 0.03, Math.sin(angle) * distance);
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(2.4, 32),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.copy(position);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(2.3, 2.48, 36),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.copy(position).setY(0.06);
      this.root.add(disc, ring);
      this.hazardZones.push({ position, radius: 2.4, disc, ring, phase: index * 4 });
    }
  }

  attach(scene, camera) {
    scene.add(this.root);
    camera.add(this.skyRoot);
  }

  update(delta, elapsed) {
    if (this.planet) this.planet.rotation.y += delta * (this.data.visual === "blackhole" ? 0.002 : 0.012);
    for (const orbital of this.orbitals) orbital.rotation.y += delta * 0.018;
    for (const accent of this.accents) {
      if (accent.geometry?.type === "RingGeometry") accent.rotation.z += delta * 0.018;
    }
    if (this.weather) {
      const positions = this.weather.geometry.attributes.position.array;
      const drift = this.data.id === "mars" ? 4.5 : 1.2;
      for (let index = 0; index < positions.length; index += 3) {
        positions[index] += delta * drift;
        positions[index + 2] += delta * drift * 0.4;
        if (positions[index] > 30) positions[index] = -30;
        if (positions[index + 2] > 30) positions[index + 2] = -30;
      }
      this.weather.geometry.attributes.position.needsUpdate = true;
    }

    const activeZones = [];
    for (const zone of this.hazardZones) {
      const phase = (elapsed + zone.phase) % 12;
      const warning = phase < 1.6;
      const active = phase >= 1.6 && phase < 3.3;
      zone.disc.material.opacity = warning ? 0.13 + Math.sin(elapsed * 12) * 0.06 : active ? 0.25 : 0;
      zone.ring.material.opacity = warning ? 0.65 : active ? 0.92 : 0;
      zone.ring.scale.setScalar(warning ? 0.96 + Math.sin(elapsed * 8) * 0.04 : active ? 1.04 : 1);
      if (!active) zone.notified = false;
      if (active) activeZones.push(zone);
    }
    return activeZones;
  }

  dispose() {
    const materials = new Set();
    const geometries = new Set();
    const textures = new Set();
    for (const root of [this.root, this.skyRoot]) {
      root.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) {
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
            materials.add(material);
            if (material.map) textures.add(material.map);
          }
        }
      });
    }
    for (const geometry of geometries) geometry.dispose();
    for (const texture of textures) texture.dispose();
    for (const material of materials) material.dispose();
    this.root.removeFromParent();
    this.skyRoot.removeFromParent();
  }
}
