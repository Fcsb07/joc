import * as THREE from 'three';

export const CHARACTER_TYPES = Object.freeze(['runner', 'robot', 'cat', 'croc']);

export const CHARACTER_LABELS = Object.freeze({
  runner: 'Runner',
  robot: 'Robot',
  cat: 'Pisică',
  croc: 'Crocodil',
});

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...opts });
}

function mesh(geo, material, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function pivot(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function limb(parent, x, y, z, length, radius, material, endMat, endRadius) {
  const p = pivot(parent, x, y, z);
  mesh(new THREE.CylinderGeometry(radius, radius * 0.85, length, 16), material, p, 0, -length / 2, 0);
  if (endMat) {
    const e = mesh(new THREE.SphereGeometry(endRadius, 16, 12), endMat, p, 0, -length, endRadius * 0.5);
    e.scale.set(1, 0.7, 1.4);
  }
  return p;
}

function addEffects(group, { shellY, shellR, bubbleY, bubbleR, ringR }) {
  const phaseShell = new THREE.Mesh(
    new THREE.SphereGeometry(shellR, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true, transparent: true, opacity: 0.25 }),
  );
  phaseShell.position.y = shellY;
  phaseShell.visible = false;
  group.add(phaseShell);

  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(bubbleR, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0x4da6ff, wireframe: true, transparent: true, opacity: 0.18 }),
  );
  shieldBubble.position.y = bubbleY;
  shieldBubble.visible = false;
  group.add(shieldBubble);

  const magnetRing = new THREE.Mesh(
    new THREE.TorusGeometry(ringR, 0.035, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xb967ff, transparent: true, opacity: 0.65 }),
  );
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.y = 0.12;
  magnetRing.visible = false;
  group.add(magnetRing);

  return { phaseShell, shieldBubble, magnetRing };
}

function addThrusters(group, x, y, z, spread = 0.17) {
  const thrusterMaterial = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.75 });
  const thrusterL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.5, 10), thrusterMaterial);
  thrusterL.rotation.x = Math.PI / 2;
  thrusterL.position.set(x - spread, y, z);
  group.add(thrusterL);
  const thrusterR = thrusterL.clone();
  thrusterR.position.x = x + spread;
  group.add(thrusterR);
  return { thrusterL, thrusterR, thrusterMaterial };
}

function buildRunner() {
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

  return {
    group,
    body,
    bodyBaseY: 1.05,
    armL,
    armR,
    legL,
    legR,
    ...addThrusters(group, 0, 0.95, -0.52),
    ...addEffects(group, { shellY: 1.05, shellR: 0.85, bubbleY: 1, bubbleR: 1.05, ringR: 0.75 }),
  };
}

function buildRobot() {
  const group = new THREE.Group();
  const tilt = pivot(group, 0, 0, 0);
  const cyan = mat(0x1fb9c9), dark = mat(0x37474f), orange = mat(0xff7043),
    gray = mat(0x90a4ae), white = mat(0xffffff), black = mat(0x102027);

  const body = mesh(new THREE.SphereGeometry(0.62, 32, 24), cyan, tilt, 0, 1.0, 0);

  const eye = mesh(new THREE.SphereGeometry(0.36, 32, 24), white, tilt, 0, 1.12, 0.42);
  eye.scale.set(1, 1, 0.55);
  const pupil = mesh(new THREE.SphereGeometry(0.17, 24, 18), black, tilt, 0.05, 1.08, 0.6);
  pupil.scale.set(1, 1, 0.5);

  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 12), dark, tilt, 0, 1.85, 0);
  mesh(new THREE.SphereGeometry(0.1, 20, 16), orange, tilt, 0, 2.08, 0);

  const cap = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 20), gray, tilt, -0.58, 1.15, 0.1);
  cap.rotation.z = Math.PI / 2;

  mesh(new THREE.BoxGeometry(0.55, 0.65, 0.3), gray, tilt, 0, 1.0, -0.55);
  mesh(new THREE.BoxGeometry(0.4, 0.2, 0.32), dark, tilt, 0, 0.85, -0.56);

  const scarf = mesh(new THREE.TorusGeometry(0.42, 0.1, 16, 32), orange, tilt, 0, 1.42, 0);
  scarf.rotation.x = Math.PI / 2;
  const flap = mesh(new THREE.BoxGeometry(0.3, 0.35, 0.08), orange, tilt, 0.18, 1.2, 0.5);
  flap.rotation.x = 0.25;

  const armL = limb(tilt, -0.62, 1.15, 0, 0.55, 0.09, cyan, dark, 0.12);
  const armR = limb(tilt, 0.62, 1.15, 0, 0.55, 0.09, cyan, dark, 0.12);
  const legL = limb(tilt, -0.25, 0.55, 0, 0.45, 0.11, cyan, dark, 0.14);
  const legR = limb(tilt, 0.25, 0.55, 0, 0.45, 0.11, cyan, dark, 0.14);

  group.scale.setScalar(0.95);

  return {
    group,
    body,
    bodyBaseY: 1.0,
    armL,
    armR,
    legL,
    legR,
    ...addThrusters(tilt, 0, 0.75, -0.62, 0.15),
    ...addEffects(group, { shellY: 1.0, shellR: 0.95, bubbleY: 1.0, bubbleR: 1.15, ringR: 0.8 }),
  };
}

