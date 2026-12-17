import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MOBILE = () => window.innerWidth < 768;

// SCALE=1.5 → each rose is ~0.44 units tall in world space.
// Bloom sits at y≈0.44 above its stem base.
const SCALE = 1.5;

// BOUQUET: tight stem cluster (all bases at origin ±0.01).
// rotX / rotZ TILT the bloom outward from the centre.
// In Three.js: +rotX tilts bloom toward +Z, +rotZ tilts bloom toward -X.
// Combined tilt at 0.42 rad (24°) → bloom offset ≈ 0.175 units from axis.
const BOUQUET = [
  //  x       y       z     rotX    rotY   rotZ
  [ 0.000,  0.000,  0.000,  0.00,  0.00,  0.00 ],  // 0 centre upright
  [ 0.008,  0.000,  0.010,  0.42,  0.00,  0.00 ],  // 1 front  → bloom+Z
  [-0.008,  0.000, -0.010, -0.42,  0.00,  0.00 ],  // 2 back   → bloom-Z
  [ 0.010,  0.000,  0.000,  0.00,  0.00, -0.42 ],  // 3 right  → bloom+X
  [-0.010,  0.000,  0.000,  0.00,  0.00,  0.42 ],  // 4 left   → bloom-X
  [ 0.008,  0.000,  0.008,  0.30,  0.00, -0.30 ],  // 5 front-right
  [-0.008,  0.000,  0.008,  0.30,  0.00,  0.30 ],  // 6 front-left
  [ 0.008,  0.000, -0.008, -0.30,  0.00, -0.30 ],  // 7 back-right
  [-0.008,  0.000, -0.008, -0.30,  0.00,  0.30 ],  // 8 back-left
];

// ENTRY: roses start below the view, slightly spread, then rise and tilt
const ENTRY = [
  [ 0.00, -1.20,  0.00,  0, 0, 0 ],
  [ 0.10, -1.00,  0.20,  0, 0, 0 ],
  [-0.10, -1.00, -0.20,  0, 0, 0 ],
  [ 0.25, -1.00,  0.00,  0, 0, 0 ],
  [-0.25, -1.00,  0.00,  0, 0, 0 ],
  [ 0.18, -1.00,  0.12,  0, 0, 0 ],
  [-0.18, -1.00,  0.12,  0, 0, 0 ],
  [ 0.18, -1.00, -0.12,  0, 0, 0 ],
  [-0.18, -1.00, -0.12,  0, 0, 0 ],
];

// Camera waypoints [posX, posY, posZ, fov, lookX, lookY, lookZ]
// Bloom cluster centre ≈ y=0.42; paper neck ≈ y=-0.11; total height ≈ 0.63
const CAM = [
  [ 0.00,  0.48,  0.50, 20, 0, 0.44, 0 ],  // macro intro – eye on first bloom
  [ 0.00,  0.45,  0.60, 24, 0, 0.44, 0 ],  // rose 0 visible
  [ 0.00,  0.40,  0.75, 28, 0, 0.36, 0 ],  // roses 1-2 enter
  [ 0.00,  0.32,  0.90, 32, 0, 0.28, 0 ],  // remaining roses converge
  [ 0.00,  0.24,  1.00, 34, 0, 0.20, 0 ],  // stems settle, bouquet complete
  [-0.06,  0.12,  1.00, 34, 0, 0.08, 0 ],  // paper rising
  [ 0.00,  0.00,  1.00, 32, 0,-0.04, 0 ],  // ribbon draws + bow
  [ 0.00,  0.22,  1.35, 38, 0, 0.18, 0 ],  // pull-back — full bouquet
  [ 0.00,  0.22,  1.42, 38, 0, 0.18, 0 ],  // hold
];

// ─── renderer ────────────────────────────────────────────────────────────────

function initRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio, MOBILE() ? 1.0 : 1.5));
  r.setSize(window.innerWidth, window.innerHeight, false);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.2;
  r.outputColorSpace = THREE.SRGBColorSpace;
  if (!MOBILE()) {
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  return r;
}

// ─── lighting ────────────────────────────────────────────────────────────────

function initLighting(scene) {
  scene.add(new THREE.HemisphereLight(0xfff5e0, 0x2d0505, 0.5));

  const key = new THREE.DirectionalLight(0xfff2d9, 3.5);
  key.position.set(-2, 3, 2);
  if (!MOBILE()) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.1;
    key.shadow.camera.far = 10;
    key.shadow.radius = 4;
  }
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xffe8d5, 1.8);
  rim.position.set(2, 2.5, -2);
  scene.add(rim);

  // Front fill — illuminates the bow and front of paper
  const fill = new THREE.PointLight(0xffddcc, 1.2, 3);
  fill.position.set(0, 0, 1.0);
  scene.add(fill);
}

