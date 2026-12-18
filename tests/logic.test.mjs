import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_SPEED,
  MAX_SPEED,
  PHASE_COST,
  createPlayerState,
  changeLane,
  jump,
  slide,
  tryPhase,
  tryOverdrive,
  updatePlayer,
  getSpeed,
  getSector,
  collectCrystal,
  hitObstacle,
  collidesWithObstacle,
} from '../src/logic.js';

test('lane changes stay inside the track', () => {
  const player = createPlayerState();
  assert.equal(changeLane(player, -1), true);
  assert.equal(player.lane, 0);
  assert.equal(changeLane(player, -1), false);
  assert.equal(player.lane, 0);
  assert.equal(changeLane(player, 1), true);
  assert.equal(player.lane, 1);
});

test('jump physics returns the player to the ground', () => {
  const player = createPlayerState();
  assert.equal(jump(player), true);
  assert.equal(player.onGround, false);
  for (let i = 0; i < 60; i += 1) updatePlayer(player, 1 / 60);
  assert.equal(player.onGround, true);
  assert.equal(player.y, 0);
  assert.equal(jump(player), true);
});

test('slide expires and phase consumes energy', () => {
  const player = createPlayerState();
  assert.equal(slide(player), true);
  assert.equal(player.sliding, true);
  updatePlayer(player, 0.7);
  assert.equal(player.sliding, false);
  const energy = player.energy;
  assert.equal(tryPhase(player), true);
  assert.equal(player.energy, energy - PHASE_COST);
  assert.equal(player.phasing > 0, true);
  assert.equal(tryPhase(player), false);
});

test('overdrive requires a full energy meter', () => {
  const player = createPlayerState();
  assert.equal(tryOverdrive(player), false);
  player.energy = 100;
  assert.equal(tryOverdrive(player), true);
  assert.equal(player.energy, 0);
  assert.equal(player.overdrive > 0, true);
});

test('speed scales with distance and respects the base cap', () => {
  assert.equal(getSpeed(0), BASE_SPEED);
  assert.equal(getSpeed(100000), MAX_SPEED);
  assert.equal(getSpeed(100000, true), MAX_SPEED * 1.3);
  assert.equal(getSector(0), 1);
  assert.equal(getSector(750), 2);
});

test('crystals build combo and energy', () => {
  const player = createPlayerState();
  player.energy = 0;
  for (let i = 0; i < 5; i += 1) collectCrystal(player);
  assert.equal(player.combo, 2);
  assert.equal(player.energy, 35);
  assert.equal(collectCrystal(player), 50);
});

test('shield absorbs a hit and phase avoids collision', () => {
  const player = createPlayerState();
  player.shield = 5;
  assert.equal(hitObstacle(player), 'shield');
  assert.equal(player.shield, 0);
  assert.equal(hitObstacle(player), 'hit');
  player.phasing = 1;
  assert.equal(hitObstacle(player), 'phase');
  assert.equal(collidesWithObstacle({ type: 'barrier', lane: 1 }, player), false);
});

test('obstacle rules require jumping sliding or changing lanes', () => {
  const player = createPlayerState();
  assert.equal(collidesWithObstacle({ type: 'low', lane: 1 }, player), true);
  player.y = 1;
  assert.equal(collidesWithObstacle({ type: 'low', lane: 1 }, player), false);
  player.y = 0;
  assert.equal(collidesWithObstacle({ type: 'overhead', lane: 1 }, player), true);
  player.sliding = true;
  assert.equal(collidesWithObstacle({ type: 'overhead', lane: 1 }, player), false);
  player.sliding = false;
  assert.equal(collidesWithObstacle({ type: 'barrier', lane: 0 }, player), false);
  assert.equal(collidesWithObstacle({ type: 'laser', lane: 1, laserActive: false }, player), false);
  assert.equal(collidesWithObstacle({ type: 'laser', lane: 1, laserActive: true }, player), true);
});
