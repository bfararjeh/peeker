# PEEKER

A 3D Valorant "Hold the Angle" time-trial simulator.

## Features

- **Authentic Valorant Movement Physics**: Floating head-height target orb accelerates behind cover to full Valorant rifle run speed (`5.40 m/s`, `48 m/s²` acceleration) before clearing the corner and stops sharply via counter-strafe deceleration (`68 m/s²`).
- **Swing Variations**: Fast & wide swings, tight short peeks, and optional shoulder-bait jiggle peeks into wide/short commits, plus post-stop crouches and micro-strafes.
- **Toggleable Enemy Flashes**: Choose `Off`, `Sometimes`, or `Every Round`. Flashes arrive **around the corner** (Phoenix/Skye curve), **over the wall** (KAY/O arc), or **through the wall** (Breach drill charge). If the flash pops anywhere on your screen, you get blinded; flick away before it pops to dodge it cleanly and snap back for the kill.
- **Valorant Aiming, FOV & Recoil**: Pointer Lock 3D FPS controls locked to exact `103°` horizontal FOV and exact Valorant sensitivity (`0.07° * sens` per count, focal-length scoped scaling), clean view with no gun model clutter, center-weighted Gaussian first-shot accuracy, Valorant spray bullet climb & recovery hold, and optional dynamic firing-error crosshair.
- **5 Weapons**: Vandal, Phantom (silenced, 140 dink at mid range, no tracers), Sheriff (145 dink beyond 30m), Operator (`2.5x` / `5.0x` scope), and Guardian.
- **14 Valorant-Inspired 3D Angles**: Close (`Bind Hookah`, `Haven A Sewers`, `Ascent B Main`, `Bind A Short`), Mid (`Haven Garage`, `Ascent A Main`, `Lotus A Rubble`, `Ascent Mid Link`), Far (`Bind B Long`, `Breeze Mid Pillar`, `Haven C Long`), and Elevated (`Split B Heaven`, `Split Mid Mail`, `Icebox A Belt`).
- **Exact Visibility Timing & Scorecard**: Reaction time and Time-to-Kill (TTK) start on the exact frame the orb clears the corner wall. End-of-session scorecard tracks Avg/Best TTK, first-shot reaction, 1-tap %, flashes dodged, breakdowns by swing type and range, and personal bests.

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
- `Turn Away`: Dodge incoming flash
- `ESC`: Pause & adjust sensitivity
