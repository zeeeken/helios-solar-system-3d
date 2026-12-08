import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { DEG2RAD, TWO_PI } from '../physics/constants';
import { CelestialBodySpec, sampleKeplerOrbit } from '../physics/ephemeris';
import { SimulationBody, SolarSystemPhysics } from '../physics/integrator';
import {
  MAX_GRAVITY_SOURCES,
  createAtmosphereMaterial,
  createEarthMaterial,
  createGravityWellMaterial,
  createMilkyWayMaterial,
  createPlanetaryRingMaterial,
  createStarfieldMaterial,
  createSunCoronaMaterial,
  createSunMaterial,
} from './shaders';
import {
  createPlanetaryRingTexture,
  createRadialGlowTexture,
  getPlanetTextures,
} from './textures';
import {
  ScaleMode,
  getBodyVisualRadius,
  getFocusCameraDistance,
  mapHeliocentricDistance,
  mapHeliocentricVec3,
  mapMoonRelativeVec3,
} from './scale';

export type CameraMode = 'free' | 'sun_locked' | 'top_down';

export interface SceneVisualOptions {
  scaleMode: ScaleMode;
  showOrbits: boolean;
  showTrails: boolean;
  showLabels: boolean;
  showGravityWell: boolean;
  showEclipticGrid: boolean;
  showBelts: boolean;
  showVectors: boolean;
  showKeplerArea: boolean;
  showBarycenter: boolean;
  cameraMode: CameraMode;
}

interface BodyVisual {
  id: string;
  root: THREE.Group;
  tiltGroup: THREE.Group;
  mesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  cloudsMesh?: THREE.Mesh;
  atmosphereMesh?: THREE.Mesh;
  atmosphereMat?: THREE.ShaderMaterial;
  earthMat?: THREE.ShaderMaterial;
  ringMesh?: THREE.Mesh;
  ringMat?: THREE.ShaderMaterial;
  sunMat?: THREE.ShaderMaterial;
  coronaMesh?: THREE.Mesh;
  coronaMat?: THREE.ShaderMaterial;
  glowSprite?: THREE.Sprite;
  cometTailGroup?: THREE.Group;
  ionTailMesh?: THREE.Mesh;
  dustTailMesh?: THREE.Mesh;
  orbitLine?: THREE.Line;
  trailLine: THREE.Line;
  trailPositions: Float32Array;
  trailColors: Float32Array;
  velArrow?: THREE.ArrowHelper;
  accArrow?: THREE.ArrowHelper;
  labelEl: HTMLButtonElement;
  baseRadius: number;
}

interface AsteroidSeed {
  a: number;
  e: number;
  inc: number;
  Omega: number;
  angle0: number;
  omegaSpeed: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

export class SolarSystemScene {
  private container: HTMLElement;
  private labelLayer: HTMLElement;
  private physics: SolarSystemPhysics;

  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public controls: OrbitControls;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;

  public options: SceneVisualOptions = {
    scaleMode: 'observatory',
    showOrbits: true,
    showTrails: true,
    showLabels: true,
    showGravityWell: false,
    showEclipticGrid: false,
    showBelts: true,
    showVectors: false,
    showKeplerArea: false,
    showBarycenter: false,
    cameraMode: 'free',
  };

  private visuals = new Map<string, BodyVisual>();
  private sunLight: THREE.PointLight;
  private starMaterial: THREE.ShaderMaterial;
  private gravityWellMesh: THREE.Mesh;
  private gravityWellMat: THREE.ShaderMaterial;
  private eclipticGridGroup: THREE.Group;
  private barycenterGroup: THREE.Group;
  private keplerSweepGroup: THREE.Group;

  // Instanced belts
  private asteroidBeltMesh!: THREE.InstancedMesh;
  private kuiperBeltMesh!: THREE.InstancedMesh;
  private asteroidSeeds: AsteroidSeed[] = [];
  private kuiperSeeds: AsteroidSeed[] = [];
  private dummyMatrix = new THREE.Object3D();

  // Focus & smooth camera transition state
  public focusedBodyId = 'sun';
  private prevFocusPos = new THREE.Vector3();
  private hasPrevFocus = false;
  private camTransition = {
    active: false,
    elapsed: 0,
    duration: 1.15,
    startPos: new THREE.Vector3(),
    endPos: new THREE.Vector3(),
    startTarget: new THREE.Vector3(),
    endTarget: new THREE.Vector3(),
  };

  // Picking
  private raycaster = new THREE.Raycaster();
  private pointerDownPos = new THREE.Vector2();
  private onBodySelectCallback: (bodyId: string) => void;

  // Shared geometries
  private unitSphereGeo = new THREE.SphereGeometry(1, 64, 48);
  private lowSphereGeo = new THREE.SphereGeometry(1, 32, 24);
  private hitSphereGeo = new THREE.SphereGeometry(1, 16, 12);

  // Reusable scratch vectors
  private tmpV1 = new THREE.Vector3();
  private tmpV2 = new THREE.Vector3();
  private tmpV3 = new THREE.Vector3();
  private sunScenePos = new THREE.Vector3();
  private elapsedRealTime = 0;

  constructor(
    container: HTMLElement,
    labelLayer: HTMLElement,
    physics: SolarSystemPhysics,
    onBodySelect: (bodyId: string) => void
  ) {
    this.container = container;
    this.labelLayer = labelLayer;
    this.physics = physics;
    this.onBodySelectCallback = onBodySelect;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // WebGL Renderer with ACES Filmic HDR tone mapping
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x02040a);

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.04, 18000);
    this.camera.position.set(0, 56, 108);

    // Smooth OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 1.05;
    this.controls.panSpeed = 0.75;
    this.controls.minDistance = 0.45;
    this.controls.maxDistance = 4200;

    // Post-Processing: RenderPass + Selective UnrealBloom + OutputPass
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.58, // strength
      0.52, // radius
      0.76  // threshold: keeps planet textures crisp while blooming Sun & bright halos
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // Lighting: True solar point light (decay = 0 so outer ice giants remain properly lit) + faint galactic ambient
    this.sunLight = new THREE.PointLight(0xfff5e4, 2.75, 0, 0);
    this.scene.add(this.sunLight);
    const ambient = new THREE.AmbientLight(0x283552, 0.32);
    this.scene.add(ambient);

