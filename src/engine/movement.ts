import { SwingPool, SwingType } from '../types';

/**
 * Exact Valorant Ground Movement Constants (Unreal Engine 4: 100 UU = 1m):
 * - Rifle run speed (Vandal / Phantom / Guardian): 5.40 m/s (540 UU/s)
 * - Snappy Valorant acceleration: 0 -> 5.4 m/s in ~0.112s (~48 m/s^2)
 * - Crisp counter-strafe deadzone stop: 5.4 -> 0 m/s in ~0.079s (~68 m/s^2)
 * - Crouch move speed: 2.10 m/s
 */
export const VALORANT_RUN_SPEED = 5.4;
export const VALORANT_ACCEL = 48.0;
export const VALORANT_COUNTER_STRAFE_DECEL = 68.0;
export const VALORANT_CROUCH_SPEED = 2.1;

export interface MovementSegment {
  /** Target offset along the peek axis (0 = corner edge; negative = behind cover; positive = exposed) */
  targetOffset: number;
  /** Desired speed along this segment (m/s) */
  speed: number;
  /** Duration to hold position once stopped at targetOffset (seconds) */
  holdSeconds: number;
  /** Whether target crouches during hold */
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

/**
 * Generates an authentic Valorant peek trajectory along the corner's peek axis.
 * Starting at -2.0m..-2.6m behind cover ensures the orb hits full 5.40 m/s BEFORE crossing the corner!
 */
export function buildPeekPlan(
  swingType: SwingType,
  maxWideDistance: number
): { startOffset: number; segments: MovementSegment[] } {
  const startOffset = -randRange(2.0, 2.6);
  const clampedMaxWide = Math.max(2.0, Math.min(maxWideDistance, 3.4));

  if (swingType === 'wide') {
    const wideTarget = randRange(Math.min(2.05, clampedMaxWide * 0.75), clampedMaxWide);
    const shouldCrouch = Math.random() < 0.22;
    const followStrafeDir = Math.random() < 0.5 ? -1 : 1;
    const strafeTarget = Math.max(
      0.75,
      Math.min(clampedMaxWide, wideTarget + followStrafeDir * randRange(0.75, 1.3))
    );
    return {
      startOffset,
      segments: [
        {
          targetOffset: wideTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.5, 0.88),
          crouchOnHold: shouldCrouch,
        },
        {
          targetOffset: strafeTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.45, 0.8),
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
    // Tight Valorant angle clear: crosses at full 5.4 m/s and counter-strafes sharply 0.55m-1.0m past corner
    const shortTarget = randRange(0.55, 1.0);
    const followTarget = Math.min(clampedMaxWide, shortTarget + randRange(0.95, 1.55));
    return {
      startOffset,
      segments: [
        {
          targetOffset: shortTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.6, 1.05),
          crouchOnHold: Math.random() < 0.14,
        },
        {
          targetOffset: followTarget,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: randRange(0.5, 0.85),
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

  // Jiggle-peek (brief exposure bait) then commit!
  const baitExposure = randRange(0.16, 0.32);
  const retreatOffset = -randRange(0.95, 1.45);
  const commitTarget =
    swingType === 'jiggle-wide'
      ? randRange(Math.min(2.1, clampedMaxWide * 0.76), clampedMaxWide)
      : randRange(0.58, 1.0);

  return {
    startOffset,
    segments: [
      {
        targetOffset: baitExposure,
        speed: VALORANT_RUN_SPEED,
        holdSeconds: 0.02,
        crouchOnHold: false,
      },
      {
        targetOffset: retreatOffset,
        speed: VALORANT_RUN_SPEED,
        holdSeconds: randRange(0.18, 0.4),
        crouchOnHold: false,
      },
      {
        targetOffset: commitTarget,
        speed: VALORANT_RUN_SPEED,
        holdSeconds: randRange(0.65, 1.05),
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
      offset: -2.2,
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

    // Smooth crouch transition (~0.11s)
    const targetCrouch = this.state.holding && seg.crouchOnHold ? 1 : 0;
    const crouchRate = 9.0;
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

      if (this.state.strideDistance - this.lastStepDistance >= 1.65 && Math.abs(this.state.velocity) > 3.4) {
        this.lastStepDistance = this.state.strideDistance;
        this.onFootstep?.();
      }
    }
  }
}
