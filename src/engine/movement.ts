import { SwingPool, SwingType } from '../types';

/**
 * Tuned Valorant Lateral Peek Physics:
 * - Standard rifle lateral peek speed: 4.65 m/s
 * - Ground acceleration ramp: 19.5 m/s^2
 * - Slower negative acceleration (braking / direction reversal): 25.5 m/s^2
 * - Zero-velocity linger on horizontal direction change: 0.075s–0.12s deadzone pause at 0 m/s
 * - Clean straight crouch/uncrouch: drops straight down once nearly stopped, uncrouches straight up
 *   before horizontal acceleration (minimal horizontal drift, straight arc, no U-shape!)
 */
export const VALORANT_RUN_SPEED = 4.65;
export const VALORANT_WALK_SPEED = 2.9;
export const VALORANT_ACCEL = 19.5;
export const VALORANT_DECEL = 25.5;
export const VALORANT_CROUCH_SPEED = 1.4;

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

export function buildProceduralPeekPlan(
  swingType: SwingType,
  maxWideDistance: number,
  reservedTargetOffsets: number[] = []
): { startOffset: number; segments: MovementSegment[] } {
  const clampedMaxWide = Math.max(1.6, Math.min(maxWideDistance, 2.95));
  const isWide = swingType === 'wide' || swingType === 'jiggle-wide';
  const hasJiggle = swingType === 'jiggle-wide' || swingType === 'jiggle-short';

  const segments: MovementSegment[] = [];
  let startOffset: number;

  // Helper to nudge target stop away from any other enemy sharing the exact same wall
  const avoidReserved = (val: number, minBound: number, maxBound: number): number => {
    let candidate = val;
    for (let attempt = 0; attempt < 10; attempt++) {
      const collides = reservedTargetOffsets.some((r) => Math.abs(r - candidate) < 0.52);
      if (!collides) return candidate;
      candidate = randRange(minBound, maxBound);
    }
    return candidate;
  };

  if (hasJiggle) {
    startOffset = -randRange(0.32, 0.52);
    const rCount = Math.random();
    const baitCount = rCount < 0.58 ? 1 : rCount < 0.9 ? 2 : 3;

    for (let i = 0; i < baitCount; i++) {
      const baitExposure = randRange(-0.06, 0.06);
      const baitSpeed = VALORANT_RUN_SPEED * randRange(0.72, 1.0);
      const baitHold = randRange(0.06, 0.12); // Natural linger at 0 vel on jiggle apex

      segments.push({
        targetOffset: baitExposure,
        speed: baitSpeed,
        holdSeconds: baitHold,
        crouchOnHold: false,
      });

      const isLastBait = i === baitCount - 1;
      const tuckDepth =
        isLastBait && isWide ? -randRange(0.55, 1.05) : -randRange(0.28, 0.58);
      const tuckPause = isLastBait ? randRange(0.18, 0.52) : randRange(0.12, 0.3);

      segments.push({
        targetOffset: tuckDepth,
        speed: VALORANT_RUN_SPEED * randRange(0.82, 1.0),
        holdSeconds: tuckPause,
        crouchOnHold: false,
      });
    }
  } else if (isWide) {
    startOffset = -randRange(0.85, 1.65);
  } else {
    startOffset = -randRange(0.34, 0.68);
  }

  const commitSpeed = pickProceduralSpeed(!hasJiggle);

  if (!isWide) {
    const shortTarget = avoidReserved(randRange(-0.01, 0.16), -0.01, 0.24);
    const shortCrouch = Math.random() < 0.2;
    const shortHold = randRange(0.42, 0.95);

    segments.push({
      targetOffset: shortTarget,
      speed: commitSpeed,
      holdSeconds: shortHold,
      crouchOnHold: shortCrouch,
    });

    if (Math.random() < 0.24) {
      segments.push({
        targetOffset: -randRange(0.32, 0.56),
        speed: VALORANT_RUN_SPEED,
        holdSeconds: randRange(0.2, 0.44),
        crouchOnHold: false,
      });
      segments.push({
        targetOffset: avoidReserved(randRange(0.05, 0.58), 0.02, 0.7),
        speed: pickProceduralSpeed(false),
        holdSeconds: randRange(0.42, 0.82),
        crouchOnHold: Math.random() < 0.18,
      });
    }
  } else {
    const band = Math.random();
    let wideTarget: number;
    if (band < 0.28) {
      wideTarget = randRange(0.45, Math.min(1.0, clampedMaxWide));
    } else if (band < 0.72) {
      wideTarget = randRange(Math.min(0.95, clampedMaxWide * 0.5), Math.min(1.95, clampedMaxWide));
    } else {
      wideTarget = randRange(Math.min(1.85, clampedMaxWide * 0.72), clampedMaxWide);
    }
    wideTarget = avoidReserved(wideTarget, 0.45, clampedMaxWide);

    if (wideTarget > 1.05 && Math.random() < 0.22) {
      const stepStop = randRange(0.14, 0.48);
      segments.push({
        targetOffset: stepStop,
        speed: commitSpeed,
        holdSeconds: randRange(0.14, 0.28),
        crouchOnHold: false,
      });
    }

    segments.push({
      targetOffset: wideTarget,
      speed: commitSpeed,
      holdSeconds: randRange(0.4, 0.88),
      crouchOnHold: Math.random() < 0.24,
    });
  }

  return { startOffset, segments };
}

