import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  createDogSpriteTexture,
  createPixelPlatformTexture,
  createPixelCoinTexture,
  createPixelWorldTexture,
  createRockTextures,
  createGrassTopTexture,
  createCoinFaceTexture,
  createBalloonTexture,
  createBlossomTexture,
  createSoftCloudTexture,
  createWaterfallTexture,
  createPetalSpriteTexture,
  createSunGlowTexture,
} from './textures.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Gentle final cinematic grading shader pass (V20)
const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uStrength: { value: 0.0 },
    uTime: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uStrength;
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      vec2 centered = uv - 0.5;
      float dist = length(centered);

      // Subtle chromatic fringe at screen edges
      float ca = uStrength * 0.0022 * dist;
      float r = texture2D(tDiffuse, uv + centered * ca).r;
      float g = texture2D(tDiffuse, uv).g;
      float b = texture2D(tDiffuse, uv - centered * ca).b;
      vec3 col = vec3(r, g, b);

      // Soft warm golden highlight kiss
      col = mix(col, col * vec3(1.05, 1.01, 0.95), uStrength * 0.55);

      // Gentle vignette
      float vig = 1.0 - smoothstep(0.42, 0.92, dist) * 0.32 * uStrength;
      col *= vig;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

/**
 * Builds the cute 3D voxel dog matching the pixel sprite in the video!
 */
function buildVoxelDog() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mkMat = (color, emissive = 0x000000, ei = 0) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.62,
      metalness: 0.05,
      emissive,
      emissiveIntensity: ei,
    });

  const mDark = mkMat(0x282530);
  const mGrey = mkMat(0x7e8390);
  const mWhite = mkMat(0xf1f3f8);
  const mYellow = mkMat(0xf7c52a);
  const mYellowDark = mkMat(0xd99b18);
  const mRed = mkMat(0xe03d34);
  const mEye = mkMat(0x7ee0ff, 0x56c8ff, 0.9);

  const addBox = (parent, w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Torso (layered outline + grey + white belly)
  addBox(body, 0.96, 0.42, 0.52, -0.05, 0.48, 0, mWhite);
  addBox(body, 1.02, 0.24, 0.56, -0.05, 0.64, 0, mGrey);
  addBox(body, 0.14, 0.46, 0.58, -0.52, 0.54, 0, mDark); // dark rear outline
  // Side dark trims like pixel-art voxel outline
  addBox(body, 0.98, 0.06, 0.58, -0.05, 0.77, 0, mDark);
  addBox(body, 0.98, 0.06, 0.58, -0.05, 0.28, 0, mDark);

  // Yellow saddle / cape
  addBox(body, 0.58, 0.16, 0.6, -0.1, 0.8, 0, mYellow);
  addBox(body, 0.18, 0.18, 0.62, -0.1, 0.8, 0, mYellowDark);

  // Red collar + tiny golden bell
  addBox(body, 0.16, 0.34, 0.6, 0.39, 0.66, 0, mRed);
  addBox(body, 0.1, 0.1, 0.1, 0.49, 0.52, 0, mYellow);

  // Head
  const head = new THREE.Group();
  head.position.set(0.46, 0.96, 0);
  body.add(head);
  addBox(head, 0.54, 0.54, 0.54, 0, 0.05, 0, mDark);
  addBox(head, 0.46, 0.46, 0.56, 0.02, 0.05, 0, mGrey);
  addBox(head, 0.36, 0.34, 0.57, 0.09, -0.01, 0, mWhite);
  // Snout
  addBox(head, 0.18, 0.2, 0.36, 0.31, -0.05, 0, mWhite);
  addBox(head, 0.08, 0.08, 0.14, 0.38, -0.01, 0, mDark);
  // Glowing blue pixel eyes
  addBox(head, 0.11, 0.12, 0.59, 0.16, 0.05, 0, mEye);
  // Pointy ears
  addBox(head, 0.18, 0.22, 0.14, -0.06, 0.38, 0.17, mDark);
  addBox(head, 0.11, 0.14, 0.16, -0.04, 0.36, 0.17, mGrey);
  addBox(head, 0.18, 0.22, 0.14, -0.06, 0.38, -0.17, mDark);
  addBox(head, 0.11, 0.14, 0.16, -0.04, 0.36, -0.17, mGrey);

  // Tail with white tip
  const tail = new THREE.Group();
  tail.position.set(-0.56, 0.62, 0);
  tail.rotation.z = 0.5;
  body.add(tail);
  addBox(tail, 0.22, 0.1, 0.1, -0.1, 0, 0, mDark);
  addBox(tail, 0.1, 0.1, 0.11, -0.22, 0.03, 0, mWhite);

  // 4 animated legs
  const legGeo = new THREE.BoxGeometry(0.18, 0.34, 0.16);
  const mkLeg = (x, z) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.34, z);
    const leg = new THREE.Mesh(legGeo, mDark);
    leg.position.set(0, -0.16, 0);
    leg.castShadow = true;
    pivot.add(leg);
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.17), mGrey);
    paw.position.set(0.02, -0.29, 0);
    paw.castShadow = true;
    pivot.add(paw);
    body.add(pivot);
    return pivot;
  };
  const legs = [
    mkLeg(0.28, 0.16),
    mkLeg(0.28, -0.16),
    mkLeg(-0.34, 0.16),
    mkLeg(-0.34, -0.16),
  ];

  // Center dog slightly so feet sit cleanly on y = 0
  body.position.y = 0.02;
  return { root, body, head, tail, legs };
}

/**
 * Generates an organic stratified rock pillar geometry with mossy cap overhang (V10+).
 */
function createOrganicRockGeometry(w, d, h, seed, taperBottom = false) {
  const geo = new THREE.CylinderGeometry(1, taperBottom ? 0.18 : 0.88, h, 24, 18, false);
  const pos = geo.attributes.position;
  const rng = mulberry32(seed);
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const t = (y + h * 0.5) / h; // 0 bottom -> 1 top
    const angle = Math.atan2(z, x);

    // Organic squarish contour so collision width matches visually
    const sq = 1.0 + 0.16 * Math.cos(angle * 4.0 + p1 * 0.15);
    // Horizontal sedimentary strata ledges
    const strata =
      0.08 * Math.sin(t * 26.0 + p1) +
      0.05 * Math.sin(t * 52.0 + p2) +
      0.06 * Math.sin(angle * 5.0 + t * 14.0);
    // Under-lip overhang just below the grass cap
    const lip = t > 0.88 ? 1.0 + (t - 0.88) * 1.15 : t > 0.72 ? 0.94 + Math.sin(t * 20) * 0.05 : 1.0;

    let radialScale = sq * (1.0 + strata) * lip;
    if (taperBottom) {
      radialScale *= 0.35 + Math.pow(t, 0.58) * 0.92;
    }

    x *= radialScale * (w * 0.52);
    z *= radialScale * (d * 0.52);
    if (t > 0.985) {
      // Gentle flat walkable top with tiny organic undulation
      y = h * 0.5 + 0.04 * Math.sin(x * 1.1 + z * 0.9);
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a mossy overhanging grass cap sitting flush on top of a rock pillar.
 */
function createMossCapGeometry(w, d, seed) {
  const geo = new THREE.CylinderGeometry(1, 0.92, 0.42, 24, 3, false);
  const pos = geo.attributes.position;
  const rng = mulberry32(seed);
  const p1 = rng() * Math.PI * 2;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const sq = 1.0 + 0.16 * Math.cos(angle * 4.0 + p1 * 0.15);
    const edgeWobble = 1.0 + 0.05 * Math.sin(angle * 7.0 + p1);
    x *= sq * edgeWobble * (w * 0.54);
    z *= sq * edgeWobble * (d * 0.54);
    if (y > 0.1) {
      y = 0.21;
    } else {
      y -= 0.12 * Math.abs(Math.sin(angle * 6.0 + p1));
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a gorgeous branching sakura cherry blossom tree using instanced blossom cards!
 */
function createSakuraTree(blossomTex, seed = 1) {
  const group = new THREE.Group();
  const rng = mulberry32(seed);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x452d22, roughness: 0.92 });

  // Slightly curved main trunk
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((rng() - 0.5) * 0.25, 0.9, (rng() - 0.5) * 0.2),
    new THREE.Vector3((rng() - 0.5) * 0.4, 1.9, (rng() - 0.5) * 0.25),
    new THREE.Vector3((rng() - 0.5) * 0.3, 2.6, (rng() - 0.5) * 0.2),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.15, 7, false), trunkMat);
  trunk.castShadow = true;
  group.add(trunk);

  // 4 outward branches
  const branchTips = [];
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + rng() * 0.6;
    const len = 0.95 + rng() * 0.65;
    const start = curve.getPoint(0.62 + rng() * 0.28);
    const tip = new THREE.Vector3(
      start.x + Math.cos(a) * len,
      start.y + 0.55 + rng() * 0.5,
      start.z + Math.sin(a) * len
    );
    const bc = new THREE.CatmullRomCurve3([
      start,
      start.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.2, 0)),
      tip,
    ]);
    const bm = new THREE.Mesh(new THREE.TubeGeometry(bc, 5, 0.06, 5, false), trunkMat);
    bm.castShadow = true;
    group.add(bm);
    branchTips.push(tip);
  }
  branchTips.push(curve.getPoint(1).add(new THREE.Vector3(0, 0.5, 0)));

  // Instanced sakura blossom cards around branch tips (lush fluffy canopy!)
  const count = 128;
  const cardGeo = new THREE.PlaneGeometry(1.12, 1.12);
  const cardMat = new THREE.MeshStandardMaterial({
    map: blossomTex,
    alphaTest: 0.24,
    side: THREE.DoubleSide,
    roughness: 0.85,
    color: 0xffe0ea,
    emissive: 0xffb8d0,
    emissiveIntensity: 0.18,
  });
  const inst = new THREE.InstancedMesh(cardGeo, cardMat, count);
  inst.castShadow = true;
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const tip = branchTips[i % branchTips.length];
    const r = Math.pow(rng(), 0.55) * 1.18;
    const th = rng() * Math.PI * 2;
    const ph = rng() * Math.PI;
    dummy.position.set(
      tip.x + Math.sin(ph) * Math.cos(th) * r * 1.32,
      tip.y + Math.cos(ph) * r * 0.58 + 0.16,
      tip.z + Math.sin(ph) * Math.sin(th) * r * 1.25
    );
    dummy.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
    const sc = 0.78 + rng() * 0.72;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    const shade = rng();
    cTmp.setHex(shade < 0.35 ? 0xfff3f7 : shade < 0.72 ? 0xffc8db : 0xf7a0bf);
    inst.setColorAt(i, cTmp);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  group.add(inst);

  return group;
}

