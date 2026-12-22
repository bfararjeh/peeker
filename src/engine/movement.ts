import { SwingPool, SwingType } from '../types';

/**
 * Tuned Valorant Lateral Peek Physics:
 * - Lateral peek speed: 4.65 m/s (matches real Valorant screen-space peek speed where
 *   angled peek vectors & lack of early shoulder-clear make 5.4 m/s pure-90° feel overly fast)
 * - Noticeable ground acceleration ramp: 19.5 m/s^2 (0 -> 4.65 m/s in ~0.24s)
 * - Crouch speed: 2.0 m/s with slower crouch acceleration (9.5 m/s^2)
 * - Crisp counter-strafe stop: 42.0 m/s^2 (~0.11s)
 */
export const VALORANT_RUN_SPEED = 4.65;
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

export function pickSwingType(pool: SwingPool, jiggleEnabled: boolean): SwingType {
  const baseWide =
    pool === 'wide' ? true : pool === 'short' ? false : Math.random() < 0.5;

  if (jiggleEnabled && Math.random() < 0.35) {
    return baseWide ? 'jiggle-wide' : 'jiggle-short';
  }
  return baseWide ? 'wide' : 'short';
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function buildPeekPlan(
  swingType: SwingType,
  maxWideDistance: number
): { startOffset: number; segments: MovementSegment[] } {
  const clampedMaxWide = Math.max(1.85, Math.min(maxWideDistance, 2.95));

  if (swingType === 'wide') {
    // Starts close enough behind cover that you feel the smooth acceleration carry into the wide swing
    const startOffset = -randRange(1.2, 1.65);
    const wideTarget = randRange(Math.min(1.85, clampedMaxWide * 0.72), clampedMaxWide);
    const shouldCrouch = Math.random() < 0.22;
    const followStrafeDir = Math.random() < 0.5 ? -1 : 1;
    const strafeTarget = Math.max(
      0.65,
      Math.min(clampedMaxWide, wideTarget + followStrafeDir * randRange(0.5, 0.85))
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
          holdSeconds: randRange(0.52, 0.88),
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
    // Tight corner clear: starts close behind cover so acceleration and stop are both clearly readable
    const startOffset = -randRange(0.6, 0.88);
    const shortTarget = randRange(0.45, 0.85);
    const followTarget = Math.min(clampedMaxWide, shortTarget + randRange(0.6, 1.05));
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
          targetOffset: shortTarget + 0.25,
          speed: VALORANT_RUN_SPEED,
          holdSeconds: 99,
          crouchOnHold: false,
        },
      ],
    };
  }

  // Tight, compact Valorant jiggle-peek:
  // Orb radius is 0.142m, so offset -0.02..+0.07 barely flashes half-to-3/4 of the orb past the corner
  // before accelerating right back behind cover, pausing, and committing!
  const startOffset = -randRange(0.38, 0.5);
  const baitExposure = randRange(-0.02, 0.07);
  const retreatOffset = -randRange(0.42, 0.58);
  const commitTarget =
    swingType === 'jiggle-wide'
      ? randRange(Math.min(1.85, clampedMaxWide * 0.72), clampedMaxWide)
      : randRange(0.45, 0.85);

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
        holdSeconds: randRange(0.28, 0.48),
        crouchOnHold: false,
      },
      {
        targetOffset: commitTarget,
        speed: VALORANT_RUN_SPEED,
        holdSeconds: randRange(0.68, 1.08),
        crouchOnHold: swingType === 'jiggle-wide' && Math.random() < 0.22,
      },
      {
        targetOffset: Math.max(0.55, commitTarget - 0.65),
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
      offset: -1.4,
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

      if (this.state.strideDistance - this.lastStepDistance >= 1.55 && Math.abs(this.state.velocity) > 2.9) {
        this.lastStepDistance = this.state.strideDistance;
        this.onFootstep?.();
      }
    }
  }
}