function buildCat() {
  const group = new THREE.Group();
  const tilt = pivot(group, 0, 0, 0);
  const purple = mat(0x9c4fbb), lightPurple = mat(0xb07cc6), yellow = mat(0xffc928),
    pocket = mat(0xe0a800), black = mat(0x212121), pink = mat(0xf48fb1);

  const legL = limb(tilt, -0.17, 0.62, 0, 0.52, 0.11, black, purple, 0.12);
  const legR = limb(tilt, 0.17, 0.62, 0, 0.52, 0.11, black, purple, 0.12);

  const body = mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.75, 24), yellow, tilt, 0, 1.0, 0);
  mesh(new THREE.BoxGeometry(0.34, 0.2, 0.06), pocket, tilt, 0, 0.85, 0.32);

  const armL = limb(tilt, -0.38, 1.28, 0, 0.6, 0.09, yellow, purple, 0.1);
  const armR = limb(tilt, 0.38, 1.28, 0, 0.6, 0.09, yellow, purple, 0.1);

  const head = pivot(tilt, 0, 1.72, 0);
  mesh(new THREE.SphereGeometry(0.42, 32, 24), purple, head);

  const muzzle = mesh(new THREE.SphereGeometry(0.2, 20, 16), lightPurple, head, 0, -0.1, 0.32);
  muzzle.scale.set(1.3, 0.8, 0.6);
  const nose = mesh(new THREE.ConeGeometry(0.05, 0.07, 12), pink, head, 0, -0.04, 0.46);
  nose.rotation.x = Math.PI / 2;

  const eyeL = mesh(new THREE.SphereGeometry(0.09, 16, 12), black, head, -0.16, 0.06, 0.36);
  eyeL.scale.set(1, 0.45, 0.6);
  const eyeR = mesh(new THREE.SphereGeometry(0.09, 16, 12), black, head, 0.16, 0.06, 0.36);
  eyeR.scale.set(1, 0.45, 0.6);

  const earL = mesh(new THREE.ConeGeometry(0.17, 0.5, 16), purple, head, -0.27, 0.42, 0);
  earL.rotation.z = 0.25;
  const earLi = mesh(new THREE.ConeGeometry(0.09, 0.3, 12), pink, head, -0.27, 0.4, 0.07);
  earLi.rotation.z = 0.25;
  const earR = mesh(new THREE.ConeGeometry(0.17, 0.5, 16), purple, head, 0.27, 0.42, 0);
  earR.rotation.z = -0.25;
  const earRi = mesh(new THREE.ConeGeometry(0.09, 0.3, 12), pink, head, 0.27, 0.4, 0.07);
  earRi.rotation.z = -0.25;

  const tail = pivot(tilt, 0, 0.85, -0.3);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.35, -0.35),
    new THREE.Vector3(0, 0.8, -0.45),
    new THREE.Vector3(0, 1.15, -0.25),
  ]);
  mesh(new THREE.TubeGeometry(curve, 24, 0.05, 10, false), purple, tail);

  group.scale.setScalar(0.85);

  return {
    group,
    body,
    bodyBaseY: 1.0,
    armL,
    armR,
    legL,
    legR,
    tail,
    ...addThrusters(tilt, 0, 0.75, -0.35, 0.12),
    ...addEffects(group, { shellY: 1.1, shellR: 0.8, bubbleY: 1.1, bubbleR: 1.0, ringR: 0.65 }),
  };
}