/**
 * Builds a fairy-tale castle silhouette with glowing golden windows for the V19 hero floating island!
 */
function buildCastle() {
  const castle = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6d5c3, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb85e46, roughness: 0.72 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffe49e });

  const addTower = (x, z, r, h, roofH) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 10), stoneMat);
    t.position.set(x, h * 0.5, z);
    castle.add(t);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.32, roofH, 10), roofMat);
    roof.position.set(x, h + roofH * 0.5, z);
    castle.add(roof);
    // Warm glowing arched windows
    for (let i = 0; i < 2; i++) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(r * 0.36, r * 0.65, r * 0.25), winMat);
      w.position.set(x + (i === 0 ? -r * 0.28 : r * 0.28), h * 0.66, z + r * 0.92);
      castle.add(w);
    }
  };

  // Main keep
  const keep = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5.2, 4.4), stoneMat);
  keep.position.set(0, 2.6, 0);
  castle.add(keep);

  // Towering central spire & flanking turrets
  addTower(0, 0, 1.45, 9.2, 5.6);
  addTower(-3.4, 1.2, 1.0, 6.2, 3.8);
  addTower(3.4, 1.0, 1.05, 6.8, 4.2);
  addTower(-2.1, -1.6, 0.85, 7.6, 4.0);
  addTower(2.0, -1.4, 0.9, 8.0, 4.2);
  addTower(-4.8, -0.5, 0.72, 4.6, 2.8);
  addTower(4.8, -0.3, 0.75, 4.9, 3.1);

  return castle;
}

/**
 * Builds a colorful chevron hot air balloon (V19+).
 */
function buildHotAirBalloon(tex) {
  const g = new THREE.Group();
  // Balloon envelope profile via LatheGeometry
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const angle = t * Math.PI;
    const r = Math.sin(angle) * (0.48 + 0.56 * Math.sin(t * Math.PI * 0.78));
    const y = (t - 0.1) * 3.8;
    pts.push(new THREE.Vector2(Math.max(0.08, r * 1.48), y));
  }
  const env = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 20),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.02 })
  );
  env.position.y = 1.6;
  g.add(env);

  // Wicker basket
  const basket = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.62, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x6e4729, roughness: 0.9 })
  );
  basket.position.y = 0.2;
  g.add(basket);

  // Ropes
  const ropeMat = new THREE.MeshBasicMaterial({ color: 0x3b2a1e });
  for (const sx of [-0.28, 0.28]) {
    for (const sz of [-0.28, 0.28]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 4), ropeMat);
      rope.position.set(sx, 1.02, sz);
      g.add(rope);
    }
  }
  return g;
}

/**
 * Builds the 20-tier visual world and synchronizes smoothly with PlatformerGame.
 */
export class EvolutionScene {
  constructor(container, game) {
    this.container = container;
    this.game = game;
    this.activeVersion = game.version;
    this.time = 0;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // Scene
    this.scene = new THREE.Scene();

    // Cameras (Orthographic for V1-V5, Perspective for V6-V20)
    const aspect = window.innerWidth / window.innerHeight;
    this.orthoHalfH = 7.4;
    this.cam2D = new THREE.OrthographicCamera(
      -this.orthoHalfH * aspect,
      this.orthoHalfH * aspect,
      this.orthoHalfH,
      -this.orthoHalfH,
      0.1,
      200
    );
    this.cam2D.position.set(0, 3.0, 20);

    this.cam3D = new THREE.PerspectiveCamera(46, aspect, 0.2, 420);
    const sp = this.game.player;
    this.cam3D.position.set(sp.x - 1.2, sp.y + 3.4, 13.5);
    this.camPosSmooth = new THREE.Vector3(sp.x - 1.2, sp.y + 3.4, 13.5);
    this.camLookSmooth = new THREE.Vector3(sp.x + 3.2, sp.y + 2.0, -6.0);

    // Shared textures
    this.tex = {
      dog0: createDogSpriteTexture(0),
      dog1: createDogSpriteTexture(1),
      pixelPlat: createPixelPlatformTexture(),
      pixelCoin: createPixelCoinTexture(),
      pixelWorld: createPixelWorldTexture(),
      rock: createRockTextures(),
      grassTop: createGrassTopTexture(),
      coinFace: createCoinFaceTexture(),
      blossom: createBlossomTexture(),
      cloudSoft: createSoftCloudTexture(),
      waterfall: createWaterfallTexture(),
      petal: createPetalSpriteTexture(),
      sunGlow: createSunGlowTexture(),
      balloonYellow: createBalloonTexture('#f7bf1b', '#fffaf0'),
      balloonRed: createBalloonTexture('#df5533', '#fffaf0'),
      balloonBlue: createBalloonTexture('#7c91bd', '#fffaf0'),
    };

    // Shared lights
    this.hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x4c7c48, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffffff, 1.85);
    this.sunLight.position.set(14, 24, 16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xffb58a, 0.55);
    this.rimLight.position.set(-18, 10, -24);
    this.scene.add(this.rimLight);

    // Layer groups
    this.grp2D = new THREE.Group();
    this.grp3D = new THREE.Group();
    this.scene.add(this.grp2D);
    this.scene.add(this.grp3D);

    // Build all persistent layers
    this._buildSkyDome();
    this._build2DWorld();
    this._build3DHeroes();
    this._build3DLowPolyBackdrop();
    this._buildAlpineMountains();
    this._buildWaterShader();
    this._buildSunsetClouds();
    this._buildMistLayers();
    this._buildSakuraPetals();
    this._buildFloatingIslandsAndLife();
    this._buildFinaleVista();

    // Finale state & default sun directions for clean enter/exit
    this.defaultSkySunDir = new THREE.Vector3(0.45, 0.22, -0.86).normalize();
    this.defaultWaterSunDir = new THREE.Vector3(0.45, 0.25, -0.86).normalize();
    this.finaleSunDir = new THREE.Vector3(1.0, 0.085, 0.09).normalize();
    this.finaleActive = false;
    this.finaleT = 0;
    this.orbitTime = 0;
    this.orbitStart = null;
    this.finalePhase = 'idle'; // 'idle' | 'approach' | 'orbit' | 'hold'
    this._finaleLookTmp = new THREE.Vector3();
    this._finaleFogColor = new THREE.Color(0xf6d2a8);
    this._defaultSunsetFogColor = new THREE.Color(0xecc2a8);
    this._sunDirTmp = new THREE.Vector3();

    // Dynamic platform & coin maps
    this.platNodes = new Map();
    this.coinNodes = new Map();
    this.syncWorldEntities();