// ─── material enhancement ────────────────────────────────────────────────────

function enhanceMaterials(root) {
  root.traverse(obj => {
    if (!obj.isMesh) return;
    obj.castShadow    = true;
    obj.receiveShadow = true;
    const mat = obj.material;
    if (!mat) return;
    if (mat.name === 'Petal_Rose') {
      obj.material = new THREE.MeshPhysicalMaterial({
        map: mat.map, color: new THREE.Color(1, 1, 1),
        roughness: 0.5, metalness: 0, side: THREE.DoubleSide,
        sheen: 0.4, sheenColor: new THREE.Color(0xcc0010), sheenRoughness: 0.5,
      });
      mat.dispose();
    } else if (mat.name === 'Petal_Rose_Deep') {
      obj.material = new THREE.MeshPhysicalMaterial({
        map: mat.map, color: new THREE.Color(0.527, 0.527, 0.527),
        roughness: 0.5, metalness: 0, side: THREE.DoubleSide,
        sheen: 0.3, sheenColor: new THREE.Color(0x880008), sheenRoughness: 0.5,
      });
      mat.dispose();
    }
  });
}

// ─── rose instances ───────────────────────────────────────────────────────────

function loadRose() {
  return new Promise((res, rej) => new GLTFLoader().load('/images/rose.glb', res, null, rej));
}

function createRoseInstances(gltf, scene) {
  enhanceMaterials(gltf.scene);
  const count = MOBILE() ? Math.min(7, BOUQUET.length) : BOUQUET.length;
  return Array.from({ length: count }, (_, i) => {
    const root = gltf.scene.clone(true);
    root.scale.setScalar(SCALE);
    root.position.set(ENTRY[i][0], ENTRY[i][1], ENTRY[i][2]);
    root.rotation.set(ENTRY[i][3], ENTRY[i][4], ENTRY[i][5]);
    scene.add(root);
    return root;
  });
}

// ─── wrapping paper ───────────────────────────────────────────────────────────
// Structure (bottom→top in world Y):
//   y=-0.22 bottom rim (narrowest, r=0.07) ← ribbon wraps here on OUTSIDE
//   y=-0.05 paper neck
//   y= 0.14 top rim (widest,  r=0.21) ← paper opens near blooms
// flatShading=true makes the 8-segment frustum look like folded paper panels.

function createWrappingPaper(scene) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf5f1ec, roughness: 0.88, metalness: 0,
    side: THREE.DoubleSide, flatShading: true,
  });

  // Main open frustum — top wide, bottom narrow
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.07, 0.36, 8, 1, true),
    mat,
  );
  body.position.y = -0.04;  // centre between y=0.14 and y=-0.22
  body.receiveShadow = true;
  group.add(body);

  // Top lip panels — flare outward from the top rim toward the blooms
  for (let i = 0; i < 8; i++) {
    const a   = (i / 8) * Math.PI * 2 + 0.2;  // slight offset for natural look
    const lip = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.16), mat);
    lip.position.set(Math.cos(a) * 0.19, 0.18, Math.sin(a) * 0.19);
    lip.rotation.set(-0.45, a + Math.PI, 0);
    group.add(lip);
  }

  // Start: compressed flat, positioned slightly below final
  group.scale.set(1, 0.001, 1);
  group.position.set(0, -0.30, 0);
  scene.add(group);
  return group;
}

// ─── ribbon ───────────────────────────────────────────────────────────────────
// Ribbon wraps OUTSIDE the paper at the bottom narrow neck (y ≈ -0.19 to -0.13).
// Bow sits on the FRONT face (+Z direction) and is never behind the paper.

