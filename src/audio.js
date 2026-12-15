export class AudioEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.ambienceTimer = null;
    this.musicStep = 0;
    this.playing = false;
    this.environmentId = "earth";
    this.volumes = { music: 0.65, effects: 0.75, ambience: 0.5 };
  }

  start() {
    if (this.muted) return;
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.context.destination);
      this.musicGain = this.context.createGain();
      this.effectsGain = this.context.createGain();
      this.ambienceGain = this.context.createGain();
      this.musicGain.connect(this.master);
      this.effectsGain.connect(this.master);
      this.ambienceGain.connect(this.master);
      this.setVolumes(this.volumes);
    }
    if (this.context.state === "suspended") this.context.resume();
    this.playing = true;
    if (!this.musicTimer) this.musicTimer = window.setInterval(() => this.playMusicNote(), 360);
    if (!this.ambienceTimer) this.ambienceTimer = window.setInterval(() => this.playAmbienceNote(), 1700);
  }

  pause() {
    this.playing = false;
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    if (this.ambienceTimer) window.clearInterval(this.ambienceTimer);
    this.musicTimer = null;
    this.ambienceTimer = null;
  }

  setEnvironment(environmentId) {
    this.environmentId = environmentId;
  }

  setVolumes(volumes) {
    for (const channel of ["music", "effects", "ambience"]) {
      const value = Number(volumes[channel]);
      this.volumes[channel] = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : this.volumes[channel];
    }
    if (!this.context) return;
    const now = this.context.currentTime;
    this.musicGain.gain.setTargetAtTime(this.volumes.music, now, 0.04);
    this.effectsGain.gain.setTargetAtTime(this.volumes.effects, now, 0.04);
    this.ambienceGain.gain.setTargetAtTime(this.volumes.ambience, now, 0.04);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.22, this.context.currentTime, 0.03);
    if (!this.muted && this.context?.state === "suspended") this.context.resume();
  }

  tone(frequency, duration = 0.1, type = "sine", volume = 0.12, slide = 0, channel = "effects") {
    if (this.muted || !this.context || !this.master) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, frequency + slide), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    const output = channel === "music" ? this.musicGain : channel === "ambience" ? this.ambienceGain : this.effectsGain;
    gain.connect(output);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  playMusicNote() {
    if (!this.playing) return;
    const scale = [55, 65.4, 73.4, 82.4, 98, 110, 82.4, 73.4];
    this.tone(scale[this.musicStep++ % scale.length], 0.3, "triangle", 0.025, 0, "music");
  }

  playAmbienceNote() {
    if (!this.playing) return;
    const tones = {
      mercury: 43.65, venus: 55, earth: 65.4, mars: 49, jupiter: 36.7, saturn: 41.2,
      uranus: 73.4, neptune: 32.7, moon: 55, asteroids: 38.9, alien: 82.4, blackhole: 27.5, station: 58.3,
    };
    const base = tones[this.environmentId] || tones.earth;
    this.tone(base, 1.25, "sine", 0.035, -base * 0.08, "ambience");
    if (["venus", "mars", "earth", "uranus", "neptune", "alien"].includes(this.environmentId)) {
      this.tone(base * 2.01, 0.8, "triangle", 0.012, base * 0.05, "ambience");
    }
  }

  play(name) {
    const sounds = {
      shoot: [260, 0.055, "square", 0.045, -100],
      "shoot-pulse": [260, 0.055, "square", 0.045, -100],
      "shoot-nova": [118, 0.13, "sawtooth", 0.1, -70],
      "shoot-arc": [820, 0.12, "triangle", 0.085, -420],
      "shoot-void": [185, 0.08, "square", 0.06, 110],
      "shoot-shotgun": [95, 0.2, "sawtooth", 0.12, -55],
      "shoot-dual": [390, 0.045, "square", 0.045, -140],
      "shoot-laser": [155, 0.22, "sawtooth", 0.1, 520],
      "shoot-rocket": [68, 0.27, "sawtooth", 0.14, -35],
      reload: [170, 0.14, "triangle", 0.07, 130],
      reloadComplete: [460, 0.1, "sine", 0.06, 170],
      switch: [360, 0.08, "triangle", 0.06, 180],
      hazard: [92, 0.24, "sawtooth", 0.09, -42],
      hit: [140, 0.08, "triangle", 0.07, -55],
      kill: [430, 0.12, "sine", 0.08, 250],
      crystal: [680, 0.18, "sine", 0.09, 220],
      level: [520, 0.35, "triangle", 0.12, 500],
      boss: [80, 0.65, "sawtooth", 0.12, -30],
      overdrive: [420, 0.38, "sawtooth", 0.12, 700],
      click: [360, 0.06, "sine", 0.06, 110],
      dash: [190, 0.16, "sawtooth", 0.09, 500],
    };
    const sound = sounds[name];
    if (sound) this.tone(...sound);
  }
}
