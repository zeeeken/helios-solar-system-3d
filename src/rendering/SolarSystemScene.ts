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
  createAuroraMaterial,
  createCloudLayerMaterial,
  createDistantBlackHoleMaterial,
  createDistantGalaxyMaterial,
  createEarthMaterial,
  createGravityWellGeometry,
  createGravityWellMaterial,
  createMilkyWayMaterial,
  createNebulaCloudMaterial,
  createParticleStreamMaterial,
  createPlanetaryRingMaterial,
  createRingParticlesMaterial,
  createSolarProminenceMaterial,
  createSolarWindMaterial,
  createStarfieldMaterial,
  createSunCoronaMaterial,
  createSunMaterial,
  createSurfacePlumeMaterial,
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
  showEffects: boolean;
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
  cloudMat?: THREE.ShaderMaterial;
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
  // Bespoke per-body particle, aurora, prominence & mist layers
  fxGroup: THREE.Group;
  fxShaderMats: THREE.ShaderMaterial[];
  ringParticleMats: THREE.ShaderMaterial[];
  solarWindMat?: THREE.ShaderMaterial;
  ionStreamMat?: THREE.ShaderMaterial;
  dustStreamMat?: THREE.ShaderMaterial;
  sodiumTailMat?: THREE.ShaderMaterial;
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
    showEffects: true,
    showVectors: false,
    showKeplerArea: false,
    showBarycenter: false,
    cameraMode: 'free',
  };

  private visuals = new Map<string, BodyVisual>();
  private sunLight: THREE.PointLight;
  private starMaterial: THREE.ShaderMaterial;
  private milkyWayMat: THREE.ShaderMaterial;
  private cosmosShaderMats: THREE.ShaderMaterial[] = [];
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

    // Lighting: True solar point light (decay = 0 so outer ice giants remain properly lit) + subtle deep-cosmos fill
    this.sunLight = new THREE.PointLight(0xfff5e4, 2.78, 0, 0);
    this.scene.add(this.sunLight);
    const ambient = new THREE.AmbientLight(0x263558, 0.35);
    this.scene.add(ambient);

    // Deep-space backdrop: Sculpted Milky Way & Nebula Dome + Distant Galaxies + Supermassive Black Hole + 16,500 Parallax Stars
    this.milkyWayMat = createMilkyWayMaterial();
    const milkyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(8600, 56, 36),
      this.milkyWayMat
    );
    milkyMesh.renderOrder = -5;
    this.scene.add(milkyMesh);

    this.starMaterial = createStarfieldMaterial();
    this.buildStarfield();
    this.buildDeepCosmos();

    // Spacetime curvature gravity well mesh (high-density polar-curved relativistic fabric)
    this.gravityWellMat = createGravityWellMaterial();
    const wellGeo = createGravityWellGeometry(240, 176, 224);
    this.gravityWellMesh = new THREE.Mesh(wellGeo, this.gravityWellMat);
    // Vertices are placed procedurally in the shader around the live Sun position
    this.gravityWellMesh.frustumCulled = false;
    // Draw before other transparent layers so additive glows (corona, trails) sit on top of the dark void
    this.gravityWellMesh.renderOrder = -1;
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
    const count = 16500;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    // Real Harvard spectral class RGB palette (O, B, A, F, G, K, M)
    const spectralPalette = [
      new THREE.Color('#8fb2ff'), // O/B sapphire blue-white
      new THREE.Color('#c8d9ff'), // A ice white-blue
      new THREE.Color('#f7f8ff'), // F pure starlight white
      new THREE.Color('#fff2e0'), // G solar warm white
      new THREE.Color('#ffcf99'), // K golden amber
      new THREE.Color('#ffb58a'), // M soft ember orange-red
    ];

    const galInc = 60.2 * DEG2RAD;
    const cosI = Math.cos(galInc);
    const sinI = Math.sin(galInc);

    // 4 deep-space star clusters (Pleiades sapphire, Omega Centauri gold, Jewel Box, Perseus)
    const clusters = [
      { dir: new THREE.Vector3(-0.62, 0.34, -0.71).normalize(), spread: 0.055, color: new THREE.Color('#a6ccff'), dist: 3600 },
      { dir: new THREE.Vector3(0.55, -0.28, -0.78).normalize(), spread: 0.042, color: new THREE.Color('#ffe0ad'), dist: 4200 },
      { dir: new THREE.Vector3(0.32, 0.58, 0.75).normalize(), spread: 0.05, color: new THREE.Color('#b8e4ff'), dist: 4800 },
      { dir: new THREE.Vector3(-0.48, -0.52, 0.70).normalize(), spread: 0.048, color: new THREE.Color('#ffd0a6'), dist: 4500 },
    ];

    let seed = 987654321;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const clusterCount = 1200;

    for (let i = 0; i < count; i++) {
      let ex: number, ey: number, ez: number;
      let dist: number;
      let col: THREE.Color;
      let size: number;

      if (i < clusterCount) {
        // Dense globular & open star clusters for jewel-like spatial landmarks
        const cl = clusters[i % clusters.length];
        const gaussX = (rand() + rand() + rand() - 1.5) * cl.spread;
        const gaussY = (rand() + rand() + rand() - 1.5) * cl.spread;
        const gaussZ = (rand() + rand() + rand() - 1.5) * cl.spread;
        const vx = cl.dir.x + gaussX;
        const vy = cl.dir.y + gaussY;
        const vz = cl.dir.z + gaussZ;
        const invLen = 1 / Math.hypot(vx, vy, vz);
        ex = vx * invLen;
        ey = vy * invLen;
        ez = vz * invLen;
        dist = cl.dist + (rand() - 0.5) * 450;
        col = cl.color;
        size = rand() > 0.92 ? 4.4 + rand() * 3.2 : 1.3 + Math.pow(rand(), 1.9) * 2.4;
      } else {
        // 46% concentrated along the Milky Way plane, 54% isotropic deep cosmos
        const inBand = i < clusterCount + (count - clusterCount) * 0.46;
        const theta = rand() * TWO_PI;
        let gx: number, gy: number, gz: number;

        if (inBand) {
          const gauss = (rand() + rand() + rand() - 1.5) * 0.22;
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
        ex = gx;
        ey = gy * cosI + gz * sinI;
        ez = -gy * sinI + gz * cosI;

        // Wide radial parallax shells (1,700 -> 7,400 units) for palpable 3D depth when orbiting!
        dist = 1750 + Math.pow(rand(), 0.72) * 5650;

        // Realistic stellar luminosity distribution (top ~0.8% trigger subtle 4-point diffraction spikes)
        const magRoll = rand();
        size =
          magRoll > 0.992
            ? 6.5 + rand() * 4.5
            : magRoll > 0.94
              ? 3.4 + rand() * 2.4
              : 1.05 + Math.pow(rand(), 2.3) * 2.3;

        const cIdx = Math.min(
          spectralPalette.length - 1,
          Math.floor(Math.pow(rand(), 1.32) * spectralPalette.length)
        );
        col = spectralPalette[cIdx];
      }

      positions[i * 3] = ex * dist;
      positions[i * 3 + 1] = ey * dist;
      positions[i * 3 + 2] = ez * dist;
      sizes[i] = size;
      phases[i] = rand() * TWO_PI;

      const brightness = 0.48 + Math.pow(rand(), 1.65) * 0.52;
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
    stars.renderOrder = -4;
    this.scene.add(stars);
  }

  /**
   * Populate the deep cosmos beyond the Solar System with distant spiral/lenticular galaxies,
   * an enigmatic Gargantua-style distant supermassive black hole, and staggered 3D parallax
   * nebula dust veils for cosmic spatial scale and mystery.
   */
  private buildDeepCosmos(): void {
    const cosmosGroup = new THREE.Group();
    const planeGeo = new THREE.PlaneGeometry(1, 1);

    // 1. Distant Supermassive Black Hole (Gargantua / M87* style, framed in upper-right deep sky on default vista)
    const bhMat = createDistantBlackHoleMaterial();
    this.cosmosShaderMats.push(bhMat);
    const bhMesh = new THREE.Mesh(planeGeo, bhMat);
    bhMesh.position.set(1080, -490, -3150);
    bhMesh.scale.set(580, 580, 1);
    bhMesh.lookAt(0, 0, 0);
    bhMesh.renderOrder = -2;
    cosmosGroup.add(bhMesh);

    // 2. Distant Spiral & Edge-On Galaxies across the 360-degree deep cosmos
    const galaxies = [
      // Grand Andromeda-style spiral framing the upper-left deep vista on load
      {
        pos: new THREE.Vector3(-1140, -460, -3120),
        scale: new THREE.Vector2(880, 410),
        roll: 0.42,
        opts: { coreColorHex: '#ffe3b5', armColorHex: '#6ca4f5', knotColorHex: '#d96494', armCount: 2, twist: 5.8, opacity: 0.78 },
      },
      // Sombrero-style edge-on golden galaxy with dark equatorial dust lane
      {
        pos: new THREE.Vector3(-2550, -480, 2050),
        scale: new THREE.Vector2(1040, 260),
        roll: -0.28,
        opts: { coreColorHex: '#ffdca4', armColorHex: '#a8b8d8', knotColorHex: '#e69870', armCount: 2, twist: 3.5, opacity: 0.72, edgeOnDust: true },
      },
      // Whirlpool-style luminous cyan-sapphire spiral in rear-right sky
      {
        pos: new THREE.Vector3(2450, -360, 2250),
        scale: new THREE.Vector2(780, 620),
        roll: 0.65,
        opts: { coreColorHex: '#fff0cc', armColorHex: '#5cc2f2', knotColorHex: '#e06ca8', armCount: 2, twist: 6.4, opacity: 0.74 },
      },
      // Pinwheel 4-arm indigo-violet spiral overhead
      {
        pos: new THREE.Vector3(460, 2150, 2450),
        scale: new THREE.Vector2(820, 640),
        roll: -0.55,
        opts: { coreColorHex: '#ffe6c4', armColorHex: '#7d8cf5', knotColorHex: '#d474b8', armCount: 4, twist: 4.8, opacity: 0.65 },
      },
      // Faint distant amber-rose barred spiral far in the lower-left deep field
      {
        pos: new THREE.Vector3(-2100, -1180, -2450),
        scale: new THREE.Vector2(620, 340),
        roll: 0.88,
        opts: { coreColorHex: '#ffcf98', armColorHex: '#9486d4', knotColorHex: '#d96888', armCount: 2, twist: 5.0, opacity: 0.56 },
      },
    ];

    for (const g of galaxies) {
      const mat = createDistantGalaxyMaterial(g.opts);
      this.cosmosShaderMats.push(mat);
      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.position.copy(g.pos);
      mesh.scale.set(g.scale.x, g.scale.y, 1);
      mesh.lookAt(0, 0, 0);
      mesh.rotateZ(g.roll);
      mesh.renderOrder = -3;
      cosmosGroup.add(mesh);
    }

    // 3. Staggered 3D Volumetric Parallax Nebula Dust Veils (restrained opacity for mystery & strong planet contrast)
    const nebulaClouds = [
      // Abyssal teal & rose-plum nebula veil behind left-center overview
      { pos: new THREE.Vector3(-1350, 180, -2550), size: 2150, colA: '#134e63', colB: '#6b2042', opacity: 0.11, seed: 1.4 },
      // Deep sapphire & smoky violet veil behind right-lower overview
      { pos: new THREE.Vector3(1050, -380, -2850), size: 2350, colA: '#182b66', colB: '#3f2268', opacity: 0.10, seed: 2.7 },
      // Warm amber-copper & dusty crimson interstellar cloud on western flank
      { pos: new THREE.Vector3(-2550, -120, -650), size: 2600, colA: '#662b1c', colB: '#481b3b', opacity: 0.15, seed: 4.1 },
      // Ethereal cerulean & cyan reflection mist on eastern flank
      { pos: new THREE.Vector3(2450, 420, -750), size: 2500, colA: '#123e5e', colB: '#284a88', opacity: 0.14, seed: 5.5 },
      // Distant turquoise-gold supernova mist in rear southern sky
      { pos: new THREE.Vector3(950, -980, 2250), size: 2700, colA: '#164d5c', colB: '#6e3a1f', opacity: 0.15, seed: 6.9 },
      // Smokey midnight-indigo cosmic cirrus overhead
      { pos: new THREE.Vector3(-680, 1750, 1450), size: 2900, colA: '#1a2759', colB: '#4a205c', opacity: 0.14, seed: 8.3 },
      // Faint deep magenta-navy cloud in rear-left quadrant
      { pos: new THREE.Vector3(-1850, 620, 2150), size: 2550, colA: '#3d1948', colB: '#183663', opacity: 0.15, seed: 9.6 },
    ];

    for (const nc of nebulaClouds) {
      const mat = createNebulaCloudMaterial(nc.colA, nc.colB, nc.opacity, nc.seed);
      this.cosmosShaderMats.push(mat);
      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.position.copy(nc.pos);
      mesh.scale.set(nc.size, nc.size * 0.76, 1);
      mesh.lookAt(0, 0, 0);
      mesh.rotateZ(nc.seed * 0.65);
      mesh.renderOrder = -4;
      cosmosGroup.add(mesh);
    }

    this.scene.add(cosmosGroup);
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
    let cloudMat: THREE.ShaderMaterial | undefined;
    let atmosphereMesh: THREE.Mesh | undefined;
    let atmosphereMat: THREE.ShaderMaterial | undefined;
    let earthMat: THREE.ShaderMaterial | undefined;
    let ringMesh: THREE.Mesh | undefined;
    let ringMat: THREE.ShaderMaterial | undefined;
    let cometTailGroup: THREE.Group | undefined;
    let ionTailMesh: THREE.Mesh | undefined;
    let dustTailMesh: THREE.Mesh | undefined;

    const fxGroup = new THREE.Group();
    const fxShaderMats: THREE.ShaderMaterial[] = [];
    const ringParticleMats: THREE.ShaderMaterial[] = [];
    let solarWindMat: THREE.ShaderMaterial | undefined;
    let ionStreamMat: THREE.ShaderMaterial | undefined;
    let dustStreamMat: THREE.ShaderMaterial | undefined;
    let sodiumTailMat: THREE.ShaderMaterial | undefined;

    if (spec.id === 'sun') {
      sunMat = createSunMaterial();
      mesh = new THREE.Mesh(this.unitSphereGeo, sunMat);
      tiltGroup.add(mesh);

      coronaMat = createSunCoronaMaterial();
      coronaMesh = new THREE.Mesh(this.unitSphereGeo, coronaMat);
      coronaMesh.scale.setScalar(1.25);
      root.add(coronaMesh);

      const haloTex = createRadialGlowTexture(
        'rgba(255, 248, 224, 0.90)',
        'rgba(255, 172, 68, 0.34)',
        'rgba(255, 90, 16, 0.0)',
        'rgba(255, 130, 40, 0.08)'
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

      // 4 Magnetic Solar Prominence Plasma Arches leaping from active latitudes
      const promConfigs = [
        { lon: 0.4, lat: 0.28, span: 0.42, arch: 1.24, tilt: 0.3 },
        { lon: 2.1, lat: -0.22, span: 0.36, arch: 1.20, tilt: -0.4 },
        { lon: 3.9, lat: 0.18, span: 0.48, arch: 1.28, tilt: 0.2 },
        { lon: 5.2, lat: -0.32, span: 0.38, arch: 1.22, tilt: -0.25 },
      ];
      const promGroup = new THREE.Group();
      promConfigs.forEach((cfg, idx) => {
        const ptOnSphere = (lat: number, lon: number, r: number) =>
          new THREE.Vector3(
            r * Math.cos(lat) * Math.cos(lon),
            r * Math.sin(lat),
            r * Math.cos(lat) * Math.sin(lon)
          );
        const p0 = ptOnSphere(cfg.lat - cfg.span * 0.25, cfg.lon - cfg.span * 0.5, 0.98);
        const p1 = ptOnSphere(cfg.lat + cfg.tilt * 0.22, cfg.lon - cfg.span * 0.2, cfg.arch);
        const p2 = ptOnSphere(cfg.lat + cfg.tilt * 0.25, cfg.lon + cfg.span * 0.2, cfg.arch * 1.02);
        const p3 = ptOnSphere(cfg.lat + cfg.span * 0.25, cfg.lon + cfg.span * 0.5, 0.98);
        const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
        const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.032, 10, false);
        const pMat = createSolarProminenceMaterial();
        pMat.uniforms.uPhase.value = idx * 1.7;
        fxShaderMats.push(pMat);
        promGroup.add(new THREE.Mesh(tubeGeo, pMat));
      });
      tiltGroup.add(promGroup);
      promGroup.userData.isFx = true;

      // GPU Parker-spiral Solar Wind Particle Stream (650 energetic motes)
      const windPoints = this.createSolarWindPoints(650);
      solarWindMat = windPoints.material as THREE.ShaderMaterial;
      solarWindMat.uniforms.uBaseRadius.value = radius;
      fxShaderMats.push(solarWindMat);
      fxGroup.add(windPoints);
    } else if (spec.id === 'earth') {
      const tex = getPlanetTextures('earth');
      earthMat = createEarthMaterial(tex.map, tex.nightMap!, tex.roughnessMap!, tex.bumpMap!);
      mesh = new THREE.Mesh(this.unitSphereGeo, earthMat);
      tiltGroup.add(mesh);

      // Upgraded volumetric-feel cloud deck with warm sunset terminator & moonlit night side
      cloudMat = createCloudLayerMaterial({
        cloudMap: tex.cloudsMap,
        colorHex: '#f6f9ff',
        sunsetColorHex: '#ff9662',
        opacity: 0.86,
      });
      cloudsMesh = new THREE.Mesh(this.unitSphereGeo, cloudMat);
      cloudsMesh.scale.setScalar(1.018);
      tiltGroup.add(cloudsMesh);

      // Shimmering North & South Polar Aurora Borealis / Australis Curtains
      const auroraGroup = this.createPolarAuroras('#3ef5a8', '#8a6cff', 0.78);
      auroraGroup.userData.isFx = true;
      auroraGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).material instanceof THREE.ShaderMaterial) {
          fxShaderMats.push((obj as THREE.Mesh).material as THREE.ShaderMaterial);
        }
      });
      tiltGroup.add(auroraGroup);
    } else {
      const tex = getPlanetTextures(spec.id);
      const isMoonOrSmall = spec.category === 'moon' || spec.category === 'comet';
      const mat = new THREE.MeshStandardMaterial({
        map: tex.map,
        bumpMap: tex.bumpMap,
        bumpScale: spec.id === 'mercury' || spec.id === 'moon' || spec.id === 'mars' ? 0.048 : 0.022,
        roughness:
          spec.category === 'planet' &&
          (spec.id === 'jupiter' || spec.id === 'saturn' || spec.id === 'uranus' || spec.id === 'neptune')
            ? 0.72
            : 0.88,
        metalness: 0.04,
      });
      mesh = new THREE.Mesh(isMoonOrSmall ? this.lowSphereGeo : this.unitSphereGeo, mat);
      if (spec.category === 'comet') {
        mesh.scale.set(1.35, 0.82, 0.92);
      }
      tiltGroup.add(mesh);

      // Tailored atmospheric cloud / mist / haze shells per celestial body
      const mistPreset: Record<
        string,
        { scale: number; color: string; sunset: string; opacity: number; band: number; speed: number; cov: number }
      > = {
        venus: { scale: 1.028, color: '#fae0a8', sunset: '#e68c42', opacity: 0.48, band: 2.6, speed: 0.22, cov: 0.62 },
        mars: { scale: 1.024, color: '#ebad88', sunset: '#cc6034', opacity: 0.26, band: 1.8, speed: 0.12, cov: 0.38 },
        jupiter: { scale: 1.016, color: '#f4dcc0', sunset: '#d47c4a', opacity: 0.30, band: 4.8, speed: 0.18, cov: 0.44 },
        saturn: { scale: 1.018, color: '#f4e2b8', sunset: '#d9a45b', opacity: 0.26, band: 4.2, speed: 0.14, cov: 0.40 },
        uranus: { scale: 1.022, color: '#b4f4fa', sunset: '#5eb8d8', opacity: 0.34, band: 3.0, speed: 0.12, cov: 0.48 },
        neptune: { scale: 1.022, color: '#d4ecff', sunset: '#5a8dff', opacity: 0.42, band: 5.4, speed: 0.30, cov: 0.34 },
        titan: { scale: 1.046, color: '#f5be6b', sunset: '#d46b28', opacity: 0.54, band: 2.1, speed: 0.10, cov: 0.68 },
      };

      const mp = mistPreset[spec.id];
      if (mp) {
        cloudMat = createCloudLayerMaterial({
          colorHex: mp.color,
          sunsetColorHex: mp.sunset,
          opacity: mp.opacity,
          bandStretch: mp.band,
          flowSpeed: mp.speed,
          coverage: mp.cov,
        });
        cloudsMesh = new THREE.Mesh(this.lowSphereGeo, cloudMat);
        cloudsMesh.scale.setScalar(mp.scale);
        cloudsMesh.userData.isFx = true;
        tiltGroup.add(cloudsMesh);
      }

      // Bespoke per-body particle & magnetic aurora features
      if (spec.id === 'mercury') {
        // Real anti-solar golden-amber sodium exosphere tail
        const sodiumPts = this.createStreamPoints(220, '#ffd47a', '#ff8e3c', 0.38);
        sodiumTailMat = sodiumPts.material as THREE.ShaderMaterial;
        sodiumTailMat.uniforms.uSpread.value = 0.18;
        fxShaderMats.push(sodiumTailMat);
        fxGroup.add(sodiumPts);
      } else if (spec.id === 'mars') {
        // Subtle sunlit Martian atmospheric dust motes
        const dustPts = this.createSurfacePlumePoints(160, '#f0aa78', '#b85a32', 0.11, 0.36, false);
        dustPts.userData.isFx = true;
        fxShaderMats.push(dustPts.material as THREE.ShaderMaterial);
        tiltGroup.add(dustPts);
      } else if (spec.id === 'jupiter') {
        // Electric UV-cyan polar auroral ovals + faint gossamer dust ring
        const jAurora = this.createPolarAuroras('#54e8ff', '#9c6bff', 0.72);
        jAurora.userData.isFx = true;
        jAurora.traverse((obj) => {
          if ((obj as THREE.Mesh).material instanceof THREE.ShaderMaterial) {
            fxShaderMats.push((obj as THREE.Mesh).material as THREE.ShaderMaterial);
          }
        });
        tiltGroup.add(jAurora);

        const jRingPts = this.createRingParticlePoints(420, 1.28, 1.82, '#d8b68c', 0.28, false);
        jRingPts.userData.isFx = true;
        ringParticleMats.push(jRingPts.material as THREE.ShaderMaterial);
        fxShaderMats.push(jRingPts.material as THREE.ShaderMaterial);
        tiltGroup.add(jRingPts);
      } else if (spec.id === 'neptune') {
        // Faint Adams ring arcs dust particles
        const nRingPts = this.createRingParticlePoints(240, 1.55, 1.92, '#7cb4ff', 0.34, false);
        nRingPts.userData.isFx = true;
        ringParticleMats.push(nRingPts.material as THREE.ShaderMaterial);
        fxShaderMats.push(nRingPts.material as THREE.ShaderMaterial);
        tiltGroup.add(nRingPts);
      } else if (spec.id === 'pluto') {
        // Sublimating pale-blue nitrogen ice haze motes
        const pMotes = this.createSurfacePlumePoints(110, '#c2e4ff', '#78a8e8', 0.18, 0.38, false);
        pMotes.userData.isFx = true;
        fxShaderMats.push(pMotes.material as THREE.ShaderMaterial);
        tiltGroup.add(pMotes);
      } else if (spec.id === 'io') {
        // Active sulfurous volcanic ballistic umbrella plumes!
        const ioPlumes = this.createSurfacePlumePoints(240, '#fff27a', '#ff6426', 0.38, 0.88, true);
        ioPlumes.userData.isFx = true;
        fxShaderMats.push(ioPlumes.material as THREE.ShaderMaterial);
        tiltGroup.add(ioPlumes);
      }
    }

    // Physical Rayleigh/Mie dual-tone atmospheric halo
    if (spec.atmosphereColorHex) {
      const sunsetMap: Record<string, string> = {
        earth: '#ff8e52',
        venus: '#f29a4b',
        mars: '#c95c32',
        titan: '#d46224',
        pluto: '#a6d6ff',
      };
      atmosphereMat = createAtmosphereMaterial(
        spec.atmosphereColorHex,
        spec.atmosphereIntensity ?? 0.7,
        sunsetMap[spec.id]
      );
      atmosphereMesh = new THREE.Mesh(this.lowSphereGeo, atmosphereMat);
      atmosphereMesh.scale.setScalar(spec.id === 'titan' ? 1.095 : 1.072);
      tiltGroup.add(atmosphereMesh);
    }

    // Planetary Rings (Saturn & Uranus) with real-time planet shadow casting + sparkling ice-crystal particles!
    if (spec.hasRings && spec.ringInnerRatio && spec.ringOuterRatio) {
      const ringKind = spec.id === 'uranus' ? 'uranus' : 'saturn';
      const ringTex = createPlanetaryRingTexture(ringKind);
      const ringGeo = new THREE.RingGeometry(spec.ringInnerRatio, spec.ringOuterRatio, 128, 1);
      ringMat = createPlanetaryRingMaterial(ringTex, spec.ringInnerRatio, spec.ringOuterRatio);
      ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      tiltGroup.add(ringMesh);

      const sparkleCount = ringKind === 'saturn' ? 1400 : 380;
      const sparkleColor = ringKind === 'saturn' ? '#fff3d6' : '#b8eeff';
      const ringPts = this.createRingParticlePoints(
        sparkleCount,
        spec.ringInnerRatio * 1.04,
        spec.ringOuterRatio * 0.97,
        sparkleColor,
        ringKind === 'saturn' ? 0.78 : 0.56,
        ringKind === 'saturn'
      );
      ringPts.userData.isFx = true;
      ringParticleMats.push(ringPts.material as THREE.ShaderMaterial);
      fxShaderMats.push(ringPts.material as THREE.ShaderMaterial);
      tiltGroup.add(ringPts);

      // Soft translucent outer E-ring icy mist halo for Saturn
      if (ringKind === 'saturn') {
        const eRingGeo = new THREE.RingGeometry(spec.ringOuterRatio * 1.02, spec.ringOuterRatio * 1.38, 96, 1);
        const eRingMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          vertexShader: /* glsl */ `
            varying vec3 vPos;
            void main() {
              vPos = position;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: /* glsl */ `
            varying vec3 vPos;
            void main() {
              float r = length(vPos.xy);
              float t = clamp((r - 2.43) / 0.85, 0.0, 1.0);
              float band = sin(t * 3.14159265);
              float alpha = pow(band, 1.8) * 0.14;
              gl_FragColor = vec4(vec3(0.68, 0.86, 1.0) * alpha * 1.2, alpha);
            }
          `,
        });
        const eRingMesh = new THREE.Mesh(eRingGeo, eRingMat);
        eRingMesh.rotation.x = Math.PI / 2;
        eRingMesh.userData.isFx = true;
        tiltGroup.add(eRingMesh);
      }
    }

    // Comet Coma + Dual Volumetric Cones + GPU Streaming Ion & Dust Particle Tails
    if (spec.category === 'comet') {
      const comaTex = createRadialGlowTexture(
        'rgba(220, 253, 255, 0.95)',
        'rgba(105, 224, 255, 0.38)',
        'rgba(55, 160, 255, 0.0)',
        'rgba(65, 190, 255, 0.08)'
      );
      glowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: comaTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glowSprite.scale.setScalar(radius * 7.8);
      root.add(glowSprite);

      cometTailGroup = new THREE.Group();
      const createTailCone = (colorHex: string, opacity: number, widthRatio: number) => {
        const geo = new THREE.ConeGeometry(widthRatio, 1, 28, 1, true);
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
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              vUv = uv;
              vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
              vNormal = normalize(normalMatrix * normal);
              vViewDir = normalize(-mvPos.xyz);
              gl_Position = projectionMatrix * mvPos;
            }
          `,
          fragmentShader: /* glsl */ `
            uniform vec3 uColor;
            uniform float uOpacity;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              // Soft volumetric Fresnel feathering removes sharp geometric cone silhouettes
              float edgeSoft = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.25);
              float along = pow(clamp(vUv.y, 0.0, 1.0), 1.95) * smoothstep(1.0, 0.90, vUv.y);
              float alpha = along * edgeSoft * uOpacity;
              gl_FragColor = vec4(uColor * (1.25 * alpha), alpha);
            }
          `,
        });
        return new THREE.Mesh(geo, mat);
      };

      ionTailMesh = createTailCone('#6be8ff', 0.42, 0.085);
      dustTailMesh = createTailCone('#ffe2b0', 0.30, 0.20);
      cometTailGroup.add(ionTailMesh);
      cometTailGroup.add(dustTailMesh);
      root.add(cometTailGroup);

      // Streaming GPU Ion & Dust Particles flowing off the comet nucleus
      const ionPts = this.createStreamPoints(360, '#d8feff', '#38c8ff', 0.85);
      ionStreamMat = ionPts.material as THREE.ShaderMaterial;
      ionStreamMat.uniforms.uSpread.value = 0.075;
      fxShaderMats.push(ionStreamMat);
      fxGroup.add(ionPts);

      const dustPts = this.createStreamPoints(300, '#fff3d6', '#f2a44c', 0.65);
      dustStreamMat = dustPts.material as THREE.ShaderMaterial;
      dustStreamMat.uniforms.uSpread.value = 0.22;
      fxShaderMats.push(dustStreamMat);
      fxGroup.add(dustPts);
    }

    root.add(fxGroup);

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
      cloudMat,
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
      fxGroup,
      fxShaderMats,
      ringParticleMats,
      solarWindMat,
      ionStreamMat,
      dustStreamMat,
      sodiumTailMat,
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

  private createSolarWindPoints(count: number): THREE.Points {
    const positions = new Float32Array(count * 3);
    const dirs = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const speeds = new Float32Array(count);
    const sizes = new Float32Array(count);

    let s = 314159;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      // Slightly concentrated near the solar equatorial streamer belt
      const u = (rand() * 2 - 1) * 0.85;
      const phi = rand() * TWO_PI;
      const rHoriz = Math.sqrt(Math.max(0, 1 - u * u));
      dirs[i * 3] = rHoriz * Math.cos(phi);
      dirs[i * 3 + 1] = u;
      dirs[i * 3 + 2] = rHoriz * Math.sin(phi);
      seeds[i] = rand();
      speeds[i] = 0.65 + rand() * 0.9;
      sizes[i] = 1.6 + Math.pow(rand(), 1.8) * 3.4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aDir', new THREE.BufferAttribute(dirs, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const pts = new THREE.Points(geo, createSolarWindMaterial());
    pts.frustumCulled = false;
    return pts;
  }

  private createPolarAuroras(colorLowHex: string, colorHighHex: string, intensity: number): THREE.Group {
    const group = new THREE.Group();
    const northGeo = new THREE.CylinderGeometry(0.42, 0.35, 0.14, 72, 1, true);
    const southGeo = new THREE.CylinderGeometry(0.35, 0.42, 0.14, 72, 1, true);
    const mat = createAuroraMaterial(colorLowHex, colorHighHex, intensity);

    const north = new THREE.Mesh(northGeo, mat);
    north.position.y = 0.935;
    const south = new THREE.Mesh(southGeo, mat);
    south.position.y = -0.935;

    group.add(north, south);
    return group;
  }

  private createRingParticlePoints(
    count: number,
    innerR: number,
    outerR: number,
    colorHex: string,
    opacity: number,
    withCassiniGap: boolean
  ): THREE.Points {
    const positions = new Float32Array(count * 3);
    const radii = new Float32Array(count);
    const angles = new Float32Array(count);
    const heights = new Float32Array(count);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    let s = 884213 + count;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      let t = rand();
      // Preserve Saturn's iconic Cassini Division gap (t in [0.60, 0.68])
      if (withCassiniGap && t > 0.60 && t < 0.68) {
        t = t < 0.64 ? 0.28 + rand() * 0.30 : 0.69 + rand() * 0.24;
      }
      radii[i] = innerR + t * (outerR - innerR);
      angles[i] = rand() * TWO_PI;
      heights[i] = (rand() - 0.5) * 0.022;
      sizes[i] = 1.2 + Math.pow(rand(), 2.2) * 3.0;
      phases[i] = rand() * TWO_PI;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
    geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
    geo.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const pts = new THREE.Points(geo, createRingParticlesMaterial(colorHex, opacity));
    pts.frustumCulled = false;
    return pts;
  }

  private createStreamPoints(
    count: number,
    colorStartHex: string,
    colorEndHex: string,
    opacity: number
  ): THREE.Points {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const offsets = new Float32Array(count * 2);
    const speeds = new Float32Array(count);
    const sizes = new Float32Array(count);

    let s = 551293 + count;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      const ang = rand() * TWO_PI;
      const rad = Math.sqrt(rand());
      seeds[i] = rand();
      offsets[i * 2] = Math.cos(ang) * rad;
      offsets[i * 2 + 1] = Math.sin(ang) * rad;
      speeds[i] = 0.65 + rand() * 0.95;
      sizes[i] = 1.4 + Math.pow(rand(), 1.9) * 3.2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aOffset', new THREE.BufferAttribute(offsets, 2));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const pts = new THREE.Points(geo, createParticleStreamMaterial(colorStartHex, colorEndHex, opacity));
    pts.frustumCulled = false;
    return pts;
  }

  private createSurfacePlumePoints(
    count: number,
    colorStartHex: string,
    colorEndHex: string,
    maxAlt: number,
    opacity: number,
    clusteredVolcanoes: boolean
  ): THREE.Points {
    const positions = new Float32Array(count * 3);
    const origins = new Float32Array(count * 3);
    const tangents = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const speeds = new Float32Array(count);
    const sizes = new Float32Array(count);

    let s = 77319 + count;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    // 5 major volcanic vents for Io (Pele, Loki Patera, Prometheus, Tvashtar, Amirani)
    const vents = [
      new THREE.Vector3(0.82, -0.32, 0.48).normalize(),
      new THREE.Vector3(-0.74, 0.22, 0.64).normalize(),
      new THREE.Vector3(0.18, 0.88, -0.44).normalize(),
      new THREE.Vector3(-0.35, -0.58, -0.73).normalize(),
      new THREE.Vector3(0.55, 0.12, -0.82).normalize(),
    ];

    const vTmp = new THREE.Vector3();
    const tTmp = new THREE.Vector3();

    for (let i = 0; i < count; i++) {
      if (clusteredVolcanoes) {
        const vent = vents[i % vents.length];
        vTmp.copy(vent).add(new THREE.Vector3((rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.08)).normalize();
      } else {
        const u = rand() * 2 - 1;
        const phi = rand() * TWO_PI;
        const rh = Math.sqrt(Math.max(0, 1 - u * u));
        vTmp.set(rh * Math.cos(phi), u, rh * Math.sin(phi));
      }

      // Random tangent direction perpendicular to surface normal for ballistic umbrella fan
      const ref = Math.abs(vTmp.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const b1 = new THREE.Vector3().crossVectors(ref, vTmp).normalize();
      const b2 = new THREE.Vector3().crossVectors(vTmp, b1).normalize();
      const tangAngle = rand() * TWO_PI;
      tTmp.copy(b1).multiplyScalar(Math.cos(tangAngle)).addScaledVector(b2, Math.sin(tangAngle));

      origins[i * 3] = vTmp.x;
      origins[i * 3 + 1] = vTmp.y;
      origins[i * 3 + 2] = vTmp.z;
      tangents[i * 3] = tTmp.x;
      tangents[i * 3 + 1] = tTmp.y;
      tangents[i * 3 + 2] = tTmp.z;

      seeds[i] = rand();
      speeds[i] = 0.55 + rand() * 0.85;
      sizes[i] = 1.4 + rand() * 2.6;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aOrigin', new THREE.BufferAttribute(origins, 3));
    geo.setAttribute('aTangent', new THREE.BufferAttribute(tangents, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const pts = new THREE.Points(geo, createSurfacePlumeMaterial(colorStartHex, colorEndHex, maxAlt, opacity));
    pts.frustumCulled = false;
    return pts;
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
      if (vis.coronaMesh) vis.coronaMesh.scale.setScalar(r * 1.25);
      if (vis.solarWindMat) vis.solarWindMat.uniforms.uBaseRadius.value = r;
      if (vis.glowSprite) {
        vis.glowSprite.scale.setScalar(body.spec.id === 'sun' ? r * 5.6 : r * 7.8);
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
    this.milkyWayMat.uniforms.uTime.value = this.elapsedRealTime;
    this.gravityWellMat.uniforms.uTime.value = this.elapsedRealTime;
    for (const mat of this.cosmosShaderMats) {
      if (mat.uniforms.uTime) mat.uniforms.uTime.value = this.elapsedRealTime;
    }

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
        vis.cloudsMesh.rotation.y = body.rotationAngle * 1.14 + this.elapsedRealTime * 0.015;
      }

      // Toggle & animate bespoke per-body particles, clouds, auroras & prominences
      const fxOn = this.options.showEffects;
      vis.fxGroup.visible = fxOn;
      for (const child of vis.tiltGroup.children) {
        if (child.userData.isFx) child.visible = fxOn;
      }
      if (vis.cloudMat) {
        vis.cloudMat.uniforms.uTime.value = this.elapsedRealTime;
        vis.cloudMat.uniforms.uSunPosition.value.copy(this.sunScenePos);
      }
      for (const mat of vis.fxShaderMats) {
        if (mat.uniforms.uTime) mat.uniforms.uTime.value = this.elapsedRealTime;
      }
      for (const rMat of vis.ringParticleMats) {
        rMat.uniforms.uSunPosition.value.copy(this.sunScenePos);
        rMat.uniforms.uPlanetPosition.value.copy(vis.root.position);
        rMat.uniforms.uPlanetRadius.value = vis.baseRadius;
      }

      // Sun shader uniforms & mass-dependent scale feedback
      if (vis.sunMat) {
        vis.sunMat.uniforms.uTime.value = this.elapsedRealTime;
        vis.sunMat.uniforms.uMassScale.value = this.physics.solarMassMultiplier;
        const massVisualScale = Math.pow(this.physics.solarMassMultiplier, 0.22);
        vis.tiltGroup.scale.setScalar(vis.baseRadius * massVisualScale);
        if (vis.coronaMesh) vis.coronaMesh.scale.setScalar(vis.baseRadius * 1.25 * massVisualScale);
        if (vis.solarWindMat) {
          vis.solarWindMat.uniforms.uBaseRadius.value = vis.baseRadius * massVisualScale;
        }
        if (vis.coronaMat) {
          vis.coronaMat.uniforms.uTime.value = this.elapsedRealTime;
          vis.coronaMat.uniforms.uMassScale.value = this.physics.solarMassMultiplier;
        }
      }

      // Mercury anti-solar sodium exosphere tail direction
      if (vis.sodiumTailMat) {
        this.tmpV1.copy(vis.root.position).sub(this.sunScenePos).normalize();
        vis.sodiumTailMat.uniforms.uDirection.value.copy(this.tmpV1);
        vis.sodiumTailMat.uniforms.uOriginRadius.value = vis.baseRadius;
        vis.sodiumTailMat.uniforms.uLength.value = vis.baseRadius * 4.8;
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

      // Comet dual tails + streaming GPU ion & dust particle tails
      if (vis.cometTailGroup && vis.ionTailMesh && vis.dustTailMesh) {
        const distAU = Math.max(0.35, body.telemetry.distanceAU);
        const activity = THREE.MathUtils.clamp(2.8 / Math.pow(distAU, 1.15), 0.14, 3.6);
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
        vis.dustTailMesh.scale.set(1.2 + activity * 0.65, 1.2 + activity * 0.65, tailLen * 0.74);

        if (vis.ionStreamMat) {
          vis.ionStreamMat.uniforms.uDirection.value.copy(this.tmpV1);
          vis.ionStreamMat.uniforms.uLength.value = tailLen * 1.12;
          vis.ionStreamMat.uniforms.uOriginRadius.value = vis.baseRadius;
          vis.ionStreamMat.uniforms.uActivity.value = activity;
        }
        if (vis.dustStreamMat) {
          vis.dustStreamMat.uniforms.uDirection.value.copy(this.tmpV3);
          vis.dustStreamMat.uniforms.uLength.value = tailLen * 0.85;
          vis.dustStreamMat.uniforms.uOriginRadius.value = vis.baseRadius;
          vis.dustStreamMat.uniforms.uActivity.value = activity;
        }

        if (vis.glowSprite) {
          vis.glowSprite.scale.setScalar(vis.baseRadius * (4.6 + activity * 4.4));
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
      const fxOn = this.options.showEffects;
      vis.fxGroup.visible = fxOn;
      for (const child of vis.tiltGroup.children) {
        if (child.userData.isFx) child.visible = fxOn;
      }
      if (vis.cloudMat) {
        vis.cloudMat.uniforms.uTime.value = this.elapsedRealTime;
        vis.cloudMat.uniforms.uSunPosition.value.copy(this.sunScenePos);
      }
      for (const mat of vis.fxShaderMats) {
        if (mat.uniforms.uTime) mat.uniforms.uTime.value = this.elapsedRealTime;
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
    const m = this.physics.solarMassMultiplier;
    const u = this.gravityWellMat.uniforms;
    u.uMaxRadius.value = 240 * scaleFactor;
    // Schwarzschild radius scales linearly with mass (r_s = 2GM/c^2), visually normalised
    u.uHorizon.value = THREE.MathUtils.clamp(3.0 * m, 1.2, 7.5);
    u.uDepth.value = THREE.MathUtils.clamp(34 + 8 * (m - 1), 22, 48);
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
