const sdk = () => window.CrazyGames?.SDK;

export class PlatformBridge {
  constructor({ onMuteChange, onAdStart, onAdEnd }) {
    this.onMuteChange = onMuteChange;
    this.onAdStart = onAdStart;
    this.onAdEnd = onAdEnd;
    this.ready = false;
    this.active = false;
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
    if (!this.ready || this.active) return;
    this.active = true;
    sdk()?.game.gameplayStart();
  }

  gameplayStop() {
    if (!this.ready || !this.active) return;
    this.active = false;
    sdk()?.game.gameplayStop();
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
