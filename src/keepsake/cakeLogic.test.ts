import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCutProgress,
  generateCakeBalloons,
  getActiveCutIndex,
  getCuttingStage,
  getNextStageAfterCut,
  getRestingCutStage,
  isCutComplete,
  isCuttingFlowStage,
  SLICE_COMPLETE_THRESHOLD,
} from './cakeLogic.ts';

test('computeCutProgress clamps cleanly across upward and long drags', () => {
  assert.equal(computeCutProgress(200, 150, 300), 0);
  assert.equal(computeCutProgress(200, 200, 300), 0);
  const mid = computeCutProgress(100, 178, 300);
  assert.ok(mid > 0.45 && mid < 0.55);
  assert.equal(computeCutProgress(100, 600, 300), 1);
});

test('isCutComplete triggers precisely at threshold', () => {
  assert.equal(isCutComplete(SLICE_COMPLETE_THRESHOLD - 0.01), false);
  assert.equal(isCutComplete(SLICE_COMPLETE_THRESHOLD), true);
  assert.equal(isCutComplete(1), true);
});

test('two-cut stage transitions progress from cut-1 to cut-2 to celebrating', () => {
  assert.equal(isCuttingFlowStage('candles'), false);
  assert.equal(isCuttingFlowStage('cut-1'), true);
  assert.equal(isCuttingFlowStage('cutting-1'), true);
  assert.equal(isCuttingFlowStage('cut-2'), true);
  assert.equal(isCuttingFlowStage('cutting-2'), true);
  assert.equal(isCuttingFlowStage('celebrating'), false);

  assert.equal(getActiveCutIndex('cut-1'), 1);
  assert.equal(getActiveCutIndex('cutting-1'), 1);
  assert.equal(getActiveCutIndex('cut-2'), 2);
  assert.equal(getActiveCutIndex('cutting-2'), 2);
  assert.equal(getActiveCutIndex('candles'), null);
  assert.equal(getActiveCutIndex('celebrating'), null);

  assert.equal(getCuttingStage(1), 'cutting-1');
  assert.equal(getCuttingStage(2), 'cutting-2');
  assert.equal(getRestingCutStage(1), 'cut-1');
  assert.equal(getRestingCutStage(2), 'cut-2');

  assert.equal(getNextStageAfterCut('cut-1'), 'cut-2');
  assert.equal(getNextStageAfterCut('cutting-1'), 'cut-2');
  assert.equal(getNextStageAfterCut('cut-2'), 'celebrating');
  assert.equal(getNextStageAfterCut('cutting-2'), 'celebrating');
  assert.equal(getNextStageAfterCut('celebrating'), 'celebrating');
});

test('generateCakeBalloons is deterministic and stays inside viewport bounds', () => {
  const a = generateCakeBalloons(10, 2412);
  const b = generateCakeBalloons(10, 2412);
  assert.deepEqual(a, b);
  assert.equal(a.length, 10);
  for (const balloon of a) {
    assert.ok(balloon.leftPct >= 6 && balloon.leftPct <= 94);
    assert.ok(balloon.size >= 46 && balloon.size <= 70);
  }
});
