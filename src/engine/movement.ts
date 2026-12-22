import { SwingPool, SwingType } from '../types';

/**
 * Tuned Valorant Lateral Peek Physics:
 * - Standard rifle lateral peek speed: 4.65 m/s
 * - Shift-walk / slow-creep speed: ~2.90 m/s
 * - Ground acceleration ramp: 19.5 m/s^2 (~0.24s ramp to full speed)
 * - Crouch speed: 2.0 m/s with slower crouch acceleration (9.5 m/s^2)
 * - Crisp counter-strafe stop: 42.0 m/s^2 (~0.11s)
 *
 * Orb geometry reference (orbRadius = 0.142m, 1 ball length = 0.284m):
 * - offset = 0.00m  -> Orb center is directly on the corner plane (exactly HALF behind cover)
 * - offset = +0.14m -> Orb trailing edge just touches the corner wall (wall-hug)
 * - offset = +0.43m -> Orb is 1 full ball length clear of the wall (start of Wide Swing zone)
 */
export const VALORANT_RUN_SPEED = 4.65;
export const VALORANT_WALK_SPEED = 2.9;
export const VALORANT_ACCEL = 19.5;
export const VALORANT_CROUCH_ACCEL = 9.5;
export const VALORANT_COUNTER_STRAFE_DECEL = 42.0;
export const VALORANT_CROUCH_SPEED = 2.0;

export interface MovementSegment {
  targetOffset: number;
  speed: number;
  holdSeconds: number;
  crouchOnHold: boolean;
}