function buildCroc() {
  const group = new THREE.Group();
  const tilt = pivot(group, 0, 0, 0);
  const green = mat(0x5fa832), darkGreen = mat(0x4a8a26), belly = mat(0xf0ead0),
    red = mat(0xe53935), white = mat(0xffffff), blue = mat(0x1e88e5), black = mat(0x102027);

  const legL = limb(tilt, -0.38, 0.55, 0, 0.45, 0.16, green, null, 0);
  const legR = limb(tilt, 0.38, 0.55, 0, 0.45, 0.16, green, null, 0);
  for (const leg of [legL, legR]) {
    mesh(new THREE.BoxGeometry(0.3, 0.18, 0.5), red, leg, 0, -0.45, 0.1);
    mesh(new THREE.BoxGeometry(0.32, 0.12, 0.18), white, leg, 0, -0.48, 0.32);
  }

  const body = mesh(new THREE.SphereGeometry(0.8, 32, 24), green, tilt, 0, 1.25, 0);
  body.scale.set(1, 1.1, 0.85);
  const bellyMesh = mesh(new THREE.SphereGeometry(0.72, 32, 24), belly, tilt, 0, 1.1, 0.28);
  bellyMesh.scale.set(0.85, 1.0, 0.65);

  for (let i = 0; i < 4; i += 1) {
    const spike = mesh(new THREE.ConeGeometry(0.1, 0.25, 10), darkGreen, tilt, 0, 0.75 + i * 0.35, -0.62 + i * 0.03);
    spike.rotation.x = -0.5;
  }

  const armL = limb(tilt, -0.78, 1.45, 0, 0.65, 0.13, green, green, 0.14);
  const armR = limb(tilt, 0.78, 1.45, 0, 0.65, 0.13, green, green, 0.14);

  const head = pivot(tilt, 0, 1.9, 0.35);
  const skull = mesh(new THREE.SphereGeometry(0.42, 24, 18), green, head, 0, 0.05, -0.1);
  skull.scale.set(1.1, 0.8, 1);
  mesh(new THREE.BoxGeometry(0.5, 0.26, 0.75), green, head, 0, -0.08, 0.45);

  for (let i = 0; i < 4; i += 1) {
    const z = 0.2 + i * 0.18;
    const tL = mesh(new THREE.ConeGeometry(0.035, 0.1, 8), white, head, -0.24, -0.2, z);
    tL.rotation.x = Math.PI;
    const tR = mesh(new THREE.ConeGeometry(0.035, 0.1, 8), white, head, 0.24, -0.2, z);
    tR.rotation.x = Math.PI;
  }

  mesh(new THREE.SphereGeometry(0.13, 16, 12), white, head, -0.2, 0.28, 0.18);
  mesh(new THREE.SphereGeometry(0.13, 16, 12), white, head, 0.2, 0.28, 0.18);
  mesh(new THREE.SphereGeometry(0.06, 12, 10), black, head, -0.2, 0.28, 0.29);
  mesh(new THREE.SphereGeometry(0.06, 12, 10), black, head, 0.2, 0.28, 0.29);

  const browL = mesh(new THREE.BoxGeometry(0.22, 0.06, 0.1), darkGreen, head, -0.2, 0.42, 0.22);
  browL.rotation.z = -0.25;
  const browR = mesh(new THREE.BoxGeometry(0.22, 0.06, 0.1), darkGreen, head, 0.2, 0.42, 0.22);
  browR.rotation.z = 0.25;

  mesh(new THREE.SphereGeometry(0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), blue, head, 0, 0.42, -0.12);
  mesh(new THREE.BoxGeometry(0.55, 0.06, 0.4), blue, head, 0, 0.42, 0.28);

  const tail = pivot(tilt, 0, 1.0, -0.55);
  const tailMesh = mesh(new THREE.CylinderGeometry(0.05, 0.3, 1.6, 16), green, tail, 0, 0, -0.8);
  tailMesh.rotation.x = -Math.PI / 2 + 0.15;
  for (let i = 0; i < 3; i += 1) {
    const s = mesh(new THREE.ConeGeometry(0.07, 0.18, 8), darkGreen, tail, 0, 0.18 - i * 0.03, -0.35 - i * 0.4);
    s.rotation.x = -0.4;
  }

  group.scale.setScalar(0.78);

  return {
    group,
    body,
    bodyBaseY: 1.25,
    armL,
    armR,
    legL,
    legR,
    tail,
    ...addThrusters(tilt, 0, 0.8, -0.75, 0.2),
    ...addEffects(group, { shellY: 1.2, shellR: 1.1, bubbleY: 1.2, bubbleR: 1.35, ringR: 0.95 }),
  };
}

const BUILDERS = {
  runner: buildRunner,
  robot: buildRobot,
  cat: buildCat,
  croc: buildCroc,
};

export function createCharacterRig(type) {
  const build = BUILDERS[type] || BUILDERS.runner;
  return build();
}
