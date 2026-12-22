import { SwingPool, SwingType } from '../types';

/**
 * Exact Valorant Ground Movement Constants (128-tick verified):
 * - Rifle run speed (Vandal / Phantom / Guardian): 5.40 m/s (540 UU/s)
 * - Ground acceleration: ~30 m/s^2 (0 -> 5.40 m/s in ~0.18s, natural non-teleporty ramp)
 * - Counter-strafe / friction stop: ~52 m/s^2 (5.40 -> 0 m/s in ~0.104s)
 * - Crouch speed: 2.10 m/s
 *
 * Runway realism:
 * - Short peeks start closer behind cover (0.8–1.2m), matching real tight angle clears
 *   so they don't always rocket past the edge at full sprint.
 * - Wide swings take a deeper runway (1.7–2.2m) and cross at full 5.40 m/s Valorant rifle speed.
 */
export const VALORANT_RUN_SPEED = 5.4;
export const VALORANT_ACCEL = 30.0;
export const VALORANT_COUNTER_STRAFE_DECEL = 52.0;
export const VALORANT_CROUCH_SPEED = 2.1;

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

export function pickSwingType(pool: SwingPool): SwingType {
  const r = Math.random();
  switch (pool) {
    case 'wide':
      return 'wide';
    case 'short':
      return 'short';
    case 'wide-short':
      return r < 0.5 ? 'wide' : 'short';
    case 'all-jiggle':
      if (r < 0.4) return 'wide';
      if (r < 0.8) return 'short';
      return r < 0.92 ? 'jiggle-wide' : 'jiggle-short';
  }
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function buildPeekPlan(
  swingType: SwingType,
  maxWideDistance: number
): { startOffset: number; segments: MovementSegment[] } {
  const clampedMaxWide = Math.max(2.0, Math.min(maxWideDistance, 3.3));

  if (swingType === 'wide') {
    const startOffset = -randRange(1.65, 2.25);
    const wideTarget = randRange(Math.min(2.0, clampedMaxWide * 0.74), clampedMaxWide);
    const shouldCrouch = Math.random() < 0.22;
    const followStrafeDir = Math.random() < 0.5 ? -1 : 1;
    const strafeTarget = Math.max(
      0.75,
      Math.min(clampedMaxWide, wideTarget + followStrafeDir * randRange(0.75, 1.25))
    );
    return {
      startOffset,
      segments: [
        {
          targetOffset: wideTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.55, 0.92),
          crouchOnHold: shouldCrouch,
        },
        {
          targetOffset: strafeTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.5, 0.85),
          crouchOnHold: false,
        },
        {
          targetOffset: wideTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: 99,
          crouchOnHold: false,
        },
      ],
    };
  }

  if (swingType === 'short') {
    // Tight angle clear: realistic shorter behind-wall runway (0.85m-1.25m) into crisp stop
    const startOffset = -randRange(0.85, 1.25);
    const shortTarget = randRange(0.55, 1.0);
    const followTarget = Math.min(clampedMaxWide, shortTarget + randRange(0.95, 1.5));
    return {
      startOffset,
      segments: [
        {
          targetOffset: shortTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.65, 1.1),
          crouchOnHold: Math.random() < 0.14,
        },
        {
          targetOffset: followTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.55, 0.9),
          crouchOnHold: false,
        },
        {
          targetOffset: shortTarget + 0.3,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: 99,
          crouchOnHold: false,
        },
      ],
    };
  }

  // Jiggle-peek bait then commit
  const startOffset = -randRange(1.25, 1.75);
  const baitExposure = randRange(0.18, 0.32);
  const retreatOffset = -randRange(0.95, 1.4);
  const commitTarget =
    swingType === 'jiggle-wide'
      ? randRange(Math.min(2.05, clampedMaxWide * 0.75), clampedMaxWide)
      : randRange(0.58, 1.0);

  return {
    startOffset,
    segments: [
      {
        targetOffset: baitExposure,
        speed: VALORANT_RUN_SPEED,
        holdSeconds: 0.03,
        crouchOnHold: false,
      },
      {
        targetOffset: retreatOffset,
        speed: VALORANT_RUN_SPEED,
        holdSeconds: randRange(0.22, 0.44),
        crouchOnHold: false,
      },
      {
        targetOffset: commitTarget,
        speed: VALORANT_RUN_SPEED,
        holdSeconds: randRange(0.68, 1.08),
        crouchOnHold: swingType === 'jiggle-wide' && Math.random() < 0.22,
      },
      {
        targetOffset: Math.max(0.6, commitTarget - 0.85),
        speed: VALORANT_RUN_SPEED,
        holdSeconds: 99,
        crouchOnHold: false,
      },
    ],
  };
}

export class EnemyMovementController {
  public state: EnemyMotionState;
  private segments: MovementSegment[] = [];
  private onFootstep?: () => void;
  private lastStepDistance = 0;

  constructor(onFootstep?: () => void) {
    this.onFootstep = onFootstep;
    this.state = {
      offset: -1.8,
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
    const plan = buildPeekPlan(swingType, maxWideDistance);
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

    const targetCrouch = this.state.holding && seg.crouchOnHold ? 1 : 0;
    const crouchRate = 8.5;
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
          this.state.holding = false;
          this.state.holdTimer = 0;
        }
      }
      return;
    }

    const diff = seg.targetOffset - this.state.offset;
    const dir = Math.sign(diff);
    const dist = Math.abs(diff);

    const currentSpeed = Math.abs(this.state.velocity);
    const stoppingDist = (currentSpeed * currentSpeed) / (2 * VALORANT_COUNTER_STRAFE_DECEL);

    if (dist <= Math.max(0.015, stoppingDist)) {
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
      const maxSpeed = this.state.crouch > 0.3 ? VALORANT_CROUCH_SPEED : seg.speed;
      const desiredVel = dir * maxSpeed;
      const velDiff = desiredVel - this.state.velocity;
      const reversing = Math.sign(this.state.velocity) !== 0 && Math.sign(this.state.velocity) !== dir;
      const accel = reversing ? VALORANT_COUNTER_STRAFE_DECEL : VALORANT_ACCEL;
      const maxStep = accel * dt;

      if (Math.abs(velDiff) <= maxStep) {
        this.state.velocity = desiredVel;
      } else {
        this.state.velocity += Math.sign(velDiff) * maxStep;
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

      if (this.state.strideDistance - this.lastStepDistance >= 1.65 && Math.abs(this.state.velocity) > 3.2) {
        this.lastStepDistance = this.state.strideDistance;
        this.onFootstep?.();
      }
    }
  }
}
