import { describe, expect, it } from 'vitest';
import {
  drag,
  FALL_SPEED,
  fallSpeed,
  inGlobe,
  isMidShake,
  isNewCarol,
  SHAKE_ANGLE,
  SHAKE_TIME,
  shakeAngle,
} from '../src/ui/globe-view';

describe('shakeAngle', () => {
  it('is 0 outside a shake and within the angle during one', () => {
    expect(shakeAngle(-1)).toBe(0);
    expect(shakeAngle(0)).toBe(0);
    expect(shakeAngle(SHAKE_TIME)).toBe(0);
    expect(shakeAngle(SHAKE_TIME + 1)).toBe(0);
    for (let t = 0; t <= SHAKE_TIME; t += 0.05) {
      expect(Math.abs(shakeAngle(t))).toBeLessThanOrEqual(SHAKE_ANGLE);
    }
    let peaked = false;
    for (let t = 0; t < 0.3; t += 0.01) {
      if (Math.abs(shakeAngle(t)) > SHAKE_ANGLE / 2) peaked = true;
    }
    expect(peaked).toBe(true);
  });
});

describe('fallSpeed', () => {
  it('runs from the minimum up to just below the maximum', () => {
    expect(fallSpeed(() => 0)).toBe(FALL_SPEED.min);
    expect(fallSpeed(() => 0.999)).toBeLessThan(FALL_SPEED.max);
  });
});

describe('drag', () => {
  it('keeps speed at dt 0 and lets it die away, never speeding up for negative dt', () => {
    expect(drag(1, 0)).toBe(1);
    expect(drag(1, 10)).toBeLessThan(0.001);
    expect(drag(1, -1)).toBe(1);
  });
});

describe('inGlobe', () => {
  it('checks the point against the ball with an inset', () => {
    expect(inGlobe(0, 0, 0)).toBe(true);
    expect(inGlobe(1, 0, 0)).toBe(true);
    expect(inGlobe(0.99, 0, 0.05)).toBe(false);
    expect(inGlobe(0.7, 0.7, 0)).toBe(true);
    expect(inGlobe(0.8, 0.8, 0)).toBe(false);
  });
});

describe('isNewCarol', () => {
  it('spots a new timeline or a seek back to the start', () => {
    const a = {};
    const b = {};
    expect(isNewCarol(null, null, 0, 0)).toBe(false);
    expect(isNewCarol(a, b, 30, 1)).toBe(true);
    expect(isNewCarol(a, a, 30, 31)).toBe(false);
    expect(isNewCarol(a, a, 60, 0.2)).toBe(true);
    expect(isNewCarol(a, a, 1, 1.1)).toBe(false);
  });
});

describe('isMidShake', () => {
  it('fires once when playing crosses the middle of the carol', () => {
    expect(isMidShake(59.9, 60.05, 120)).toBe(true);
    expect(isMidShake(60, 60.1, 120)).toBe(false);
    expect(isMidShake(59, 59.5, 120)).toBe(false);
  });

  it('ignores seeks and carols with no length', () => {
    expect(isMidShake(10, 70, 120)).toBe(false);
    expect(isMidShake(0, 0.1, 0)).toBe(false);
  });
});
