import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as Logic from './logic.js';

class AudioEngine {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = 0;
    this.step = 0;
  }

  init() {
    if (this.context) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
  }

  resume() {
    if (this.context?.state === 'suspended') this.context.resume().catch(() => {});
  }

  tone(frequency, duration = 0.1, type = 'sine', volume = 0.08, endFrequency = null) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  noise(duration = 0.16, volume = 0.08) {
    if (!this.context || this.muted) return;
    const length = Math.floor(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    gain.gain.value = volume;
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.context.destination);
    source.start();
  }

  sfx(name) {
    if (name === 'jump') this.tone(280, 0.18, 'square', 0.07, 680);
    if (name === 'slide') this.tone(160, 0.2, 'sawtooth', 0.05, 80);
    if (name === 'lane') this.tone(520, 0.07, 'sine', 0.045);
    if (name === 'coin') {
      this.tone(880, 0.08, 'sine', 0.08);
      window.setTimeout(() => this.tone(1320, 0.12, 'sine', 0.07), 55);
    }
    if (name === 'phase') this.tone(180, 0.32, 'sawtooth', 0.08, 1200);
    if (name === 'overdrive') {
      this.tone(110, 0.5, 'sawtooth', 0.09, 880);
      window.setTimeout(() => this.tone(440, 0.35, 'square', 0.05, 1320), 120);
    }
    if (name === 'power') this.tone(660, 0.25, 'sine', 0.08, 1320);
    if (name === 'shield') this.tone(240, 0.35, 'triangle', 0.1, 720);
    if (name === 'hit') {
      this.noise(0.4, 0.16);
      this.tone(90, 0.5, 'sawtooth', 0.12, 35);
    }
    if (name === 'start') {
      this.tone(220, 0.12, 'square', 0.05);
      window.setTimeout(() => this.tone(330, 0.12, 'square', 0.05), 110);
      window.setTimeout(() => this.tone(440, 0.2, 'square', 0.06), 220);
    }
  }

  update(dt, intensity) {
    if (!this.context || this.muted || intensity <= 0) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.24;
    const bass = [55, 55, 65.41, 49];
    const arp = [220, 261.63, 329.63, 261.63];
    this.tone(bass[this.step % bass.length], 0.2, 'sawtooth', 0.018);
    if (this.step % 2 === 0) this.tone(arp[this.step % arp.length], 0.09, 'square', 0.012);
    this.step += 1;
  }
}

function loadHighScore() {
  try {
    return Number(window.localStorage.getItem('neon-runner-high-score')) || 0;
  } catch {
    return 0;
  }
}

function saveHighScore(value) {
  try {
    window.localStorage.setItem('neon-runner-high-score', String(value));
  } catch {}
}

const ui = {
  container: document.getElementById('game-container'),
  loading: document.getElementById('loading'),
  startScreen: document.getElementById('start-screen'),
  startBtn: document.getElementById('start-btn'),
  pauseScreen: document.getElementById('pause-screen'),
  resumeBtn: document.getElementById('resume-btn'),
  pauseRestartBtn: document.getElementById('pause-restart-btn'),
  gameoverScreen: document.getElementById('gameover-screen'),
  restartBtn: document.getElementById('restart-btn'),
  menuBtn: document.getElementById('menu-btn'),
  hud: document.getElementById('hud'),
  score: document.getElementById('score'),
  multiplier: document.getElementById('multiplier'),
  distance: document.getElementById('distance'),
  sector: document.getElementById('sector'),
  crystals: document.getElementById('crystals'),
  highScore: document.getElementById('high-score'),
  energyPanel: document.getElementById('energy-panel'),
  energyFill: document.getElementById('energy-fill'),
  energyValue: document.getElementById('energy-value'),
  phaseBtn: document.getElementById('phase-btn'),
  overdriveBtn: document.getElementById('overdrive-btn'),
  touchControls: document.getElementById('touch-controls'),
  announcement: document.getElementById('announcement'),
  pauseBtn: document.getElementById('pause-btn'),
  audioBtn: document.getElementById('audio-btn'),
  finalScore: document.getElementById('final-score'),
  finalDistance: document.getElementById('final-distance'),
  finalCrystals: document.getElementById('final-crystals'),
  finalSector: document.getElementById('final-sector'),
  newRecord: document.getElementById('new-record'),
};

const audio = new AudioEngine();
const player = Logic.createPlayerState();
const game = {
  mode: 'menu',
  score: 0,
  distance: 0,
  crystals: 0,
  sector: 1,
  highScore: loadHighScore(),
  spawnTimer: 1,
  announcementTimer: 0,
  shake: 0,
};

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
ui.container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x02040c);
scene.fog = new THREE.FogExp2(0x030712, 0.017);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 4.6, 10);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.85, 0.55, 0.72);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnvironment = new RoomEnvironment();
scene.environment = pmrem.fromScene(roomEnvironment, 0.04).texture;
pmrem.dispose();

const hemisphere = new THREE.HemisphereLight(0x8bb8ff, 0x080812, 0.75);
scene.add(hemisphere);

const keyLight = new THREE.DirectionalLight(0xd6e6ff, 2.4);
keyLight.position.set(6, 16, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -12;
keyLight.shadow.camera.right = 12;
keyLight.shadow.camera.top = 12;
keyLight.shadow.camera.bottom = -12;
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 50;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xff2bd6, 1.1);
rimLight.position.set(-8, 6, -10);
scene.add(rimLight);

