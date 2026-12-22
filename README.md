# PEEKER

A 3D Valorant "Hold the Angle" time-trial simulator.

## Features

- **Procedural Enemy Movement**: Floating head-height target orb with tuned lateral peek speed (`4.65 m/s`), visible acceleration ramps (`19.5 m/s²` standing, `9.5 m/s²` from crouch), half-cover short swings (`-0.01m` to `+0.16m`), wide swings (beyond 1 ball length off the wall), optional procedural jiggle baits, silent walk clears, hesitation steps, and dynamic post-stop strafes.
- **Toggleable Enemy Flashes**: Choose `Off`, `Sometimes`, or `Every Round`. Flashes appear in place (around the corner, over the wall, or through the wall) and pop after `0.52s`. If a flash pops anywhere on your screen, you get blinded; flick away to dodge.
- **Valorant Aiming & Weapons**: Pointer Lock FPS controls at `103°` horizontal FOV and `0.07° * sensitivity` yaw math, with **Vandal**, **Sheriff**, and **Operator** (`2.5x` hold-to-scope).
- **33 Varied Plain 3D Angles**: Open courtyards, freestanding center pillars, angled plazas, terraced steps, steep downward sniper overlooks (`+3.2m` to `+4.8m`), sunken upward pits (`+2.8m` to `+4.2m`), and Haven A Heaven windows — ultra-plain untextured flat geometry for maximum target clarity.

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
