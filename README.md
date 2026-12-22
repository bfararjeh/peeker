# PEEKER

A 3D Valorant "Hold the Angle" time-trial simulator.

## Features

- **12 Intricate Multi-Angle Maps (36 Angles)**: Original flat-shaded greybox arenas (**Bazaar**, **Atrium**, **Courtyard**, **Arcade**, **Dockyard**, **Sanctum**, **Overlook**, **Foundry**, **Spire**, **Quarry**, **Citadel**, **Viaduct**) — each with 3 distinct simultaneously visible angles spanning `10.5m` to `41m` and `-7.4m` downward drops to `+6.8m` elevated ledges.
- **Angle Hint Toggle**: Turn **Angle Hint On** for staggered red-to-grey peek-wall flashes (`0.5s` orienting delay, re-flashes same wall for multi-enemy trades, holds swings until all fades finish), or **Off** to split-hold all 3 angles blindly.
- **Multi-Enemy Staggered / Trade Swings**: Choose `1`, `2`, `3`, or `1–3` enemies per round. Extra orbs swing staggered `0.3s–1.15s` apart (either trading the same corner or splitting from another angle), timed by total round clear time (first orb visible to final kill).
- **Procedural Enemy Movement**: Shadowless floating head-height orbs with tuned lateral speed (`4.65 m/s`), visible acceleration ramps (`19.5 m/s²` standing, `9.5 m/s²` from crouch), half-cover short swings, wide swings, optional procedural jiggle baits, silent walk clears, and dynamic post-stop strafes.
- **Real Valorant Audio & Calibrated Weapons**: Bundled real Valorant audio clips for **Vandal**, **Sheriff**, **Operator** (`2.5x` / `5.0x` hold-to-scope setting), Kill chime, and Blue Flash pop, paired with dual-curve camera/bullet recoil calibrated from 10m Range videos.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173/`.

## Controls

- `LMB`: Fire
- `RMB (Hold)`: ADS / Scope
- `R`: Reload
- `ESC`: Pause & adjust sensitivity