const playerLight = new THREE.PointLight(0x00e5ff, 35, 18, 2);
scene.add(playerLight);

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color(0x07112e) },
    bottomColor: { value: new THREE.Color(0x02040c) },
  },
  vertexShader: `
    varying vec3 vPosition;
    void main() {
      vPosition = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 bottomColor;
    varying vec3 vPosition;
    void main() {
      float h = normalize(vPosition).y;
      vec3 color = mix(bottomColor, topColor, smoothstep(-0.35, 0.85, h));
      float horizon = pow(max(0.0, 1.0 - abs(h)), 10.0);
      color += vec3(0.12, 0.025, 0.2) * horizon;
      gl_FragColor = vec4(color, 1.0);
    }
  `,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 16), skyMaterial);
scene.add(sky);

const starPositions = new Float32Array(2400 * 3);
for (let i = 0; i < 2400; i += 1) {
  starPositions[i * 3] = (Math.random() - 0.5) * 360;
  starPositions[i * 3 + 1] = Math.random() * 160 - 20;
  starPositions[i * 3 + 2] = 40 - Math.random() * 360;
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({
    color: 0xb9d8ff,
    size: 0.45,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
);
scene.add(stars);

const planet = new THREE.Mesh(
  new THREE.SphereGeometry(14, 32, 32),
  new THREE.MeshStandardMaterial({ color: 0x251a4d, emissive: 0x160b35, emissiveIntensity: 0.6, roughness: 0.8, metalness: 0.1 }),
);
planet.position.set(-48, 38, -130);
scene.add(planet);

const planetRing = new THREE.Mesh(
  new THREE.TorusGeometry(20, 0.35, 8, 64),
  new THREE.MeshBasicMaterial({ color: 0x7756ff, transparent: true, opacity: 0.45 }),
);
planetRing.position.copy(planet.position);
planetRing.rotation.x = Math.PI / 2.4;
scene.add(planetRing);

const neonMaterials = [0x00f5ff, 0xff2bd6, 0x7c5cff].map((color) => new THREE.MeshBasicMaterial({ color }));
const darkMetal = new THREE.MeshStandardMaterial({ color: 0x080d18, metalness: 0.92, roughness: 0.28, envMapIntensity: 0.8 });
const midMetal = new THREE.MeshStandardMaterial({ color: 0x111c2e, metalness: 0.86, roughness: 0.32, envMapIntensity: 0.9 });
const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x050a12, metalness: 0.88, roughness: 0.24, envMapIntensity: 1 });

const segmentLength = 20;
const segmentCount = 12;
const trackSegments = [];
const floorGeometry = new THREE.PlaneGeometry(9.4, segmentLength);
const wallGeometry = new THREE.BoxGeometry(0.35, 4.8, segmentLength);
const stripGeometry = new THREE.BoxGeometry(0.07, 0.07, segmentLength);
const archGeometry = new THREE.BoxGeometry(10.8, 0.28, 0.45);
const pillarGeometry = new THREE.BoxGeometry(0.28, 4.8, 0.45);
const pipeGeometry = new THREE.CylinderGeometry(0.12, 0.12, 8, 8);
const screenGeometry = new THREE.BoxGeometry(0.08, 1.1, 2.4);

function createTrackSegment(index) {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const grid = new THREE.GridHelper(9, 9, 0x00d9ff, 0x17405a);
  grid.scale.z = segmentLength / 9;
  grid.position.y = 0.02;
  grid.material.transparent = true;
  grid.material.opacity = 0.18;
  group.add(grid);

  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(wallGeometry, darkMetal);
    wall.position.set(side * 5.15, 2.4, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    for (const height of [0.35, 3.6]) {
      const strip = new THREE.Mesh(stripGeometry, neonMaterials[(index + (side > 0 ? 1 : 0)) % neonMaterials.length]);
      strip.position.set(side * 4.95, height, 0);
      group.add(strip);
    }

    if (index % 2 === 0) {
      const pipe = new THREE.Mesh(pipeGeometry, midMetal);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(side * 4.72, 1.15, index % 4 === 0 ? -4 : 4);
      group.add(pipe);
    }

    if (index % 3 === 0) {
      const screen = new THREE.Mesh(screenGeometry, neonMaterials[(index + 1) % neonMaterials.length]);
      screen.position.set(side * 4.92, 2.25, 0);
      group.add(screen);
    }
  }

  const top = new THREE.Mesh(archGeometry, midMetal);
  top.position.y = 4.8;
  top.castShadow = true;
  group.add(top);

  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(pillarGeometry, midMetal);
    pillar.position.set(side * 5.15, 2.4, 0);
    group.add(pillar);
  }

  const archNeon = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.06, 0.1), neonMaterials[index % neonMaterials.length]);
  archNeon.position.set(0, 4.58, 0.25);
  group.add(archNeon);

  group.position.z = 10 - index * segmentLength;
  scene.add(group);
  trackSegments.push(group);
}

for (let i = 0; i < segmentCount; i += 1) createTrackSegment(i);

