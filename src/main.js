import { ChaosGame } from "./game.js";
import { AudioEngine } from "./audio.js";
import { PlatformBridge } from "./platform.js";
import { ENVIRONMENTS, ENVIRONMENT_BY_ID } from "./environments.js";

const $ = (id) => document.getElementById(id);
const screens = ["main-menu", "pause-screen", "upgrade-screen", "gameover-screen", "collection-screen", "settings-screen", "environment-screen"];
const WEAPON_UNLOCKS = { pulse: 0, nova: 35, arc: 100, void: 300, shotgun: 450, dual: 600, laser: 900, rocket: 1400 };
const defaults = {
  bestTime: 0,
  totalKills: 0,
  runs: 0,
  sound: true,
  weapon: "pulse",
  character: "runner",
  environment: "earth",
  graphics: "medium",
  volumes: { music: 0.65, effects: 0.75, ambience: 0.5 },
  achievements: [],
};
let save = loadSave();
let platformMuted = new URLSearchParams(location.search).get("muteAudio") === "true";
let game;
let audio;
let platform;
let lastRun = null;
let reviveAvailable = true;
let toastTimer;

function loadSave() {
  try {
    const stored = JSON.parse(localStorage.getItem("chaos-run-save") || "{}");
    return {
      ...defaults,
      ...stored,
      environment: ENVIRONMENT_BY_ID[stored.environment] ? stored.environment : defaults.environment,
      graphics: ["low", "medium", "high"].includes(stored.graphics) ? stored.graphics : defaults.graphics,
      volumes: { ...defaults.volumes, ...(stored.volumes || {}) },
      achievements: Array.isArray(stored.achievements) ? stored.achievements : [],
    };
  } catch (error) {
    console.warn("Could not load saved game progress.", error);
    return { ...defaults };
  }
}

function persist() {
  try {
    localStorage.setItem("chaos-run-save", JSON.stringify(save));
  } catch (error) {
    console.warn("Could not save game progress.", error);
  }
}

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function unlockedWeapon(key) {
  return WEAPON_UNLOCKS[key] <= save.totalKills;
}

function unlockedCharacter(key) {
  return ({ runner: 0, phantom: 180, flare: 600 })[key] <= save.totalKills;
}

function environmentUnlocked(environment) {
  return save.totalKills >= environment.unlockKills;
}

function showOnly(name) {
  screens.forEach((id) => $(id).classList.toggle("hidden", id !== name));
}

function updateMenuStats() {
  $("best-time").textContent = formatTime(save.bestTime);
  $("total-kills").textContent = save.totalKills.toLocaleString();
  const count = Object.keys(WEAPON_UNLOCKS).filter(unlockedWeapon).length;
  $("unlock-count").textContent = `${String(count).padStart(2, "0")} / 08`;
  $("sound-button").textContent = `SOUND: ${soundEnabled() ? "ON" : "OFF"}`;
  $("settings-sound-button").querySelector("strong").textContent = soundEnabled() ? "ON" : "OFF";
}

function updateEnvironmentSelection() {
  const selected = ENVIRONMENT_BY_ID[save.environment] || ENVIRONMENT_BY_ID.earth;
  $("environment-list").innerHTML = ENVIRONMENTS.map((environment) => {
    const unlocked = environmentUnlocked(environment);
    const active = selected.id === environment.id;
    const accent = `#${environment.accent.toString(16).padStart(6, "0")}`;
    return `<button class="environment-card world-${environment.visual} ${active ? "selected" : ""}" data-environment-id="${environment.id}" style="--world-accent:${accent}" ${unlocked ? "" : "disabled"}>
      <span class="environment-card-orb" aria-hidden="true"></span>
      <strong>${environment.name}</strong>
      <small>${environment.difficulty} · ${environment.title}</small>
      ${unlocked ? "" : `<span class="environment-card-lock">${environment.unlockKills} KILLS</span>`}
    </button>`;
  }).join("");

  $("world-preview").style.setProperty("--world-accent", `#${selected.accent.toString(16).padStart(6, "0")}`);
  $("world-preview-name").textContent = selected.name;
  $("world-preview-title").textContent = selected.title;
  $("world-preview-description").textContent = selected.description;
  $("world-preview-difficulty").textContent = selected.difficulty;
  $("world-preview-hazard").textContent = selected.hazard?.label || "NONE";
  $("world-preview-enemies").textContent = selected.enemyBrief;
  $("world-preview-boss").textContent = selected.bossName;
  $("world-unlock-status").textContent = `${selected.name} · ${environmentUnlocked(selected) ? "AVAILABLE" : `${selected.unlockKills} LIFETIME KILLS REQUIRED`}`;
  $("world-deploy-button").disabled = !environmentUnlocked(selected);
  $("world-deploy-button").querySelector("span").textContent = `DEPLOY TO ${selected.name}`;
}