export interface EnemyMotionState {
  offset: number;
  velocity: number;
  crouch: number;
  active: boolean;
  segmentIndex: number;
  holdTimer: number;
  holding: boolean;
  strideDistance: number;
  swingType: SwingType;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function pickSwingType(pool: SwingPool, jiggleEnabled: boolean): SwingType {
  const baseWide =
    pool === 'wide' ? true : pool === 'short' ? false : Math.random() < 0.5;

  if (jiggleEnabled && Math.random() < 0.42) {
    return baseWide ? 'jiggle-wide' : 'jiggle-short';
  }
  return baseWide ? 'wide' : 'short';
}

/**
 * Picks a natural procedural entry speed:
 * - Most peeks are standard rifle-run (~4.45–4.75 m/s)
 * - Occasional slow shift-walk / creep clear (~2.75–3.15 m/s)
 * - Occasional slightly brisk pistol/fast swing (~4.80–5.00 m/s)
 */
function pickProceduralSpeed(allowSlowWalk = true): number {
  const r = Math.random();
  if (allowSlowWalk && r < 0.16) {
    return randRange(2.75, 3.15);
  }
  if (r > 0.86) {
    return randRange(4.8, 5.02);
  }
  return randRange(4.45, 4.78);
}

/**
 * Generates a unique, non-repeating procedural peek sequence every round:
 * - Short swing: stops between -0.01m and +0.16m (half behind cover -> hugging wall)
 * - Wide swing: stops anywhere beyond ~1 ball length off the wall (+0.45m -> maxWide)
 * - Procedural pre-peek jiggles (1–3 micro-baits with random depth, speed, pause, and crouch)
 * - Procedural mid-swing variations: double-step hesitation, crouch-stops, or brief fake-tuck
 */
export function buildProceduralPeekPlan(
  swingType: SwingType,
  maxWideDistance: number
): { startOffset: number; segments: MovementSegment[] } {
  const clampedMaxWide = Math.max(1.6, Math.min(maxWideDistance, 2.95));
  const isWide = swingType === 'wide' || swingType === 'jiggle-wide';
  const hasJiggle = swingType === 'jiggle-wide' || swingType === 'jiggle-short';

  const segments: MovementSegment[] = [];
  let startOffset: number;

  if (hasJiggle) {
    // Start tight behind cover from 0 m/s and procedurally roll 1, 2, or (rarely) 3 micro-baits
    startOffset = -randRange(0.32, 0.52);
    const rCount = Math.random();
    const baitCount = rCount < 0.58 ? 1 : rCount < 0.9 ? 2 : 3;

    for (let i = 0; i < baitCount; i++) {
      // Each bait independently rolls razor-tight exposure (-0.06m pixel-flash to +0.06m half-orb)
      const baitExposure = randRange(-0.06, 0.06);
      const baitSpeed = VALORANT_RUN_SPEED * randRange(0.72, 1.0);
      const baitHold = randRange(0.0, 0.055);
      const baitCrouch = Math.random() < 0.14;

      segments.push({
        targetOffset: baitExposure,
        speed: baitSpeed,
        holdSeconds: baitHold,
        crouchOnHold: baitCrouch,
      });

      // Tuck back just behind cover (deeper on final bait if committing to a wide swing)
      const isLastBait = i === baitCount - 1;
      const tuckDepth =
        isLastBait && isWide ? -randRange(0.55, 1.05) : -randRange(0.28, 0.58);
      const tuckPause = isLastBait
        ? randRange(0.14, 0.5)
        : randRange(0.08, 0.28);

      segments.push({
        targetOffset: tuckDepth,
        speed: VALORANT_RUN_SPEED * randRange(0.82, 1.0),
        holdSeconds: tuckPause,
        crouchOnHold: false,
      });
    }
  } else if (isWide) {
    // Varied behind-wall runway so wide swings have unpredictable exit velocity & timing
    startOffset = -randRange(0.85, 1.65);
  } else {
    // Tight behind-wall start for half-cover short swings
    startOffset = -randRange(0.34, 0.68);
  }

  // === PROCEDURAL COMMIT SWING ===
  const commitSpeed = pickProceduralSpeed(!hasJiggle);

  if (!isWide) {
    // SHORT SWING: Half behind cover (-0.01m) up to tight wall-hug (+0.16m)
    const shortTarget = randRange(-0.01, 0.16);
    const shortCrouch = Math.random() < 0.2;
    const shortHold = randRange(0.38, 0.92);

    segments.push({
      targetOffset: shortTarget,
      speed: commitSpeed,
      holdSeconds: shortHold,
      crouchOnHold: shortCrouch,
    });

    // ~24% chance if still alive: quick tuck back behind wall then re-peek slightly wider
    if (Math.random() < 0.24) {
      segments.push({
        targetOffset: -randRange(0.32, 0.56),
        speed: VALORANT_RUN_SPEED,
        holdSeconds: randRange(0.18, 0.42),
        crouchOnHold: false,
      });
      segments.push({
        targetOffset: randRange(0.05, 0.55),
        speed: pickProceduralSpeed(false),
        holdSeconds: randRange(0.4, 0.8),
        crouchOnHold: Math.random() < 0.2,
      });
    }
  } else {
    // WIDE SWING: Anything beyond ~1 ball length off the wall (+0.45m .. clampedMaxWide)
    // Continuous multi-band roll so shallow-wide (0.45-0.95m), mid-wide (0.95-1.8m), and deep-wide all happen naturally
    const band = Math.random();
    let wideTarget: number;
    if (band < 0.28) {
      wideTarget = randRange(0.45, Math.min(1.0, clampedMaxWide));
    } else if (band < 0.72) {
      wideTarget = randRange(Math.min(0.95, clampedMaxWide * 0.5), Math.min(1.95, clampedMaxWide));
    } else {
      wideTarget = randRange(Math.min(1.85, clampedMaxWide * 0.72), clampedMaxWide);
    }

    // ~22% chance of a procedural "double-step / slice-the-pie" hesitation before accelerating wide!
    if (wideTarget > 1.05 && Math.random() < 0.22) {
      const stepStop = randRange(0.12, 0.48);
      segments.push({
        targetOffset: stepStop,
        speed: commitSpeed,
        holdSeconds: randRange(0.1, 0.24),
        crouchOnHold: false,
      });
    }

    segments.push({
      targetOffset: wideTarget,
      speed: commitSpeed,
      holdSeconds: randRange(0.36, 0.85),
      crouchOnHold: Math.random() < 0.24,
    });
  }

  return { startOffset, segments };
}

/**
 * Dynamically generates the next organic post-stop counter-strafe/reposition if the orb is still alive.
 * Guarantees movement never freezes into a static loop or repeats canned tracks.
 */
function generateNextDynamicSegment(
  currentOffset: number,
  maxWideDistance: number
): MovementSegment {
  const clampedMaxWide = Math.max(1.6, Math.min(maxWideDistance, 2.95));
  const roll = Math.random();

  // Occasional quick dip back to half-cover / behind corner then re-peek
  if (currentOffset < 0.9 && roll < 0.16) {
    return {
      targetOffset: randRange(-0.35, 0.05),
      speed: VALORANT_RUN_SPEED * randRange(0.85, 1.0),
      holdSeconds: randRange(0.16, 0.36),
      crouchOnHold: false,
    };
  }

  // Pick a random direction biased back toward the middle of the lane if near an edge
  let dir = Math.random() < 0.5 ? 1 : -1;
  if (currentOffset <= 0.2) dir = 1;
  else if (currentOffset >= clampedMaxWide - 0.35) dir = -1;

  // Varied strafe length: tight A-D micro-strafe (0.24-0.55m) or wider reposition (0.55-1.25m)
  const stepDist = roll < 0.58 ? randRange(0.24, 0.58) : randRange(0.58, 1.25);
  const nextTarget = Math.max(0.02, Math.min(clampedMaxWide, currentOffset + dir * stepDist));

  return {
    targetOffset: nextTarget,
    speed: pickProceduralSpeed(true),
    holdSeconds: randRange(0.26, 0.78),
    crouchOnHold: Math.random() < 0.22,
  };
}

export class EnemyMovementController {
  public state: EnemyMotionState;
  private segments: MovementSegment[] = [];
  private maxWideDistance = 2.6;
  private onFootstep?: () => void;
  private lastStepDistance = 0;