function createPlayerRig() {
  const group = new THREE.Group();
  const suitMaterial = new THREE.MeshStandardMaterial({
    color: 0x101b31,
    metalness: 0.85,
    roughness: 0.22,
    emissive: 0x062a3a,
    emissiveIntensity: 0.35,
    envMapIntensity: 1.2,
  });
  const accentMaterial = new THREE.MeshStandardMaterial({
    color: 0x0a3340,
    metalness: 0.7,
    roughness: 0.18,
    emissive: 0x00d9ff,
    emissiveIntensity: 1.2,
  });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x070b16, metalness: 0.9, roughness: 0.3 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.72, 8, 16), suitMaterial);
  body.position.y = 1.05;
  body.castShadow = true;
  group.add(body);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.28, 0.18), accentMaterial);
  chest.position.set(0, 1.2, 0.28);
  group.add(chest);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 20), suitMaterial);
  head.position.y = 1.75;
  head.castShadow = true;
  group.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0x8ffaff }));
  visor.position.set(0, 1.77, 0.21);
  group.add(visor);

  const armL = new THREE.Group();
  armL.position.set(-0.43, 1.35, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.52, 6, 10), suitMaterial);
  armLMesh.position.y = -0.28;
  armLMesh.castShadow = true;
  armL.add(armLMesh);
  group.add(armL);

  const armR = armL.clone();
  armR.position.x = 0.43;
  group.add(armR);

  const legL = new THREE.Group();
  legL.position.set(-0.18, 0.68, 0);
  const legLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.52, 6, 10), suitMaterial);
  legLMesh.position.y = -0.3;
  legLMesh.castShadow = true;
  legL.add(legLMesh);
  group.add(legL);

  const legR = legL.clone();
  legR.position.x = 0.18;
  group.add(legR);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.22), darkMaterial);
  pack.position.set(0, 1.15, -0.32);
  group.add(pack);

  const thrusterMaterial = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.75 });
  const thrusterL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.5, 10), thrusterMaterial);
  thrusterL.rotation.x = Math.PI / 2;
  thrusterL.position.set(-0.17, 0.95, -0.52);
  group.add(thrusterL);
  const thrusterR = thrusterL.clone();
  thrusterR.position.x = 0.17;
  group.add(thrusterR);

  const phaseShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true, transparent: true, opacity: 0.25 }),
  );
  phaseShell.position.y = 1.05;
  phaseShell.visible = false;
  group.add(phaseShell);

  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0x4da6ff, wireframe: true, transparent: true, opacity: 0.18 }),
  );
  shieldBubble.position.y = 1;
  shieldBubble.visible = false;
  group.add(shieldBubble);

  const magnetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.035, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xb967ff, transparent: true, opacity: 0.65 }),
  );
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.y = 0.12;
  magnetRing.visible = false;
  group.add(magnetRing);

  scene.add(group);
  return { group, body, armL, armR, legL, legR, thrusterL, thrusterR, thrusterMaterial, phaseShell, shieldBubble, magnetRing };
}

const playerRig = createPlayerRig();
const playerRing = new THREE.Mesh(
  new THREE.RingGeometry(0.55, 0.78, 32),
  new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
);
playerRing.rotation.x = -Math.PI / 2;
playerRing.position.y = 0.025;
scene.add(playerRing);

const obstacles = [];
const barrierGeometry = new THREE.BoxGeometry(1.75, 1.65, 0.16);
const barrierEdgesGeometry = new THREE.EdgesGeometry(barrierGeometry);
const barrierMaterial = new THREE.MeshStandardMaterial({
  color: 0x220814,
  emissive: 0xff1744,
  emissiveIntensity: 1.1,
  transparent: true,
  opacity: 0.72,
  metalness: 0.4,
  roughness: 0.25,
});
const barrierEdgeMaterial = new THREE.LineBasicMaterial({ color: 0xff5577 });
const lowGeometry = new THREE.BoxGeometry(1.75, 0.42, 0.28);
const lowMaterial = new THREE.MeshStandardMaterial({ color: 0x2b1605, emissive: 0xff8c00, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.25 });
const overheadGeometry = new THREE.BoxGeometry(1.75, 0.62, 0.24);
const overheadMaterial = new THREE.MeshStandardMaterial({ color: 0x1c0a2e, emissive: 0x9b4dff, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.25 });
const droneCoreGeometry = new THREE.SphereGeometry(0.38, 16, 16);
const droneMaterial = new THREE.MeshStandardMaterial({ color: 0x2b0718, emissive: 0xff0066, emissiveIntensity: 0.9, metalness: 0.75, roughness: 0.2 });
const rotorGeometry = new THREE.TorusGeometry(0.55, 0.035, 6, 24);
const rotorMaterial = new THREE.MeshBasicMaterial({ color: 0xff0066, transparent: true, opacity: 0.55 });
const laserPostGeometry = new THREE.BoxGeometry(0.12, 2.2, 0.18);
const laserBeamGeometry = new THREE.BoxGeometry(1.8, 0.08, 0.12);
const laserBeamMaterial = new THREE.MeshBasicMaterial({ color: 0xff2244, transparent: true, opacity: 0.85 });

function createBarrier() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(barrierGeometry, barrierMaterial);
  core.position.y = 0.92;
  group.add(core);
  const edges = new THREE.LineSegments(barrierEdgesGeometry, barrierEdgeMaterial);
  edges.position.copy(core.position);
  group.add(edges);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2, 0.22), darkMetal);
    post.position.set(side * 0.98, 1, 0);
    group.add(post);
  }
  return { group, core };
}

