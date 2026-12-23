import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCROLL_KEYFRAMES,
  clampUnit,
  computeScrollProgress,
  interpolateScrollPose,
  smoothstep01,
} from './scrollChoreography';

test('scroll progress normalizes safely across bounds', () => {
  assert.equal(computeScrollProgress(0, 5000, 800), 0);
  assert.equal(computeScrollProgress(4200, 5000, 800), 1);
  assert.equal(computeScrollProgress(2100, 5000, 800), 0.5);
  assert.equal(computeScrollProgress(-200, 5000, 800), 0);
  assert.equal(computeScrollProgress(9999, 5000, 800), 1);
  assert.equal(computeScrollProgress(100, 800, 800), 1);
});

test('clampUnit and smoothstep01 stay monotonic within [0, 1]', () => {
  assert.equal(clampUnit(-5), 0);
  assert.equal(clampUnit(3), 1);
  assert.equal(clampUnit(Number.NaN), 0);
  assert.equal(smoothstep01(0), 0);
  assert.equal(smoothstep01(0.5), 0.5);
  assert.equal(smoothstep01(1), 1);
  assert.ok(smoothstep01(0.25) < 0.25);
  assert.ok(smoothstep01(0.75) > 0.75);
});

test('scroll choreography interpolates keyframes smoothly for mobile and desktop', () => {
  assert.ok(SCROLL_KEYFRAMES.length === 6);
  const start = interpolateScrollPose(0, true);
  assert.equal(start.dominantMood, 'linen');
  assert.equal(start.envelopeOpen, 0);
  assert.equal(start.isDark, false);

  const twilight = interpolateScrollPose(0.42, true);
  assert.equal(twilight.dominantMood, 'twilight');
  assert.equal(twilight.isDark, true);
  assert.equal(twilight.envelopeOpen, 1);

  const mid = interpolateScrollPose(0.52, true);
  assert.ok(mid.cameraPos.x > twilight.cameraPos.x);

  const finale = interpolateScrollPose(1.0, true);
  assert.equal(finale.dominantMood, 'candlelight');
  assert.equal(finale.isDark, true);
  assert.ok(finale.cameraPos.z > 15);
});
