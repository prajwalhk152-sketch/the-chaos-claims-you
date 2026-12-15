# CHAOS RUN: Evolve or Die

A fast, endless, third-person arena survival game built with Three.js, HTML5, CSS, and Vite. Player, weapon, enemy, planet, and environment art is generated at runtime; sound effects, music, and the world ambience are synthesized with Web Audio, so the project has no missing external asset dependencies.

The player is a detailed armored soldier with an articulated run cycle and eight distinct weapon models. Rogue soldiers, hunters, heavy units, drones, and the boss have separate silhouettes and movement details. These are procedural hard-surface models, not photorealistic third-party GLB assets or skeletal animation clips.

## Worlds

The **WORLDS** selector previews 13 procedurally generated 3D arenas: Mercury, Venus, ruined Earth, Mars, Jupiter Orbit, Saturn Rings, Uranus, Neptune, Moon Base, Asteroid Belt, Alien Planet, Black Hole, and Space Station. Earth is available at the start; the other environments unlock through lifetime eliminations. Each selected world is constructed on demand and cleaned up when replaced rather than loading every scene at startup.

Worlds change their planetary sky object, starfield, lighting, fog, terrain details, structures, arena palette, and enemy roster. Gameplay effects include Earth’s day/night lighting, Mars and Neptune storm visibility, low-gravity movement on the Moon, cryo slow zones on Uranus, damage zones on hazardous worlds, black-hole pull, and world-specific boss names and projectile patterns with a second phase. The visuals and textures are generated procedurally; no licensed external environment packs, planet maps, or GLB files are included.

## Play

- **Move:** WASD or arrow keys
- **Aim:** Move the mouse over the arena
- **Fire:** Automatic while a target is in range
- **Switch weapons:** Q, or the on-screen button on touch devices
- **Reload:** R or the in-game reload button; each weapon keeps its own magazine while holstered
- **Dash:** Shift, or the on-screen button on touch devices
- **Pause:** Escape, P, or the pause button
- **World selection:** Choose WORLDS from the main menu; unlocks use lifetime eliminations

Collect the energy shards that enemies drop. Each level gives you three random evolutions. Chain four eliminations within six seconds to activate Overdrive: faster movement, higher fire rate, and boosted damage. Survive long enough to face an overlord, earn persistent kill-based weapon and character unlocks, and beat your best survival time. The armory includes a pulse carbine, heavy machine gun, sniper energy rifle, plasma rifle, breach shotgun, twin pistols, laser cannon, and rocket launcher.

## Requirements

- Node.js 18 or newer
- A current desktop or mobile browser with WebGL support

## Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The CrazyGames integration is optional during local development; the game runs without the platform SDK.

## Production build

```bash
npm run build
npm run preview
```

The static, deployable game is written to `dist/`. Upload the contents of that folder to your HTML5 host. Vite emits hashed JavaScript and CSS assets and includes the single-page entry point.

## CrazyGames submission

The entry page loads the official CrazyGames HTML5 SDK v3 script. The game initializes the SDK when available, reports loading and gameplay start/stop events, observes the platform's `muteAudio` setting, and uses `requestAd("rewarded", ...)` only when the player explicitly chooses the revive option after a run. A revive is granted only when the SDK reports `adFinished`; an unfilled or failed ad never awards it. Without the SDK, the game and its local progression continue to work normally.

Before submitting:

1. Build with `npm run build` and test the generated `dist/` build on a web server. The Vite configuration emits relative asset URLs for embedded game pages.
2. Upload the `dist/` output through the CrazyGames developer portal and test in its SDK environment. The SDK's ad inventory and platform events are provided by CrazyGames; this project does not simulate ads.
3. Verify desktop and touch controls, mute behavior, the rewarded-ad success/error flow, and performance on the devices you intend to support.
4. Add the submitted game to the CrazyGames portal and follow the current [HTML5 SDK documentation](https://docs.crazygames.com/sdk/intro/) and [publishing requirements](https://docs.crazygames.com/requirements/intro/) for review and release.

On Windows, package the production build for upload with:

```powershell
Compress-Archive -Path .\dist\* -DestinationPath .\chaos-run-crazygames.zip -Force
```

## Project layout

```text
index.html          Game shell and CrazyGames SDK script
src/
  audio.js          Generated Web Audio effects and ambient loop
  game.js           Three.js arena, combat, enemies, pickups, and upgrades
  environments.js   Lazy procedural planet scenes, hazards, and environment data
  models.js         Procedural armored character, weapon, and enemy models
  main.js           HUD, menus, local progression, controls, and game flow
  platform.js       Optional CrazyGames SDK lifecycle and rewarded-ad bridge
  style.css         Responsive menu, HUD, and touch interface
vite.config.js      Relative-path production build configuration
```

## Progress and performance

High score, lifetime eliminations, settings, selected world, equipped weapons/characters, and achievements are stored in browser `localStorage`. Progress is local to the browser and is not an account/cloud save. Model geometry is cached, materials and surface maps are shared where possible, and projectiles, crystals, and particles are pooled. The game also caps its enemy/effect counts, offers Low/Medium/High renderer pixel-ratio presets, and avoids real-time shadow maps. There are no paid items, external art packs, or fake advertisement placements.