function createLowBarrier() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(lowGeometry, lowMaterial);
  core.position.y = 0.22;
  group.add(core);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  stripe.position.y = 0.22;
  group.add(stripe);
  return { group, core };
}

function createOverhead() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(overheadGeometry, overheadMaterial);
  core.position.y = 1.65;
  group.add(core);
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.2), darkMetal);
    post.position.set(side * 0.98, 1.1, 0);
    group.add(post);
  }
  return { group, core };
}

function createDrone() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(droneCoreGeometry, droneMaterial);
  group.add(core);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff0033 }));
  eye.position.z = 0.34;
  group.add(eye);
  const rotor = new THREE.Mesh(rotorGeometry, rotorMaterial);
  rotor.rotation.x = Math.PI / 2;
  group.add(rotor);
  return { group, core, rotor };
}

function createLaser() {
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(laserPostGeometry, darkMetal);
    post.position.set(side * 0.95, 1.1, 0);
    group.add(post);
  }
  const beam = new THREE.Mesh(laserBeamGeometry, laserBeamMaterial.clone());
  beam.position.y = 1.1;
  group.add(beam);
  return { group, beam };
}

function addObstacle(type, created) {
  const record = {
    type,
    ...created,
    active: false,
    lane: 1,
    z: 0,
    x: 0,
    baseX: 0,
    phase: Math.random() * Math.PI * 2,
    hit: false,
    laserActive: true,
  };
  record.group.visible = false;
  scene.add(record.group);
  obstacles.push(record);
}

for (let i = 0; i < 12; i += 1) addObstacle('barrier', createBarrier());
for (let i = 0; i < 10; i += 1) addObstacle('low', createLowBarrier());
for (let i = 0; i < 10; i += 1) addObstacle('overhead', createOverhead());
for (let i = 0; i < 8; i += 1) addObstacle('drone', createDrone());
for (let i = 0; i < 8; i += 1) addObstacle('laser', createLaser());

const crystals = [];
const crystalGeometry = new THREE.OctahedronGeometry(0.28, 0);
const crystalMaterial = new THREE.MeshStandardMaterial({
  color: 0xffc857,
  emissive: 0xff9f1c,
  emissiveIntensity: 1.4,
  metalness: 0.65,
  roughness: 0.18,
});
const crystalRingGeometry = new THREE.TorusGeometry(0.42, 0.025, 6, 20);
const crystalRingMaterial = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.65 });

for (let i = 0; i < 48; i += 1) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(crystalGeometry, crystalMaterial);
  group.add(mesh);
  const ring = new THREE.Mesh(crystalRingGeometry, crystalRingMaterial);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  group.visible = false;
  scene.add(group);
  crystals.push({ group, mesh, ring, active: false, lane: 1, z: 0, phase: Math.random() * Math.PI * 2 });
}

const powerups = [];
const powerupConfig = {
  shield: { color: 0x4da6ff, geometry: new THREE.IcosahedronGeometry(0.34, 0) },
  magnet: { color: 0xb967ff, geometry: new THREE.TorusGeometry(0.3, 0.09, 8, 20) },
  overdrive: { color: 0xffb000, geometry: new THREE.OctahedronGeometry(0.36, 0) },
};

for (const [type, config] of Object.entries(powerupConfig)) {
  const material = new THREE.MeshStandardMaterial({ color: config.color, emissive: config.color, emissiveIntensity: 1.1, metalness: 0.55, roughness: 0.2 });
  const ringMaterial = new THREE.MeshBasicMaterial({ color: config.color, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 3; i += 1) {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(config.geometry, material);
    group.add(mesh);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.025, 6, 24), ringMaterial);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    group.visible = false;
    scene.add(group);
    powerups.push({ type, group, mesh, ring, active: false, lane: 1, z: 0 });
  }
}