  constructor(onFootstep?: () => void) {
    this.onFootstep = onFootstep;
    this.state = {
      offset: -1.0,
      velocity: 0,
      crouch: 0,
      active: false,
      segmentIndex: 0,
      holdTimer: 0,
      holding: false,
      strideDistance: 0,
      swingType: 'wide',
    };
  }

  public reset(swingType: SwingType, maxWideDistance: number): void {
    this.maxWideDistance = maxWideDistance;
    const plan = buildProceduralPeekPlan(swingType, maxWideDistance);
    this.segments = plan.segments;
    this.lastStepDistance = 0;
    this.state = {
      offset: plan.startOffset,
      velocity: 0,
      crouch: 0,
      active: false,
      segmentIndex: 0,
      holdTimer: 0,
      holding: false,
      strideDistance: 0,
      swingType,
    };
  }

  public startSwing(): void {
    this.state.active = true;
  }

  public update(dt: number): void {
    if (!this.state.active || this.segments.length === 0) return;

    const seg = this.segments[Math.min(this.state.segmentIndex, this.segments.length - 1)];

    // Smooth crouch/uncrouch transition (~0.17s)
    const targetCrouch = this.state.holding && seg.crouchOnHold ? 1 : 0;
    const crouchRate = 5.8;
    if (this.state.crouch < targetCrouch) {
      this.state.crouch = Math.min(targetCrouch, this.state.crouch + crouchRate * dt);
    } else if (this.state.crouch > targetCrouch) {
      this.state.crouch = Math.max(targetCrouch, this.state.crouch - crouchRate * dt);
    }

    if (this.state.holding) {
      if (Math.abs(this.state.velocity) > 0.001) {
        const sign = Math.sign(this.state.velocity);
        const nextVel = this.state.velocity - sign * VALORANT_COUNTER_STRAFE_DECEL * dt;
        if (Math.sign(nextVel) !== sign || Math.abs(nextVel) < 0.08) {
          this.state.velocity = 0;
        } else {
          this.state.velocity = nextVel;
          this.state.offset += this.state.velocity * dt;
        }
      }

      this.state.holdTimer += dt;
      if (this.state.holdTimer >= seg.holdSeconds) {
        if (this.state.segmentIndex < this.segments.length - 1) {
          this.state.segmentIndex++;
        } else {
          // Dynamically synthesize the next organic strafe segment on the fly!
          this.segments.push(generateNextDynamicSegment(this.state.offset, this.maxWideDistance));
          this.state.segmentIndex++;
        }
        this.state.holding = false;
        this.state.holdTimer = 0;
      }
      return;
    }

    const diff = seg.targetOffset - this.state.offset;
    const dir = Math.sign(diff);
    const dist = Math.abs(diff);

    const currentSpeed = Math.abs(this.state.velocity);
    const stoppingDist = (currentSpeed * currentSpeed) / (2 * VALORANT_COUNTER_STRAFE_DECEL);

    if (dist <= Math.max(0.012, stoppingDist)) {
      this.state.holding = true;
      this.state.holdTimer = 0;
      const sign = Math.sign(this.state.velocity);
      const nextVel = this.state.velocity - sign * VALORANT_COUNTER_STRAFE_DECEL * dt;
      if (Math.sign(nextVel) !== sign || Math.abs(nextVel) < 0.1) {
        this.state.velocity = 0;
        this.state.offset = seg.targetOffset;
      } else {
        this.state.velocity = nextVel;
        this.state.offset += this.state.velocity * dt;
      }
    } else {
      // Smoothly blend max speed & acceleration with crouch state
      const c = this.state.crouch;
      const maxSpeed = seg.speed * (1 - c) + VALORANT_CROUCH_SPEED * c;
      const groundAccel = VALORANT_ACCEL * (1 - c) + VALORANT_CROUCH_ACCEL * c;
      const desiredVel = dir * maxSpeed;

      const reversing = Math.sign(this.state.velocity) !== 0 && Math.sign(this.state.velocity) !== dir;
      if (reversing) {
        const brakeStep = VALORANT_COUNTER_STRAFE_DECEL * dt;
        if (Math.abs(this.state.velocity) <= brakeStep) {
          const remainingDt = dt - Math.abs(this.state.velocity) / VALORANT_COUNTER_STRAFE_DECEL;
          this.state.velocity = dir * Math.min(maxSpeed, groundAccel * Math.max(0, remainingDt));
        } else {
          this.state.velocity += dir * brakeStep;
        }
      } else {
        const velDiff = desiredVel - this.state.velocity;
        const maxStep = groundAccel * dt;
        if (Math.abs(velDiff) <= maxStep) {
          this.state.velocity = desiredVel;
        } else {
          this.state.velocity += Math.sign(velDiff) * maxStep;
        }
      }

      const prevOffset = this.state.offset;
      this.state.offset += this.state.velocity * dt;

      if ((dir > 0 && this.state.offset > seg.targetOffset) || (dir < 0 && this.state.offset < seg.targetOffset)) {
        this.state.offset = seg.targetOffset;
        this.state.holding = true;
        this.state.holdTimer = 0;
      }

      const moved = Math.abs(this.state.offset - prevOffset);
      this.state.strideDistance += moved;

      // Silent when shift-walking (<= 3.2 m/s), footsteps only when running!
      if (this.state.strideDistance - this.lastStepDistance >= 1.55 && Math.abs(this.state.velocity) > 3.25) {
        this.lastStepDistance = this.state.strideDistance;
        this.onFootstep?.();
      }
    }
  }
}
