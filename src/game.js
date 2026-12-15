import * as THREE from "three";
import { createEnemyModel, createPlayerModel, createWeaponModel } from "./models.js";
import { ENVIRONMENT_BY_ID, EnvironmentScene } from "./environments.js";

const ARENA_RADIUS = 29;
const ENEMY_LIMIT = 90;
const CRYSTAL_LIMIT = 75;
const COLORS = [0x70f6d2, 0x7d8cff, 0xff6d9d, 0xffc857];
const GRAPHICS_PIXEL_RATIOS = { low: 0.9, medium: 1.25, high: 1.6 };

const UPGRADE_POOL = [
  { id: "rapid", icon: "➶", name: "OVERDRIVE", tag: "WEAPON SYSTEM", description: "Fire 24% faster.", apply: (p) => { p.fireRate *= 0.76; } },
  { id: "damage", icon: "✦", name: "HOT LOAD", tag: "WEAPON SYSTEM", description: "Deal 35% more damage.", apply: (p) => { p.damage *= 1.35; } },
  { id: "speed", icon: "↗", name: "AFTERBURN", tag: "MOBILITY", description: "Move 14% faster.", apply: (p) => { p.speed *= 1.14; } },
  { id: "vitality", icon: "♥", name: "SECOND WIND", tag: "SURVIVAL", description: "Restore 32 health and raise max health by 12.", apply: (p) => { p.maxHealth += 12; p.health = Math.min(p.maxHealth, p.health + 32); } },
  { id: "regen", icon: "✚", name: "NANITE SKIN", tag: "SURVIVAL", description: "Regenerate 0.8 health every second.", apply: (p) => { p.regen += 0.8; } },
  { id: "blast", icon: "◎", name: "SINGULARITY", tag: "AREA DAMAGE", description: "Every 8 seconds, blast nearby enemies.", apply: (p) => { p.blasts += 1; } },
  { id: "lightning", icon: "ϟ", name: "ARC CHAIN", tag: "ELEMENTAL", description: "Every 5 seconds, zap the nearest foe.", apply: (p) => { p.lightning += 1; } },
  { id: "shield", icon: "⬡", name: "PHASE SHIELD", tag: "SURVIVAL", description: "Take 18% less damage.", apply: (p) => { p.armor = Math.min(0.65, p.armor + 0.18); } },
  { id: "split", icon: "⤴", name: "FORKED PATH", tag: "WEAPON SYSTEM", description: "Fire two extra angled shots.", apply: (p) => { p.projectileSplit = Math.min(3, p.projectileSplit + 1); } },
  { id: "critical", icon: "✹", name: "DEAD CENTER", tag: "WEAPON SYSTEM", description: "20% chance to deal double damage.", apply: (p) => { p.crit += 0.2; } },
];

const ENEMY_TYPES = {
  runner: { health: 26, speed: 4.25, damage: 8, radius: 0.6, color: 0xff5574, xp: 3 },
  stalker: { health: 42, speed: 2.8, damage: 11, radius: 0.82, color: 0x9875ff, xp: 5 },
  brute: { health: 140, speed: 1.65, damage: 20, radius: 1.25, color: 0xffa442, xp: 12 },
  spitter: { health: 48, speed: 1.8, damage: 8, radius: 0.72, color: 0x54d890, xp: 7 },
  boss: { health: 1100, speed: 1.3, damage: 28, radius: 2.1, color: 0xff3d6c, xp: 75 },
};

const WEAPONS = {
  pulse: { name: "PULSE CARBINE", damage: 1, fireRate: 1, speed: 20, color: 0x67f7de, spread: 0, pierce: 0, magazine: 30, reload: 1.55, projectiles: 1 },
  nova: { name: "HEAVY MACHINE GUN", damage: 1.5, fireRate: 1.28, speed: 17, color: 0xffb451, spread: 0.04, pierce: 1, magazine: 48, reload: 2.2, projectiles: 1 },
  arc: { name: "SNIPER ENERGY RIFLE", damage: 2.35, fireRate: 1.45, speed: 28, color: 0xa184ff, spread: 0.015, pierce: 2, magazine: 9, reload: 1.9, projectiles: 1 },
  void: { name: "PLASMA RIFLE", damage: 0.72, fireRate: 0.47, speed: 18, color: 0xfd6fbd, spread: 0.18, pierce: 0, magazine: 40, reload: 1.8, projectiles: 1 },
  shotgun: { name: "BREACH SHOTGUN", damage: 0.28, fireRate: 1.12, speed: 15, color: 0xff8557, spread: 0.31, pierce: 0, magazine: 8, reload: 1.85, projectiles: 8 },
  dual: { name: "TWIN PISTOLS", damage: 0.52, fireRate: 0.38, speed: 22, color: 0x62bbff, spread: 0.07, pierce: 0, magazine: 36, reload: 1.65, projectiles: 2 },
  laser: { name: "LASER CANNON", damage: 2.2, fireRate: 1.2, speed: 30, color: 0xff5478, spread: 0, pierce: 3, magazine: 16, reload: 2.15, projectiles: 1 },
  rocket: { name: "ROCKET LAUNCHER", damage: 3.8, fireRate: 1.85, speed: 12, color: 0xffc857, spread: 0.025, pierce: 0, magazine: 5, reload: 2.45, projectiles: 1, projectileScale: 2, explosionRadius: 3.5 },
};

const CHARACTERS = {
  runner: { name: "THE RUNNER", color: 0x62f5d2, unlock: 0 },
  phantom: { name: "THE PHANTOM", color: 0xb18cff, unlock: 180 },
  flare: { name: "THE FLARE", color: 0xffaa4c, unlock: 600 },
};

function makeMaterial(color, emissive = color, intensity = 0.25, roughness = 0.52) {
  return new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: intensity, roughness, metalness: 0.24 });
}