const maxParticles = 500;
const particlePositions = new Float32Array(maxParticles * 3);
const particleColors = new Float32Array(maxParticles * 3);
const particleVelocities = new Float32Array(maxParticles * 3);
const particleLife = new Float32Array(maxParticles);
for (let i = 0; i < maxParticles; i += 1) particlePositions[i * 3 + 1] = -999;
const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
particleGeometry.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
const particleSystem = new THREE.Points(
  particleGeometry,
  new THREE.PointsMaterial({
    size: 0.14,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
);
particleSystem.frustumCulled = false;
scene.add(particleSystem);
let particleCursor = 0;

function burst(x, y, z, color, count = 18) {
  const tint = new THREE.Color(color);
  for (let i = 0; i < count; i += 1) {
    const index = particleCursor % maxParticles;
    particleCursor += 1;
    particlePositions[index * 3] = x;
    particlePositions[index * 3 + 1] = y;
    particlePositions[index * 3 + 2] = z;
    particleVelocities[index * 3] = (Math.random() - 0.5) * 7;
    particleVelocities[index * 3 + 1] = Math.random() * 6 + 1;
    particleVelocities[index * 3 + 2] = (Math.random() - 0.5) * 7;
    particleLife[index] = 0.55 + Math.random() * 0.45;
    particleColors[index * 3] = tint.r;
    particleColors[index * 3 + 1] = tint.g;
    particleColors[index * 3 + 2] = tint.b;
  }
}

function updateParticles(dt) {
  for (let i = 0; i < maxParticles; i += 1) {
    if (particleLife[i] <= 0) continue;
    particleLife[i] -= dt;
    particlePositions[i * 3] += particleVelocities[i * 3] * dt;
    particlePositions[i * 3 + 1] += particleVelocities[i * 3 + 1] * dt;
    particlePositions[i * 3 + 2] += particleVelocities[i * 3 + 2] * dt;
    particleVelocities[i * 3 + 1] -= 10 * dt;
    if (particleLife[i] <= 0) particlePositions[i * 3 + 1] = -999;
  }
  particleGeometry.attributes.position.needsUpdate = true;
  particleGeometry.attributes.color.needsUpdate = true;
}

function deactivate(record) {
  record.active = false;
  record.group.visible = false;
}

function clearDynamicObjects() {
  obstacles.forEach(deactivate);
  crystals.forEach(deactivate);
  powerups.forEach(deactivate);
}

function placeObstacle(record, lane, z) {
  record.active = true;
  record.hit = false;
  record.lane = lane;
  record.z = z;
  record.previousZ = z;
  record.x = Logic.LANE_X[lane];
  record.group.visible = true;
  if (record.type === 'drone') {
    record.baseX = record.x;
    record.group.position.set(record.x, 1.25, z);
  } else {
    record.group.position.set(record.x, 0, z);
  }
  if (record.type === 'laser') {
    record.phase = Math.random() * Math.PI * 2;
    record.laserActive = true;
    record.beam.visible = true;
  }
}

function spawnCrystal(lane, z, index, count) {
  const crystal = crystals.find((item) => !item.active);
  if (!crystal) return;
  crystal.active = true;
  crystal.lane = lane;
  crystal.z = z;
  crystal.previousZ = z;
  crystal.group.visible = true;
  const height = 0.85 + Math.sin((index / Math.max(1, count - 1)) * Math.PI) * 1.1;
  crystal.group.position.set(Logic.LANE_X[lane], height, z);
}

function spawnPowerup(lane, z) {
  const types = ['shield', 'magnet', 'overdrive'];
  const type = types[Math.floor(Math.random() * types.length)];
  const powerup = powerups.find((item) => item.type === type && !item.active);
  if (!powerup) return;
  powerup.active = true;
  powerup.lane = lane;
  powerup.z = z;
  powerup.previousZ = z;
  powerup.group.visible = true;
  powerup.group.position.set(Logic.LANE_X[lane], 1.1, z);
}

function spawnRow(z, safe = false) {
  const difficulty = Math.min(game.distance / 1400, 1);
  const lanes = [0, 1, 2];
  for (let i = lanes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
  }
  const blocked = new Set();
  const obstacleCount = safe ? 0 : Math.random() < 0.22 + difficulty * 0.5 ? 2 : 1;

  for (let i = 0; i < obstacleCount; i += 1) {
    const lane = lanes[i];
    blocked.add(lane);
    const roll = Math.random();
    let type = 'barrier';
    if (roll >= 0.28 && roll < 0.52) type = 'low';
    if (roll >= 0.52 && roll < 0.74) type = 'overhead';
    if (roll >= 0.74 && roll < 0.9) type = 'drone';
    if (roll >= 0.9 && difficulty > 0.12) type = 'laser';
    const record = obstacles.find((item) => item.type === type && !item.active);
    if (record) placeObstacle(record, lane, z + Math.random() * 4);
  }

  const freeLanes = [0, 1, 2].filter((lane) => !blocked.has(lane));
  if (freeLanes.length > 0 && Math.random() < 0.9) {
    const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
    const count = Math.random() < 0.45 ? 5 : 3;
    for (let i = 0; i < count; i += 1) spawnCrystal(lane, z - 6 - i * 2.1, i, count);
  }

  if (!safe && freeLanes.length > 0 && Math.random() < 0.1 + difficulty * 0.08) {
    const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
    spawnPowerup(lane, z - 10);
  }
}

function applySectorTheme(sector) {
  const palettes = [
    [0x00f5ff, 0xff2bd6, 0x7c5cff],
    [0x00ff9c, 0x00b3ff, 0xff4d6d],
    [0xffb000, 0xff4d6d, 0x7c5cff],
    [0xb967ff, 0x00f5ff, 0xff2bd6],
  ];
  const palette = palettes[(sector - 1) % palettes.length];
  neonMaterials.forEach((material, index) => material.color.setHex(palette[index]));
  skyMaterial.uniforms.topColor.value.setHex(palette[2]).multiplyScalar(0.22);
  bloom.strength = 0.78 + (sector % 3) * 0.08;
}

function announce(message) {
  ui.announcement.textContent = message;
  ui.announcement.classList.add('show');
  game.announcementTimer = 2.2;
}

function updateHUD() {
  ui.score.textContent = Math.floor(game.score).toLocaleString('ro-RO');
  ui.multiplier.textContent = `x${player.combo}`;
  ui.distance.textContent = `${Math.floor(game.distance)} m`;
  ui.sector.textContent = String(game.sector).padStart(2, '0');
  ui.crystals.textContent = game.crystals;
  ui.highScore.textContent = Math.max(game.highScore, Math.floor(game.score)).toLocaleString('ro-RO');
  ui.energyFill.style.width = `${player.energy}%`;
  ui.energyValue.textContent = `${Math.floor(player.energy)}%`;
  ui.phaseBtn.disabled = player.energy < Logic.PHASE_COST || player.phaseCooldown > 0 || player.phasing > 0;
  ui.overdriveBtn.disabled = player.energy < Logic.MAX_ENERGY || player.overdrive > 0;
}

function resetGame() {
  Object.assign(player, Logic.createPlayerState());
  game.score = 0;
  game.distance = 0;
  game.crystals = 0;
  game.sector = 1;
  game.spawnTimer = 1.2;
  game.shake = 0;
  clearDynamicObjects();
  applySectorTheme(1);
  playerRig.group.rotation.set(0, 0, 0);
  updateHUD();
}

function startGame() {
  audio.init();
  audio.resume();
  resetGame();
  game.mode = 'playing';
  ui.startScreen.classList.add('hidden');
  ui.pauseScreen.classList.add('hidden');
  ui.gameoverScreen.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.energyPanel.classList.remove('hidden');
  ui.pauseBtn.classList.remove('hidden');
  if (window.matchMedia('(pointer: coarse)').matches) ui.touchControls.classList.remove('hidden');
  spawnRow(-45, true);
  spawnRow(-80);
  spawnRow(-115);
  spawnRow(-150);
  announce('SECȚIUNEA 01 // PORNIRE');
  audio.sfx('start');
}

function showMenu() {
  game.mode = 'menu';
  clearDynamicObjects();
  Object.assign(player, Logic.createPlayerState());
  ui.startScreen.classList.remove('hidden');
  ui.pauseScreen.classList.add('hidden');
  ui.gameoverScreen.classList.add('hidden');
  ui.hud.classList.add('hidden');
  ui.energyPanel.classList.add('hidden');
  ui.touchControls.classList.add('hidden');
  ui.pauseBtn.classList.add('hidden');
  ui.announcement.classList.remove('show');
}

function togglePause() {
  if (game.mode === 'playing') {
    game.mode = 'paused';
    ui.pauseScreen.classList.remove('hidden');
    ui.energyPanel.classList.add('hidden');
    ui.touchControls.classList.add('hidden');
  } else if (game.mode === 'paused') {
    game.mode = 'playing';
    ui.pauseScreen.classList.add('hidden');
    ui.energyPanel.classList.remove('hidden');
    if (window.matchMedia('(pointer: coarse)').matches) ui.touchControls.classList.remove('hidden');
    audio.resume();
  }
}

function endGame() {
  if (game.mode !== 'playing') return;
  game.mode = 'gameover';
  const previousHighScore = game.highScore;
  game.highScore = Math.max(game.highScore, Math.floor(game.score));
  saveHighScore(game.highScore);
  ui.finalScore.textContent = Math.floor(game.score).toLocaleString('ro-RO');
  ui.finalDistance.textContent = `${Math.floor(game.distance)} m`;
  ui.finalCrystals.textContent = game.crystals;
  ui.finalSector.textContent = String(game.sector).padStart(2, '0');
  ui.newRecord.classList.toggle('hidden', game.highScore <= previousHighScore);
  ui.gameoverScreen.classList.remove('hidden');
  ui.energyPanel.classList.add('hidden');
  ui.touchControls.classList.add('hidden');
  ui.pauseBtn.classList.add('hidden');
  game.shake = 1;
  audio.sfx('hit');
}

function handleAction(action) {
  if (game.mode !== 'playing') return;
  if (action === 'left' && Logic.changeLane(player, -1)) audio.sfx('lane');
  if (action === 'right' && Logic.changeLane(player, 1)) audio.sfx('lane');
  if (action === 'jump' && Logic.jump(player)) audio.sfx('jump');
  if (action === 'slide' && Logic.slide(player)) audio.sfx('slide');
  if (action === 'phase' && Logic.tryPhase(player)) {
    audio.sfx('phase');
    announce('PHASE DASH');
  }
  if (action === 'overdrive' && Logic.tryOverdrive(player)) {
    audio.sfx('overdrive');
    announce('OVERDRIVE ACTIV');
  }
  updateHUD();
}

function handleObstacleHit(obstacle) {
  if (obstacle.hit) return;
  obstacle.hit = true;
  const result = Logic.hitObstacle(player);
  if (result === 'hit') {
    endGame();
    return;
  }
  const color = result === 'shield' ? 0x4da6ff : 0x00e5ff;
  burst(player.x, player.y + 1, 0, color, 24);
  audio.sfx(result);
  announce(result === 'shield' ? 'SCUT ABSORBIT' : 'PHASE TRAVERSAT');
}

function collectCrystalObject(crystal) {
  deactivate(crystal);
  game.crystals += 1;
  game.score += Logic.collectCrystal(player);
  burst(crystal.group.position.x, crystal.group.position.y, crystal.group.position.z, 0xffd166, 16);
  audio.sfx('coin');
}

function collectPowerupObject(powerup) {
  deactivate(powerup);
  if (powerup.type === 'shield') {
    player.shield = 10;
    announce('SCUT ACTIV // 10 s');
  }
  if (powerup.type === 'magnet') {
    player.magnet = 10;
    announce('MAGNET ACTIV // 10 s');
  }
  if (powerup.type === 'overdrive') {
    player.energy = Logic.MAX_ENERGY;
    announce('OVERDRIVE DISPONIBIL // Q');
  }
  burst(powerup.group.position.x, powerup.group.position.y, powerup.group.position.z, powerupConfig[powerup.type].color, 26);
  audio.sfx('power');
}

function updateCollisions() {
  for (const obstacle of obstacles) {
    if (!obstacle.active || obstacle.hit) continue;
    const crossedPlayer = obstacle.previousZ < 0.9 && obstacle.z > -0.9;
    if (!crossedPlayer) continue;
    if (Logic.collidesWithObstacle(obstacle, player)) {
      handleObstacleHit(obstacle);
      if (game.mode !== 'playing') return;
    }
  }

  for (const crystal of crystals) {
    if (!crystal.active) continue;
    const crossedPlayer = crystal.previousZ < 1 && crystal.z > -1;
    if (!crossedPlayer) continue;
    const dx = crystal.group.position.x - player.x;
    const dy = crystal.group.position.y - (player.y + 1);
    const magnetized = player.magnet > 0 && Math.abs(crystal.z) < 11;
    const collected = magnetized
      ? Math.abs(dx) < 1.15 && Math.abs(dy) < 1.5
      : crystal.lane === player.lane && Math.abs(dy) < 1.55;
    if (collected) collectCrystalObject(crystal);
  }

  for (const powerup of powerups) {
    if (!powerup.active) continue;
    const crossedPlayer = powerup.previousZ < 1 && powerup.z > -1;
    if (!crossedPlayer) continue;
    const dy = powerup.group.position.y - (player.y + 1);
    if (powerup.lane === player.lane && Math.abs(dy) < 1.6) collectPowerupObject(powerup);
  }
}

function moveTrack(distance) {
  for (const segment of trackSegments) {
    segment.position.z += distance;
    if (segment.position.z > 30) segment.position.z -= segmentLength * segmentCount;
  }
}

function moveWorld(distance, dt) {
  moveTrack(distance);

  for (const obstacle of obstacles) {
    if (!obstacle.active) continue;
    obstacle.previousZ = obstacle.z;
    obstacle.z += distance;
    if (obstacle.type === 'drone') {
      obstacle.phase += dt * 2.4;
      obstacle.x = obstacle.baseX + Math.sin(obstacle.phase) * 1.35;
      obstacle.group.position.x = obstacle.x;
      obstacle.rotor.rotation.z += dt * 18;
    }
    if (obstacle.type === 'laser') {
      obstacle.phase += dt * 2.2;
      obstacle.laserActive = Math.sin(obstacle.phase) > -0.25;
      obstacle.beam.visible = obstacle.laserActive;
      obstacle.beam.material.opacity = obstacle.laserActive ? 0.85 : 0.12;
    }
    obstacle.group.position.z = obstacle.z;
    if (obstacle.z > 14) deactivate(obstacle);
  }

  for (const crystal of crystals) {
    if (!crystal.active) continue;
    crystal.previousZ = crystal.z;
    crystal.z += distance;
    crystal.phase += dt * 3;
    if (player.magnet > 0 && Math.abs(crystal.z) < 11) {
      crystal.group.position.x += (player.x - crystal.group.position.x) * Math.min(dt * 5, 1);
      crystal.group.position.y += (player.y + 1 - crystal.group.position.y) * Math.min(dt * 5, 1);
    }
    crystal.group.position.z = crystal.z;
    crystal.mesh.rotation.y += dt * 2.4;
    crystal.ring.rotation.z += dt * 1.8;
    if (crystal.z > 14) deactivate(crystal);
  }

  for (const powerup of powerups) {
    if (!powerup.active) continue;
    powerup.previousZ = powerup.z;
    powerup.z += distance;
    powerup.group.position.z = powerup.z;
    powerup.mesh.rotation.y += dt * 2;
    powerup.ring.rotation.z -= dt * 2;
    if (powerup.z > 14) deactivate(powerup);
  }

  stars.rotation.y += dt * 0.003;
  planet.rotation.y += dt * 0.015;
  planetRing.rotation.z += dt * 0.01;
}

function updateSpawning(dt, speed) {
  game.spawnTimer -= dt;
  if (game.spawnTimer > 0) return;
  spawnRow(-175);
  game.spawnTimer = (17 + Math.random() * 13) / speed;
}

function updateSector() {
  const sector = Logic.getSector(game.distance);
  if (sector === game.sector) return;
  game.sector = sector;
  applySectorTheme(sector);
  announce(`SECȚIUNEA ${String(sector).padStart(2, '0')} // NOU SECTOR`);
}

function updateGame(dt) {
  Logic.updatePlayer(player, dt);
  const speed = Logic.getSpeed(game.distance, player.overdrive > 0);
  const distance = speed * dt;
  game.distance += distance;
  game.score += distance * 0.9 * player.combo;
  moveWorld(distance, dt);
  updateSpawning(dt, speed);
  updateCollisions();
  updateSector();
  updateHUD();
}

function updatePlayerVisual(dt, time) {
  const targetX = Logic.LANE_X[player.lane];
  player.x += (targetX - player.x) * Math.min(dt * 12, 1);
  playerRig.group.position.set(player.x, player.y + (player.sliding ? 0.22 : 0), 0);
  playerRig.group.rotation.x = THREE.MathUtils.lerp(playerRig.group.rotation.x, player.sliding ? -1 : 0, Math.min(dt * 12, 1));
  playerRig.group.rotation.z = THREE.MathUtils.lerp(playerRig.group.rotation.z, (targetX - player.x) * -0.16, Math.min(dt * 10, 1));

  const runSpeed = 7 + Logic.getSpeed(game.distance, player.overdrive > 0) * 0.18;
  const swing = Math.sin(time * runSpeed) * 0.75;
  if (player.onGround && !player.sliding) {
    playerRig.legL.rotation.x = swing;
    playerRig.legR.rotation.x = -swing;
    playerRig.armL.rotation.x = -swing * 0.8;
    playerRig.armR.rotation.x = swing * 0.8;
  } else {
    playerRig.legL.rotation.x = -0.45;
    playerRig.legR.rotation.x = 0.35;
    playerRig.armL.rotation.x = -0.6;
    playerRig.armR.rotation.x = -0.6;
  }
  playerRig.body.position.y = 1.05 + Math.sin(time * runSpeed * 2) * 0.025;
  const thrust = 0.75 + Math.random() * 0.45 + (player.overdrive > 0 ? 0.5 : 0);
  playerRig.thrusterL.scale.y = thrust;
  playerRig.thrusterR.scale.y = thrust;
  playerRig.thrusterMaterial.opacity = 0.45 + Math.random() * 0.35;

  playerRig.phaseShell.visible = player.phasing > 0;
  playerRig.phaseShell.rotation.y = time * 4;
  playerRig.shieldBubble.visible = player.shield > 0;
  playerRig.shieldBubble.rotation.y = time * 1.5;
  playerRig.magnetRing.visible = player.magnet > 0;
  playerRig.magnetRing.rotation.z = time * 3;

  playerRing.position.x = player.x;
  playerRing.material.opacity = 0.18 + Math.max(0, 0.35 - player.y * 0.12);
  playerRing.scale.setScalar(1 + player.y * 0.15);
  playerLight.position.set(player.x, 2.8 + player.y, 1.5);
  playerLight.color.setHex(player.overdrive > 0 ? 0xffb000 : 0x00e5ff);
}

function updateCamera(dt) {
  const speed = Logic.getSpeed(game.distance, player.overdrive > 0);
  camera.position.x = THREE.MathUtils.lerp(camera.position.x, player.x * 0.32, Math.min(dt * 5, 1));
  camera.position.y = THREE.MathUtils.lerp(camera.position.y, 4.6 + player.y * 0.22, Math.min(dt * 5, 1));
  if (game.shake > 0) {
    camera.position.x += (Math.random() - 0.5) * game.shake * 0.35;
    camera.position.y += (Math.random() - 0.5) * game.shake * 0.25;
    game.shake = Math.max(0, game.shake - dt * 2.5);
  }
  const targetFov = 60 + (speed - Logic.BASE_SPEED) * 0.32 + (player.overdrive > 0 ? 8 : 0);
  camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(dt * 3, 1));
  camera.updateProjectionMatrix();
  camera.lookAt(player.x * 0.45, 1.25 + player.y * 0.25, -7);
}

function toggleAudio() {
  audio.init();
  audio.muted = !audio.muted;
  ui.audioBtn.textContent = `Sunet: ${audio.muted ? 'off' : 'on'}`;
  if (!audio.muted) audio.resume();
}

const keyActions = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ArrowDown: 'slide',
  KeyS: 'slide',
  ShiftLeft: 'phase',
  ShiftRight: 'phase',
  KeyE: 'phase',
  KeyQ: 'overdrive',
};