function chooseEnvironment(id) {
  const environment = ENVIRONMENT_BY_ID[id];
  if (!environment || !environmentUnlocked(environment)) return;
  save.environment = environment.id;
  persist();
  game?.setEnvironment(environment.id);
  audio?.setEnvironment(environment.id);
  updateEnvironmentSelection();
}

function openEnvironmentSelection() {
  updateEnvironmentSelection();
  showOnly("environment-screen");
}

function soundEnabled() {
  return save.sound && !platformMuted;
}

function setSound(muted) {
  save.sound = !muted;
  audio?.setMuted(!soundEnabled());
  if (soundEnabled() && game?.stage === "playing") audio.start();
  persist();
  updateMenuStats();
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

function updateStats(stats) {
  $("health-fill").style.width = `${Math.max(0, (stats.health / stats.maxHealth) * 100)}%`;
  $("health-text").textContent = `${Math.ceil(stats.health)} / ${Math.ceil(stats.maxHealth)}`;
  $("xp-fill").style.width = `${Math.min(100, (stats.xp / stats.xpNext) * 100)}%`;
  $("xp-text").textContent = `${Math.floor(stats.xp)} / ${stats.xpNext}`;
  $("level-value").textContent = String(stats.level).padStart(2, "0");
  $("timer-value").textContent = formatTime(stats.elapsed);
  $("kills-value").textContent = String(stats.kills).padStart(2, "0");
  $("wave-value").textContent = String(stats.wave).padStart(2, "0");
  $("boss-wrap").classList.toggle("hidden", !stats.boss);
  if (stats.boss) $("boss-fill").style.width = `${Math.max(0, (stats.boss.health / stats.boss.maxHealth) * 100)}%`;
  const overdriveActive = stats.overdrive > 0;
  $("streak-caption").textContent = overdriveActive ? "OVERDRIVE" : "KILL STREAK";
  $("streak-value").textContent = overdriveActive ? `${stats.overdrive.toFixed(1)}s` : `${stats.streak} / ${stats.streakGoal}`;
  $("streak-fill").style.width = overdriveActive
    ? `${Math.min(100, (stats.overdrive / stats.overdriveMax) * 100)}%`
    : `${Math.min(100, (stats.streak / stats.streakGoal) * 100)}%`;
  $("streak-widget").classList.toggle("overdrive-active", overdriveActive);
  $("weapon-name").textContent = stats.weaponName;
  $("ammo-count").textContent = stats.reload > 0 ? "RLD" : String(stats.ammo).padStart(2, "0");
  $("max-ammo").textContent = String(stats.maxAmmo).padStart(2, "0");
  $("weapon-panel").classList.toggle("reloading", stats.reload > 0);
  $("reload-fill").style.width = stats.reload > 0
    ? `${Math.max(0, ((stats.reloadMax - stats.reload) / stats.reloadMax) * 100)}%`
    : "0%";
  $("reload-button").disabled = stats.ammo === stats.maxAmmo || stats.reload > 0;
}

function renderUpgradeCards(choices, level) {
  $("upgrade-level").textContent = String(level).padStart(2, "0");
  $("upgrade-cards").innerHTML = choices.map((upgrade, index) => `
    <button class="upgrade-card" data-upgrade="${upgrade.id}" style="--card-delay:${index * 90}ms">
      <span class="upgrade-index">0${index + 1} <i> / ADAPTATION</i></span>
      <span class="upgrade-icon">${upgrade.icon}</span>
      <span class="upgrade-tag">${upgrade.tag}</span>
      <strong>${upgrade.name}</strong>
      <span class="upgrade-description">${upgrade.description}</span>
      <span class="card-pick">SELECT EVOLUTION <b>↗</b></span>
    </button>
  `).join("");
}

function recordAchievement(id, label) {
  if (save.achievements.includes(id)) return;
  save.achievements.push(id);
  persist();
  showToast(`ACHIEVEMENT UNLOCKED  ·  ${label}`);
}

function updateCollection() {
  const weapons = [
    ["pulse", "PULSE CARBINE", "Reliable. Precise. Ready for anything.", 0],
    ["nova", "HEAVY MACHINE GUN", "High-capacity fire that punches through a target.", 35],
    ["arc", "SNIPER ENERGY RIFLE", "Precision energy rounds pierce multiple targets.", 100],
    ["void", "PLASMA RIFLE", "Rapid plasma volleys with a wide spread.", 300],
    ["shotgun", "BREACH SHOTGUN", "Eight-pellet burst for close-range crowds.", 450],
    ["dual", "TWIN PISTOLS", "Fast paired shots with light spread.", 600],
    ["laser", "LASER CANNON", "Piercing energy beam with heavy impact.", 900],
    ["rocket", "ROCKET LAUNCHER", "Explosive splash damage against clusters.", 1400],
  ];
  const characters = [
    ["runner", "THE RUNNER", "Your first life. Your next legend.", 0],
    ["phantom", "THE PHANTOM", "A ghost in the machine. 180 total kills.", 180],
    ["flare", "THE FLARE", "Light the dark. 600 total kills.", 600],
  ];
  const makeItem = ([id, name, description, required], type) => {
    const isUnlocked = type === "weapon" ? unlockedWeapon(id) : unlockedCharacter(id);
    const equipped = save[type] === id;
    return `<button class="collection-item ${isUnlocked ? "" : "locked"} ${equipped ? "equipped" : ""}" data-kind="${type}" data-id="${id}" ${isUnlocked ? "" : "disabled"}>
      <span class="collection-glyph">${type === "weapon" ? "⌁" : "◈"}</span>
      <span class="collection-copy"><strong>${name}</strong><small>${description}</small></span>
      <span class="collection-status">${!isUnlocked ? `${required} KILLS` : equipped ? "EQUIPPED" : "SELECT"}</span>
    </button>`;
  };
  $("collection-list").innerHTML = `<div class="collection-section">WEAPONS <span>FIELD-TESTED HARDWARE</span></div>${weapons.map((item) => makeItem(item, "weapon")).join("")}
    <div class="collection-section">OPERATIVES <span>DIFFERENT LOOK. SAME CHAOS.</span></div>${characters.map((item) => makeItem(item, "character")).join("")}
    <div class="collection-section achievement-title">ACHIEVEMENTS <span>${save.achievements.length} UNLOCKED</span></div>
    <div class="achievement-line">${save.achievements.map((item) => `<span>✦ ${item}</span>`).join("") || "<span>YOUR FIRST RUN STARTS IT ALL.</span>"}</div>`;
}

function finishRun(result, canRevive = true) {
  lastRun = result;
  reviveAvailable = true;
  const previousBest = save.bestTime;
  save.bestTime = Math.max(save.bestTime, Math.floor(result.elapsed));
  save.totalKills += result.kills;
  save.runs += 1;
  if (result.kills > 0) recordAchievement("FIRST BLOOD", "FIRST BLOOD");
  if (save.totalKills >= 50) recordAchievement("SWARM BREAKER", "SWARM BREAKER");
  if (result.elapsed >= 120) recordAchievement("STILL STANDING", "STILL STANDING");
  if (result.bosses > 0) recordAchievement("HEADHUNTER", "HEADHUNTER");
  if (save.bestTime > previousBest) recordAchievement("NEW RECORD", "NEW RECORD");
  persist();
  updateMenuStats();
  $("result-time").textContent = formatTime(result.elapsed);
  $("result-kills").textContent = String(result.kills).padStart(2, "0");
  $("result-level").textContent = String(result.level).padStart(2, "0");
  $("new-record").classList.toggle("hidden", save.bestTime <= previousBest);
  $("reward-revive-button").classList.toggle("hidden", !canRevive || !platform?.ready);
  showOnly("gameover-screen");
}

function beginRun() {
  audio.start();
  audio.setMuted(!soundEnabled());
  game.start({
    weapon: save.weapon,
    character: save.character,
    unlockedWeapons: Object.keys(WEAPON_UNLOCKS).filter(unlockedWeapon),
    environment: save.environment,
  });
}

function showArmory() {
  updateCollection();
  showOnly("collection-screen");
}

function closePanelToMenu() {
  game.setStage("menu");
  showOnly("main-menu");
  updateMenuStats();
}

function bindButtons() {
  $("play-button").addEventListener("click", beginRun);
  $("environment-button").addEventListener("click", openEnvironmentSelection);
  $("environment-close").addEventListener("click", closePanelToMenu);
  $("environment-list").addEventListener("click", (event) => {
    const card = event.target.closest("[data-environment-id]");
    if (card && !card.disabled) chooseEnvironment(card.dataset.environmentId);
  });
  $("world-deploy-button").addEventListener("click", beginRun);
  $("pause-button").addEventListener("click", () => game.pause());
  $("resume-button").addEventListener("click", () => game.resume());
  $("quit-button").addEventListener("click", () => finishRun({ elapsed: game.elapsed, kills: game.kills, level: game.level, bosses: game.bossCount }, false));
  $("retry-button").addEventListener("click", beginRun);
  $("reload-button").addEventListener("click", () => game.startReload());
  $("weapon-cycle-button").addEventListener("click", () => game.cycleWeapon());
  $("menu-button").addEventListener("click", closePanelToMenu);
  $("collection-button").addEventListener("click", showArmory);
  $("collection-close").addEventListener("click", closePanelToMenu);
  $("settings-button").addEventListener("click", () => showOnly("settings-screen"));
  $("settings-close").addEventListener("click", closePanelToMenu);
  $("sound-button").addEventListener("click", () => setSound(soundEnabled()));
  $("settings-sound-button").addEventListener("click", () => setSound(soundEnabled()));
  $("graphics-quality").value = save.graphics;
  $("graphics-quality").addEventListener("change", (event) => {
    save.graphics = event.target.value;
    game.setGraphicsQuality(save.graphics);
    persist();
  });
  bindAudioVolumes();
  $("upgrade-cards").addEventListener("click", (event) => {
    const card = event.target.closest("[data-upgrade]");
    if (card) game.chooseUpgrade(card.dataset.upgrade);
  });
  $("collection-list").addEventListener("click", (event) => {
    const item = event.target.closest("[data-id]");
    if (!item || item.disabled) return;
    save[item.dataset.kind] = item.dataset.id;
    persist();
    audio.play("click");
    updateCollection();
  });
  $("reward-revive-button").addEventListener("click", () => {
    if (!reviveAvailable || !platform?.ready) return;
    const requested = platform.requestRewardedAd();
    if (!requested) return;
    reviveAvailable = false;
    $("reward-revive-button").disabled = true;
    $("reward-revive-button").textContent = "CONNECTING...";
  });
  document.querySelectorAll("button").forEach((button) => button.addEventListener("pointerdown", () => audio?.play("click"), { passive: true }));
  bindJoystick();
}

function bindAudioVolumes() {
  const controls = [
    ["music-volume", "music", "music-volume-value"],
    ["effects-volume", "effects", "effects-volume-value"],
    ["ambience-volume", "ambience", "ambience-volume-value"],
  ];
  for (const [inputId, key, outputId] of controls) {
    const input = $(inputId);
    const output = $(outputId);
    input.value = String(save.volumes[key]);
    output.textContent = `${Math.round(Number(input.value) * 100)}%`;
    input.addEventListener("input", () => {
      save.volumes[key] = Number(input.value);
      output.textContent = `${Math.round(save.volumes[key] * 100)}%`;
      audio.setVolumes(save.volumes);
    });
    input.addEventListener("change", persist);
  }
}

function bindJoystick() {
  const base = $("joystick");
  const knob = $("joystick-knob");
  let pointer = null;
  const move = (event) => {
    if (event.pointerId !== pointer) return;
    const rect = base.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.min(42, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    knob.style.transform = `translate(${Math.cos(angle) * length}px, ${Math.sin(angle) * length}px)`;
    game.touchMove = new THREEVector(Math.cos(angle) * length / 42, 0, Math.sin(angle) * length / 42);
  };
  const end = (event) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    game.touchMove = null;
    knob.style.transform = "translate(0, 0)";
  };
  base.addEventListener("pointerdown", (event) => {
    pointer = event.pointerId;
    base.setPointerCapture(pointer);
    move(event);
  });
  base.addEventListener("pointermove", move);
  base.addEventListener("pointerup", end);
  base.addEventListener("pointercancel", end);
  $("dash-button").addEventListener("pointerdown", (event) => {
    event.preventDefault();
    game.tryDash();
  });
}

function THREEVector(x, y, z) {
  return { x, y, z };
}

async function initialize() {
  audio = new AudioEngine();
  audio.setMuted(!soundEnabled());
  audio.setVolumes(save.volumes);
  audio.setEnvironment(save.environment);
  platform = new PlatformBridge({
    onMuteChange: (muted) => {
      platformMuted = muted || new URLSearchParams(location.search).get("muteAudio") === "true";
      audio.setMuted(!soundEnabled());
      if (soundEnabled() && game?.stage === "playing") audio.start();
      updateMenuStats();
    },
    onAdStart: () => {
      audio.setMuted(true);
      $("reward-revive-button").textContent = "SIGNALING...";
    },
    onAdEnd: (rewarded) => {
      audio.setMuted(!soundEnabled());
      $("reward-revive-button").disabled = false;
      $("reward-revive-button").textContent = "REVIVE WATCH AD";
      if (rewarded) {
        game.revive();
        $("gameover-screen").classList.add("hidden");
        $("reward-revive-button").classList.add("hidden");
        audio.start();
      } else {
        reviveAvailable = true;
      }
    },
  });
  const platformReady = await platform.initialize();
  if (platformReady && new URLSearchParams(location.search).get("muteAudio") === "true") platformMuted = true;
  game = new ChaosGame($("game-canvas"), {
    onStage: (stage) => {
      $("hud").classList.toggle("hidden", stage !== "playing");
      if (stage === "paused") showOnly("pause-screen");
      if (stage === "upgrade") showOnly("upgrade-screen");
      if (stage === "playing") {
        screens.forEach((id) => $(id).classList.add("hidden"));
        $("main-menu").classList.add("hidden");
        audio.start();
        platform.gameplayStart();
      } else {
        audio.pause();
        platform.gameplayStop();
      }
    },
    onStats: updateStats,
    onUpgradeChoices: renderUpgradeCards,
    onSound: (name) => audio.play(name),
    onUpgrade: (upgrade) => showToast(`${upgrade.name} ONLINE`),
    onOverdrive: (active) => { if (active) showToast("4-KILL STREAK  ·  OVERDRIVE"); },
    onWeaponChange: (weapon) => showToast(`${weapon.name} ACTIVE`),
    onEnvironment: (environment) => {
      $("world-chip").textContent = `${environment.name} · ${environment.title}`;
      $("boss-name").textContent = environment.bossName;
      audio.setEnvironment(environment.id);
    },
    onEnvironmentHazard: (label) => {
      showToast(`${label} · MOVE`);
      audio.play("hazard");
    },
    onBossPhase: (phase) => showToast(`BOSS PHASE ${String(phase).padStart(2, "0")}`),
    onPauseRequest: () => {
      if (game.stage === "playing") game.pause();
      else if (game.stage === "paused") game.resume();
    },
    onGameOver: finishRun,
    onBoss: (active) => $("boss-wrap").classList.toggle("hidden", !active),
    onBossDefeated: () => platform.happyTime(),
    onToast: showToast,
  });
  game.setGraphicsQuality(save.graphics);
  platform.loadingComplete();
  bindButtons();
  updateMenuStats();
  $("loading-screen").classList.add("loading-done");
  window.setTimeout(() => $("loading-screen").remove(), 500);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game.stage === "playing") game.pause();
  });
}

initialize();