    // Post-processing (V17+ bloom, V20 subtle grade)
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.cam3D);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.34,
      0.68,
      0.86
    );
    this.gradePass = new ShaderPass(CinematicGradeShader);
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.gradePass);
    this.composer.addPass(this.outputPass);

    // Hook game events
    game.onPlatformAdded = (p) => this._buildPlatformNode(p);
    game.onReset = () => this.rebuildDynamicEntities();

    this.applyVersion(this.activeVersion);
  }

  /* ================= SKY DOME (V14+ sunset, V9-V13 crisp day) ================= */
  _buildSkyDome() {
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x529ce8) },
      uMidColor: { value: new THREE.Color(0x9ecdf8) },
      uHorizonColor: { value: new THREE.Color(0xdcf0ff) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.22, -0.86).normalize() },
      uSunColor: { value: new THREE.Color(0xfff6d1) },
      uSunGlow: { value: 0.45 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunGlow;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.46, 0.68, h));
          col = mix(col, uTopColor, smoothstep(0.65, 0.96, h));

          float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunAmt, 14.0) * 0.52 * uSunGlow;
          col += uSunColor * pow(sunAmt, 160.0) * 1.45 * uSunGlow;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(280, 32, 20), mat);
    this.grp3D.add(this.skyDome);
  }

  /* ================= 2D WORLD (V1–V5) ================= */
  _build2DWorld() {
    // 2D Hero: square (V1-V2) & pixel-art dog sprite (V3-V5)
    this.hero2D = new THREE.Group();
    this.hero2DSquare = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 1.32),
      new THREE.MeshBasicMaterial({ color: 0x4b4b52 })
    );
    this.hero2DSquare.position.y = 0.66;
    this.hero2D.add(this.hero2DSquare);

    this.hero2DSprite = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 1.9),
      new THREE.MeshBasicMaterial({ map: this.tex.dog0, transparent: true, alphaTest: 0.1 })
    );
    this.hero2DSprite.position.y = 0.9;
    this.hero2D.add(this.hero2DSprite);
    this.hero2D.position.z = 2.0;
    this.grp2D.add(this.hero2D);

    // V4 white pixel stepped clouds
    this.pixelClouds2D = new THREE.Group();
    const mkPixelCloud = (x, y, s) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const b1 = new THREE.Mesh(new THREE.PlaneGeometry(3.2 * s, 0.55 * s), mat);
      const b2 = new THREE.Mesh(new THREE.PlaneGeometry(2.1 * s, 0.55 * s), mat);
      b2.position.y = 0.5 * s;
      const b3 = new THREE.Mesh(new THREE.PlaneGeometry(1.0 * s, 0.45 * s), mat);
      b3.position.y = 0.92 * s;
      g.add(b1, b2, b3);
      g.position.set(x, y, -3);
      return g;
    };
    this.pixelClouds2D.add(
      mkPixelCloud(-7, 6.2, 1.0),
      mkPixelCloud(2, 7.6, 1.15),
      mkPixelCloud(11, 5.8, 0.9),
      mkPixelCloud(20, 7.2, 1.05),
      mkPixelCloud(-14, 5.4, 0.85)
    );
    this.grp2D.add(this.pixelClouds2D);

    // V5 full pixel-art world backdrop plane that follows camera
    this.pixelWorldBg = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 19),
      new THREE.MeshBasicMaterial({ map: this.tex.pixelWorld })
    );
    this.pixelWorldBg.position.set(0, 2.5, -12);
    this.grp2D.add(this.pixelWorldBg);
  }

  /* ================= 3D HERO (V6–V20) ================= */
  _build3DHeroes() {
    this.voxelDog = buildVoxelDog();
    this.grp3D.add(this.voxelDog.root);
  }

  /* ================= V6–V8 LOW-POLY 3D BACKDROP ================= */
  _build3DLowPolyBackdrop() {
    this.lowPolyGroup = new THREE.Group();
    this.grp3D.add(this.lowPolyGroup);

    // Flat green valley floor
    this.valleyFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 220),
      new THREE.MeshStandardMaterial({ color: 0x3ea64b, roughness: 0.95 })
    );
    this.valleyFloor.rotation.x = -Math.PI / 2;
    this.valleyFloor.position.set(40, -6.5, -40);
    this.valleyFloor.receiveShadow = true;
    this.lowPolyGroup.add(this.valleyFloor);

    // Low-poly snow-capped cone mountains
    const mtMat = new THREE.MeshStandardMaterial({ color: 0x6c90c9, roughness: 0.9, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.85, flatShading: true });
    const rng = mulberry32(106);
    for (let i = 0; i < 14; i++) {
      const mx = -25 + i * 16 + (rng() - 0.5) * 6;
      const mz = -48 - rng() * 24;
      const mh = 18 + rng() * 20;
      const mr = 11 + rng() * 9;
      const mt = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), mtMat);
      cone.position.y = mh * 0.5 - 6.5;
      mt.add(cone);
      // Offset snow cap slightly outward & higher to eliminate ANY z-fighting!
      const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.365, mh * 0.355, 7), snowMat);
      cap.position.y = mh * 0.835 - 6.5;
      mt.add(cap);
      mt.position.set(mx, 0, mz);
      this.lowPolyGroup.add(mt);
    }

    // Low-poly cone pine trees grounded firmly on the valley floor
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6e4226, roughness: 0.95 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x26793b, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 75; i++) {
      const tx = -20 + rng() * 190;
      const tz = -9 - rng() * 24;
      const sc = 0.8 + rng() * 1.0;
      const t = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.5, 5), trunkMat);
      tr.position.y = 0.65;
      t.add(tr);
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.7, 6), pineMat);
      c1.position.y = 2.0;
      c1.castShadow = true;
      t.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.92, 2.3, 6), pineMat);
      c2.position.y = 3.4;
      c2.castShadow = true;
      t.add(c2);
      t.position.set(tx, -6.55, tz);
      t.scale.setScalar(sc);
      this.lowPolyGroup.add(t);
    }

    // 3D stepped blocky clouds (V6–V8)
    this.clouds3DBlocky = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.9 });
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Group();
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.2, 2.2), cloudMat);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.2, 2.2), cloudMat);
      b2.position.y = 1.1;
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.9, 2.2), cloudMat);
      b3.position.y = 2.0;
      c.add(b1, b2, b3);
      c.position.set(-15 + i * 17, 13 + rng() * 5, -22 - rng() * 20);
      this.clouds3DBlocky.add(c);
    }
    this.lowPolyGroup.add(this.clouds3DBlocky);

    // Simple yellow sun sphere (V6–V8)
    this.sunSphereLow = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffd53b })
    );
    this.sunSphereLow.position.set(50, 14, -55);
    this.lowPolyGroup.add(this.sunSphereLow);
  }

  /* ================= V9+ ALPINE MOUNTAINS & V12+ FOREST ================= */
  _buildAlpineMountains() {
    this.alpineGroup = new THREE.Group();
    this.grp3D.add(this.alpineGroup);

    // Displaced ridge terrain mesh with vertex colors (snow -> granite -> lush green -> sandy beach)
    const segX = 110;
    const segZ = 34;
    const w = 320;
    const d = 110;
    const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cTmp = new THREE.Color();

    const ridgeHeight = (x, z) => {
      // Back edge rises into jagged snow peaks
      const nz = (z + d * 0.5) / d; // 0 far back -> 1 near lake
      const frontDist = Math.max(0, 1.0 - nz);
      const peaks =
        Math.pow(Math.abs(Math.sin(x * 0.045 + 0.6)), 1.3) * 32 +
        Math.pow(Math.abs(Math.cos(x * 0.095 - 0.8)), 1.6) * 20 +
        Math.sin(x * 0.21 + z * 0.14) * 5.2 +
        Math.cos(x * 0.12 - z * 0.08) * 6.5;
      const foothill = Math.sin(x * 0.06) * 3.5 + 8.0;
      const slope = Math.pow(frontDist, 1.55);
      let y = -5.6 + slope * (peaks + 18) + (frontDist > 0.14 ? foothill * Math.min(1, (frontDist - 0.14) * 3) : 0);
      if (frontDist < 0.1) y = -6.2 + frontDist * 14.0;
      return y;
    };

    const treePositions = [];
    const rng = mulberry32(9012);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + 60;
      const z = pos.getZ(i) - 90;
      const y = ridgeHeight(x, z + 90);
      pos.setXYZ(i, x, y, z);

      // Color gradient by elevation & slope
      if (y > 24) {
        cTmp.setHex(0xf2f4f8); // bright snow cap
      } else if (y > 16.5) {
        cTmp.setHex(0x938c82).lerp(new THREE.Color(0xf2f4f8), (y - 16.5) / 7.5);
      } else if (y > 11.5) {
        cTmp.setHex(0x5d7d40).lerp(new THREE.Color(0x938c82), (y - 11.5) / 5.0);
      } else if (y > -3.4) {
        cTmp.setHex(0x4c7934).lerp(new THREE.Color(0x649141), rng() * 0.5);
        // Sample forested hillside positions for V12+ instanced pines
        if (y > -1.8 && y < 13.5 && rng() < 0.52) {
          treePositions.push(new THREE.Vector3(x, y - 0.3, z));
        }
      } else {
        cTmp.setHex(0xcab68b); // sandy shoreline strip
      }
      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    this.alpineMesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    this.alpineMesh.receiveShadow = true;
    this.alpineGroup.add(this.alpineMesh);

    // Flat blue lake fallback (V9-V10)
    this.flatLake = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 180),
      new THREE.MeshStandardMaterial({ color: 0x3b8ed6, roughness: 0.45 })
    );
    this.flatLake.rotation.x = -Math.PI / 2;
    this.flatLake.position.set(55, -4.6, -24);
    this.alpineGroup.add(this.flatLake);

    // Background sculpted rock mesas standing firmly IN the open turquoise lake with water foam rings!
    this.bgRocks = new THREE.Group();
    const bgRockMat = new THREE.MeshStandardMaterial({
      map: this.tex.rock.map,
      bumpMap: this.tex.rock.bumpMap,
      bumpScale: 0.28,
      roughness: 0.88,
    });
    const bgGrassMat = new THREE.MeshStandardMaterial({
      map: this.tex.grassTop,
      color: 0x82b24a,
      roughness: 0.9,
    });
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xeef9ff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const bgPillars = [
      { x: 10, z: -22, w: 11, d: 8.5, h: 11.2 },
      { x: 35, z: -26, w: 12.5, d: 9, h: 12.2 },
      { x: 60, z: -23, w: 11.5, d: 8.5, h: 11.0 },
      { x: 86, z: -25, w: 13, d: 9.5, h: 12.5 },
      { x: 112, z: -22, w: 12, d: 9, h: 11.5 },
      { x: -12, z: -24, w: 11, d: 8.5, h: 10.8 },
    ];
    this.bgSakuraGroup = new THREE.Group();
    bgPillars.forEach((bp, idx) => {
      // Base anchored deep beneath the water surface (y = -4.55) so zero hovering or hillside slice!
      const baseY = -7.8;
      const rock = new THREE.Mesh(createOrganicRockGeometry(bp.w, bp.d, bp.h, 500 + idx * 17), bgRockMat);
      rock.position.set(bp.x, baseY + bp.h * 0.5, bp.z);
      rock.receiveShadow = true;
      rock.castShadow = true;
      this.bgRocks.add(rock);

      const cap = new THREE.Mesh(createMossCapGeometry(bp.w * 1.04, bp.d * 1.04, 500 + idx * 17), bgGrassMat);
      cap.position.set(bp.x, baseY + bp.h - 0.08, bp.z);
      cap.receiveShadow = true;
      this.bgRocks.add(cap);

      // Soft shoreline foam halo right at water level
      const foam = new THREE.Mesh(new THREE.RingGeometry(bp.w * 0.44, bp.w * 0.62, 24), foamMat);
      foam.rotation.x = -Math.PI / 2;
      foam.position.set(bp.x, -4.42, bp.z);
      foam.scale.set(1.0, bp.d / bp.w, 1.0);
      this.bgRocks.add(foam);

      // Sakura trees atop background pillars (V12+)
      const sk = createSakuraTree(this.tex.blossom, 800 + idx * 29);
      sk.position.set(bp.x + (idx % 2 === 0 ? -1.4 : 1.4), baseY + bp.h + 0.04, bp.z);
      sk.scale.setScalar(1.22 + (idx % 3) * 0.2);
      this.bgSakuraGroup.add(sk);
    });
    this.alpineGroup.add(this.bgRocks);
    this.alpineGroup.add(this.bgSakuraGroup);

    // Instanced multi-tier conifer pine forest covering the alpine slopes (V12+)
    this.forestGroup = new THREE.Group();
    const count = Math.min(720, treePositions.length);
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x456e35, roughness: 0.92, flatShading: true });
    const pineLowerGeo = new THREE.ConeGeometry(1.35, 3.6, 6);
    pineLowerGeo.translate(0, 1.4, 0);
    const pineUpperGeo = new THREE.ConeGeometry(0.95, 3.2, 6);
    pineUpperGeo.translate(0, 3.1, 0);
    const instLow = new THREE.InstancedMesh(pineLowerGeo, pineMat, count);
    const instTop = new THREE.InstancedMesh(pineUpperGeo, pineMat, count);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const pt = treePositions[i];
      const sc = 0.72 + rng() * 0.95;
      dummy.position.set(pt.x, pt.y - 1.15, pt.z);
      dummy.rotation.y = rng() * Math.PI * 2;
      dummy.scale.set(sc * 0.92, sc * (0.88 + rng() * 0.35), sc * 0.92);
      dummy.updateMatrix();
      instLow.setMatrixAt(i, dummy.matrix);
      instTop.setMatrixAt(i, dummy.matrix);
      col.setHex(rng() < 0.5 ? 0x3b632d : 0x4f7a3b);
      instLow.setColorAt(i, col);
      instTop.setColorAt(i, col.clone().offsetHSL(0, 0, 0.04));
    }
    instLow.instanceMatrix.needsUpdate = true;
    instTop.instanceMatrix.needsUpdate = true;
    if (instLow.instanceColor) instLow.instanceColor.needsUpdate = true;
    if (instTop.instanceColor) instTop.instanceColor.needsUpdate = true;
    this.forestGroup.add(instLow, instTop);
    this.alpineGroup.add(this.forestGroup);
  }

  /* ================= V11+ ANIMATED SHADER WATER ================= */
  _buildWaterShader() {
    this.waterUniforms = {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color(0x41b5c9) },
      uDeepColor: { value: new THREE.Color(0x1f6294) },
      uSkyColor: { value: new THREE.Color(0xa6d8f7) },
      uSunColor: { value: new THREE.Color(0xfff4cf) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.25, -0.86).normalize() },
      uFoamStrength: { value: 1.0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.waterUniforms,
      transparent: true,
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying float vWave;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float w =
            sin(wp.x * 0.38 + uTime * 1.7) * 0.10 +
            cos(wp.z * 0.45 - uTime * 1.4) * 0.08 +
            sin((wp.x + wp.z) * 0.28 + uTime * 1.1) * 0.06;
          wp.y += w;
          vWorldPos = wp.xyz;
          vWave = w;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uShallowColor;
        uniform vec3 uDeepColor;
        uniform vec3 uSkyColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uFoamStrength;
        varying vec3 vWorldPos;
        varying float vWave;
        void main() {
          // Smooth multi-frequency normals so sunset sun path shimmers cleanly with zero grid tiling
          float nx =
            cos(vWorldPos.x * 0.42 + uTime * 1.1) * 0.08 +
            sin(vWorldPos.z * 0.65 - uTime * 0.9 + vWorldPos.x * 0.21) * 0.055;
          float nz =
            sin(vWorldPos.z * 0.48 - uTime * 1.0) * 0.08 +
            cos(vWorldPos.x * 0.58 + uTime * 0.8 - vWorldPos.z * 0.19) * 0.055;
          vec3 N = normalize(vec3(nx, 1.0, nz));
          vec3 V = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

          // Blend shallow turquoise near front/shore with deeper water
          float depthT = clamp((-vWorldPos.z - 4.0) / 38.0, 0.0, 1.0);
          vec3 base = mix(uShallowColor, uDeepColor, depthT);

          // Sky reflection
          vec3 col = mix(base, uSkyColor, fresnel * 0.62);

          // Shimmering sun reflection path
          vec3 H = normalize(normalize(uSunDir) + V);
          float spec = pow(max(dot(N, H), 0.0), 110.0);
          float sheen = pow(max(dot(N, H), 0.0), 16.0);
          col += uSunColor * (spec * 1.55 + sheen * 0.34);

          // Soft rolling foam streaks
          float foamNoise = sin(vWorldPos.x * 0.9 + uTime * 1.1) * cos(vWorldPos.z * 1.05 - uTime * 0.9);
          float crest = smoothstep(0.16, 0.26, vWave + foamNoise * 0.04);
          col = mix(col, vec3(0.96, 0.97, 0.99), crest * 0.24 * uFoamStrength);

          gl_FragColor = vec4(col, 0.93);
        }
      `,
    });
    this.waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(460, 200, 96, 64), mat);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(110, -4.55, -24);
    this.grp3D.add(this.waterMesh);
  }

  /* ================= V15+ SOFT SUNSET CLOUDS ================= */
  _buildSunsetClouds() {
    this.sunsetClouds = new THREE.Group();
    const rng = mulberry32(1515);
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.tex.cloudSoft,
        transparent: true,
        opacity: 0.72 + rng() * 0.22,
        color: rng() < 0.5 ? 0xffe4d6 : 0xf4cddb,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const s = 26 + rng() * 26;
      sp.scale.set(s * 1.9, s * 0.85, 1);
      sp.position.set(-40 + i * 16 + rng() * 8, 22 + rng() * 22, -98 - rng() * 28);
      sp.userData.baseX = sp.position.x;
      sp.userData.speed = 0.22 + rng() * 0.28;
      this.sunsetClouds.add(sp);
    }
    this.grp3D.add(this.sunsetClouds);
  }

  /* ================= V16+ MIST SHEETS ================= */
  _buildMistLayers() {
    this.mistGroup = new THREE.Group();
    const mat = new THREE.SpriteMaterial({
      map: this.tex.cloudSoft,
      transparent: true,
      opacity: 0.26,
      color: 0xffd7b0,
      depthWrite: false,
    });
    for (let i = 0; i < 16; i++) {
      const sp = new THREE.Sprite(mat);
      sp.scale.set(42, 12, 1);
      sp.position.set(-15 + i * 14, -2.0 + (i % 3) * 1.4, -36 - (i % 4) * 8);
      this.mistGroup.add(sp);
    }
    this.grp3D.add(this.mistGroup);
  }

  /* ================= V17+ DRIFTING SAKURA PETALS ================= */
  _buildSakuraPetals() {
    const count = 240;
    const positions = new Float32Array(count * 3);
    const rng = mulberry32(1717);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rng() - 0.5) * 44;
      positions[i * 3 + 1] = -2 + rng() * 18;
      positions[i * 3 + 2] = -14 + rng() * 22;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: this.tex.petal,
      color: 0xffe4ee,
      size: 0.42,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      alphaTest: 0.05,
    });
    this.petalPoints = new THREE.Points(geo, mat);
    this.grp3D.add(this.petalPoints);
  }

  /* ================= FLOATING ISLAND HELPER ================= */
  _makeFloatingIsland({ w, d, h, castle = false, wfCount = 1, wfHeight = 22, wfRotY = 0, wfFaceNegX = false, pineCount = 6, sakuraCount = 4, seedX = 0, y = 0 }) {
    const isl = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({
      map: this.tex.rock.map,
      bumpMap: this.tex.rock.bumpMap,
      bumpScale: 0.4,
      roughness: 0.88,
    });
    const grassMat = new THREE.MeshStandardMaterial({ map: this.tex.grassTop, roughness: 0.9 });
    const wfMat = new THREE.MeshBasicMaterial({
      map: this.tex.waterfall,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const body = new THREE.Mesh(createOrganicRockGeometry(w, d, h, Math.floor(seedX * 7 + y * 13), true), rockMat);
    body.position.y = -h * 0.5;
    isl.add(body);

    const cap = new THREE.Mesh(createMossCapGeometry(w * 1.03, d * 1.03, Math.floor(seedX * 11)), grassMat);
    cap.position.y = 0.05;
    isl.add(cap);

    // Sakura crown
    for (let i = 0; i < sakuraCount; i++) {
      const sk = createSakuraTree(this.tex.blossom, Math.floor(seedX * 13 + i * 23 + 5));
      const t = sakuraCount === 1 ? 0 : (i / (sakuraCount - 1) - 0.5);
      sk.position.set(t * (w * 0.62), 0.1, (i % 2 === 0 ? 1.0 : -1.0) * (d * 0.14));
      sk.scale.setScalar(sakuraCount === 1 ? 0.95 : 1.08 + (i % 2) * 0.3);
      isl.add(sk);
    }

    // Pine crown
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x3b6130, roughness: 0.9, flatShading: true });
    for (let i = 0; i < pineCount; i++) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(1.05, 4.6, 6), pineMat);
      const t = pineCount === 1 ? 0 : (i / (pineCount - 1) - 0.5);
      p.position.set(t * (w * 0.68), 2.2, pineCount === 1 ? 0 : -d * 0.22 + (i % 2) * 0.8);
      if (pineCount === 1) p.scale.setScalar(0.95);
      isl.add(p);
    }

    // Waterfalls plunging off the island edge
    const waterfalls = [];
    for (let f = 0; f < wfCount; f++) {
      const wfW = (wfCount === 1 && w < 9 ? 1.05 : 1.85) + f * 0.55;
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(wfW, wfHeight), wfMat);
      if (wfFaceNegX) {
        wf.rotation.y = -Math.PI / 2;
        const spreadZ = wfCount === 1 ? 0 : (f === 0 ? -d * 0.24 : d * 0.22);
        wf.position.set(-w * 0.42, -wfHeight * 0.5 + 0.15, spreadZ);
      } else {
        wf.rotation.y = wfRotY;
        wf.position.set((wfCount === 1 ? 0 : (f === 0 ? -w * 0.24 : w * 0.26)), -wfHeight * 0.5, d * 0.38);
      }
      isl.add(wf);
      waterfalls.push(wf);
    }

    let castleObj = null;
    if (castle) {
      castleObj = buildCastle();
      castleObj.position.set(0.4, 0.15, -0.5);
      castleObj.scale.setScalar(1.28);
      isl.add(castleObj);
    }

    return { isl, castle: castleObj, waterfalls };
  }

  /* ================= V18+ FLOATING ISLANDS & V19+ LIFE (CASTLE, BALLOONS, BIRDS) ================= */
  _buildFloatingIslandsAndLife() {
    this.floatingGroup = new THREE.Group();
    this.grp3D.add(this.floatingGroup);

    this.waterfalls = [];
    const specs = [
      { x: 24, y: 8.8, z: -56, w: 22, d: 14, h: 12.5, castle: true, wfCount: 2 },
      { x: 2, y: 13.8, z: -64, w: 12, d: 9, h: 9.5, castle: false, wfCount: 1 },
      { x: 48, y: 12.5, z: -62, w: 14, d: 9, h: 10.5, castle: false, wfCount: 1 },
    ];
    this.islands = specs.map((sp) => {
      const { isl, castle, waterfalls } = this._makeFloatingIsland({
        w: sp.w, d: sp.d, h: sp.h, castle: sp.castle, wfCount: sp.wfCount, seedX: sp.x, y: sp.y,
      });
      isl.position.set(sp.x, sp.y, sp.z);
      isl.userData.baseY = sp.y;
      isl.userData.phase = sp.x * 0.1;
      if (castle) this.castleMesh = castle;
      this.waterfalls.push(...waterfalls);
      this.floatingGroup.add(isl);
      return isl;
    });

    // V19+ LIFE: hot air balloons & soaring birds
    this.lifeGroup = new THREE.Group();
    this.grp3D.add(this.lifeGroup);

    this.balloons = [
      { mesh: buildHotAirBalloon(this.tex.balloonYellow), x: 37, y: 12.0, z: -46, phase: 0.2, sc: 1.05 },
      { mesh: buildHotAirBalloon(this.tex.balloonRed), x: 44, y: 9.2, z: -50, phase: 1.8, sc: 0.96 },
      { mesh: buildHotAirBalloon(this.tex.balloonBlue), x: 40, y: 6.4, z: -42, phase: 3.1, sc: 0.85 },
    ];
    for (const b of this.balloons) {
      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.scale.setScalar(b.sc);
      this.lifeGroup.add(b.mesh);
    }

    // Simple flapping bird silhouettes
    this.birds = [];
    const wingGeo = new THREE.PlaneGeometry(0.65, 0.18);
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x2a1f24, side: THREE.DoubleSide });
    for (let i = 0; i < 9; i++) {
      const bird = new THREE.Group();
      const lW = new THREE.Mesh(wingGeo, birdMat);
      lW.position.x = -0.32;
      const rW = new THREE.Mesh(wingGeo, birdMat);
      rW.position.x = 0.32;
      bird.add(lW, rW);
      bird.position.set(16 + i * 3.8, 12 + (i % 3) * 2.4, -30 - (i % 4) * 5);
      this.lifeGroup.add(bird);
      this.birds.push({ group: bird, lW, rW, speed: 1.4 + (i % 3) * 0.4, phase: i * 1.1, baseY: bird.position.y });
    }
  }

  /* ================= V20 FINALE VISTA (facing +X behind dog!) ================= */
  _buildFinaleVista() {
    this.finaleGroup = new THREE.Group();
    this.finaleGroup.visible = false;
    this.grp3D.add(this.finaleGroup);

    // Floating islands oriented to face -X (towards behind-dog camera)
    // Screen-left = -Z, screen-right = +Z
    this.finaleIslands = [];

    const castleBuilt = this._makeFloatingIsland({
      w: 20, d: 14, h: 13, castle: true, wfCount: 2, wfHeight: 24, wfFaceNegX: true,
      pineCount: 5, sakuraCount: 4, seedX: 55, y: 15,
    });
    castleBuilt.isl.position.set(55, 15, -26);
    if (castleBuilt.castle) {
      castleBuilt.castle.rotation.y = -Math.PI / 2;
      castleBuilt.castle.scale.setScalar(1.3);
    }
    castleBuilt.isl.userData.baseY = 15;
    castleBuilt.isl.userData.phase = 0.4;
    this.finaleGroup.add(castleBuilt.isl);
    this.finaleIslands.push(castleBuilt.isl);

    const smallBuilt = this._makeFloatingIsland({
      w: 7, d: 6, h: 6, castle: false, wfCount: 1, wfHeight: 14, wfFaceNegX: true,
      pineCount: 1, sakuraCount: 1, seedX: 40, y: 7,
    });
    smallBuilt.isl.position.set(40, 7, -13);
    smallBuilt.isl.userData.baseY = 7;
    smallBuilt.isl.userData.phase = 1.9;
    this.finaleGroup.add(smallBuilt.isl);
    this.finaleIslands.push(smallBuilt.isl);

    const highBuilt = this._makeFloatingIsland({
      w: 14, d: 10, h: 10, castle: false, wfCount: 1, wfHeight: 28, wfFaceNegX: true,
      pineCount: 6, sakuraCount: 3, seedX: 72, y: 26,
    });
    highBuilt.isl.position.set(72, 26, -42);
    highBuilt.isl.userData.baseY = 26;
    highBuilt.isl.userData.phase = 3.2;
    this.finaleGroup.add(highBuilt.isl);
    this.finaleIslands.push(highBuilt.isl);

    // Hot-air balloons scattered centre/right (clearly separated from sun & edge trees!)
    this.finaleBalloons = [
      { mesh: buildHotAirBalloon(this.tex.balloonYellow), x: 52, y: 15.5, z: -2, sc: 1.25, phase: 0.3 },
      { mesh: buildHotAirBalloon(this.tex.balloonBlue), x: 68, y: 21.0, z: 9, sc: 1.05, phase: 1.6 },
      { mesh: buildHotAirBalloon(this.tex.balloonRed), x: 56, y: 10.2, z: 18, sc: 1.12, phase: 2.8 },
      { mesh: buildHotAirBalloon(this.tex.balloonRed), x: 42, y: 6.2, z: -7, sc: 0.65, phase: 4.1 },
    ];
    for (const b of this.finaleBalloons) {
      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.scale.setScalar(b.sc);
      this.finaleGroup.add(b.mesh);
    }

    // Low glowing golden sun + halo (balanced so sky glows warmly WITHOUT blowing out white!)
    const sunCore = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.tex.sunGlow,
      color: 0xffe8a6,
      blending: THREE.AdditiveBlending,
      fog: false,
      depthWrite: false,
      transparent: true,
      opacity: 0.92,
    }));
    sunCore.position.set(220, 17, 19);
    sunCore.scale.set(24, 24, 1);
    this.finaleGroup.add(sunCore);

    const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.tex.sunGlow,
      color: 0xffba6e,
      blending: THREE.AdditiveBlending,
      fog: false,
      depthWrite: false,
      transparent: true,
      opacity: 0.32,
    }));
    sunHalo.position.set(220, 17, 19);
    sunHalo.scale.set(78, 78, 1);
    this.finaleGroup.add(sunHalo);

    // Warm sunset cloud bank around the sun
    const rng = mulberry32(2020);
    this.finaleClouds = [];
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.tex.cloudSoft,
        color: i % 2 === 0 ? 0xffdcb4 : 0xf6c6c6,
        opacity: 0.6 + rng() * 0.25,
        transparent: true,
        fog: false,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const sx = 42 + rng() * 38;
      sp.scale.set(sx, sx * 0.45, 1);
      const bx = 150 + rng() * 90;
      const by = 2 + rng() * 20;
      const bz = -50 + rng() * 120;
      sp.position.set(bx, by, bz);
      sp.userData.baseZ = bz;
      sp.userData.phase = rng() * Math.PI * 2;
      this.finaleGroup.add(sp);
      this.finaleClouds.push(sp);
    }

    // Distant hazy shoreline horizon strip (fog ON so it melts gently into horizon)
    const shore = new THREE.Mesh(
      new THREE.BoxGeometry(26, 6.5, 320),
      new THREE.MeshStandardMaterial({ color: 0xb98a78, roughness: 0.96, metalness: 0.0 })
    );
    shore.position.set(200, -1.75, 0);
    this.finaleGroup.add(shore);

    // A few soaring birds silhouetted near the sun
    this.finaleBirds = [];
    const wingGeo = new THREE.PlaneGeometry(0.75, 0.2);
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x3b2622, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const bird = new THREE.Group();
      const lW = new THREE.Mesh(wingGeo, birdMat);
      lW.position.x = -0.36;
      const rW = new THREE.Mesh(wingGeo, birdMat);
      rW.position.x = 0.36;
      bird.add(lW, rW);
      const bx = 56 + rng() * 28;
      const by = 11 + rng() * 12;
      const bz = -18 + rng() * 34;
      bird.position.set(bx, by, bz);
      bird.rotation.y = Math.PI / 2;
      this.finaleGroup.add(bird);
      this.finaleBirds.push({ group: bird, lW, rW, baseZ: bz, baseY: by, phase: i * 1.2, speed: 1.5 + rng() * 0.8 });
    }
  }

  /* ================= PLATFORMS & COINS (BOTH 2D & 3D) ================= */
  _buildPlatformNode(p) {
    if (this.platNodes.has(p.idx)) return;
    const cliffH = 12.0;

    // --- 2D representation (V1–V5) ---
    const g2 = new THREE.Group();
    g2.position.set(p.x, p.topY, 0);
    const body2 = new THREE.Mesh(
      new THREE.PlaneGeometry(p.width, cliffH),
      new THREE.MeshBasicMaterial({ color: 0x727278 })
    );
    body2.position.y = -cliffH * 0.5;
    g2.add(body2);

    // Cute pixel yellow flower on V5 platform tops
    const flower2 = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.38), new THREE.MeshBasicMaterial({ color: 0x2d8a34 }));
    stem.position.y = 0.19;
    const petal = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.22), new THREE.MeshBasicMaterial({ color: 0xffdf3b }));
    petal.position.y = 0.4;
    flower2.add(stem, petal);
    flower2.position.set(p.width * 0.22, 0, 0.2);
    g2.add(flower2);

    this.grp2D.add(g2);

    // --- 3D representation (V6–V20) ---
    const g3 = new THREE.Group();
    g3.position.set(p.x, p.topY, 0);

    // Blocky 3D platform (V6–V9)
    const blockyGroup = new THREE.Group();
    const dirtBox = new THREE.Mesh(
      new THREE.BoxGeometry(p.width, cliffH, p.depth),
      new THREE.MeshStandardMaterial({ color: 0x8e5d38, roughness: 0.92 })
    );
    dirtBox.position.y = -cliffH * 0.5 - 0.18;
    dirtBox.castShadow = true;
    dirtBox.receiveShadow = true;
    blockyGroup.add(dirtBox);

    const grassSlab = new THREE.Mesh(
      new THREE.BoxGeometry(p.width + 0.12, 0.48, p.depth + 0.12),
      new THREE.MeshStandardMaterial({ color: 0x4fb84b, roughness: 0.85 })
    );
    grassSlab.position.y = -0.24;
    grassSlab.castShadow = true;
    grassSlab.receiveShadow = true;
    blockyGroup.add(grassSlab);
    g3.add(blockyGroup);

    // Organic sculpted rock pillar + mossy overhang cap (V10+)
    const rockGroup = new THREE.Group();
    const rockMesh = new THREE.Mesh(
      createOrganicRockGeometry(p.width, p.depth, cliffH, p.seed),
      new THREE.MeshStandardMaterial({
        map: this.tex.rock.map,
        bumpMap: this.tex.rock.bumpMap,
        bumpScale: 0.38,
        roughness: 0.9,
      })
    );
    rockMesh.position.y = -cliffH * 0.5 - 0.22;
    rockMesh.castShadow = true;
    rockMesh.receiveShadow = true;
    rockGroup.add(rockMesh);

    const mossCap = new THREE.Mesh(
      createMossCapGeometry(p.width, p.depth, p.seed),
      new THREE.MeshStandardMaterial({
        map: this.tex.grassTop,
        roughness: 0.92,
      })
    );
    mossCap.position.y = -0.2;
    mossCap.castShadow = true;
    mossCap.receiveShadow = true;
    rockGroup.add(mossCap);
    g3.add(rockGroup);

    // Optional sakura tree on platform (V12+)
    let sakura = null;
    if (p.hasTree) {
      sakura = createSakuraTree(this.tex.blossom, p.seed + 31);
      sakura.position.set(p.treeOffsetX, 0, p.treeOffsetZ);
      sakura.scale.setScalar(p.treeScale);
      g3.add(sakura);
    }

    // Lookout meadow framing sakura pair pushed wide to FAR outer left/right edges so center castle & vista stay wide open!
    if (p.isLookout) {
      const skL = createSakuraTree(this.tex.blossom, p.seed + 99);
      skL.position.set(2.0, 0, -4.35);
      skL.scale.setScalar(1.06);
      g3.add(skL);
      const skR = createSakuraTree(this.tex.blossom, p.seed + 151);
      skR.position.set(3.2, 0, 4.3);
      skR.scale.setScalar(1.04);
      g3.add(skR);
      sakura = [skL, skR];
    }

    // Instanced soft sunlit 3D grass blades (V13+)
    const rng = mulberry32(p.seed + 444);
    const bladeCount = p.isLookout ? 520 : 150;
    const bladeGeo = new THREE.ConeGeometry(0.052, 0.28, 3);
    bladeGeo.translate(0, 0.14, 0);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x8cc13f, roughness: 0.82 });
    const grassInst = new THREE.InstancedMesh(bladeGeo, bladeMat, bladeCount);
    grassInst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const cTmp = new THREE.Color();
    for (let i = 0; i < bladeCount; i++) {
      const gx = (rng() - 0.5) * (p.width - 0.55);
      const gz = (rng() - 0.5) * (p.depth - 0.55);
      dummy.position.set(gx, -0.02, gz);
      dummy.rotation.set((rng() - 0.5) * 0.34, rng() * Math.PI, (rng() - 0.5) * 0.34);
      const s = 0.7 + rng() * 0.85;
      dummy.scale.set(s, s * (0.75 + rng() * 0.55), s);
      dummy.updateMatrix();
      grassInst.setMatrixAt(i, dummy.matrix);
      cTmp.setHex(rng() < 0.4 ? 0x73aa34 : rng() < 0.8 ? 0x92c442 : 0xb1d456);
      grassInst.setColorAt(i, cTmp);
    }
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
    g3.add(grassInst);

    // Instanced wildflowers (V17+)
    const flCount = p.isLookout ? 130 : 34;
    const flGeo = new THREE.DodecahedronGeometry(0.075, 0);
    const flMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const flowersInst = new THREE.InstancedMesh(flGeo, flMat, flCount);
    const flPalette = [0xfff8dc, 0xffe066, 0xffbcd9, 0xd9c2ff, 0xffffff];
    for (let i = 0; i < flCount; i++) {
      const gx = (rng() - 0.5) * (p.width - 0.65);
      const gz = (rng() - 0.5) * (p.depth - 0.65);
      dummy.position.set(gx, 0.26 + rng() * 0.14, gz);
      dummy.rotation.set(0, rng() * Math.PI, 0);
      const sc = 0.75 + rng() * 0.6;
      dummy.scale.set(sc, sc * 0.65, sc);
      dummy.updateMatrix();
      flowersInst.setMatrixAt(i, dummy.matrix);
      cTmp.setHex(flPalette[Math.floor(rng() * flPalette.length)]);
      flowersInst.setColorAt(i, cTmp);
    }
    flowersInst.instanceMatrix.needsUpdate = true;
    if (flowersInst.instanceColor) flowersInst.instanceColor.needsUpdate = true;
    g3.add(flowersInst);

    this.grp3D.add(g3);
    this.platNodes.set(p.idx, { data: p, g2, body2, flower2, g3, blockyGroup, rockGroup, sakura, grassInst, flowersInst });
  }

  _buildCoinNode(c) {
    if (this.coinNodes.has(c.id)) return;
    const m2 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 0.85),
      new THREE.MeshBasicMaterial({ color: 0xd0d0d5 })
    );
    m2.position.set(c.x, c.y, 1.8);
    this.grp2D.add(m2);

    const g3 = new THREE.Group();
    const coinCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.14, 20),
      [
        new THREE.MeshStandardMaterial({ color: 0xe69f00, metalness: 0.75, roughness: 0.28, emissive: 0xffb300, emissiveIntensity: 0.22 }),
        new THREE.MeshStandardMaterial({ map: this.tex.coinFace, metalness: 0.55, roughness: 0.3, emissive: 0xffb300, emissiveIntensity: 0.25 }),
        new THREE.MeshStandardMaterial({ map: this.tex.coinFace, metalness: 0.55, roughness: 0.3, emissive: 0xffb300, emissiveIntensity: 0.25 }),
      ]
    );
    coinCyl.rotation.z = Math.PI / 2;
    coinCyl.rotation.y = Math.PI / 2;
    coinCyl.castShadow = true;
    g3.add(coinCyl);
    g3.position.set(c.x, c.y, 0);
    this.grp3D.add(g3);

    this.coinNodes.set(c.id, { data: c, m2, g3, coinCyl });
  }

  syncWorldEntities() {
    for (const p of this.game.platforms) this._buildPlatformNode(p);
    for (const c of this.game.coinItems) this._buildCoinNode(c);
  }

  rebuildDynamicEntities() {
    for (const node of this.platNodes.values()) {
      this.grp2D.remove(node.g2);
      this.grp3D.remove(node.g3);
    }
    this.platNodes.clear();
    for (const node of this.coinNodes.values()) {
      this.grp2D.remove(node.m2);
      this.grp3D.remove(node.g3);
    }
    this.coinNodes.clear();
    this.syncWorldEntities();
    this.applyVersion(this.game.version);
  }

  /* ================= APPLY VISUAL VERSION (1 -> 20) ================= */
  applyVersion(v) {
    this.activeVersion = v;
    const is3D = v >= 6;

    this.grp2D.visible = !is3D;
    this.grp3D.visible = is3D;

    // Renderer settings
    const shadowsOn = v >= 8;
    if (this.renderer.shadowMap.enabled !== shadowsOn) {
      this.renderer.shadowMap.enabled = shadowsOn;
      this.sunLight.castShadow = shadowsOn;
      this.scene.traverse((obj) => {
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => (m.needsUpdate = true));
          else obj.material.needsUpdate = true;
        }
      });
    }

    this.renderer.toneMapping = v >= 14 ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    this.renderer.toneMappingExposure = v >= 19 ? 1.12 : v >= 14 ? 1.06 : 1.0;

    // 2D style switches (V1–V5)
    if (!is3D) {
      this.scene.fog = null;
      this.scene.background = new THREE.Color(v === 1 ? 0xb4b4b8 : 0x5ab7ff);
      this.hero2DSquare.visible = v <= 2;
      this.hero2DSquare.material.color.setHex(v === 1 ? 0x45454a : 0xf46028);
      this.hero2DSprite.visible = v >= 3;
      this.pixelClouds2D.visible = v >= 4;
      this.pixelWorldBg.visible = v >= 5;

      for (const n of this.platNodes.values()) {
        if (v === 1) {
          n.body2.material.map = null;
          n.body2.material.color.setHex(0x737378);
        } else if (v <= 3) {
          n.body2.material.map = null;
          n.body2.material.color.setHex(0x2d9444);
        } else {
          n.body2.material.map = this.tex.pixelPlat;
          n.body2.material.color.setHex(0xffffff);
        }
        n.body2.material.needsUpdate = true;
        n.flower2.visible = v >= 5;
      }

      for (const cn of this.coinNodes.values()) {
        if (v === 1) {
          cn.m2.material.map = null;
          cn.m2.material.color.setHex(0xd4d4d8);
        } else if (v <= 3) {
          cn.m2.material.map = null;
          cn.m2.material.color.setHex(0xffc91f);
        } else {
          cn.m2.material.map = this.tex.pixelCoin;
          cn.m2.material.color.setHex(0xffffff);
        }
        cn.m2.material.needsUpdate = true;
      }
      return;
    }

    // 3D style switches (V6–V20)
    const sunset = v >= 14;
    const hasMist = v >= 16;

    // Sky & fog palette
    if (sunset) {
      this.skyUniforms.uTopColor.value.setHex(0x7d6596);
      this.skyUniforms.uMidColor.value.setHex(0xd8a1a8);
      this.skyUniforms.uHorizonColor.value.setHex(0xffcf94);
      this.skyUniforms.uSunColor.value.setHex(0xffe1a1);
      this.skyUniforms.uSunGlow.value = v >= 19 ? 1.15 : 0.85;
      this.scene.background = new THREE.Color(0xc99ca4);
    } else if (v >= 9) {
      this.skyUniforms.uTopColor.value.setHex(0x569ee5);
      this.skyUniforms.uMidColor.value.setHex(0x9acaf7);
      this.skyUniforms.uHorizonColor.value.setHex(0xdcf0ff);
      this.skyUniforms.uSunColor.value.setHex(0xfff7da);
      this.skyUniforms.uSunGlow.value = 0.45;
      this.scene.background = new THREE.Color(0x88c4f4);
    } else {
      this.scene.background = new THREE.Color(0x7ac1f8);
    }

    this.scene.fog = hasMist
      ? new THREE.FogExp2(0xecc2a8, v >= 19 ? 0.0058 : 0.0082)
      : v >= 9
      ? new THREE.FogExp2(0xb9dcf8, 0.0036)
      : null;

    // Lighting ladder
    if (v === 6) {
      // Flat unshaded-feeling bright 3D intro
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0xdde8dd);
      this.hemiLight.intensity = 2.0;
      this.sunLight.intensity = 0.35;
      this.rimLight.intensity = 0.0;
    } else if (sunset) {
      this.hemiLight.color.setHex(0xffc9dc);
      this.hemiLight.groundColor.setHex(0x5a4c6e);
      this.hemiLight.intensity = 1.05;
      this.sunLight.color.setHex(0xffd296);
      this.sunLight.intensity = 2.35;
      this.sunLight.position.set(22, 16, 12);
      this.rimLight.color.setHex(0xffa48c);
      this.rimLight.intensity = 0.8;
    } else {
      this.hemiLight.color.setHex(0xcbe8ff);
      this.hemiLight.groundColor.setHex(0x4d7344);
      this.hemiLight.intensity = 0.95;
      this.sunLight.color.setHex(0xfff8e6);
      this.sunLight.intensity = 1.95;
      this.sunLight.position.set(16, 26, 16);
      this.rimLight.intensity = 0.25;
    }

    // Water shader sunset vs day colors
    if (sunset) {
      this.waterUniforms.uShallowColor.value.setHex(0x6e8fa3);
      this.waterUniforms.uDeepColor.value.setHex(0x3a4d6d);
      this.waterUniforms.uSkyColor.value.setHex(0xf2b9a5);
      this.waterUniforms.uSunColor.value.setHex(0xffd591);
    } else {
      this.waterUniforms.uShallowColor.value.setHex(0x3fb6ca);
      this.waterUniforms.uDeepColor.value.setHex(0x1f6394);
      this.waterUniforms.uSkyColor.value.setHex(0x9ed2fa);
      this.waterUniforms.uSunColor.value.setHex(0xfff5d4);
    }

    // Toggle major environment layers
    this.skyDome.visible = v >= 9;
    this.lowPolyGroup.visible = v >= 6 && v <= 8;
    this.alpineGroup.visible = v >= 9;
    this.flatLake.visible = v >= 9 && v < 11;
    this.waterMesh.visible = v >= 11;
    this.bgRocks.visible = v >= 10;
    this.bgSakuraGroup.visible = v >= 12;
    this.forestGroup.visible = v >= 12;
    this.sunsetClouds.visible = v >= 15;
    this.mistGroup.visible = v >= 16;
    this.petalPoints.visible = v >= 17;
    this.floatingGroup.visible = v >= 18;
    this.lifeGroup.visible = v >= 19;
    if (this.castleMesh) this.castleMesh.visible = v >= 19;

    // Platform components
    for (const n of this.platNodes.values()) {
      n.blockyGroup.visible = v < 10;
      n.rockGroup.visible = v >= 10;
      if (Array.isArray(n.sakura)) {
        n.sakura.forEach((s) => (s.visible = v >= 12));
      } else if (n.sakura) {
        n.sakura.visible = v >= 12;
      }
      n.grassInst.visible = v >= 13;
      n.flowersInst.visible = v >= 17;
    }

    // Post-processing defaults (always reset so exiting finale restores cleanly!)
    this.skyUniforms.uSunDir.value.copy(this.defaultSkySunDir);
    this.waterUniforms.uSunDir.value.copy(this.defaultWaterSunDir);
    this.bloomPass.strength = v >= 19 ? 0.36 : 0.24;
    this.bloomPass.threshold = 0.86;
    this.bloomPass.radius = 0.68;
    this.gradePass.uniforms.uStrength.value = v >= 20 ? 1.0 : 0.0;
  }

  _enterFinale() {
    this.finaleActive = true;
    this.finaleT = 0;
    this.orbitTime = 0;
    this.orbitStart = null;
    this.finalePhase = 'approach';
    const lookout = this.game.platforms[this.game.lookoutIndex];
    const dx = this.game.finaleSpotX || (lookout ? lookout.x + 1.5 : this.game.player.x);
    const topY = lookout ? lookout.topY : this.game.player.y;
    this.finaleGroup.position.set(dx, topY, 0);
    this.finaleGroup.visible = true;
    // Hide side-view backdrop props so only the clean hand-composed finale vista shows!
    this.bgRocks.visible = false;
    this.bgSakuraGroup.visible = false;
    this.floatingGroup.visible = false;
    this.lifeGroup.visible = false;
  }

  _exitFinale() {
    this.finaleActive = false;
    this.finaleT = 0;
    this.orbitTime = 0;
    this.orbitStart = null;
    this.finalePhase = 'idle';
    this.finaleGroup.visible = false;
    // Reset dog pose
    this.voxelDog.body.rotation.set(0, 0, 0);
    this.voxelDog.body.position.y = 0.02;
    this.voxelDog.head.rotation.set(0, 0, 0);
    this.voxelDog.legs.forEach((l) => (l.rotation.z = 0));
    this.applyVersion(this.game.version);
  }

  resize(width, height) {
    const aspect = width / height;
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);

    this.cam2D.left = -this.orthoHalfH * aspect;
    this.cam2D.right = this.orthoHalfH * aspect;
    this.cam2D.top = this.orthoHalfH;
    this.cam2D.bottom = -this.orthoHalfH;
    this.cam2D.updateProjectionMatrix();

    this.cam3D.aspect = aspect;
    this.cam3D.updateProjectionMatrix();
  }

  update(dt) {
    this.time += dt;
    this.syncWorldEntities();

    const p = this.game.player;
    const v = this.activeVersion;

    // --- Animate 2D hero & backdrop ---
    this.hero2D.position.set(p.x, p.y, 2.0);
    this.hero2DSprite.scale.x = p.facing >= 0 ? 1 : -1;
    this.hero2DSprite.scale.y = p.squash;
    this.hero2DSprite.material.map =
      Math.floor(p.runPhase * 2) % 2 === 0 ? this.tex.dog0 : this.tex.dog1;

    // Pixel clouds drift subtly
    this.pixelClouds2D.position.x = p.x * 0.45 - Math.sin(this.time * 0.08) * 1.5;
    this.pixelWorldBg.position.x = p.x;

    // --- Animate 3D voxel dog ---
    this.voxelDog.root.position.set(p.x, p.y, 0);
    const targetRotY = v >= 20 && p.onGround && Math.abs(p.vx) < 0.2 ? 0.55 : (p.facing >= 0 ? 0 : Math.PI);
    this.voxelDog.root.rotation.y += (targetRotY - this.voxelDog.root.rotation.y) * Math.min(1, dt * 8);
    this.voxelDog.body.scale.set(1 / Math.sqrt(p.squash), p.squash, 1 / Math.sqrt(p.squash));
    // Leg swing
    const legAmp = p.onGround ? (Math.abs(p.vx) > 0.3 ? 0.65 : 0.08) : 0.48;
    const phase = p.runPhase;
    this.voxelDog.legs[0].rotation.z = Math.sin(phase) * legAmp;
    this.voxelDog.legs[1].rotation.z = -Math.sin(phase) * legAmp;
    this.voxelDog.legs[2].rotation.z = -Math.sin(phase) * legAmp;
    this.voxelDog.legs[3].rotation.z = Math.sin(phase) * legAmp;
    this.voxelDog.tail.rotation.z = 0.5 + Math.sin(this.time * 8) * 0.2;
    this.voxelDog.body.rotation.z = p.onGround ? 0 : THREE.MathUtils.clamp(p.vy * 0.025, -0.3, 0.35);

    // Keep shadow camera centered around the dog
    this.sunLight.target.position.set(p.x + 2, p.y, 0);
    this.sunLight.position.set(p.x + 18, v >= 14 ? 15 : 26, 14);

    // --- Animate coins ---
    for (const cn of this.coinNodes.values()) {
      const visible = !cn.data.collected;
      cn.m2.visible = visible;
      cn.g3.visible = visible;
      if (!visible) continue;
      const bob = Math.sin(this.time * 3.2 + cn.data.id) * 0.22;
      cn.m2.position.y = cn.data.baseY + bob;
      cn.g3.position.y = cn.data.baseY + bob;
      cn.g3.rotation.y = this.time * 2.2 + cn.data.id;
    }

    // --- Animate water, clouds, waterfalls, petals, islands, balloons, birds ---
    this.waterUniforms.uTime.value = this.time;
    this.tex.waterfall.offset.y = -(this.time * 0.55) % 1;

    if (this.sunsetClouds.visible) {
      for (const sp of this.sunsetClouds.children) {
        sp.position.x = sp.userData.baseX + Math.sin(this.time * 0.04 + sp.userData.speed) * 4.5 + p.x * 0.28;
      }
    }
    if (this.mistGroup.visible) {
      this.mistGroup.position.x = Math.sin(this.time * 0.1) * 3.5 + p.x * 0.25;
    }
    if (this.petalPoints.visible) {
      const pos = this.petalPoints.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i) + dt * 0.85;
        let y = pos.getY(i) - dt * (0.65 + (i % 4) * 0.12);
        if (y < -2.5) y = 14.5;
        if (x > 22) x = -22;
        pos.setXY(i, x, y);
      }
      pos.needsUpdate = true;
      this.petalPoints.position.x = p.x;
    }
    // Keep alpine mountains, lakes, mesas & pine forest centered in the hero's world region
    this.alpineGroup.position.x = p.x * 0.62;
    this.waterMesh.position.x = p.x;

    if (this.floatingGroup.visible) {
      // Gently bob sky islands & keep castle island framed majestically right in front of the vista!
      for (const isl of this.islands) {
        isl.position.y = isl.userData.baseY + Math.sin(this.time * 0.45 + isl.userData.phase) * 0.4;
      }
      this.floatingGroup.position.x = p.x - 19;
    }
    if (this.lifeGroup.visible) {
      this.lifeGroup.position.x = p.x - 19;
      for (const b of this.balloons) {
        b.mesh.position.y = b.y + Math.sin(this.time * 0.65 + b.phase) * 0.55;
      }
      for (const bd of this.birds) {
        bd.group.position.x += dt * bd.speed;
        if (bd.group.position.x > 68) bd.group.position.x = -12;
        bd.group.position.y = bd.baseY + Math.sin(this.time * 1.4 + bd.phase) * 0.5;
        const flap = Math.sin(this.time * 7.5 + bd.phase) * 0.55;
        bd.lW.rotation.z = flap;
        bd.rW.rotation.z = -flap;
      }
    }

    // Sync finale state edges
    if (this.game.finale && !this.finaleActive) this._enterFinale();
    else if (!this.game.finale && this.finaleActive) this._exitFinale();

    // Keep sky dome & backdrop centered on hero X so horizon never clips
    this.skyDome.position.x = p.x;

    // --- Finale cinematic orbit & golden sunset vista! ---
    if (this.finaleActive && v >= 20) {
      this.finaleT += dt;
      const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

      // Phase A -> B -> C camera choreography
      const pivot = new THREE.Vector3(p.x, p.y, 0);
      let k = 0;
      if (this.finalePhase === 'approach') {
        const desiredPos = new THREE.Vector3(p.x - 1.2, p.y + 2.4, 11.4);
        const desiredLook = new THREE.Vector3(p.x + 5.2, p.y + 2.8, -32);
        this.camPosSmooth.lerp(desiredPos, Math.min(1, dt * 2.2));
        this.camLookSmooth.lerp(desiredLook, Math.min(1, dt * 2.2));
        this.cam3D.position.copy(this.camPosSmooth);
        this.cam3D.lookAt(this.camLookSmooth);
        if (p.sitting && this.finaleT >= 0.6) {
          const off = this.cam3D.position.clone().sub(pivot);
          this.orbitStart = {
            theta0: Math.atan2(-off.x, off.z),
            r0: Math.hypot(off.x, off.z),
            h0: off.y,
            look0: this.camLookSmooth.clone(),
          };
          this.orbitTime = 0;
          this.finalePhase = 'orbit';
        }
      } else {
        this.orbitTime += dt;
        const dur = 4.8;
        const tRaw = Math.min(1, this.orbitTime / dur);
        k = easeInOutCubic(tRaw);
        const s = this.orbitStart;

        let theta = THREE.MathUtils.lerp(s.theta0, Math.PI / 2, k);
        let R = THREE.MathUtils.lerp(s.r0, 5.2, k);
        let h = THREE.MathUtils.lerp(s.h0, 2.05, k);
        if (this.orbitTime >= dur) {
          this.finalePhase = 'hold';
          const holdT = this.orbitTime - dur;
          theta = Math.PI / 2 + Math.sin(holdT * 0.15) * 0.032;
          R = THREE.MathUtils.lerp(5.2, 4.75, Math.min(1, holdT / 12));
          h = 2.05 + Math.sin(holdT * 0.45) * 0.05;
        }

        const camPos = new THREE.Vector3(
          pivot.x - R * Math.sin(theta),
          pivot.y + h,
          pivot.z + R * Math.cos(theta)
        );
        const targetLook = this._finaleLookTmp.set(pivot.x + 40, pivot.y + 4.4, -1.2);
        const look = s.look0.clone().lerp(targetLook, k);

        this.cam3D.position.copy(camPos);
        this.cam3D.lookAt(look);
        this.camPosSmooth.copy(camPos);
        this.camLookSmooth.copy(look);
      }

      // Override lighting, sun, warm golden lake, bloom & fog smoothly by orbit progress k
      this._sunDirTmp.copy(this.defaultSkySunDir).lerp(this.finaleSunDir, k).normalize();
      this.skyUniforms.uSunDir.value.copy(this._sunDirTmp);
      this._sunDirTmp.copy(this.defaultWaterSunDir).lerp(this.finaleSunDir, k).normalize();
      this.waterUniforms.uSunDir.value.copy(this._sunDirTmp);
      this.skyUniforms.uSunGlow.value = THREE.MathUtils.lerp(1.05, 1.28, k);
      this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 1.12, k);

      // Warm golden sunset lake colors during finale!
      this.waterUniforms.uShallowColor.value.setHex(0x6e8fa3).lerp(new THREE.Color(0xd29c64), k);
      this.waterUniforms.uDeepColor.value.setHex(0x3a4d6d).lerp(new THREE.Color(0x9a6d5e), k);
      this.waterUniforms.uSkyColor.value.setHex(0xf2b9a5).lerp(new THREE.Color(0xffd29f), k);
      this.waterUniforms.uSunColor.value.setHex(0xffd591).lerp(new THREE.Color(0xffe7ab), k);

      this.bloomPass.strength = THREE.MathUtils.lerp(0.28, 0.38, k);
      this.bloomPass.threshold = THREE.MathUtils.lerp(0.86, 0.85, k);
      this.bloomPass.radius = THREE.MathUtils.lerp(0.68, 0.72, k);

      if (this.scene.fog) {
        this.scene.fog.color.copy(this._defaultSunsetFogColor).lerp(this._finaleFogColor, k);
        this.scene.fog.density = THREE.MathUtils.lerp(0.0058, 0.0038, k);
      }

      this.hemiLight.color.setHex(0xffd9c0);
      this.hemiLight.intensity = 1.0;
      this.sunLight.color.setHex(0xffcf8f);
      this.sunLight.intensity = THREE.MathUtils.lerp(2.2, 2.45, k);
      this.sunLight.position.set(p.x + 40, p.y + 11, 6);
      this.sunLight.target.position.set(p.x, p.y, 0);

      // Cute dog turns 3/4 right & sits gazing at the sunlit vista!
      const sitBlend = Math.min(1, dt * 4.5);
      this.voxelDog.root.rotation.y += (-0.52 - this.voxelDog.root.rotation.y) * sitBlend;
      if (p.sitting) {
        this.voxelDog.body.rotation.z += (0.36 - this.voxelDog.body.rotation.z) * sitBlend;
        this.voxelDog.body.position.y += (0.08 - this.voxelDog.body.position.y) * sitBlend;
        this.voxelDog.head.rotation.y += (-0.22 - this.voxelDog.head.rotation.y) * sitBlend;
        this.voxelDog.head.rotation.z += (-0.16 - this.voxelDog.head.rotation.z) * sitBlend;
        this.voxelDog.legs[0].rotation.z += (0 - this.voxelDog.legs[0].rotation.z) * sitBlend;
        this.voxelDog.legs[1].rotation.z += (0 - this.voxelDog.legs[1].rotation.z) * sitBlend;
        this.voxelDog.legs[2].rotation.z += (-1.1 - this.voxelDog.legs[2].rotation.z) * sitBlend;
        this.voxelDog.legs[3].rotation.z += (-1.1 - this.voxelDog.legs[3].rotation.z) * sitBlend;
        this.voxelDog.tail.rotation.z = 0.45 + Math.sin(this.time * 2.8) * 0.14;
      }

      // Gently animate finale floating islands, balloons, clouds & birds
      for (const isl of this.finaleIslands) {
        isl.position.y = isl.userData.baseY + Math.sin(this.time * 0.42 + isl.userData.phase) * 0.35;
      }
      for (const b of this.finaleBalloons) {
        b.mesh.position.y = b.y + Math.sin(this.time * 0.62 + b.phase) * 0.55;
      }
      for (const sp of this.finaleClouds) {
        sp.position.z = sp.userData.baseZ + Math.sin(this.time * 0.05 + sp.userData.phase) * 6.0;
      }
      for (const bd of this.finaleBirds) {
        bd.group.position.z = bd.baseZ + Math.sin(this.time * 0.12 + bd.phase) * 18;
        bd.group.position.y = bd.baseY + Math.sin(this.time * 1.1 + bd.phase) * 0.6;
        const flap = Math.sin(this.time * 6.8 + bd.phase) * 0.52;
        bd.lW.rotation.z = flap;
        bd.rW.rotation.z = -flap;
      }

      this.composer.render();
      return;
    }

    // --- Camera follow ---
    if (v <= 5) {
      this.cam2D.position.x += (p.x + 2.6 - this.cam2D.position.x) * Math.min(1, dt * 6);
      this.cam2D.position.y += (Math.max(2.0, p.y + 2.8) - this.cam2D.position.y) * Math.min(1, dt * 4);
      this.renderer.render(this.scene, this.cam2D);
    } else {
      let desiredPos;
      let desiredLook;
      if (v >= 20) {
        // Sweeping cinematic lookout angle: dog framed cleanly above bottom HUD, castle + waterfalls + balloons centered!
        desiredPos = new THREE.Vector3(p.x - 1.2, p.y + 2.4, 11.4);
        desiredLook = new THREE.Vector3(p.x + 5.2, p.y + 2.8, -32);
      } else {
        desiredPos = new THREE.Vector3(p.x + 1.4, p.y + 4.4, 15.2);
        desiredLook = new THREE.Vector3(p.x + 3.4, p.y + 1.8, -6.0);
      }
      const ease = v >= 20 ? 1.8 : 4.2;
      this.camPosSmooth.lerp(desiredPos, Math.min(1, dt * ease));
      this.camLookSmooth.lerp(desiredLook, Math.min(1, dt * ease));
      this.cam3D.position.copy(this.camPosSmooth);
      this.cam3D.lookAt(this.camLookSmooth);

      if (v >= 17) {
        this.composer.render();
      } else {
        this.renderer.render(this.scene, this.cam3D);
      }
    }
  }
}