function createRibbon(scene) {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xc00020, roughness: 0.28, metalness: 0.05,
    sheen: 0.6, sheenColor: new THREE.Color(0xff2040), sheenRoughness: 0.3,
    side: THREE.DoubleSide,
  });

  // Helix wrap — radius 0.11 sits outside paper bottom radius (0.07) with clearance
  const pts = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const a = t * Math.PI * 2 * 2.5;
    pts.push(new THREE.Vector3(
      Math.cos(a) * 0.11,
      -0.22 + t * 0.10,  // y: -0.22 → -0.12 (wraps the paper neck)
      Math.sin(a) * 0.11,
    ));
  }
  const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.006, 6, false);
  const tube    = new THREE.Mesh(tubeGeo, mat);
  tube.castShadow = true;
  tubeGeo.setDrawRange(0, 0);
  group.add(tube);

  // Central knot — small squashed sphere, front-centre
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), mat);
  knot.position.set(0, -0.17, 0.12);
  knot.scale.set(1, 0.6, 0.5);
  knot.scale.setScalar(0);
  group.add(knot);

  // Bow loops — FRONT face (+Z), TorusGeometry lying in XY plane (faces camera)
  const bowGeo = new THREE.TorusGeometry(0.05, 0.006, 6, 20);

  const bow1 = new THREE.Mesh(bowGeo, mat);
  bow1.position.set(-0.05, -0.15, 0.12);  // left loop, in front
  bow1.rotation.set(0, 0, Math.PI * 0.25);
  bow1.scale.setScalar(0);
  group.add(bow1);

  const bow2 = new THREE.Mesh(bowGeo, mat);
  bow2.position.set(0.05, -0.15, 0.12);   // right loop, in front
  bow2.rotation.set(0, 0, -Math.PI * 0.25);
  bow2.scale.setScalar(0);
  group.add(bow2);

  // Tails — hanging ribbon strips, front face
  const tailGeo = new THREE.PlaneGeometry(0.012, 0.11, 1, 4);

  const tail1 = new THREE.Mesh(tailGeo, mat);
  tail1.position.set(-0.04, -0.25, 0.12);
  tail1.rotation.set(0, 0, 0.12);
  tail1.scale.setScalar(0);
  group.add(tail1);

  const tail2 = new THREE.Mesh(tailGeo, mat);
  tail2.position.set(0.04, -0.25, 0.12);
  tail2.rotation.set(0, 0, -0.12);
  tail2.scale.setScalar(0);
  group.add(tail2);

  scene.add(group);
  return { group, tube, tubeGeo, knot, bow1, bow2, tail1, tail2 };
}

// ─── GSAP timeline ────────────────────────────────────────────────────────────

function buildTimeline({ gsap, roses, paper, ribbon, camera, lookAt, overlayEl }) {
  const tl    = gsap.timeline({ paused: true });
  const count = roses.length;

  const camAt = (beat, dur, pos) => {
    const c = CAM[beat];
    tl.to(camera.position, { x: c[0], y: c[1], z: c[2], duration: dur, ease: 'power2.inOut' }, pos);
    tl.to(camera,          { fov: c[3],           duration: dur, ease: 'power1.inOut'   }, pos);
    tl.to(lookAt,          { x: c[4], y: c[5], z: c[6], duration: dur, ease: 'power2.inOut' }, pos);
  };

  // ── Beat 0: camera establishes macro view ────────────────────────────────
  camAt(0, 0.5, 0);

  // ── Beat 1: Rose 0 rises from below, no tilt yet ─────────────────────────
  tl.to(roses[0].position, { x: BOUQUET[0][0], y: BOUQUET[0][1], z: BOUQUET[0][2], duration: 1.5, ease: 'back.out(1.4)' }, 0.5);
  tl.to(roses[0].rotation, { x: BOUQUET[0][3], y: BOUQUET[0][4], z: BOUQUET[0][5], duration: 1.5, ease: 'power2.out'   }, 0.5);
  camAt(1, 1.0, 0.5);

  // ── Beat 2: Roses 1–2 rise and tilt front/back ───────────────────────────
  for (let i = 1; i <= Math.min(2, count - 1); i++) {
    const t = 2.0 + (i - 1) * 0.2;
    tl.to(roses[i].position, { x: BOUQUET[i][0], y: BOUQUET[i][1], z: BOUQUET[i][2], duration: 1.4, ease: 'back.out(1.2)' }, t);
    tl.to(roses[i].rotation, { x: BOUQUET[i][3], y: BOUQUET[i][4], z: BOUQUET[i][5], duration: 1.4, ease: 'power2.out'   }, t);
  }
  camAt(2, 1.0, 2.0);

  // ── Beat 3: Remaining roses converge — dome completes ────────────────────
  for (let i = 3; i < count; i++) {
    const t = 3.5 + (i - 3) * 0.16;
    tl.to(roses[i].position, { x: BOUQUET[i][0], y: BOUQUET[i][1], z: BOUQUET[i][2], duration: 1.3, ease: 'back.out(1.1)' }, t);
    tl.to(roses[i].rotation, { x: BOUQUET[i][3], y: BOUQUET[i][4], z: BOUQUET[i][5], duration: 1.3, ease: 'power2.out'   }, t);
  }
  camAt(3, 1.0, 3.5);

  // ── Beat 4: Stems settle, camera drifts down to see paper zone ───────────
  camAt(4, 1.0, 5.5);

  // ── Beat 5: White paper unfolds around stems ──────────────────────────────
  camAt(5, 1.2, 6.5);
  tl.to(paper.scale,    { y: 1,     duration: 1.5, ease: 'power3.out' }, 6.5);
  tl.to(paper.position, { y: 0.0,   duration: 1.5, ease: 'power3.out' }, 6.5);

  // ── Beat 6: Ribbon draws around OUTSIDE of paper; bow appears on front ────
  camAt(6, 1.0, 8.0);
  const totalIdx  = ribbon.tubeGeo.index.count;
  const drawProxy = { n: 0 };
  tl.to(drawProxy, {
    n: totalIdx, duration: 1.2, ease: 'none',
    onUpdate() { ribbon.tubeGeo.setDrawRange(0, Math.round(drawProxy.n)); },
  }, 8.0);
  // Knot pops after ribbon wraps
  tl.to(ribbon.knot.scale,  { x: 1, y: 1, z: 1, duration: 0.3, ease: 'back.out(2)' }, 9.0);
  // Bow loops spring open
  tl.to([ribbon.bow1.scale, ribbon.bow2.scale],
    { x: 1, y: 1, z: 1, duration: 0.5, ease: 'back.out(1.6)' }, 9.2);
  // Tails fall
  tl.to([ribbon.tail1.scale, ribbon.tail2.scale],
    { x: 1, y: 1, z: 1, duration: 0.5, ease: 'power2.out'   }, 9.5);

  // ── Beat 7: Camera pull-back — full bouquet reveal ────────────────────────
  camAt(7, 1.5, 10.0);

  // ── Beat 8: Hold ─────────────────────────────────────────────────────────
  camAt(8, 1.0, 11.5);

  // ── Beat 9: Brand overlay ─────────────────────────────────────────────────
  if (overlayEl) {
    tl.to(overlayEl, { opacity: 1, duration: 0.8, ease: 'power1.in' }, 12.5);
  }

  return tl;
}