window.addEventListener('keydown', (event) => {
  if (Object.keys(keyActions).includes(event.code) || event.code === 'Escape') event.preventDefault();
  if (event.code === 'KeyM') {
    toggleAudio();
    return;
  }
  if ((event.code === 'Space' || event.code === 'Enter') && (game.mode === 'menu' || game.mode === 'gameover')) {
    startGame();
    return;
  }
  if (event.code === 'KeyP' || event.code === 'Escape') {
    togglePause();
    return;
  }
  if (keyActions[event.code]) handleAction(keyActions[event.code]);
});

let touchStart = null;
ui.container.addEventListener('touchstart', (event) => {
  const touch = event.changedTouches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });

ui.container.addEventListener('touchend', (event) => {
  if (!touchStart || game.mode !== 'playing') return;
  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.x;
  const dy = touch.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  if (Math.abs(dx) > Math.abs(dy)) handleAction(dx > 0 ? 'right' : 'left');
  else handleAction(dy < 0 ? 'jump' : 'slide');
}, { passive: true });

document.querySelectorAll('[data-action]').forEach((button) => {
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    handleAction(button.dataset.action);
  });
});

ui.startBtn.addEventListener('click', startGame);
ui.restartBtn.addEventListener('click', startGame);
ui.pauseRestartBtn.addEventListener('click', startGame);
ui.menuBtn.addEventListener('click', showMenu);
ui.resumeBtn.addEventListener('click', togglePause);
ui.pauseBtn.addEventListener('click', togglePause);
ui.audioBtn.addEventListener('click', toggleAudio);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.mode === 'playing') togglePause();
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  if (game.mode === 'playing') updateGame(dt);
  if (game.mode === 'menu') moveTrack(dt * 2);
  if (game.announcementTimer > 0) {
    game.announcementTimer -= dt;
    if (game.announcementTimer <= 0) ui.announcement.classList.remove('show');
  }

  updateParticles(dt);
  updatePlayerVisual(dt, time);
  updateCamera(dt);
  audio.update(dt, game.mode === 'playing' ? 1 : 0);
  composer.render();
}

applySectorTheme(1);
ui.highScore.textContent = game.highScore.toLocaleString('ro-RO');
ui.loading.classList.add('hidden');
animate();