function generateNextDynamicSegment(
  currentOffset: number,
  maxWideDistance: number
): MovementSegment {
  const clampedMaxWide = Math.max(1.6, Math.min(maxWideDistance, 2.95));
  const roll = Math.random();

  if (currentOffset < 0.9 && roll < 0.16) {
    return {
      targetOffset: randRange(-0.35, 0.05),
      speed: VALORANT_RUN_SPEED * randRange(0.85, 1.0),
      holdSeconds: randRange(0.2, 0.4),
      crouchOnHold: false,
    };
  }

  let dir = Math.random() < 0.5 ? 1 : -1;
  if (currentOffset <= 0.2) dir = 1;
  else if (currentOffset >= clampedMaxWide - 0.35) dir = -1;

  const stepDist = roll < 0.58 ? randRange(0.26, 0.58) : randRange(0.58, 1.2);
  const nextTarget = Math.max(0.02, Math.min(clampedMaxWide, currentOffset + dir * stepDist));

  return {
    targetOffset: nextTarget,
    speed: pickProceduralSpeed(true),
    holdSeconds: randRange(0.3, 0.82),
    crouchOnHold: Math.random() < 0.2,
  };
}

export class EnemyMovementController {
  public state: EnemyMotionState;
  private segments: MovementSegment[] = [];
  private maxWideDistance = 2.6;
  private onFootstep?: () => void;
  private lastStepDistance = 0;
  private reverseLingerTimer = 0;
  private lastMoveDir = 0;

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

  public getPrimaryTargetOffset(): number {
    return this.segments.length > 0 ? this.segments[this.segments.length - 1].targetOffset : 0.8;
  }

