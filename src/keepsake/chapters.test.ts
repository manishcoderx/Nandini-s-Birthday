import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAPTERS,
  TOTAL_CHAPTERS,
  clampChapterIndex,
  formatChapterCounter,
  parseInitialChapter,
  stepChapterIndex,
  isValidLightingMood,
} from './chapters';
import {
  calculateBalloonBobY,
  computeEnvelopeFlapAngle,
  createSeededRandom,
  dampFactor,
  dampValue,
  generateBalloonSpecs,
  generatePetalSeeds,
} from './sceneMath';

test('chapters define six unique heirloom stages with matching indices', () => {
  assert.equal(TOTAL_CHAPTERS, 6);
  const ids = new Set(CHAPTERS.map((c) => c.id));
  assert.equal(ids.size, 6);
  CHAPTERS.forEach((chapter, idx) => {
    assert.equal(chapter.index, idx);
    assert.ok(chapter.title.length > 0);
    assert.ok(chapter.body.length > 0);
  });
  assert.equal(CHAPTERS[4].memoryNotes?.length, 4);
  assert.equal(CHAPTERS[5].signatureName, 'Manish');
});

test('chapter navigation clamps cleanly at boundaries', () => {
  assert.equal(clampChapterIndex(-4), 0);
  assert.equal(clampChapterIndex(99), 5);
  assert.equal(clampChapterIndex(Number.NaN), 0);
  assert.equal(stepChapterIndex(0, -1), 0);
  assert.equal(stepChapterIndex(0, 1), 1);
  assert.equal(stepChapterIndex(5, 1), 5);
  assert.equal(formatChapterCounter(0), '01 / 06');
  assert.equal(formatChapterCounter(5), '06 / 06');
});

test('query parameter parser supports ?chapter and ?autostart', () => {
  assert.equal(parseInitialChapter(''), 0);
  assert.equal(parseInitialChapter('?chapter=3'), 3);
  assert.equal(parseInitialChapter('?chapter=99'), 5);
  assert.equal(parseInitialChapter('?chapter=-2'), 0);
  assert.equal(parseInitialChapter('?autostart=1'), 1);
  assert.equal(isValidLightingMood('linen'), true);
  assert.equal(isValidLightingMood('candlelight'), true);
  assert.equal(isValidLightingMood('twilight'), true);
  assert.equal(isValidLightingMood('neon'), false);
});

test('exponential damping smoothly approaches target and clamps dt', () => {
  assert.equal(dampFactor(5, 0), 0);
  const smallStep = dampFactor(5, 0.016);
  const bigStep = dampFactor(5, 0.08);
  assert.ok(smallStep > 0 && smallStep < bigStep && bigStep < 1);
  assert.equal(dampValue(0, 10, 8, 0), 0);
  const next = dampValue(0, 10, 8, 0.05);
  assert.ok(next > 2 && next < 6);
});

test('seeded random and balloon/petal generators are deterministic', () => {
  const r1 = createSeededRandom(42);
  const r2 = createSeededRandom(42);
  assert.equal(r1(), r2());
  assert.equal(r1(), r2());

  const b1 = generateBalloonSpecs(8, 2412);
  const b2 = generateBalloonSpecs(8, 2412);
  assert.deepEqual(b1, b2);
  assert.equal(b1.length, 8);
  assert.ok(b1.every((b) => b.baseY > 1.5 && b.radius >= 0.25));

  const petals = generatePetalSeeds(42);
  assert.equal(petals.length, 42);
  assert.ok(petals.every((p) => p.scale >= 0.85 && p.scale <= 1.15));

  const y0 = calculateBalloonBobY(b1[0], 0);
  const y1 = calculateBalloonBobY(b1[0], 1.5);
  assert.ok(Math.abs(y1 - b1[0].baseY) <= b1[0].driftAmp + 1e-6);
  assert.notEqual(y0, y1);
});

test('envelope flap opens smoothly past chapter 0', () => {
  assert.ok(computeEnvelopeFlapAngle(0) > -0.1);
  assert.ok(computeEnvelopeFlapAngle(1) < -1.5);
  assert.equal(computeEnvelopeFlapAngle(1), computeEnvelopeFlapAngle(5));
});
