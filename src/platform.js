const sdk = () => window.CrazyGames?.SDK;
const MIN_GAMEPLAY_INTERVAL = 1000;

export class PlatformBridge {
  constructor({ onMuteChange, onAdStart, onAdEnd }) {
    this.onMuteChange = onMuteChange;
    this.onAdStart = onAdStart;
    this.onAdEnd = onAdEnd;
    this.ready = false;
    this.active = false;
    this.desiredActive = false;
    this.lastGameplayEventAt = 0;
    this.pendingGameplayTimer = 0;
    this.settingsListener = (settings) => {
      if (typeof settings?.muteAudio === "boolean") this.onMuteChange(settings.muteAudio);
    };
  }

  async initialize() {
    const api = sdk();
    if (!api) return false;
    try {
      await api.init();
      this.settingsListener(api.game.settings);
      api.game.addSettingsChangeListener(this.settingsListener);
      api.game.loadingStart();
      this.ready = true;
      return true;
    } catch (error) {
      this.ready = false;
      console.warn("CrazyGames SDK initialization failed; continuing without platform services.", error);
      return false;
    }
  }

  loadingComplete() {
    if (!this.ready) return;
    sdk()?.game.loadingStop();
  }

  gameplayStart() {
    if (!this.ready) return;
    this.desiredActive = true;
    this.syncGameplayState();
  }

  gameplayStop() {
    if (!this.ready) return;
    this.desiredActive = false;
    this.syncGameplayState();
  }

  syncGameplayState() {
    if (this.pendingGameplayTimer || this.desiredActive === this.active) return;
    const delay = Math.max(0, MIN_GAMEPLAY_INTERVAL - (Date.now() - this.lastGameplayEventAt));
    this.pendingGameplayTimer = window.setTimeout(() => {
      this.pendingGameplayTimer = 0;
      if (this.desiredActive === this.active) return;
      const api = sdk();
      if (!api) return;
      if (this.desiredActive) api.game.gameplayStart();
      else api.game.gameplayStop();
      this.active = this.desiredActive;
      this.lastGameplayEventAt = Date.now();
      this.syncGameplayState();
    }, delay);
  }

  happyTime() {
    if (!this.ready) return;
    sdk()?.game.happytime();
  }

  requestRewardedAd() {
    if (!this.ready) return false;
    let completed = false;
    const finish = (rewarded) => {
      if (completed) return;
      completed = true;
      this.onAdEnd(rewarded);
    };
    try {
      sdk().ad.requestAd("rewarded", {
        adStarted: () => {
          this.gameplayStop();
          this.onAdStart();
        },
        adError: (error) => {
          console.info("Rewarded ad unavailable.", error);
          finish(false);
        },
        adFinished: () => finish(true),
      });
      return true;
    } catch (error) {
      console.warn("Unable to request rewarded ad.", error);
      return false;
    }
  }
}