  public reset(
    swingType: SwingType,
    maxWideDistance: number,
    reservedTargetOffsets: number[] = []
  ): void {
    this.maxWideDistance = maxWideDistance;
    const plan = buildProceduralPeekPlan(swingType, maxWideDistance, reservedTargetOffsets);
    this.segments = plan.segments;
    this.lastStepDistance = 0;
    this.reverseLingerTimer = 0;
    this.lastMoveDir = 0;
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

    // Straight, crisp vertical crouch: only drop into crouch once nearly stopped (no horizontal slide!),
    // and uncrouch cleanly straight up BEFORE accelerating sideways (no U-shape arc!).
    const wantCrouch = this.state.holding && seg.crouchOnHold && Math.abs(this.state.velocity) < 0.75;
    const targetCrouch = wantCrouch ? 1 : 0;
    const crouchRate = 8.5; // ~0.118s crisp vertical drop/rise
    if (this.state.crouch < targetCrouch) {
      this.state.crouch = Math.min(targetCrouch, this.state.crouch + crouchRate * dt);
    } else if (this.state.crouch > targetCrouch) {
      this.state.crouch = Math.max(targetCrouch, this.state.crouch - crouchRate * dt);
    }

    if (this.state.holding) {
      // Slower negative acceleration (braking down to 0 m/s)
      if (Math.abs(this.state.velocity) > 0.001) {
        const sign = Math.sign(this.state.velocity);
        const nextVel = this.state.velocity - sign * VALORANT_DECEL * dt;
        if (Math.sign(nextVel) !== sign || Math.abs(nextVel) < 0.06) {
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
          this.segments.push(generateNextDynamicSegment(this.state.offset, this.maxWideDistance));
          this.state.segmentIndex++;
        }
        this.state.holding = false;
        this.state.holdTimer = 0;

        // If reversing horizontal direction vs previous move, add natural 0-velocity linger
        const nextSeg = this.segments[this.state.segmentIndex];
        const nextDir = Math.sign(nextSeg.targetOffset - this.state.offset);
        if (this.lastMoveDir !== 0 && nextDir !== 0 && nextDir !== this.lastMoveDir) {
          this.reverseLingerTimer = randRange(0.075, 0.125);
        }
      }
      return;
    }

    // While uncrouching from a crouch-hold, finish standing straight UP before horizontal slide (straight arc!)
    if (this.state.crouch > 0.12) {
      // Zero horizontal drift during vertical uncrouch
      if (Math.abs(this.state.velocity) > 0.01) {
        const sign = Math.sign(this.state.velocity);
        const nextVel = this.state.velocity - sign * VALORANT_DECEL * dt;
        this.state.velocity = Math.sign(nextVel) !== sign ? 0 : nextVel;
      }
      return;
    }

    // Linger briefly at 0 velocity when reversing horizontal direction (authentic Valorant direction-change delay)
    if (this.reverseLingerTimer > 0) {
      this.reverseLingerTimer = Math.max(0, this.reverseLingerTimer - dt);
      this.state.velocity = 0;
      return;
    }

    const diff = seg.targetOffset - this.state.offset;
    const dir = Math.sign(diff);
    const dist = Math.abs(diff);

    if (dir !== 0) this.lastMoveDir = dir;

    const currentSpeed = Math.abs(this.state.velocity);
    const stoppingDist = (currentSpeed * currentSpeed) / (2 * VALORANT_DECEL);

    if (dist <= Math.max(0.015, stoppingDist)) {
      this.state.holding = true;
      this.state.holdTimer = 0;
      const sign = Math.sign(this.state.velocity);
      const nextVel = this.state.velocity - sign * VALORANT_DECEL * dt;
      if (Math.sign(nextVel) !== sign || Math.abs(nextVel) < 0.08) {
        this.state.velocity = 0;
        this.state.offset = seg.targetOffset;
      } else {
        this.state.velocity = nextVel;
        this.state.offset += this.state.velocity * dt;
      }
    } else {
      const maxSpeed = seg.speed;
      const desiredVel = dir * maxSpeed;

      // Slower negative acceleration when reversing, plus brief 0-velocity deadzone linger on crossing zero!
      const reversing = Math.sign(this.state.velocity) !== 0 && Math.sign(this.state.velocity) !== dir;
      if (reversing) {
        const brakeStep = VALORANT_DECEL * dt;
        if (Math.abs(this.state.velocity) <= brakeStep) {
          this.state.velocity = 0;
          this.reverseLingerTimer = randRange(0.075, 0.12);
          return;
        }
        this.state.velocity += dir * brakeStep;
      } else {
        const velDiff = desiredVel - this.state.velocity;
        const maxStep = VALORANT_ACCEL * dt;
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

      if (this.state.strideDistance - this.lastStepDistance >= 1.55 && Math.abs(this.state.velocity) > 3.25) {
        this.lastStepDistance = this.state.strideDistance;
        this.onFootstep?.();
      }
    }
  }
}