// ─── cleanup ─────────────────────────────────────────────────────────────────

function disposeScene(scene, renderer) {
  const done = new Set();
  const safe = r => { if (r && !done.has(r)) { done.add(r); r.dispose(); } };
  scene.traverse(obj => {
    if (!obj.isMesh) return;
    safe(obj.geometry);
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach(m => {
      if (!m || done.has(m)) return;
      done.add(m);
      ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'].forEach(k => safe(m[k]));
      m.dispose();
    });
  });
  renderer.dispose();
}

// ─── public API ───────────────────────────────────────────────────────────────

export async function buildRoseScene({ canvas, wrapper, overlayEl }) {
  const renderer = initRenderer(canvas);
  const scene    = new THREE.Scene();
  scene.background = new THREE.Color(0x050102);

  const camera = new THREE.PerspectiveCamera(CAM[0][3], window.innerWidth / window.innerHeight, 0.01, 50);
  camera.position.set(CAM[0][0], CAM[0][1], CAM[0][2]);
  const lookAt = { x: CAM[0][4], y: CAM[0][5], z: CAM[0][6] };

  initLighting(scene);

  const gltf   = await loadRose();
  const roses  = createRoseInstances(gltf, scene);
  const paper  = createWrappingPaper(scene);
  const ribbon = createRibbon(scene);

  const [{ gsap }, { ScrollTrigger }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
  ]);
  gsap.registerPlugin(ScrollTrigger);

  const onLenisScroll = () => ScrollTrigger.update();
  window.__lenis?.on?.('scroll', onLenisScroll);

  const tl = buildTimeline({ gsap, roses, paper, ribbon, camera, lookAt, overlayEl });

  const st = ScrollTrigger.create({
    trigger:   wrapper,
    start:     'top top',
    end:       'bottom bottom',
    scrub:     1.5,
    animation: tl,
  });

  // Render via GSAP ticker — fires AFTER tween updates each frame
  const onTick = () => {
    camera.lookAt(lookAt.x, lookAt.y, lookAt.z);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  gsap.ticker.add(onTick);

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  };
  window.addEventListener('resize', onResize);

  return () => {
    gsap.ticker.remove(onTick);
    window.removeEventListener('resize', onResize);
    st.kill();
    window.__lenis?.off?.('scroll', onLenisScroll);
    disposeScene(scene, renderer);
  };
}