export class ChaosGame {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    const devicePixelRatio = window.devicePixelRatio || 1;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: devicePixelRatio <= 1.25,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.graphicsQuality = "medium";
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, GRAPHICS_PIXEL_RATIOS[this.graphicsQuality]));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x080b12);
    this.scene.fog = new THREE.FogExp2(0x080b12, 0.018);
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 130);
    this.camera.position.set(0, 17, 15);
    this.scene.add(this.camera);
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.pointerKnown = false;
    this.mouseAimUntil = 0;
    this.keys = new Set();
    this.environment = null;
    this.environmentId = "earth";
    this.environmentZones = [];
    this.environmentSlow = false;
    this.previewOrbit = 0;
    this.unlockedWeapons = new Set(["pulse"]);
    this.weaponAmmo = new Map();
    this.weaponReloads = new Map();
    this.clock = new THREE.Clock();
    this.running = false;
    this.stage = "menu";
    this.lastUiTime = 0;
    this.shake = 0;
    this.effectsTimer = { blast: 0, lightning: 0 };
    this.projectiles = [];
    this.projectilePool = [];
    this.hostileShots = [];
    this.hostileShotPool = [];
    this.enemies = [];
    this.crystals = [];
    this.crystalPool = [];
    this.particles = [];
    this.particlePool = [];
    this.movement = new THREE.Vector3();
    this.cameraTarget = new THREE.Vector3();
    this.cameraLook = new THREE.Vector3();
    this.cameraOffset = new THREE.Vector3(0, 14, 12.5);
    this.cameraLookOffset = new THREE.Vector3(0, 0.35, -1);
    this.crystalTarget = new THREE.Vector3();
    this.upAxis = new THREE.Vector3(0, 1, 0);
    this.elapsed = 0;
    this.lastUiTime = 0;
    this.wave = 1;
    this.kills = 0;
    this.streak = 0;
    this.streakTimer = 0;
    this.overdriveTimer = 0;
    this.level = 1;
    this.xp = 0;
    this.xpNext = 30;
    this.bossCount = 0;
    this.spawnTimer = 0;
    this.fireTimer = 0;
    this.dashCooldown = 0;
    this.invulnerable = 0;
    this.pickupMaterial = makeMaterial(0x70f6d2, 0x70f6d2, 1.4);
    this.enemyAuraGeometries = Object.fromEntries(
      Object.entries(ENEMY_TYPES).map(([type, data]) => [type, new THREE.TorusGeometry(data.radius * 1.25, 0.035, 4, 20)]),
    );
    this.projectileGeometry = new THREE.IcosahedronGeometry(0.16, 0);
    this.projectileTrailGeometry = new THREE.CylinderGeometry(0.012, 0.06, 0.72, 6);
    this.projectileTrailGeometry.rotateX(Math.PI / 2);
    this.crystalGeometry = new THREE.OctahedronGeometry(0.34, 0);
    this.particleGeometry = new THREE.IcosahedronGeometry(0.11, 0);
    this.projectileMaterials = Object.fromEntries(
      Object.entries(WEAPONS).map(([id, weapon]) => [id, new THREE.MeshBasicMaterial({ color: weapon.color, toneMapped: false })]),
    );
    this.projectileTrailMaterials = Object.fromEntries(
      Object.entries(WEAPONS).map(([id, weapon]) => [id, new THREE.MeshBasicMaterial({
        color: weapon.color,
        transparent: true,
        opacity: 0.48,
        toneMapped: false,
        depthWrite: false,
      })]),
    );
    this.hostileProjectileMaterial = new THREE.MeshBasicMaterial({ color: 0x69ff9c, toneMapped: false });
    this.sharedFloorMaterials = [makeMaterial(0x151b27, 0x102834, 0.16), makeMaterial(0x19202c, 0x181239, 0.16)];
    this.buildWorld();
    this.buildPlayer();
    this.bindInput();
    this.resize = () => this.onResize();
    window.addEventListener("resize", this.resize);
    this.animate();
  }

  buildWorld() {
    const ambient = new THREE.HemisphereLight(0x9caaff, 0x17121f, 1.35);
    this.scene.add(ambient);
    this.ambientLight = ambient;
    this.keyLight = new THREE.PointLight(0x60efcd, 38, 44, 2);
    this.keyLight.position.set(0, 9, 0);
    this.scene.add(this.keyLight);
    const rimLight = new THREE.PointLight(0x6a66ff, 30, 35, 2);
    rimLight.position.set(-12, 5, -12);
    this.scene.add(rimLight);
    this.rimLight = rimLight;

    const floor = new THREE.Mesh(new THREE.CircleGeometry(ARENA_RADIUS + 2, 64), this.sharedFloorMaterials[0]);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.08;
    this.scene.add(floor);
    this.floor = floor;
    const grid = new THREE.GridHelper(ARENA_RADIUS * 2, 42, 0x247367, 0x1a3039);
    grid.position.y = 0.015;
    grid.material.transparent = true;
    grid.material.opacity = 0.35;
    this.scene.add(grid);
    this.grid = grid;

    const boundary = new THREE.Mesh(new THREE.RingGeometry(ARENA_RADIUS - 0.12, ARENA_RADIUS + 0.06, 96), new THREE.MeshBasicMaterial({ color: 0x41bda6, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
    boundary.rotation.x = -Math.PI / 2;
    boundary.position.y = 0.035;
    this.scene.add(boundary);
    this.boundary = boundary;

    const pillarGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.6, 5);
    const pillarMat = makeMaterial(0x283140, 0x183f47, 0.48);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x55e9cb });
    const markers = new THREE.Group();
    for (let i = 0; i < 16; i += 1) {
      const angle = (i / 16) * Math.PI * 2;
      const radius = 23 + (i % 3) * 1.1;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(x, 1.3, z);
      markers.add(pillar);
      const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.4, 0.09), glowMat);
      beacon.position.set(x, 1.35, z);
      markers.add(beacon);
    }
    this.scene.add(markers);
    this.arenaMarkers = markers;

    this.arenaRings = [];
    for (let i = 0; i < 3; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(3.4 + i * 0.9, 0.025, 4, 72),
        new THREE.MeshBasicMaterial({ color: COLORS[i], transparent: true, opacity: 0.16 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.08 + i * 0.01;
      this.scene.add(ring);
      this.arenaRings.push(ring);
    }
    this.setEnvironment("earth");
  }

  buildPlayer() {
    this.player = {
      position: new THREE.Vector3(0, 0, 0),
      health: 100, maxHealth: 100, speed: 7.3, damage: 22, fireRate: 0.56,
      regen: 0, armor: 0, crit: 0, projectileSplit: 0, blasts: 0, lightning: 0,
      dash: new THREE.Vector3(), radius: 0.63, weapon: "pulse", character: "runner", ammo: 30, maxAmmo: 30, reloadTimer: 0,
    };
    const model = createPlayerModel(CHARACTERS.runner.color);
    this.playerGroup = model.group;
    this.playerGroup.scale.setScalar(1.1);
    this.playerBody = model.body;
    this.playerBodyMat = model.materials.armor;
    this.playerAccentMat = model.materials.accent;
    this.playerVisorMat = model.materials.visor;
    this.playerLegs = model.legs;
    this.playerWeapon = model.weapon;
    this.weaponRecoil = 0;
    this.muzzleTimer = 0;
    this.muzzleGeometry = new THREE.SphereGeometry(0.11, 8, 6);
    this.playerMuzzle = null;
    this.setPlayerWeapon("pulse", false);
    this.playerAura = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.035, 6, 28), new THREE.MeshBasicMaterial({ color: 0x62f5d2, transparent: true, opacity: 0.72 }));
    this.playerAura.rotation.x = Math.PI / 2;
    this.playerAura.position.y = 0.12;
    this.playerGroup.add(this.playerAura);
    this.scene.add(this.playerGroup);
    this.playerGlow = new THREE.PointLight(0x62f5d2, 8, 6, 2);
    this.playerGlow.position.y = 2.2;
    this.playerGroup.add(this.playerGlow);
    this.camera.position.set(0, 17, 15);
    this.camera.lookAt(0, 0.35, -1);
  }

  setPlayerWeapon(weaponId, notify = true, preserveAmmo = true) {
    if (!WEAPONS[weaponId]) return;
    if (this.playerWeapon) {
      if (preserveAmmo) {
        this.weaponAmmo.set(this.player.weapon, this.player.ammo);
        this.weaponReloads.set(this.player.weapon, this.player.reloadTimer);
      }
      this.playerGroup.remove(this.playerWeapon);
      for (const material of this.playerWeapon.userData.ownedMaterials || []) material.dispose();
    }
    if (this.playerMuzzle) this.playerMuzzle.material.dispose();
    this.playerWeapon = createWeaponModel(weaponId, CHARACTERS[this.player.character].color);
    this.playerWeapon.position.set(0.18, 1.27, -0.25);
    this.playerGroup.add(this.playerWeapon);
    this.player.weapon = weaponId;
    this.player.maxAmmo = WEAPONS[weaponId].magazine;
    this.player.ammo = this.weaponAmmo.has(weaponId) ? this.weaponAmmo.get(weaponId) : this.player.maxAmmo;
    this.player.reloadTimer = this.weaponReloads.get(weaponId) || 0;
    this.weaponSwitchTimer = 0.34;
    this.playerMuzzle = new THREE.Mesh(
      this.muzzleGeometry,
      new THREE.MeshBasicMaterial({ color: WEAPONS[weaponId].color, toneMapped: false }),
    );
    this.playerMuzzle.position.copy(this.playerWeapon.userData.muzzlePosition);
    this.playerMuzzle.visible = false;
    this.playerWeapon.add(this.playerMuzzle);
    if (notify) this.callbacks.onWeaponChange?.(WEAPONS[weaponId]);
  }

  cycleWeapon(direction = 1) {
    if (this.stage !== "playing") return;
    const available = Object.keys(WEAPONS).filter((id) => this.unlockedWeapons.has(id));
    if (available.length < 2) return;
    const current = available.indexOf(this.player.weapon);
    const next = (current + direction + available.length) % available.length;
    this.setPlayerWeapon(available[next]);
    this.callbacks.onSound?.("switch");
    this.emitStats(true);
  }

  startReload() {
    if (this.stage !== "playing" || this.player.reloadTimer > 0 || this.player.ammo === this.player.maxAmmo) return;
    this.player.reloadTimer = WEAPONS[this.player.weapon].reload;
    this.fireTimer = Math.max(this.fireTimer, 0.22);
    this.callbacks.onSound?.("reload");
    this.emitStats(true);
  }

  bindInput() {
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (event.repeat && ["escape", "p", "shift", "q", "r"].includes(key)) return;
      this.keys.add(key);
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
      if (key === "escape" || key === "p") this.callbacks.onPauseRequest?.();
      if (key === "shift") this.tryDash();
      if (key === "q") this.cycleWeapon();
      if (key === "r") this.startReload();
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.key.toLowerCase()));
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.touchMove = null;
    });
    this.canvas.addEventListener("pointermove", (event) => {
      if (this.stage !== "playing") return;
      this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
      this.pointerKnown = true;
      this.mouseAimUntil = this.elapsed + 2.5;
    });
    this.canvas.addEventListener("pointerdown", () => {
      if (this.stage === "playing") {
        this.pointerKnown = true;
        this.mouseAimUntil = this.elapsed + 2.5;
      }
    });
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, GRAPHICS_PIXEL_RATIOS[this.graphicsQuality]));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  setGraphicsQuality(quality) {
    if (!Object.hasOwn(GRAPHICS_PIXEL_RATIOS, quality)) return;
    this.graphicsQuality = quality;
    this.onResize();
  }

  start({ weapon = "pulse", character = "runner", unlockedWeapons = ["pulse"], environment = "earth" } = {}) {
    this.clearRun();
    this.keys.clear();
    this.touchMove = null;
    this.setEnvironment(environment);
    this.unlockedWeapons = new Set(unlockedWeapons.filter((id) => WEAPONS[id]));
    this.player.weapon = WEAPONS[weapon] ? weapon : "pulse";
    this.unlockedWeapons.add(this.player.weapon);
    this.player.character = CHARACTERS[character] ? character : "runner";
    this.setPlayerWeapon(this.player.weapon, false, false);
    this.playerBodyMat.color.setHex(CHARACTERS[this.player.character].color);
    this.playerBodyMat.emissive.setHex(CHARACTERS[this.player.character].color);
    this.playerAccentMat.color.setHex(CHARACTERS[this.player.character].color);
    this.playerAccentMat.emissive.setHex(CHARACTERS[this.player.character].color);
    this.playerVisorMat.emissive.setHex(CHARACTERS[this.player.character].color);
    this.playerAura.material.color.setHex(CHARACTERS[this.player.character].color);
    this.playerGlow.color.setHex(CHARACTERS[this.player.character].color);
    this.player.health = this.player.maxHealth;
    this.player.position.set(0, 0, 0);
    this.pointerKnown = false;
    this.mouseAimUntil = 0;
    this.playerGroup.position.set(0, 0, 0);
    this.playerGroup.rotation.set(0, 0, 0);
    this.playerBody.rotation.set(0, 0, 0);
    this.playerLegs.forEach((leg) => leg.rotation.set(0, 0, 0));
    this.playerWeapon.rotation.set(0, 0, 0);
    this.stage = "playing";
    this.running = true;
    this.clock.getDelta();
    this.callbacks.onStage?.("playing");
    this.emitStats(true);
  }

  clearRun() {
    for (const enemy of this.enemies) {
      this.removeEnemy(enemy);
      this.scene.remove(enemy.mesh);
      enemy.material.dispose();
      enemy.aura.material.dispose();
    }
    for (const item of this.crystals) {
      item.mesh.visible = false;
      this.crystalPool.push(item);
    }
    for (const item of this.projectiles) {
      item.mesh.visible = false;
      item.hit.clear();
      this.projectilePool.push(item);
    }
    for (const item of this.hostileShots) {
      item.mesh.visible = false;
      this.hostileShotPool.push(item);
    }
    for (const item of this.particles) {
      item.mesh.visible = false;
      this.particlePool.push(item);
    }
    this.enemies.length = 0;
    this.crystals.length = 0;
    this.projectiles.length = 0;
    this.hostileShots.length = 0;
    this.particles.length = 0;
    this.weaponAmmo.clear();
    this.weaponReloads.clear();
    this.environmentZones = [];
    this.environmentSlow = false;
    for (const zone of this.environment?.hazardZones || []) {
      zone.nextDamageAt = 0;
      zone.notified = false;
    }
    this.elapsed = 0;
    this.lastUiTime = 0;
    this.wave = 1;
    this.kills = 0;
    this.streak = 0;
    this.streakTimer = 0;
    this.overdriveTimer = 0;
    this.level = 1;
    this.xp = 0;
    this.xpNext = 30;
    this.bossCount = 0;
    this.spawnTimer = 0.4;
    this.fireTimer = 0.2;
    this.effectsTimer.blast = 0;
    this.effectsTimer.lightning = 0;
    this.player.maxHealth = 100;
    this.player.dash.set(0, 0, 0);
    this.weaponRecoil = 0;
    this.muzzleTimer = 0;
    this.playerMuzzle.visible = false;
    this.player.speed = 7.3;
    this.player.damage = 22;
    this.player.fireRate = 0.56;
    this.player.regen = 0;
    this.player.armor = 0;
    this.player.crit = 0;
    this.player.projectileSplit = 0;
    this.player.blasts = 0;
    this.player.lightning = 0;
    this.invulnerable = 0;
    this.dashCooldown = 0;
    this.shake = 0;
    this.playerAura.scale.setScalar(1);
    this.playerAura.material.color.setHex(CHARACTERS[this.player.character].color);
    this.playerGlow.color.setHex(CHARACTERS[this.player.character].color);
    this.playerGlow.intensity = 8;
  }

  setStage(stage) {
    this.stage = stage;
    this.running = stage === "playing";
    if (stage === "playing") this.clock.getDelta();
    else {
      this.keys.clear();
      this.touchMove = null;
    }
    this.callbacks.onStage?.(stage);
  }

  chooseUpgrade(id) {
    const upgrade = UPGRADE_POOL.find((item) => item.id === id);
    if (!upgrade || this.stage !== "upgrade") return;
    upgrade.apply(this.player);
    if (this.level % 3 === 0) this.playerAura.scale.setScalar(1 + Math.min(0.5, this.level * 0.025));
    this.callbacks.onUpgrade?.(upgrade);
    this.callbacks.onLevel?.(this.level);
    this.setStage("playing");
    this.emitStats(true);
    if (this.xp >= this.xpNext) {
      this.xp -= this.xpNext;
      this.xpNext = Math.round(this.xpNext * 1.3 + 9);
      this.levelUp();
    }
  }

  pause() {
    if (this.stage !== "playing") return;
    this.setStage("paused");
  }

  resume() {
    if (this.stage !== "paused") return;
    this.setStage("playing");
  }

  revive() {
    this.player.health = Math.max(45, this.player.maxHealth * 0.48);
    this.invulnerable = 3.2;
    this.shake = 0;
    this.setStage("playing");
    this.emitStats(true);
  }

  tryDash() {
    if (this.stage !== "playing" || this.dashCooldown > 0) return;
    const direction = new THREE.Vector3();
    direction.x = Number(this.keys.has("d") || this.keys.has("arrowright")) - Number(this.keys.has("a") || this.keys.has("arrowleft"));
    direction.z = Number(this.keys.has("s") || this.keys.has("arrowdown")) - Number(this.keys.has("w") || this.keys.has("arrowup"));
    if (direction.lengthSq() === 0) direction.set(-Math.sin(this.playerGroup.rotation.y), 0, -Math.cos(this.playerGroup.rotation.y));
    direction.normalize();
    this.player.dash.copy(direction).multiplyScalar(15);
    this.invulnerable = Math.max(this.invulnerable, 0.42);
    this.dashCooldown = 3.5;
    this.callbacks.onSound?.("dash");
    for (let i = 0; i < 9; i += 1) this.spawnParticle(this.player.position, 0x70f6d2, 0.42);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const delta = Math.min(this.clock.getDelta(), 0.04);
    if (this.stage === "playing") this.update(delta);
    this.updateDecor(delta);
    this.renderer.render(this.scene, this.camera);
  }

  update(delta) {
    this.elapsed += delta;
    this.wave = Math.max(1, Math.floor(this.elapsed / 34) + 1);
    this.invulnerable = Math.max(0, this.invulnerable - delta);
    this.dashCooldown = Math.max(0, this.dashCooldown - delta);
    this.streakTimer = Math.max(0, this.streakTimer - delta);
    if (this.streakTimer === 0) this.streak = 0;
    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - delta);
      if (this.overdriveTimer === 0) {
        this.playerAura.material.color.setHex(CHARACTERS[this.player.character].color);
        this.playerGlow.color.setHex(CHARACTERS[this.player.character].color);
        this.playerGlow.intensity = 8;
        this.callbacks.onOverdrive?.(false);
      }
    }
    this.player.health = Math.min(this.player.maxHealth, this.player.health + this.player.regen * delta);
    this.movePlayer(delta);
    this.updateEnvironment(delta);
    this.updateEnemies(delta);
    this.updateShots(this.projectiles, delta, false);
    this.updateShots(this.hostileShots, delta, true);
    this.updateCrystals(delta);
    this.updateParticles(delta);
    this.updateFire(delta);
    this.updateWeapons(delta);
    this.updateCamera(delta);
    this.shake = Math.max(0, this.shake - delta * 1.7);
    if (this.elapsed >= 38 + this.bossCount * 75 && !this.enemies.some((enemy) => enemy.active && enemy.type === "boss")) this.spawnEnemy("boss");
    if (this.spawnTimer <= 0) this.spawnWaveEnemy();
    else this.spawnTimer -= delta;
    if (this.elapsed - this.lastUiTime > 0.12) {
      this.lastUiTime = this.elapsed;
      this.emitStats();
    }
  }

  updateEnvironment(delta) {
    if (!this.environment) return;
    const data = this.environment.data;
    const hazard = data.hazard;
    this.environmentSlow = false;

    if (hazard?.type === "cycle") {
      const daylight = 0.5 + Math.sin(this.elapsed * 0.035) * 0.5;
      this.keyLight.intensity = 24 + daylight * 24;
      this.ambientLight.intensity = 0.72 + daylight * 0.42;
    } else {
      this.keyLight.intensity = data.visual === "volcanic" || data.id === "mercury" ? 48 : 38;
      this.ambientLight.intensity = 1.05;
    }

    if (hazard?.type === "storm") {
      const storm = 0.5 + Math.max(0, Math.sin(this.elapsed * 0.22)) * 0.8;
      this.scene.fog.density = data.fogDensity * storm;
      if (this.environment.weather) this.environment.weather.material.opacity = Math.min(0.55, storm * 0.4);
    } else {
      this.scene.fog.density = data.fogDensity;
    }

    if (hazard?.type === "gravity") {
      const distance = Math.hypot(this.player.position.x, this.player.position.z);
      if (distance > 4) {
        const pull = Math.min(0.65, (distance - 4) * 0.028) * delta;
        this.player.position.x -= (this.player.position.x / distance) * pull;
        this.player.position.z -= (this.player.position.z / distance) * pull;
      }
    }

    for (const zone of this.environmentZones) {
      const dx = this.player.position.x - zone.position.x;
      const dz = this.player.position.z - zone.position.z;
      if (dx * dx + dz * dz > zone.radius * zone.radius) continue;
      if (hazard?.type === "slow") this.environmentSlow = true;
      if (hazard?.damage > 0 && this.elapsed >= (zone.nextDamageAt || 0)) {
        zone.nextDamageAt = this.elapsed + 1.15;
        this.damagePlayer(hazard.damage);
        if (!zone.notified) {
          zone.notified = true;
          this.callbacks.onEnvironmentHazard?.(hazard.label);
        }
      }
    }
  }

  movePlayer(delta) {
    const x = Number(this.keys.has("d") || this.keys.has("arrowright")) - Number(this.keys.has("a") || this.keys.has("arrowleft"));
    const z = Number(this.keys.has("s") || this.keys.has("arrowdown")) - Number(this.keys.has("w") || this.keys.has("arrowup"));
    const movement = this.movement.set(x, 0, z);
    if (this.touchMove) movement.add(this.touchMove);
    if (movement.lengthSq() > 0) {
      movement.normalize();
      const lowGravity = this.environment?.data.hazard?.type === "low-gravity";
      const velocity = this.player.speed * (this.overdriveTimer > 0 ? 1.18 : 1) * (lowGravity ? 1.08 : 1) * (this.environmentSlow ? 0.72 : 1) * delta;
      this.player.position.addScaledVector(movement, velocity);
      this.playerGroup.rotation.y = Math.atan2(-movement.x, -movement.z);
    }
    const stride = movement.lengthSq() > 0.01 ? Math.sin(this.elapsed * 13) * 0.58 : 0;
    this.playerLegs[0].rotation.x = stride;
    this.playerLegs[1].rotation.x = -stride;
    this.playerBody.rotation.z = movement.lengthSq() > 0.01 ? Math.sin(this.elapsed * 6.5) * 0.045 : 0;
    if (this.player.dash.lengthSq() > 0.2) {
      this.player.position.addScaledVector(this.player.dash, delta * (this.environment?.data.hazard?.type === "low-gravity" ? 1.18 : 1));
      this.player.dash.multiplyScalar(Math.exp(-8 * delta));
      if (this.player.dash.lengthSq() < 0.2) this.player.dash.set(0, 0, 0);
    }
    const radius = Math.hypot(this.player.position.x, this.player.position.z);
    if (radius > ARENA_RADIUS - 1.2) this.player.position.multiplyScalar((ARENA_RADIUS - 1.2) / radius);
    this.playerGroup.position.copy(this.player.position);
    this.playerGroup.position.y = 0.08 + Math.sin(this.elapsed * 5) * 0.055;
    this.playerAura.rotation.z += delta * 0.8;
    this.playerAura.material.opacity = this.invulnerable > 0 && Math.floor(this.elapsed * 15) % 2 === 0 ? 0.16 : 0.72;
    this.playerWeapon.rotation.x = (movement.lengthSq() > 0.01 ? Math.sin(this.elapsed * 13) * 0.035 : 0) + this.weaponRecoil * 0.09;
    this.weaponRecoil = Math.max(0, this.weaponRecoil - delta * 8);
    this.playerWeapon.position.z = -0.25 + this.weaponRecoil * 0.1;
    this.weaponSwitchTimer = Math.max(0, this.weaponSwitchTimer - delta);
    const switchProgress = 1 - this.weaponSwitchTimer / 0.34;
    this.playerWeapon.position.y = 1.27 - Math.sin(Math.PI * switchProgress) * 0.15;
    if (this.playerWeapon.userData.bolt) this.playerWeapon.userData.bolt.rotation.x = -0.12 + this.weaponRecoil * 0.28;
    this.muzzleTimer = Math.max(0, this.muzzleTimer - delta);
    this.playerMuzzle.visible = this.muzzleTimer > 0;
  }

  getAimDirection() {
    if (this.pointerKnown && this.elapsed < this.mouseAimUntil) {
      this.raycaster.setFromCamera(this.mouse, this.camera);
      const target = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.ground, target)) {
        const direction = target.sub(this.player.position).setY(0);
        if (direction.lengthSq() > 0.1) return direction.normalize();
      }
    }
    const enemy = this.nearestEnemy();
    if (enemy) return enemy.mesh.position.clone().sub(this.player.position).setY(0).normalize();
    return new THREE.Vector3(0, 0, -1);
  }

  updateFire(delta) {
    if (this.player.reloadTimer > 0) {
      this.player.reloadTimer = Math.max(0, this.player.reloadTimer - delta);
      if (this.player.reloadTimer === 0) {
        this.player.ammo = this.player.maxAmmo;
        this.callbacks.onSound?.("reloadComplete");
        this.emitStats(true);
      }
      return;
    }
    this.fireTimer -= delta;
    if (this.fireTimer > 0) return;
    if (this.player.ammo <= 0) {
      this.startReload();
      return;
    }
    const manualAim = this.pointerKnown && this.elapsed < this.mouseAimUntil;
    const target = manualAim ? null : this.nearestEnemy();
    if (!manualAim && !target) return;
    const weapon = WEAPONS[this.player.weapon];
    const base = this.getAimDirection();
    this.playerGroup.rotation.y = Math.atan2(-base.x, -base.z);
    this.weaponRecoil = 1;
    this.muzzleTimer = 0.055;
    this.playerMuzzle.material.color.setHex(weapon.color);
    const shots = weapon.projectiles * (1 + this.player.projectileSplit * 2);
    const spreadStep = weapon.projectiles > 1 ? weapon.spread / Math.max(1, shots - 1) : 0;
    for (let i = 0; i < shots; i += 1) {
      const pelletSpread = (i - (shots - 1) / 2) * spreadStep;
      const weaponSpread = weapon.projectiles === 1 ? (Math.random() - 0.5) * weapon.spread : 0;
      const offset = pelletSpread + weaponSpread;
      const direction = base.clone().applyAxisAngle(this.upAxis, offset).normalize();
      this.createProjectile(
        this.player.position,
        direction,
        weapon,
        this.player.damage * weapon.damage * (this.overdriveTimer > 0 ? 1.18 : 1),
        weapon.pierce,
        this.player.weapon,
      );
    }
    this.player.ammo -= 1;
    this.fireTimer = this.player.fireRate * weapon.fireRate * (this.overdriveTimer > 0 ? 0.68 : 1);
    this.callbacks.onSound?.(`shoot-${this.player.weapon}`);
    if (this.player.ammo === 0) this.startReload();
  }

  spawnWaveEnemy() {
    const maxAlive = Math.min(48, 9 + this.wave * 2);
    const alive = this.enemies.filter((enemy) => enemy.active && enemy.type !== "boss").length;
    if (alive >= maxAlive) {
      this.spawnTimer = 0.22;
      return;
    }
    const roster = this.environment?.data.enemyPool || ["runner", "stalker", "brute", "spitter"];
    const available = roster.filter((type) => (
      type === "runner"
      || (type === "stalker" && this.elapsed > 20)
      || (type === "spitter" && this.elapsed > 48)
      || (type === "brute" && this.elapsed > 65)
    ));
    const type = available[Math.floor(Math.random() * available.length)] || "runner";
    this.spawnEnemy(type);
    this.spawnTimer = Math.max(0.19, 1.12 - this.wave * 0.065) * (0.68 + Math.random() * 0.72);
  }

  spawnEnemy(type) {
    if (this.enemies.length >= ENEMY_LIMIT) {
      const dormant = this.enemies.find((enemy) => !enemy.active);
      if (!dormant) return;
      this.activateEnemy(dormant, type);
      return;
    }
    const aura = new THREE.Mesh(
      this.enemyAuraGeometries.runner,
      new THREE.MeshBasicMaterial({ color: ENEMY_TYPES.runner.color, transparent: true, opacity: 0.48 }),
    );
    aura.rotation.x = Math.PI / 2;
    const mesh = new THREE.Group();
    mesh.add(aura);
    const enemy = {
      mesh, aura, material: null, model: null, type, active: false, legs: [], rotors: [], arms: [],
      health: 0, maxHealth: 0, attackTimer: 1.2 + Math.random(), hitCooldown: 0,
      flashTimer: 0, baseGlow: 0.42, orbit: Math.random() < 0.5 ? -1 : 1,
      radius: ENEMY_TYPES[type].radius, phase: Math.random() * 8,
    };
    this.activateEnemy(enemy, type);
    this.enemies.push(enemy);
    this.scene.add(enemy.mesh);
    if (type === "boss") {
      this.bossCount += 1;
      this.callbacks.onBoss?.(true);
      this.callbacks.onSound?.("boss");
      this.shake = 0.7;
    }
  }

  activateEnemy(enemy, type) {
    const data = ENEMY_TYPES[type];
    const angle = Math.random() * Math.PI * 2;
    if (enemy.model) {
      enemy.mesh.remove(enemy.model.group);
      enemy.material.dispose();
    }
    const visual = createEnemyModel(type, data.color);
    enemy.model = visual;
    enemy.material = visual.material;
    enemy.legs = visual.legs || [];
    enemy.rotors = visual.rotors || [];
    enemy.arms = visual.arms || [];
    enemy.mesh.add(visual.group);
    enemy.type = type;
    enemy.active = true;
    enemy.health = data.health * (1 + (this.wave - 1) * 0.18);
    enemy.maxHealth = enemy.health;
    enemy.radius = data.radius;
    enemy.baseGlow = type === "boss" ? 0.9 : 0.42;
    enemy.bossPhase = 0;
    enemy.attackTimer = 1.5 + Math.random();
    enemy.flashTimer = 0;
    enemy.material.emissiveIntensity = enemy.baseGlow;
    enemy.mesh.position.set(this.player.position.x + Math.cos(angle) * 25, type === "spitter" ? 1.5 : 0.04, this.player.position.z + Math.sin(angle) * 25);
    enemy.mesh.rotation.set(0, 0, 0);
    enemy.mesh.scale.setScalar(1);
    enemy.mesh.visible = true;
    enemy.aura.geometry = this.enemyAuraGeometries[type];
    enemy.aura.material.color.setHex(data.color);
    enemy.aura.position.y = type === "spitter" ? -1.42 : 0.035;
  }

  removeEnemy(enemy) {
    if (!enemy.active) return;
    enemy.active = false;
    enemy.mesh.visible = false;
    if (enemy.type === "boss") this.callbacks.onBoss?.(false);
  }

  updateEnemies(delta) {
    const playerPosition = this.player.position;
    for (const enemy of this.enemies) {
      if (!enemy.active) continue;
      enemy.hitCooldown = Math.max(0, enemy.hitCooldown - delta);
      const data = ENEMY_TYPES[enemy.type];
      if (enemy.flashTimer > 0) {
        enemy.flashTimer = Math.max(0, enemy.flashTimer - delta);
        if (enemy.flashTimer === 0) enemy.material.emissiveIntensity = enemy.baseGlow;
      }
      const dx = playerPosition.x - enemy.mesh.position.x;
      const dz = playerPosition.z - enemy.mesh.position.z;
      const distance = Math.hypot(dx, dz) || 0.001;
      const boss = enemy.type === "boss";
      const moving = distance > data.radius + this.player.radius + 0.2;
      if (boss) {
        const phase = enemy.health <= enemy.maxHealth * 0.5 ? 1 : 0;
        if (phase !== enemy.bossPhase) {
          enemy.bossPhase = phase;
          enemy.attackTimer = 0.5;
          this.shake = Math.max(this.shake, 0.38);
          this.callbacks.onBossPhase?.(phase + 1);
        }
        enemy.attackTimer -= delta;
        if (enemy.attackTimer <= 0) {
          this.fireBossPattern(enemy, dx, dz, distance, phase);
          enemy.attackTimer = phase ? 1.9 : 2.8;
        }
      }
      if (enemy.type === "spitter" && distance < 13) {
        enemy.attackTimer -= delta;
        if (enemy.attackTimer <= 0) {
          const direction = new THREE.Vector3(dx, 0, dz).normalize();
          this.createHostileShot(enemy.mesh.position, direction);
          enemy.attackTimer = 2.1;
        }
      } else if (enemy.type === "brute" && distance < 3.4) {
        enemy.attackTimer -= delta;
        if (enemy.attackTimer <= 0) {
          enemy.attackTimer = 2.3;
          this.shake = Math.max(this.shake, 0.25);
          for (let i = 0; i < 10; i += 1) this.spawnParticle(enemy.mesh.position, data.color, 0.8);
        }
      } else if (moving) {
        enemy.mesh.position.x += (dx / distance) * data.speed * (boss ? 1 + Math.sin(this.elapsed * 2) * 0.18 : 1) * delta;
        enemy.mesh.position.z += (dz / distance) * data.speed * delta;
      }
      if (distance < data.radius + this.player.radius && enemy.hitCooldown <= 0) {
        this.damagePlayer(data.damage);
        enemy.hitCooldown = boss ? 0.7 : 0.9;
        if (boss) this.shake = Math.max(this.shake, 0.28);
      }
      enemy.mesh.rotation.y = Math.atan2(-dx, -dz);
      enemy.mesh.position.y = (enemy.type === "spitter" ? 1.5 : 0.04)
        + Math.sin(this.elapsed * (enemy.type === "spitter" ? 2.4 : 4) + enemy.phase) * (enemy.type === "spitter" ? 0.12 : 0.045);
      const stride = moving ? Math.sin(this.elapsed * (4 + data.speed * 1.8) + enemy.phase) * 0.48 : 0;
      if (enemy.legs.length >= 2) {
        enemy.legs[0].rotation.x = stride;
        enemy.legs[1].rotation.x = -stride;
      }
      if (enemy.model.rig) {
        enemy.model.rig.rotation.x = moving ? -0.035 + Math.abs(stride) * 0.03 : 0;
        enemy.model.rig.rotation.z = moving ? Math.sin(this.elapsed * 7 + enemy.phase) * 0.02 : 0;
      }
      for (let index = 0; index < enemy.rotors.length; index += 1) {
        enemy.rotors[index].rotation.y += delta * 16 * (index % 2 === 0 ? 1 : -1);
      }
      if (enemy.arms.length) {
        enemy.arms[0].rotation.z = Math.sin(this.elapsed * 2.6 + enemy.phase) * 0.08;
        enemy.arms[1].rotation.z = -Math.sin(this.elapsed * 2.6 + enemy.phase) * 0.08;
      }
      if (enemy.type === "spitter") enemy.model.body.rotation.z = Math.sin(this.elapsed * 2.5 + enemy.phase) * 0.08;
      if (boss) enemy.model.torso.rotation.z = Math.sin(this.elapsed * 1.7 + enemy.phase) * 0.025;
      if (boss) enemy.mesh.scale.setScalar(1 + Math.sin(this.elapsed * 2.4 + enemy.phase) * 0.035);
      else if (enemy.type === "brute") enemy.mesh.scale.setScalar(1 + Math.sin(this.elapsed * 3 + enemy.phase) * 0.025);
      enemy.aura.material.opacity = 0.32 + Math.sin(this.elapsed * 5 + enemy.phase) * 0.15;
    }
  }

  fireBossPattern(enemy, dx, dz, distance, phase) {
    const config = this.environment?.data;
    const pattern = phase ? config?.phaseTwoPattern : config?.bossPattern;
    const direction = new THREE.Vector3(dx, 0, dz).normalize();
    const offsets = pattern === "radial"
      ? Array.from({ length: 7 }, (_, index) => (index / 7) * Math.PI * 2)
      : pattern === "fan"
        ? [-0.28, 0, 0.28]
        : [0];
    for (const offset of offsets) {
      const shotDirection = direction.clone().applyAxisAngle(this.upAxis, offset);
      this.createHostileShot(enemy.mesh.position, shotDirection, ENEMY_TYPES.boss.damage * (phase ? 0.55 : 0.42));
    }
    if (pattern === "radial" && distance < 9) this.shake = Math.max(this.shake, 0.25);
  }

  nearestEnemy() {
    let nearest = null;
    let distance = 72 * 72;
    for (const enemy of this.enemies) {
      if (!enemy.active) continue;
      const next = enemy.mesh.position.distanceToSquared(this.player.position);
      if (next < distance) {
        nearest = enemy;
        distance = next;
      }
    }
    return nearest;
  }

  createProjectile(position, direction, weapon, damage, pierce, weaponId) {
    let shot = this.projectilePool.pop();
    if (!shot) {
      const mesh = new THREE.Group();
      const core = new THREE.Mesh(this.projectileGeometry, this.projectileMaterials[weaponId]);
      const trail = new THREE.Mesh(this.projectileTrailGeometry, this.projectileTrailMaterials[weaponId]);
      trail.position.z = 0.34;
      mesh.add(core, trail);
      this.scene.add(mesh);
      shot = { mesh, core, trail, direction: new THREE.Vector3(), hit: new Set() };
    }
    const mesh = shot.mesh;
    shot.core.material = this.projectileMaterials[weaponId];
    shot.trail.material = this.projectileTrailMaterials[weaponId];
    shot.hit.clear();
    mesh.visible = true;
    mesh.position.set(position.x + direction.x * 0.85, 0.93, position.z + direction.z * 0.85);
    shot.direction.copy(direction);
    mesh.rotation.set(0, Math.atan2(-direction.x, -direction.z), 0);
    shot.core.scale.setScalar(weapon.projectileScale || 1);
    shot.trail.scale.set(1, 1, weapon.projectileScale || 1);
    shot.speed = weapon.speed;
    shot.damage = damage;
    shot.pierce = pierce;
    shot.explosionRadius = weapon.explosionRadius || 0;
    shot.weaponId = weaponId;
    shot.life = 1.7;
    this.projectiles.push(shot);
  }

  createHostileShot(position, direction, damage = ENEMY_TYPES.spitter.damage) {
    let shot = this.hostileShotPool.pop();
    if (!shot) {
      const mesh = new THREE.Mesh(this.projectileGeometry, this.hostileProjectileMaterial);
      this.scene.add(mesh);
      shot = { mesh, direction: new THREE.Vector3() };
    }
    const mesh = shot.mesh;
    mesh.visible = true;
    mesh.position.set(position.x, Math.max(0.9, position.y - 0.35), position.z);
    mesh.scale.set(1.05, 1.05, 1.05);
    shot.direction.copy(direction);
    shot.speed = 7.2;
    shot.damage = damage;
    shot.life = 4;
    this.hostileShots.push(shot);
  }

  updateShots(list, delta, hostile) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const shot = list[i];
      shot.life -= delta;
      shot.mesh.position.addScaledVector(shot.direction, shot.speed * delta);
      if (shot.core) {
        shot.core.rotation.x += delta * 7;
        shot.core.rotation.z += delta * 5;
      } else {
        shot.mesh.rotation.x += delta * 7;
        shot.mesh.rotation.z += delta * 5;
      }
      let remove = shot.life <= 0 || Math.hypot(shot.mesh.position.x, shot.mesh.position.z) > ARENA_RADIUS + 4;
      if (hostile) {
        if (shot.mesh.position.distanceTo(this.player.position) < 0.9) {
          this.damagePlayer(shot.damage);
          remove = true;
        }
      } else {
        for (const enemy of this.enemies) {
          if (!enemy.active || shot.hit.has(enemy)) continue;
          const dx = shot.mesh.position.x - enemy.mesh.position.x;
          const dz = shot.mesh.position.z - enemy.mesh.position.z;
          if (dx * dx + dz * dz < (enemy.radius + 0.28) ** 2) {
            shot.hit.add(enemy);
            enemy.health -= shot.damage * (Math.random() < this.player.crit ? 2 : 1);
            enemy.material.emissiveIntensity = 1.1;
            enemy.flashTimer = 0.08;
            this.callbacks.onSound?.("hit");
            if (enemy.health <= 0) this.killEnemy(enemy);
            if (shot.explosionRadius > 0) this.explodeShot(shot, enemy);
            if (shot.pierce > 0) shot.pierce -= 1;
            else remove = true;
            break;
          }
        }
      }
      if (remove) {
        shot.mesh.visible = false;
        list.splice(i, 1);
        if (hostile) this.hostileShotPool.push(shot);
        else {
          shot.hit.clear();
          this.projectilePool.push(shot);
        }
      }
    }
  }

  explodeShot(shot, directHit) {
    const position = shot.mesh.position;
    const radiusSquared = shot.explosionRadius * shot.explosionRadius;
    for (let index = this.enemies.length - 1; index >= 0; index -= 1) {
      const enemy = this.enemies[index];
      if (!enemy.active || enemy === directHit || enemy.mesh.position.distanceToSquared(position) > radiusSquared) continue;
      enemy.health -= shot.damage * 0.58;
      enemy.material.emissiveIntensity = 1.1;
      enemy.flashTimer = 0.08;
      if (enemy.health <= 0) this.killEnemy(enemy);
    }
    for (let particle = 0; particle < 10; particle += 1) this.spawnParticle(position, 0xffc857, 0.9);
    this.addShockwave(0xffc857, shot.explosionRadius, position);
    this.shake = Math.max(this.shake, 0.32);
  }

  killEnemy(enemy) {
    const data = ENEMY_TYPES[enemy.type];
    const wasBoss = enemy.type === "boss";
    const position = enemy.mesh.position.clone();
    this.removeEnemy(enemy);
    this.kills += 1;
    this.recordKillStreak();
    this.spawnCrystal(position, data.xp);
    const count = wasBoss ? 22 : 4;
    for (let i = 0; i < count; i += 1) this.spawnParticle(position, data.color, wasBoss ? 1.5 : 0.75);
    this.callbacks.onSound?.("kill");
    if (wasBoss) {
      this.callbacks.onBoss?.(false);
      this.callbacks.onBossDefeated?.();
      this.callbacks.onToast?.("OVERLORD ELIMINATED  ·  +75 SHARDS");
      this.shake = 0.8;
    }
  }

  recordKillStreak() {
    this.streak += 1;
    this.streakTimer = 6;
    if (this.streak < 4) return;

    this.streak = 0;
    const alreadyActive = this.overdriveTimer > 0;
    this.overdriveTimer = Math.min(12, this.overdriveTimer + 6);
    if (!alreadyActive) {
      this.playerAura.material.color.setHex(0xffc857);
      this.playerGlow.color.setHex(0xffc857);
      this.playerGlow.intensity = 22;
      this.shake = Math.max(this.shake, 0.35);
      this.addShockwave(0xffc857, 7);
      for (let i = 0; i < 16; i += 1) this.spawnParticle(this.player.position, 0xffc857, 0.9);
      this.callbacks.onOverdrive?.(true);
      this.callbacks.onSound?.("overdrive");
    }
  }

  damagePlayer(amount) {
    if (this.invulnerable > 0 || this.stage !== "playing") return;
    this.player.health -= amount * (1 - this.player.armor);
    this.invulnerable = 0.35;
    this.shake = Math.max(this.shake, 0.18);
    this.callbacks.onSound?.("hit");
    if (this.player.health <= 0) {
      this.player.health = 0;
      this.gameOver();
    }
  }

  spawnCrystal(position, value) {
    if (this.crystals.length >= CRYSTAL_LIMIT) return;
    const crystal = this.crystalPool.pop() || { mesh: new THREE.Mesh(this.crystalGeometry, this.pickupMaterial), phase: 0 };
    const mesh = crystal.mesh;
    mesh.visible = true;
    mesh.position.set(position.x, 0.45, position.z);
    mesh.rotation.x = 0.35;
    if (!mesh.parent) this.scene.add(mesh);
    crystal.value = value;
    crystal.phase = Math.random() * 8;
    this.crystals.push(crystal);
  }

  updateCrystals(delta) {
    this.crystalTarget.set(this.player.position.x, 0.5, this.player.position.z);
    for (let i = this.crystals.length - 1; i >= 0; i -= 1) {
      const crystal = this.crystals[i];
      crystal.mesh.rotation.y += delta * 1.7;
      crystal.mesh.position.y = 0.48 + Math.sin(this.elapsed * 3 + crystal.phase) * 0.14;
      const distance = crystal.mesh.position.distanceTo(this.player.position);
      if (distance < 1.2) {
        this.xp += crystal.value;
        crystal.mesh.visible = false;
        this.crystals.splice(i, 1);
        this.crystalPool.push(crystal);
        this.callbacks.onSound?.("crystal");
        while (this.xp >= this.xpNext && this.stage === "playing") {
          this.xp -= this.xpNext;
          this.xpNext = Math.round(this.xpNext * 1.3 + 9);
          this.levelUp();
        }
      } else if (distance < 5) {
        crystal.mesh.position.lerp(this.crystalTarget, 1 - Math.exp(-delta * 2.1));
      }
    }
  }

  levelUp() {
    this.level += 1;
    const choices = [...UPGRADE_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    this.callbacks.onSound?.("level");
    this.setStage("upgrade");
    this.callbacks.onLevel?.(this.level);
    this.callbacks.onUpgradeChoices?.(choices, this.level);
    this.emitStats(true);
  }

  spawnParticle(position, color, size = 1) {
    if (this.particles.length >= 220) return;
    let particle = this.particlePool.pop();
    if (!particle) {
      const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, toneMapped: false });
      const mesh = new THREE.Mesh(this.particleGeometry, material);
      this.scene.add(mesh);
      particle = { mesh, material, velocity: new THREE.Vector3(), life: 0, maxLife: 1 };
    }
    const { mesh, material, velocity } = particle;
    material.color.setHex(color);
    material.opacity = 1;
    mesh.visible = true;
    mesh.position.set(position.x, 0.65 + Math.random(), position.z);
    velocity.set((Math.random() - 0.5) * 5, Math.random() * 3 + 0.5, (Math.random() - 0.5) * 5);
    mesh.scale.setScalar(0.35 + Math.random() * 0.5);
    particle.life = size;
    particle.maxLife = size;
    this.particles.push(particle);
  }

  updateParticles(delta) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i];
      particle.life -= delta;
      particle.velocity.y -= delta * 4;
      particle.mesh.position.addScaledVector(particle.velocity, delta);
      particle.material.opacity = Math.max(0, particle.life / particle.maxLife);
      if (particle.life <= 0) {
        particle.mesh.visible = false;
        this.particles.splice(i, 1);
        this.particlePool.push(particle);
      }
    }
  }

  updateWeapons(delta) {
    this.effectsTimer.blast -= delta;
    this.effectsTimer.lightning -= delta;
    if (this.player.blasts && this.effectsTimer.blast <= 0) {
      this.effectsTimer.blast = Math.max(3.6, 8 / this.player.blasts);
      const radius = 6.5 + this.player.blasts * 0.65;
      for (const enemy of this.enemies) {
        if (enemy.active && enemy.mesh.position.distanceTo(this.player.position) < radius) {
          enemy.health -= this.player.damage * 1.6;
          for (let i = 0; i < 4; i += 1) this.spawnParticle(enemy.mesh.position, 0x65efda, 0.55);
          if (enemy.health <= 0) this.killEnemy(enemy);
        }
      }
      this.addShockwave(0x67ffe0, radius);
      this.shake = Math.max(this.shake, 0.24);
    }
    if (this.player.lightning && this.effectsTimer.lightning <= 0) {
      this.effectsTimer.lightning = Math.max(2.4, 5.4 / this.player.lightning);
      const first = this.nearestEnemy();
      if (first) {
        let current = first;
        let previousPosition = null;
        const struck = new Set();
        for (let chain = 0; chain < Math.min(2 + this.player.lightning, 6) && current; chain += 1) {
          struck.add(current);
          if (previousPosition) this.drawArc(previousPosition, current.mesh.position);
          current.health -= this.player.damage * 1.2;
          this.spawnParticle(current.mesh.position, 0xc3a3ff, 0.75);
          if (current.health <= 0) this.killEnemy(current);
          previousPosition = current.mesh.position.clone();
          current = this.enemies.find((enemy) => enemy.active && !struck.has(enemy) && enemy.mesh.position.distanceTo(current.mesh.position) < 8);
        }
        this.addShockwave(0x9e8aff, 3.5);
      }
    }
  }

  addShockwave(color, radius, center = this.player.position) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.06, radius, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(center);
    ring.position.y = 0.12;
    this.scene.add(ring);
    window.setTimeout(() => {
      this.scene.remove(ring);
      ring.geometry.dispose();
      ring.material.dispose();
    }, 350);
  }

  drawArc(from, to) {
    const points = [new THREE.Vector3(from.x, 1, from.z), new THREE.Vector3(to.x, 1, to.z)];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: 0xc5a7ff, transparent: true, opacity: 0.9 });
    const line = new THREE.Line(geometry, material);
    this.scene.add(line);
    window.setTimeout(() => {
      this.scene.remove(line);
      geometry.dispose();
      material.dispose();
    }, 120);
  }

  updateCamera(delta) {
    this.cameraTarget.copy(this.player.position).add(this.cameraOffset);
    this.camera.position.lerp(this.cameraTarget, 1 - Math.exp(-delta * 4.5));
    this.cameraLook.copy(this.player.position).add(this.cameraLookOffset);
    if (this.shake > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.55;
      this.camera.position.z += (Math.random() - 0.5) * this.shake;
    }
    this.camera.lookAt(this.cameraLook);
  }

  updateDecor(delta) {
    if (this.environment) this.environmentZones = this.environment.update(delta, this.elapsed);
    if (this.stage === "menu") {
      this.previewOrbit += delta * 0.08;
      this.camera.position.set(Math.sin(this.previewOrbit) * 4.5, 17, 15 + Math.cos(this.previewOrbit) * 1.4);
      this.camera.lookAt(this.player.position.x, 0.35, this.player.position.z);
    }
    this.arenaRings.forEach((ring, index) => {
      ring.rotation.z += delta * (index % 2 ? -0.07 : 0.07);
      ring.material.opacity = 0.12 + Math.sin(performance.now() * 0.001 + index) * 0.04;
    });
    this.keyLight.position.x = Math.sin(performance.now() * 0.0003) * 8;
    this.keyLight.position.z = Math.cos(performance.now() * 0.0003) * 8;
  }

  setEnvironment(environmentId) {
    const data = ENVIRONMENT_BY_ID[environmentId] || ENVIRONMENT_BY_ID.earth;
    if (this.environment?.data.id !== data.id) {
      const previous = this.environment;
      this.environment = new EnvironmentScene(data.id, ARENA_RADIUS);
      this.environment.attach(this.scene, this.camera);
      previous?.dispose();
      this.environmentId = data.id;
      this.environmentZones = [];
    }
    this.scene.background.setHex(data.sky);
    this.scene.fog.color.setHex(data.fog);
    this.scene.fog.density = data.fogDensity;
    this.floor.material.color.setHex(data.floor);
    this.grid.material.color.setHex(data.grid);
    this.boundary.material.color.setHex(data.accent);
    this.keyLight.color.setHex(data.light);
    this.keyLight.intensity = data.visual === "volcanic" || data.id === "mercury" ? 48 : 38;
    this.ambientLight.color.setHex(data.light);
    this.ambientLight.groundColor.setHex(data.floor);
    this.ambientLight.intensity = 1.05;
    this.rimLight.color.setHex(data.accent);
    this.arenaMarkers.visible = ["earth", "mars", "moon", "station", "venus", "mercury"].includes(data.id);
    for (let index = 0; index < this.arenaRings.length; index += 1) {
      this.arenaRings[index].material.color.setHex(index === 0 ? data.accent : data.grid);
    }
    this.callbacks.onEnvironment?.(data);
  }

  emitStats(force = false) {
    const boss = this.enemies.find((enemy) => enemy.active && enemy.type === "boss");
    this.callbacks.onStats?.({
      health: this.player.health, maxHealth: this.player.maxHealth, xp: this.xp, xpNext: this.xpNext,
      level: this.level, elapsed: this.elapsed, kills: this.kills, wave: this.wave,
      streak: this.streak,
      streakGoal: 4,
      streakTime: this.streakTimer,
      overdrive: this.overdriveTimer,
      overdriveMax: 12,
      weaponName: WEAPONS[this.player.weapon].name,
      ammo: this.player.ammo,
      maxAmmo: this.player.maxAmmo,
      reload: this.player.reloadTimer,
      reloadMax: WEAPONS[this.player.weapon].reload,
      boss: boss ? { health: boss.health, maxHealth: boss.maxHealth } : null,
    }, force);
  }

  gameOver() {
    this.setStage("gameover");
    this.callbacks.onGameOver?.({ elapsed: this.elapsed, kills: this.kills, level: this.level, bosses: this.bossCount });
  }
}
