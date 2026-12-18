export const LANE_X = Object.freeze([-2.35, 0, 2.35]);
export const BASE_SPEED = 16;
export const MAX_SPEED = 38;
export const GRAVITY = -32;
export const JUMP_VELOCITY = 11.5;
export const SLIDE_DURATION = 0.65;
export const PHASE_DURATION = 0.55;
export const PHASE_COST = 35;
export const PHASE_COOLDOWN = 1.1;
export const OVERDRIVE_DURATION = 6;
export const MAX_ENERGY = 100;
export const COMBO_STEP = 5;

export function clampLane(lane) {
  return Math.max(0, Math.min(2, lane));
}

export function createPlayerState() {
  return {
    lane: 1,
    x: LANE_X[1],
    y: 0,
    verticalVelocity: 0,
    onGround: true,
    sliding: false,
    slideRemaining: 0,
    phasing: 0,
    phaseCooldown: 0,
    energy: 40,
    shield: 0,
    magnet: 0,
    overdrive: 0,
    combo: 1,
    comboProgress: 0,
  };
}

export function changeLane(state, direction) {
  const nextLane = clampLane(state.lane + Math.sign(direction));
  if (nextLane === state.lane) return false;
  state.lane = nextLane;
  return true;
}

export function jump(state) {
  if (!state.onGround) return false;
  state.onGround = false;
  state.verticalVelocity = JUMP_VELOCITY;
  state.sliding = false;
  state.slideRemaining = 0;
  return true;
}

export function slide(state) {
  if (!state.onGround) {
    state.verticalVelocity = Math.min(state.verticalVelocity, -10);
    return true;
  }
  if (state.sliding) return false;
  state.sliding = true;
  state.slideRemaining = SLIDE_DURATION;
  return true;
}

export function tryPhase(state) {
  if (state.energy < PHASE_COST || state.phaseCooldown > 0 || state.phasing > 0) return false;
  state.energy -= PHASE_COST;
  state.phasing = PHASE_DURATION;
  state.phaseCooldown = PHASE_COOLDOWN;
  return true;
}

export function tryOverdrive(state) {
  if (state.energy < MAX_ENERGY || state.overdrive > 0) return false;
  state.energy = 0;
  state.overdrive = OVERDRIVE_DURATION;
  return true;
}

export function updatePlayer(state, dt) {
  state.phaseCooldown = Math.max(0, state.phaseCooldown - dt);
  state.phasing = Math.max(0, state.phasing - dt);
  state.shield = Math.max(0, state.shield - dt);
  state.magnet = Math.max(0, state.magnet - dt);
  state.overdrive = Math.max(0, state.overdrive - dt);

  if (state.sliding) {
    state.slideRemaining -= dt;
    if (state.slideRemaining <= 0) {
      state.sliding = false;
      state.slideRemaining = 0;
    }
  }

  if (!state.onGround) {
    state.verticalVelocity += GRAVITY * dt;
    state.y += state.verticalVelocity * dt;
    if (state.y <= 0) {
      state.y = 0;
      state.verticalVelocity = 0;
      state.onGround = true;
    }
  }
}

export function getSpeed(distance, overdriveActive = false) {
  const speed = Math.min(BASE_SPEED + Math.max(0, distance) * 0.014, MAX_SPEED);
  return overdriveActive ? speed * 1.3 : speed;
}

export function getSector(distance) {
  return Math.floor(Math.max(0, distance) / 750) + 1;
}

export function collectCrystal(state) {
  state.comboProgress += 1;
  if (state.comboProgress >= COMBO_STEP) {
    state.combo = Math.min(5, state.combo + 1);
    state.comboProgress = 0;
  }
  state.energy = Math.min(MAX_ENERGY, state.energy + 7);
  return 25 * state.combo;
}

export function hitObstacle(state) {
  if (state.phasing > 0) return 'phase';
  if (state.shield > 0) {
    state.shield = 0;
    return 'shield';
  }
  state.combo = 1;
  state.comboProgress = 0;
  return 'hit';
}

export function collidesWithObstacle(obstacle, player) {
  if (player.phasing > 0) return false;

  if (obstacle.type === 'drone') {
    if (Math.abs(obstacle.x - player.x) > 0.95) return false;
    return player.y < 1.65 && !player.sliding;
  }

  if (obstacle.lane !== player.lane) return false;
  if (obstacle.type === 'laser') return obstacle.laserActive !== false;
  if (obstacle.type === 'overhead') return !player.sliding;
  if (obstacle.type === 'low') return player.y < 0.75;
  if (obstacle.type === 'barrier') return player.y < 1.15;
  return true;
}
