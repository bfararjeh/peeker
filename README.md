# PEEKER

A 3D Valorant "Hold the Angle" time-trial simulator.

## Features

- **Authentic Valorant Movement Physics**: Enemy agents accelerate behind cover to full rifle run speed (`5.4 m/s`, `39 m/s²` acceleration) before crossing the corner and stop sharply via counter-strafe deceleration (`60 m/s²`).
- **Swing Variations**: Fast & wide swings, tight short peeks, and optional shoulder-bait jiggle peeks into wide/short commits, plus post-stop micro-strafes and crouches.
- **Valorant Aiming & FOV**: Pointer Lock 3D FPS controls with exact Valorant `103°` horizontal FOV (`70.53°` vertical) and exact Valorant sensitivity formula (`0.07° * sens` per count, with focal-length scoped sensitivity scaling).
- **5 Weapons**: Vandal, Phantom, Sheriff, Operator (`2.5x` / `5.0x` scope), and Guardian with authentic damage falloff, fire rates, first-shot spread, recoil climb/recovery, and synthesized audio.
- **8 Valorant-Inspired 3D Angles**: Close (`Bind — Hookah`, `Bind — A Short`), Mid (`Ascent — A Main`, `Ascent — Mid Link`), Far (`Haven — C Long`, `Breeze — Mid Pillar`), and Elevated (`Split — B Heaven` downward, `Icebox — A Belt` upward).
- **Exact Visibility Timing & Scorecard**: Reaction time and Time-to-Kill (TTK) start on the exact frame the enemy clears the corner wall. End-of-session scorecard breaks down TTK by swing type, range, headshot rate, accuracy, and personal bests.

## Getting Started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

## Controls

- `LMB`: Fire
- `RMB`: ADS / Operator Scope (`2.5x` → `5.0x` → hip)
- `R`: Reload
- `ESC`: Pause & adjust sensitivity