    // Deep-space backdrop: Milky Way + 11,000 multi-spectral stars
    const milkyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(7200, 48, 32),
      createMilkyWayMaterial()
    );
    this.scene.add(milkyMesh);

    this.starMaterial = createStarfieldMaterial();
    this.buildStarfield();

    // Spacetime curvature gravity well mesh
    this.gravityWellMat = createGravityWellMaterial();
    const wellGeo = new THREE.PlaneGeometry(540, 540, 150, 150);
    wellGeo.rotateX(-Math.PI / 2);
    this.gravityWellMesh = new THREE.Mesh(wellGeo, this.gravityWellMat);
    this.gravityWellMesh.position.y = -4.2;
    this.gravityWellMesh.visible = this.options.showGravityWell;
    this.scene.add(this.gravityWellMesh);

    // Ecliptic Polar Grid
    this.eclipticGridGroup = new THREE.Group();
    this.eclipticGridGroup.visible = this.options.showEclipticGrid;
    this.scene.add(this.eclipticGridGroup);
    this.rebuildEclipticGrid();

    // Solar System Barycenter Marker
    this.barycenterGroup = this.buildBarycenterMarker();
    this.barycenterGroup.visible = this.options.showBarycenter;
    this.scene.add(this.barycenterGroup);

    // Kepler's 2nd Law Area Sweep Visualizer Group
    this.keplerSweepGroup = new THREE.Group();
    this.scene.add(this.keplerSweepGroup);

    // Asteroid Belt & Kuiper Belt
    this.buildBelts();

    // Sync all initial celestial bodies
    this.syncBodiesWithPhysics();

    // Event listeners
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
  }

  private buildStarfield(): void {
    const count = 11500;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    // Real Harvard spectral class RGB palette (O, B, A, F, G, K, M)
    const spectralPalette = [
      new THREE.Color('#9bb2ff'), // O/B blue-white
      new THREE.Color('#cad7ff'), // A white-blue
      new THREE.Color('#f8f7ff'), // F pure white
      new THREE.Color('#fff4ea'), // G solar warm white
      new THREE.Color('#ffd2a1'), // K golden orange
      new THREE.Color('#ffcc99'), // M soft amber-red
    ];

    const galInc = 60.2 * DEG2RAD;
    const cosI = Math.cos(galInc);
    const sinI = Math.sin(galInc);

    let seed = 987654321;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      // 42% concentrated gently along the Milky Way plane, 58% isotropic sky
      const inBand = i < count * 0.42;
      const theta = rand() * TWO_PI;
      let gx: number, gy: number, gz: number;

      if (inBand) {
        const gauss = (rand() + rand() + rand() - 1.5) * 0.24;
        const lat = THREE.MathUtils.clamp(gauss, -Math.PI / 2, Math.PI / 2);
        const c = Math.cos(lat);
        gx = c * Math.cos(theta);
        gy = Math.sin(lat);
        gz = c * Math.sin(theta);
      } else {
        const u = rand() * 2 - 1;
        const s = Math.sqrt(1 - u * u);
        gx = s * Math.cos(theta);
        gy = u;
        gz = s * Math.sin(theta);
      }

      // Rotate galactic coords into ecliptic frame
      const ex = gx;
      const ey = gy * cosI + gz * sinI;
      const ez = -gy * sinI + gz * cosI;

      const dist = 4600 + rand() * 1900;
      positions[i * 3] = ex * dist;
      positions[i * 3 + 1] = ey * dist;
      positions[i * 3 + 2] = ez * dist;

      // Realistic stellar luminosity distribution (many faint, few brilliant stars)
      const magRoll = rand();
      const size = magRoll > 0.992 ? 6.8 + rand() * 3.8 : magRoll > 0.94 ? 3.5 + rand() * 2.2 : 1.2 + Math.pow(rand(), 2.4) * 2.2;
      sizes[i] = size;
      phases[i] = rand() * TWO_PI;

      const cIdx = Math.min(
        spectralPalette.length - 1,
        Math.floor(Math.pow(rand(), 1.35) * spectralPalette.length)
      );
      const col = spectralPalette[cIdx];
      const brightness = 0.55 + Math.pow(rand(), 1.8) * 0.45;
      colors[i * 3] = col.r * brightness;
      colors[i * 3 + 1] = col.g * brightness;
      colors[i * 3 + 2] = col.b * brightness;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const stars = new THREE.Points(geo, this.starMaterial);
    stars.frustumCulled = false;
    this.scene.add(stars);
  }

  private buildBelts(): void {
    let seed = 20261208;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Main Asteroid Belt (2.15 - 3.28 AU, Kirkwood gap inspired distribution)
    const astCount = 2400;
    const rockGeo = new THREE.DodecahedronGeometry(0.105, 0);
    const astMat = new THREE.MeshStandardMaterial({
      color: 0xd9cfc2,
      emissive: 0x3b332b,
      emissiveIntensity: 0.55,
      roughness: 0.86,
      metalness: 0.08,
    });
    this.asteroidBeltMesh = new THREE.InstancedMesh(rockGeo, astMat, astCount);
    this.asteroidBeltMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.asteroidBeltMesh.frustumCulled = false;

    const colorTmp = new THREE.Color();
    for (let i = 0; i < astCount; i++) {
      const a = 2.15 + rand() * 1.13;
      const e = rand() * 0.14;
      const inc = (rand() - 0.5) * 14 * DEG2RAD;
      const Omega = rand() * TWO_PI;
      const angle0 = rand() * TWO_PI;
      // Real Kepler's 3rd Law angular speed: n = 2*PI / (365.25 * a^(3/2)) rad/day
      const omegaSpeed = TWO_PI / (365.25 * Math.pow(a, 1.5));
      const scale = 0.4 + Math.pow(rand(), 2.6) * 2.1;

      this.asteroidSeeds.push({
        a, e, inc, Omega, angle0, omegaSpeed, scale,
        rotX: rand() * TWO_PI,
        rotY: rand() * TWO_PI,
        rotZ: rand() * TWO_PI,
      });

      const shade = 0.55 + rand() * 0.45;
      colorTmp.setRGB(shade * 0.78, shade * 0.72, shade * 0.65);
      this.asteroidBeltMesh.setColorAt(i, colorTmp);
    }
    if (this.asteroidBeltMesh.instanceColor) this.asteroidBeltMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.asteroidBeltMesh);

    // Kuiper Belt (31.5 - 47.5 AU)
    const kuiperCount = 1500;
    const iceGeo = new THREE.IcosahedronGeometry(0.17, 0);
    const kuiperMat = new THREE.MeshStandardMaterial({
      color: 0xb8d0ec,
      emissive: 0x223248,
      emissiveIntensity: 0.62,
      roughness: 0.8,
      metalness: 0.06,
    });
    this.kuiperBeltMesh = new THREE.InstancedMesh(iceGeo, kuiperMat, kuiperCount);
    this.kuiperBeltMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.kuiperBeltMesh.frustumCulled = false;

    for (let i = 0; i < kuiperCount; i++) {
      const a = 31.5 + rand() * 16.5;
      const e = rand() * 0.18;
      const inc = (rand() - 0.5) * 22 * DEG2RAD;
      const Omega = rand() * TWO_PI;
      const angle0 = rand() * TWO_PI;
      const omegaSpeed = TWO_PI / (365.25 * Math.pow(a, 1.5));
      const scale = 0.55 + Math.pow(rand(), 2.2) * 2.4;

      this.kuiperSeeds.push({
        a, e, inc, Omega, angle0, omegaSpeed, scale,
        rotX: rand() * TWO_PI,
        rotY: rand() * TWO_PI,
        rotZ: rand() * TWO_PI,
      });

      const shade = 0.55 + rand() * 0.45;
      colorTmp.setRGB(shade * 0.68, shade * 0.78, shade * 0.92);
      this.kuiperBeltMesh.setColorAt(i, colorTmp);
    }
    if (this.kuiperBeltMesh.instanceColor) this.kuiperBeltMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.kuiperBeltMesh);
  }

  private updateBelts(jd: number): void {
    const visible = this.options.showBelts;
    this.asteroidBeltMesh.visible = visible;
    this.kuiperBeltMesh.visible = visible;
    if (!visible) return;

    const dt = jd - 2451545.0;
    const mode = this.options.scaleMode;
    const rockScaleMult = mode === 'true_size' ? 0.35 : mode === 'true_orbit' ? 1.5 : 1.0;

    const updateOneBelt = (mesh: THREE.InstancedMesh, seeds: AsteroidSeed[]) => {
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        const nu = s.angle0 + s.omegaSpeed * dt;
        const rAU = (s.a * (1 - s.e * s.e)) / (1 + s.e * Math.cos(nu));
        const xOrb = rAU * Math.cos(nu);
        const zOrb = -rAU * Math.sin(nu);

        const yTilt = zOrb * Math.sin(s.inc);
        const zTilt = zOrb * Math.cos(s.inc);

        const cosO = Math.cos(s.Omega);
        const sinO = Math.sin(s.Omega);
        const wx = xOrb * cosO - zTilt * sinO;
        const wz = xOrb * sinO + zTilt * cosO;

        mapHeliocentricVec3({ x: wx, y: yTilt, z: wz }, mode, this.tmpV1);
        this.dummyMatrix.position.copy(this.tmpV1);
        this.dummyMatrix.rotation.set(s.rotX + dt * 0.02, s.rotY + dt * 0.03, s.rotZ);
        const sc = s.scale * rockScaleMult;
        this.dummyMatrix.scale.set(sc, sc * 0.78, sc * 0.9);
        this.dummyMatrix.updateMatrix();
        mesh.setMatrixAt(i, this.dummyMatrix.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateOneBelt(this.asteroidBeltMesh, this.asteroidSeeds);
    updateOneBelt(this.kuiperBeltMesh, this.kuiperSeeds);
  }

  private rebuildEclipticGrid(): void {
    while (this.eclipticGridGroup.children.length > 0) {
      const child = this.eclipticGridGroup.children[0];
      this.eclipticGridGroup.remove(child);
      if ((child as THREE.Line).geometry) (child as THREE.Line).geometry.dispose();
    }

    const mode = this.options.scaleMode;
    const auRings = [0.5, 1, 2, 5, 10, 20, 30, 40];
    const ringMat = new THREE.LineBasicMaterial({
      color: 0x3a547a,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const highlightMat = new THREE.LineBasicMaterial({
      color: 0xf5b963,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });

    const maxR = mapHeliocentricDistance(42, mode);

    for (const au of auRings) {
      const r = mapHeliocentricDistance(au, mode);
      const pts: THREE.Vector3[] = [];
      const segs = 128;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * TWO_PI;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      this.eclipticGridGroup.add(new THREE.Line(geo, au === 1 ? highlightMat : ringMat));
    }

    // 12 ecliptic longitude spokes (30 deg intervals, +X = Vernal Equinox 0 deg)
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TWO_PI;
      const pts = [
        new THREE.Vector3(Math.cos(a) * mapHeliocentricDistance(0.35, mode), 0, Math.sin(a) * mapHeliocentricDistance(0.35, mode)),
        new THREE.Vector3(Math.cos(a) * maxR, 0, Math.sin(a) * maxR),
      ];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      this.eclipticGridGroup.add(new THREE.Line(geo, k === 0 ? highlightMat : ringMat));
    }
  }

  private buildBarycenterMarker(): THREE.Group {
    const group = new THREE.Group();
    const mat = new THREE.LineBasicMaterial({ color: 0x58e1ff, transparent: true, opacity: 0.9 });
    const size = 2.8;
    const pts = [
      new THREE.Vector3(-size, 0, 0), new THREE.Vector3(size, 0, 0),
      new THREE.Vector3(0, -size, 0), new THREE.Vector3(0, size, 0),
      new THREE.Vector3(0, 0, -size), new THREE.Vector3(0, 0, size),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    group.add(new THREE.LineSegments(geo, mat));

    const ringPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * TWO_PI;
      ringPts.push(new THREE.Vector3(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4));
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), mat));
    return group;
  }

  /**
   * Ensure every SimulationBody in physics has a corresponding 3D visual & remove deleted custom bodies.
   */
  public syncBodiesWithPhysics(): void {
    const activeIds = new Set(this.physics.bodies.map((b) => b.spec.id));

    // Remove stale visuals (e.g., cleared custom bodies)
    for (const [id, vis] of Array.from(this.visuals.entries())) {
      if (!activeIds.has(id)) {
        this.disposeBodyVisual(vis);
        this.visuals.delete(id);
      }
    }

    // Create missing visuals
    for (const body of this.physics.bodies) {
      if (!this.visuals.has(body.spec.id)) {
        const vis = this.createBodyVisual(body);
        this.visuals.set(body.spec.id, vis);
      }
    }
  }

  private disposeBodyVisual(vis: BodyVisual): void {
    this.scene.remove(vis.root);
    if (vis.orbitLine) this.scene.remove(vis.orbitLine);
    this.scene.remove(vis.trailLine);
    if (vis.velArrow) this.scene.remove(vis.velArrow);
    if (vis.accArrow) this.scene.remove(vis.accArrow);
    vis.labelEl.remove();
  }

  private createBodyVisual(body: SimulationBody): BodyVisual {
    const spec = body.spec;
    const mode = this.options.scaleMode;
    const radius = getBodyVisualRadius(spec, mode);

    const root = new THREE.Group();
    const tiltGroup = new THREE.Group();
    // Apply real axial obliquity tilt
    tiltGroup.rotation.z = spec.obliquityDeg * DEG2RAD;
    root.add(tiltGroup);

    let mesh: THREE.Mesh;
    let sunMat: THREE.ShaderMaterial | undefined;
    let coronaMesh: THREE.Mesh | undefined;
    let coronaMat: THREE.ShaderMaterial | undefined;
    let glowSprite: THREE.Sprite | undefined;
    let cloudsMesh: THREE.Mesh | undefined;
    let atmosphereMesh: THREE.Mesh | undefined;
    let atmosphereMat: THREE.ShaderMaterial | undefined;
    let earthMat: THREE.ShaderMaterial | undefined;
    let ringMesh: THREE.Mesh | undefined;
    let ringMat: THREE.ShaderMaterial | undefined;
    let cometTailGroup: THREE.Group | undefined;
    let ionTailMesh: THREE.Mesh | undefined;
    let dustTailMesh: THREE.Mesh | undefined;

    if (spec.id === 'sun') {
      sunMat = createSunMaterial();
      mesh = new THREE.Mesh(this.unitSphereGeo, sunMat);
      tiltGroup.add(mesh);

      coronaMat = createSunCoronaMaterial();
      coronaMesh = new THREE.Mesh(this.unitSphereGeo, coronaMat);
      coronaMesh.scale.setScalar(1.24);
      root.add(coronaMesh);

      const haloTex = createRadialGlowTexture(
        'rgba(255, 248, 224, 0.92)',
        'rgba(255, 174, 72, 0.36)',
        'rgba(255, 92, 16, 0.0)'
      );
      const spriteMat = new THREE.SpriteMaterial({
        map: haloTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      glowSprite = new THREE.Sprite(spriteMat);
      glowSprite.scale.setScalar(radius * 5.6);
      root.add(glowSprite);
    } else if (spec.id === 'earth') {
      const tex = getPlanetTextures('earth');
      earthMat = createEarthMaterial(tex.map, tex.nightMap!, tex.roughnessMap!);
      mesh = new THREE.Mesh(this.unitSphereGeo, earthMat);
      tiltGroup.add(mesh);

      // Separately rotating translucent cloud layer
      const cloudMat = new THREE.MeshStandardMaterial({
        map: tex.cloudsMap,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        roughness: 0.92,
      });
      cloudsMesh = new THREE.Mesh(this.unitSphereGeo, cloudMat);
      cloudsMesh.scale.setScalar(1.016);
      tiltGroup.add(cloudsMesh);
    } else {
      const tex = getPlanetTextures(spec.id);
      const isMoonOrSmall = spec.category === 'moon' || spec.category === 'comet';
      const mat = new THREE.MeshStandardMaterial({
        map: tex.map,
        bumpMap: tex.bumpMap,
        bumpScale: spec.id === 'mercury' || spec.id === 'moon' || spec.id === 'mars' ? 0.045 : 0.02,
        roughness: spec.category === 'planet' && (spec.id === 'jupiter' || spec.id === 'saturn' || spec.id === 'uranus' || spec.id === 'neptune') ? 0.72 : 0.88,
        metalness: 0.04,
      });
      mesh = new THREE.Mesh(isMoonOrSmall ? this.lowSphereGeo : this.unitSphereGeo, mat);
      if (spec.category === 'comet') {
        // Slightly irregular potato-like comet nucleus (like 1P/Halley 15x8x8 km)
        mesh.scale.set(1.35, 0.82, 0.92);
      }
      tiltGroup.add(mesh);
    }

    // Physical Rayleigh atmospheric halo
    if (spec.atmosphereColorHex) {
      atmosphereMat = createAtmosphereMaterial(
        spec.atmosphereColorHex,
        spec.atmosphereIntensity ?? 0.7
      );
      atmosphereMesh = new THREE.Mesh(this.lowSphereGeo, atmosphereMat);
      atmosphereMesh.scale.setScalar(1.068);
      tiltGroup.add(atmosphereMesh);
    }

    // Planetary Rings (Saturn & Uranus) with real-time planet shadow casting!
    if (spec.hasRings && spec.ringInnerRatio && spec.ringOuterRatio) {
      const ringKind = spec.id === 'uranus' ? 'uranus' : 'saturn';
      const ringTex = createPlanetaryRingTexture(ringKind);
      const ringGeo = new THREE.RingGeometry(spec.ringInnerRatio, spec.ringOuterRatio, 128, 1);
      ringMat = createPlanetaryRingMaterial(ringTex, spec.ringInnerRatio, spec.ringOuterRatio);
      ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      tiltGroup.add(ringMesh);
    }

    // Comet Coma + Dual Anti-Solar Ion Tail & Curved Dust Tail
    if (spec.category === 'comet') {
      const comaTex = createRadialGlowTexture(
        'rgba(210, 252, 255, 0.95)',
        'rgba(105, 224, 255, 0.42)',
        'rgba(55, 160, 255, 0.0)'
      );
      glowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: comaTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glowSprite.scale.setScalar(radius * 7.5);
      root.add(glowSprite);

      cometTailGroup = new THREE.Group();
      const createTailCone = (colorHex: string, opacity: number, widthRatio: number) => {
        // Cone with tip at origin extending along +Z
        const geo = new THREE.ConeGeometry(widthRatio, 1, 20, 1, true);
        geo.translate(0, -0.5, 0);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.ShaderMaterial({
          uniforms: {
            uColor: { value: new THREE.Color(colorHex) },
            uOpacity: { value: opacity },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          vertexShader: /* glsl */ `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: /* glsl */ `
            uniform vec3 uColor;
            uniform float uOpacity;
            varying vec2 vUv;
            void main() {
              // Fade cleanly from coma tip (vUv.y = 1) down to wispy tail end (vUv.y = 0)
              float along = pow(clamp(vUv.y, 0.0, 1.0), 1.75);
              float alpha = along * uOpacity;
              gl_FragColor = vec4(uColor * (1.2 * alpha), alpha);
            }
          `,
        });
        return new THREE.Mesh(geo, mat);
      };

      ionTailMesh = createTailCone('#6be8ff', 0.65, 0.07);
      dustTailMesh = createTailCone('#ffe2b0', 0.42, 0.16);
      cometTailGroup.add(ionTailMesh);
      cometTailGroup.add(dustTailMesh);
      root.add(cometTailGroup);
    }

    // Invisible larger raycast hit sphere for effortless clicking
    const hitMesh = new THREE.Mesh(
      this.hitSphereGeo,
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.userData.bodyId = spec.id;
    hitMesh.scale.setScalar(Math.max(1.35, 2.2 / Math.max(radius, 0.25)));
    root.add(hitMesh);

    tiltGroup.scale.setScalar(radius);
    if (coronaMesh) coronaMesh.scale.setScalar(radius * 1.24);
    this.scene.add(root);

    // Analytic Reference Orbit Line
    let orbitLine: THREE.Line | undefined;
    if (spec.elements) {
      orbitLine = this.createOrbitLine(spec);
      this.scene.add(orbitLine);
    }

    // Live N-Body Trail Line (fading gradient ribbon)
    const maxTrail = 600;
    const trailPositions = new Float32Array(maxTrail * 3);
    const trailColors = new Float32Array(maxTrail * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
    trailGeo.setDrawRange(0, 0);
    const trailMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    trailLine.frustumCulled = false;
    this.scene.add(trailLine);

    // Velocity (cyan) & Acceleration (amber) vectors for heliocentric bodies
    let velArrow: THREE.ArrowHelper | undefined;
    let accArrow: THREE.ArrowHelper | undefined;
    if (spec.category !== 'moon' && spec.id !== 'sun') {
      velArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 4, 0x54e1ff, 0.9, 0.5);
      accArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 4, 0xf7a440, 0.9, 0.5);
      velArrow.visible = false;
      accArrow.visible = false;
      this.scene.add(velArrow);
      this.scene.add(accArrow);
    }

    // Floating 2D Screen-Space HTML Observatory Label
    const labelEl = document.createElement('button');
    labelEl.className = `body-label body-label--${spec.category}`;
    labelEl.type = 'button';
    labelEl.innerHTML = `<span class="body-label__dot" style="background:${spec.colorHex}"></span><span class="body-label__name">${spec.nameZh}</span>`;
    labelEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.focusBody(spec.id);
      this.onBodySelectCallback(spec.id);
    });
    this.labelLayer.appendChild(labelEl);

    return {
      id: spec.id,
      root,
      tiltGroup,
      mesh,
      hitMesh,
      cloudsMesh,
      atmosphereMesh,
      atmosphereMat,
      earthMat,
      ringMesh,
      ringMat,
      sunMat,
      coronaMesh,
      coronaMat,
      glowSprite,
      cometTailGroup,
      ionTailMesh,
      dustTailMesh,
      orbitLine,
      trailLine,
      trailPositions,
      trailColors,
      velArrow,
      accArrow,
      labelEl,
      baseRadius: radius,
    };
  }

  private createOrbitLine(spec: CelestialBodySpec): THREE.Line {
    const geo = new THREE.BufferGeometry();
    const isComet = spec.category === 'comet';
    const isMoon = spec.category === 'moon';
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color(spec.orbitColorHex),
      transparent: true,
      opacity: isMoon ? 0.24 : isComet ? 0.36 : 0.26,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    this.updateOrbitGeometry(line, spec);
    return line;
  }

  private updateOrbitGeometry(line: THREE.Line, spec: CelestialBodySpec): void {
    if (!spec.elements) return;
    const segs = spec.category === 'comet' ? 320 : spec.category === 'moon' ? 96 : 220;
    const rawPts = sampleKeplerOrbit(spec.elements, segs);
    const mode = this.options.scaleMode;

    let mapped: THREE.Vector3[];
    if (spec.category === 'moon' && spec.parentId) {
      const parent = this.physics.bodyMap.get(spec.parentId);
      if (parent) {
        const fakeMoon = { relPos: { x: 0, y: 0, z: 0 } } as SimulationBody;
        mapped = rawPts.map((p) => {
          fakeMoon.relPos = p;
          return mapMoonRelativeVec3(fakeMoon, parent.spec, mode, new THREE.Vector3());
        });
      } else {
        mapped = rawPts.map((p) => new THREE.Vector3(p.x, p.y, p.z));
      }
    } else {
      mapped = rawPts.map((p) => mapHeliocentricVec3(p, mode, new THREE.Vector3()));
    }

    line.geometry.dispose();
    line.geometry = new THREE.BufferGeometry().setFromPoints(mapped);
  }

  public setScaleMode(mode: ScaleMode): void {
    if (this.options.scaleMode === mode) return;
    this.options.scaleMode = mode;

    // Rescale all bodies, hit spheres, rings, corona, and rebuild orbits & ecliptic grid
    for (const body of this.physics.bodies) {
      const vis = this.visuals.get(body.spec.id);
      if (!vis) continue;
      const r = getBodyVisualRadius(body.spec, mode);
      vis.baseRadius = r;
      vis.tiltGroup.scale.setScalar(r);
      vis.hitMesh.scale.setScalar(Math.max(1.35, 2.2 / Math.max(r, 0.25)));
      if (vis.coronaMesh) vis.coronaMesh.scale.setScalar(r * 1.24);
      if (vis.glowSprite) {
        vis.glowSprite.scale.setScalar(body.spec.id === 'sun' ? r * 5.6 : r * 7.5);
      }
      if (vis.orbitLine) {
        this.updateOrbitGeometry(vis.orbitLine, body.spec);
      }
    }

    this.rebuildEclipticGrid();
    this.focusBody(this.focusedBodyId);
  }

  public focusBody(bodyId: string, instant = false): void {
    const body = this.physics.bodyMap.get(bodyId);
    const vis = this.visuals.get(bodyId);
    if (!body || !vis) return;

    this.focusedBodyId = bodyId;
    this.updateBodyTransforms(0); // ensure target position is up-to-date
    const targetPos = vis.root.position.clone();
    const dist = getFocusCameraDistance(body.spec, this.options.scaleMode);

    let desiredCamPos: THREE.Vector3;
    if (bodyId === 'sun' && this.options.scaleMode === 'observatory') {
      desiredCamPos = targetPos.clone().add(new THREE.Vector3(0, 56, 108));
    } else if (bodyId === 'sun' && this.options.scaleMode === 'true_orbit') {
      desiredCamPos = targetPos.clone().add(new THREE.Vector3(0, 145, 265));
    } else if (this.options.cameraMode === 'top_down') {
      desiredCamPos = targetPos.clone().add(new THREE.Vector3(0, dist * 2.2, 0.01));
    } else {
      // Aesthetic three-quarter illuminated observatory angle!
      const toSun = this.sunScenePos.clone().sub(targetPos);
      if (toSun.lengthSq() < 0.01) toSun.set(0.4, 0.2, 1.0);
      toSun.normalize();
      const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), toSun).normalize();
      const offsetDir = toSun.multiplyScalar(0.58).add(side.multiplyScalar(0.76)).add(new THREE.Vector3(0, 0.38, 0)).normalize();
      desiredCamPos = targetPos.clone().add(offsetDir.multiplyScalar(dist));
    }

    if (instant) {
      this.camera.position.copy(desiredCamPos);
      this.controls.target.copy(targetPos);
      this.camTransition.active = false;
      this.prevFocusPos.copy(targetPos);
      this.hasPrevFocus = true;
      return;
    }

    this.camTransition.active = true;
    this.camTransition.elapsed = 0;
    this.camTransition.duration = 1.1;
    this.camTransition.startPos.copy(this.camera.position);
    this.camTransition.endPos.copy(desiredCamPos);
    this.camTransition.startTarget.copy(this.controls.target);
    this.camTransition.endTarget.copy(targetPos);
    this.prevFocusPos.copy(targetPos);
    this.hasPrevFocus = true;
  }

  public resetOverview(): void {
    this.focusedBodyId = 'sun';
    this.focusBody('sun', false);
  }

  public setCameraMode(mode: CameraMode): void {
    this.options.cameraMode = mode;
    if (mode === 'top_down') {
      const vis = this.visuals.get(this.focusedBodyId);
      const target = vis ? vis.root.position.clone() : new THREE.Vector3();
      const curDist = Math.max(25, this.camera.position.distanceTo(target));
      this.camTransition.active = true;
      this.camTransition.elapsed = 0;
      this.camTransition.duration = 0.9;
      this.camTransition.startPos.copy(this.camera.position);
      this.camTransition.endPos.copy(target).add(new THREE.Vector3(0, curDist, 0.01));
      this.camTransition.startTarget.copy(this.controls.target);
      this.camTransition.endTarget.copy(target);
    }
  }

  /**
   * Per-frame scene update + render pass.
   */
  public render(realDtSec: number): void {
    this.elapsedRealTime += realDtSec;
    this.syncBodiesWithPhysics();

    // Update shader clocks
    this.starMaterial.uniforms.uTime.value = this.elapsedRealTime;
    this.gravityWellMat.uniforms.uTime.value = this.elapsedRealTime;

    // Update all celestial positions, rotations, shaders, tails, trails, and vectors
    this.updateBodyTransforms(realDtSec);
    this.updateBelts(this.physics.julianDate);
    this.updateGravityWell();
    this.updateKeplerSweepVisuals();

    // Toggle auxiliary layers
    this.eclipticGridGroup.visible = this.options.showEclipticGrid;
    this.barycenterGroup.visible = this.options.showBarycenter;
    if (this.options.showBarycenter) {
      // Barycenter sits at (0,0,0) in physics; show subtle pulse
      this.barycenterGroup.position.set(0, 0, 0);
      this.barycenterGroup.rotation.y = this.elapsedRealTime * 0.4;
    }

    // Update camera tracking & smooth transitions
    this.updateCamera(realDtSec);
    this.controls.update();

    // Render with HDR bloom post-processing
    this.composer.render();

    // Project 2D screen-space labels
    this.updateLabels();
  }

  private updateBodyTransforms(realDtSec: number): void {
    const mode = this.options.scaleMode;
    const sunBody = this.physics.bodyMap.get('sun');

    if (sunBody) {
      mapHeliocentricVec3(sunBody.pos, mode, this.sunScenePos);
      this.sunLight.position.copy(this.sunScenePos);
    }

    // First pass: heliocentric bodies
    for (const body of this.physics.bodies) {
      if (body.spec.category === 'moon') continue;
      const vis = this.visuals.get(body.spec.id);
      if (!vis) continue;

      mapHeliocentricVec3(body.pos, mode, vis.root.position);
      vis.mesh.rotation.y = body.rotationAngle;
      if (vis.cloudsMesh) {
        vis.cloudsMesh.rotation.y = body.rotationAngle * 1.14 + this.elapsedRealTime * 0.012;
      }

      // Sun shader uniforms & mass-dependent scale feedback
      if (vis.sunMat) {
        vis.sunMat.uniforms.uTime.value = this.elapsedRealTime;
        vis.sunMat.uniforms.uMassScale.value = this.physics.solarMassMultiplier;
        const massVisualScale = Math.pow(this.physics.solarMassMultiplier, 0.22);
        vis.tiltGroup.scale.setScalar(vis.baseRadius * massVisualScale);
        if (vis.coronaMesh) vis.coronaMesh.scale.setScalar(vis.baseRadius * 1.24 * massVisualScale);
        if (vis.coronaMat) {
          vis.coronaMat.uniforms.uTime.value = this.elapsedRealTime;
          vis.coronaMat.uniforms.uMassScale.value = this.physics.solarMassMultiplier;
        }
      }

      // Earth shader, Atmosphere & Ring shadow uniforms
      if (vis.earthMat) {
        vis.earthMat.uniforms.uSunPosition.value.copy(this.sunScenePos);
      }
      if (vis.atmosphereMat) {
        vis.atmosphereMat.uniforms.uSunPosition.value.copy(this.sunScenePos);
      }
      if (vis.ringMat) {
        vis.ringMat.uniforms.uSunPosition.value.copy(this.sunScenePos);
        vis.ringMat.uniforms.uPlanetPosition.value.copy(vis.root.position);
        vis.ringMat.uniforms.uPlanetRadius.value = vis.baseRadius;
      }

      // Comet dual tails: Ion tail strictly anti-solar, Dust tail curved between anti-solar & -velocity
      if (vis.cometTailGroup && vis.ionTailMesh && vis.dustTailMesh) {
        const distAU = Math.max(0.35, body.telemetry.distanceAU);
        // Solar radiation intensity scales inversely with heliocentric distance
        const activity = THREE.MathUtils.clamp(2.8 / Math.pow(distAU, 1.15), 0.12, 3.6);
        const tailLen = (2.8 + activity * 6.8) * (mode === 'true_orbit' ? 1.8 : 1.0);

        // Anti-solar unit direction
        this.tmpV1.copy(vis.root.position).sub(this.sunScenePos).normalize();
        // Opposite velocity direction for dust tail lag
        this.tmpV2.set(-body.vel.x, -body.vel.y, -body.vel.z);
        if (this.tmpV2.lengthSq() > 1e-12) this.tmpV2.normalize();
        else this.tmpV2.copy(this.tmpV1);

        // Blend dust tail ~26% toward trailing velocity vector
        this.tmpV3.copy(this.tmpV1).multiplyScalar(0.76).addScaledVector(this.tmpV2, 0.24).normalize();

        vis.ionTailMesh.lookAt(vis.root.position.clone().add(this.tmpV1));
        vis.ionTailMesh.scale.set(1 + activity * 0.45, 1 + activity * 0.45, tailLen);

        vis.dustTailMesh.lookAt(vis.root.position.clone().add(this.tmpV3));
        vis.dustTailMesh.scale.set(1.2 + activity * 0.65, 1.2 + activity * 0.65, tailLen * 0.72);

        if (vis.glowSprite) {
          vis.glowSprite.scale.setScalar(vis.baseRadius * (4.5 + activity * 4.2));
        }
      }

      // Orbit visibility (highlight focused planet's orbit)
      if (vis.orbitLine) {
        // Hide static analytic reference ellipse if solar mass changed from 1.0 (N-body trails tell the true story!)
        const massPerturbed = Math.abs(this.physics.solarMassMultiplier - 1.0) > 0.02;
        vis.orbitLine.visible = this.options.showOrbits && !massPerturbed;
        const mat = vis.orbitLine.material as THREE.LineBasicMaterial;
        const isFocused = this.focusedBodyId === body.spec.id;
        mat.opacity = isFocused ? 0.68 : body.spec.category === 'comet' ? 0.34 : 0.22;
      }

      // Live N-Body Trajectory Trail
      this.updateTrail(body, vis, mode);

      // Velocity & Gravitational Acceleration 3D Vectors
      if (vis.velArrow && vis.accArrow) {
        const showVec = this.options.showVectors;
        vis.velArrow.visible = showVec;
        vis.accArrow.visible = showVec;
        if (showVec) {
          const vMag = Math.hypot(body.vel.x, body.vel.y, body.vel.z);
          if (vMag > 1e-10) {
            this.tmpV1.set(body.vel.x / vMag, body.vel.y / vMag, body.vel.z / vMag);
            const vLen = THREE.MathUtils.clamp(Math.sqrt(body.telemetry.speedKms) * 1.35, 2.2, 11.5);
            vis.velArrow.position.copy(vis.root.position);
            vis.velArrow.setDirection(this.tmpV1);
            vis.velArrow.setLength(vLen, Math.min(1.2, vLen * 0.22), 0.45);
          }

          const aMag = Math.hypot(body.acc.x, body.acc.y, body.acc.z);
          if (aMag > 1e-12) {
            this.tmpV2.set(body.acc.x / aMag, body.acc.y / aMag, body.acc.z / aMag);
            const aLen = THREE.MathUtils.clamp(Math.pow(body.telemetry.accelMs2 * 1000, 0.35) * 2.2, 1.8, 10.5);
            vis.accArrow.position.copy(vis.root.position);
            vis.accArrow.setDirection(this.tmpV2);
            vis.accArrow.setLength(aLen, Math.min(1.2, aLen * 0.22), 0.45);
          }
        }
      }
    }

    // Second pass: natural satellites (moons) relative to their parent planet's rendered position
    for (const moon of this.physics.bodies) {
      if (moon.spec.category !== 'moon' || !moon.spec.parentId) continue;
      const vis = this.visuals.get(moon.spec.id);
      const parentBody = this.physics.bodyMap.get(moon.spec.parentId);
      const parentVis = this.visuals.get(moon.spec.parentId);
      if (!vis || !parentBody || !parentVis) continue;

      mapMoonRelativeVec3(moon, parentBody.spec, mode, this.tmpV1);
      vis.root.position.copy(parentVis.root.position).add(this.tmpV1);

      // Tidal locking for Earth's Moon & Galilean moons: face parent planet
      if (moon.spec.id === 'moon' || moon.spec.parentId === 'jupiter') {
        vis.mesh.rotation.y = Math.atan2(-this.tmpV1.z, this.tmpV1.x) + Math.PI;
      } else {
        vis.mesh.rotation.y = moon.rotationAngle;
      }

      if (vis.atmosphereMat) {
        vis.atmosphereMat.uniforms.uSunPosition.value.copy(this.sunScenePos);
      }

      if (vis.orbitLine) {
        vis.orbitLine.position.copy(parentVis.root.position);
        const camDistToParent = this.camera.position.distanceTo(parentVis.root.position);
        vis.orbitLine.visible = this.options.showOrbits && camDistToParent < 45;
      }

      // Moon trails only shown when inspecting parent or moon closely
      const camDistToParent = this.camera.position.distanceTo(parentVis.root.position);
      vis.trailLine.visible = this.options.showTrails && camDistToParent < 42;
      if (vis.trailLine.visible) {
        this.updateMoonTrail(moon, parentBody.spec, parentVis.root.position, vis, mode);
      }
    }

    void realDtSec;
  }

  private updateTrail(body: SimulationBody, vis: BodyVisual, mode: ScaleMode): void {
    const show = this.options.showTrails && body.trail.length > 1;
    vis.trailLine.visible = show;
    if (!show) return;

    const pts = body.trail;
    const count = Math.min(pts.length, 600);
    const col = new THREE.Color(body.spec.orbitColorHex);

    for (let i = 0; i < count; i++) {
      const p = pts[pts.length - count + i];
      mapHeliocentricVec3(p, mode, this.tmpV1);
      vis.trailPositions[i * 3] = this.tmpV1.x;
      vis.trailPositions[i * 3 + 1] = this.tmpV1.y;
      vis.trailPositions[i * 3 + 2] = this.tmpV1.z;

      const fade = Math.pow(i / Math.max(1, count - 1), 1.85);
      vis.trailColors[i * 3] = col.r * fade;
      vis.trailColors[i * 3 + 1] = col.g * fade;
      vis.trailColors[i * 3 + 2] = col.b * fade;
    }

    const geo = vis.trailLine.geometry;
    geo.setDrawRange(0, count);
    (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }

  private updateMoonTrail(
    moon: SimulationBody,
    parentSpec: CelestialBodySpec,
    parentScenePos: THREE.Vector3,
    vis: BodyVisual,
    mode: ScaleMode
  ): void {
    const pts = moon.trail;
    const count = Math.min(pts.length, 600);
    if (count < 2) {
      vis.trailLine.geometry.setDrawRange(0, 0);
      return;
    }

    const col = new THREE.Color(moon.spec.orbitColorHex);
    const fakeMoon = { relPos: { x: 0, y: 0, z: 0 } } as SimulationBody;

    for (let i = 0; i < count; i++) {
      fakeMoon.relPos = pts[pts.length - count + i];
      mapMoonRelativeVec3(fakeMoon, parentSpec, mode, this.tmpV1);
      this.tmpV1.add(parentScenePos);
      vis.trailPositions[i * 3] = this.tmpV1.x;
      vis.trailPositions[i * 3 + 1] = this.tmpV1.y;
      vis.trailPositions[i * 3 + 2] = this.tmpV1.z;

      const fade = Math.pow(i / Math.max(1, count - 1), 1.8);
      vis.trailColors[i * 3] = col.r * fade;
      vis.trailColors[i * 3 + 1] = col.g * fade;
      vis.trailColors[i * 3 + 2] = col.b * fade;
    }

    const geo = vis.trailLine.geometry;
    geo.setDrawRange(0, count);
    (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }

  private updateGravityWell(): void {
    this.gravityWellMesh.visible = this.options.showGravityWell;
    if (!this.options.showGravityWell) return;

    const primary = this.physics.getHeliocentricBodies();
    const posArr = this.gravityWellMat.uniforms.uSourcesPos.value as THREE.Vector3[];
    const weightArr = this.gravityWellMat.uniforms.uSourcesWeight.value as number[];

    let count = 0;
    for (let i = 0; i < primary.length && count < MAX_GRAVITY_SOURCES; i++) {
      const b = primary[i];
      const vis = this.visuals.get(b.spec.id);
      if (!vis) continue;
      posArr[count].copy(vis.root.position);
      // Logarithmic perceptual mass weight so Jupiter/Saturn/Earth wells are visible alongside the massive Sun
      if (b.spec.id === 'sun') {
        weightArr[count] = 15.0 * this.physics.solarMassMultiplier;
      } else {
        const massRatio = Math.max(1e-10, b.massSolar);
        weightArr[count] = Math.max(0.35, (Math.log10(massRatio) + 10.5) * 0.42);
      }
      count++;
    }
    this.gravityWellMat.uniforms.uSourceCount.value = count;
    const scaleFactor = this.options.scaleMode === 'true_orbit' ? 3.2 : 1.0;
    this.gravityWellMesh.scale.set(scaleFactor, 1, scaleFactor);
    this.gravityWellMat.uniforms.uMaxRadius.value = 260 * scaleFactor;
  }

  private updateKeplerSweepVisuals(): void {
    // Clear previous frame wedge meshes
    while (this.keplerSweepGroup.children.length > 0) {
      const child = this.keplerSweepGroup.children[0] as THREE.Mesh;
      this.keplerSweepGroup.remove(child);
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
    }

    if (!this.options.showKeplerArea) {
      this.physics.setSweepBody(null);
      return;
    }

    const focusBody = this.physics.bodyMap.get(this.focusedBodyId);
    const targetId =
      focusBody && focusBody.spec.id !== 'sun' && focusBody.spec.category !== 'moon'
        ? focusBody.spec.id
        : 'mercury';
    this.physics.setSweepBody(targetId);

    const mode = this.options.scaleMode;
    const wedges = this.physics.sweepWedges;

    wedges.forEach((wedge, idx) => {
      if (wedge.points.length < 2) return;
      const verts: number[] = [];
      const sunP = this.sunScenePos;

      for (let i = 0; i < wedge.points.length - 1; i++) {
        mapHeliocentricVec3(wedge.points[i], mode, this.tmpV1);
        mapHeliocentricVec3(wedge.points[i + 1], mode, this.tmpV2);
        verts.push(
          sunP.x, sunP.y, sunP.z,
          this.tmpV1.x, this.tmpV1.y, this.tmpV1.z,
          this.tmpV2.x, this.tmpV2.y, this.tmpV2.z
        );
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      const isEven = idx % 2 === 0;
      const mat = new THREE.MeshBasicMaterial({
        color: isEven ? 0xf5b963 : 0x58d8ff,
        transparent: true,
        opacity: 0.22 + (idx / Math.max(1, wedges.length)) * 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.keplerSweepGroup.add(new THREE.Mesh(geo, mat));
    });
  }

  private updateCamera(realDtSec: number): void {
    const focusVis = this.visuals.get(this.focusedBodyId);
    if (!focusVis) return;

    const currentFocusPos = focusVis.root.position;

    if (this.camTransition.active) {
      this.camTransition.elapsed += realDtSec;
      const rawT = Math.min(1, this.camTransition.elapsed / this.camTransition.duration);
      // Smooth quintic ease-in-out
      const t = rawT < 0.5 ? 16 * rawT * rawT * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 5) / 2;

      // Account for body motion during transition!
      const deltaMove = this.hasPrevFocus
        ? this.tmpV1.copy(currentFocusPos).sub(this.prevFocusPos)
        : this.tmpV1.set(0, 0, 0);
      this.camTransition.endTarget.add(deltaMove);
      this.camTransition.endPos.add(deltaMove);

      this.camera.position.lerpVectors(this.camTransition.startPos, this.camTransition.endPos, t);
      this.controls.target.lerpVectors(this.camTransition.startTarget, this.camTransition.endTarget, t);

      if (rawT >= 1) {
        this.camTransition.active = false;
      }
    } else if (this.hasPrevFocus) {
      // Co-moving frame tracking: translate camera + target smoothly with moving planet
      const delta = this.tmpV1.copy(currentFocusPos).sub(this.prevFocusPos);
      this.camera.position.add(delta);
      this.controls.target.add(delta);

      if (this.options.cameraMode === 'sun_locked' && this.focusedBodyId !== 'sun') {
        const dist = this.camera.position.distanceTo(currentFocusPos);
        const toSun = this.tmpV2.copy(this.sunScenePos).sub(currentFocusPos).normalize();
        const side = this.tmpV3.crossVectors(new THREE.Vector3(0, 1, 0), toSun).normalize();
        const desiredDir = toSun.multiplyScalar(0.62).addScaledVector(side, 0.72).add(new THREE.Vector3(0, 0.3, 0)).normalize();
        const desiredPos = currentFocusPos.clone().addScaledVector(desiredDir, dist);
        this.camera.position.lerp(desiredPos, Math.min(1, realDtSec * 3.5));
      }
    }

    this.prevFocusPos.copy(currentFocusPos);
    this.hasPrevFocus = true;
  }

  private updateLabels(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    for (const body of this.physics.bodies) {
      const vis = this.visuals.get(body.spec.id);
      if (!vis) continue;

      if (!this.options.showLabels) {
        vis.labelEl.style.opacity = '0';
        vis.labelEl.style.pointerEvents = 'none';
        continue;
      }

      // Hide moon labels when camera is far from parent planet to prevent clutter
      if (body.spec.category === 'moon' && body.spec.parentId) {
        const parentVis = this.visuals.get(body.spec.parentId);
        const camDist = parentVis ? this.camera.position.distanceTo(parentVis.root.position) : 999;
        if (camDist > 34 && this.focusedBodyId !== body.spec.id) {
          vis.labelEl.style.opacity = '0';
          vis.labelEl.style.pointerEvents = 'none';
          continue;
        }
      }

      this.tmpV1.copy(vis.root.position);
      this.tmpV1.y += vis.baseRadius * 1.25 + 0.35;
      this.tmpV1.project(this.camera);

      // Behind camera or outside screen bounds
      if (this.tmpV1.z > 1 || this.tmpV1.z < -1 || Math.abs(this.tmpV1.x) > 1.05 || Math.abs(this.tmpV1.y) > 1.05) {
        vis.labelEl.style.opacity = '0';
        vis.labelEl.style.pointerEvents = 'none';
        continue;
      }

      const sx = (this.tmpV1.x * 0.5 + 0.5) * width;
      const sy = (-this.tmpV1.y * 0.5 + 0.5) * height;
      const isFocused = body.spec.id === this.focusedBodyId;
      const camDist = this.camera.position.distanceTo(vis.root.position);

      // Hide label if focused & zoomed close (already shown in telemetry panel), or colliding with top/bottom HUD chrome
      const zoomedCloseOnFocused = isFocused && body.spec.id !== 'sun' && camDist < vis.baseRadius * 12;
      const inHudMargin = sy < 68 || sy > height - 84 || sx < 24 || sx > width - 24;
      if (zoomedCloseOnFocused || inHudMargin) {
        vis.labelEl.style.opacity = '0';
        vis.labelEl.style.pointerEvents = 'none';
        continue;
      }

      vis.labelEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      vis.labelEl.style.opacity = isFocused ? '1' : '0.86';
      vis.labelEl.style.pointerEvents = 'auto';
      vis.labelEl.classList.toggle('is-active', isFocused);
    }
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.set(e.clientX, e.clientY);
    // Cancel camera fly-to if user grabs the canvas
    if (this.camTransition.active) {
      this.camTransition.active = false;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (moved > 5) return; // Was a drag, not a click

    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);

    const hitTargets: THREE.Object3D[] = [];
    for (const vis of this.visuals.values()) {
      hitTargets.push(vis.hitMesh);
    }
    const intersects = this.raycaster.intersectObjects(hitTargets, false);
    if (intersects.length > 0) {
      const bodyId = intersects[0].object.userData.bodyId as string | undefined;
      if (bodyId) {
        this.focusBody(bodyId);
        this.onBodySelectCallback(bodyId);
      }
    }
  };

  private handleResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);
    this.starMaterial.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
  };

  public dispose(): void {
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
