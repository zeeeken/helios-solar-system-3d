import * as THREE from 'three';
import { assetUrl } from './assets';
import { FlightAim, flyPoint, planFlight } from './flight';
import { Overlays } from './Overlays';
import { GravityProbe } from './GravityProbe';
import { Detail, type DetailMode } from './Detail';
import { OrbitRibbon } from './OrbitRibbon';
import { RingParticles } from './RingParticles';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { DEG2RAD, TWO_PI } from '../physics/constants';
import { equatorialFrame } from '../physics/rotation';
import { EQUATOR_KM } from '../physics/rings';
import { CelestialBodySpec, getElementsForEpoch, sampleKeplerOrbit } from '../physics/ephemeris';
import { MAX_KEPLER_SWEEP_POINTS, SimulationBody, SolarSystemPhysics } from '../physics/integrator';
import {
  HIPPARCOS_BV_MISSING_SENTINEL,
  decodeHipparcosCatalog,
} from '../data/hipparcosCatalog';
import {
  MAX_GRAVITY_SOURCES,
  createAtmosphereMaterial,
  createAuroraMaterial,
  createCloudLayerMaterial,
  createEarthMaterial,
  createGravityWellGeometry,
  createGravityWellMaterial,
  createMilkyWayMaterial,
  createParticleStreamMaterial,
  createPlanetaryRingMaterial,
  receiveRingShadow,
  createSolarProminenceMaterial,
  createSolarWindMaterial,
  createStarfieldMaterial,
  createSunCoronaMaterial,
  createSunMaterial,
  createSurfacePlumeMaterial,
  shadePlutoPole,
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
  ringParticles?: RingParticles;
  solarWindMat?: THREE.ShaderMaterial;
  ionStreamMat?: THREE.ShaderMaterial;
  dustStreamMat?: THREE.ShaderMaterial;
  sodiumTailMat?: THREE.ShaderMaterial;
  orbitLine?: OrbitRibbon;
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

function createNucleusGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.IcosahedronGeometry(1, 9);
  const p = geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const radius = 0.90 + 0.15 * Math.abs(x) + 0.08 * Math.sin(5 * x + 4 * y + z)
      + 0.065 * Math.sin(y * 9 + z * 13) * Math.cos(10 * x);
    p.setXYZ(i, x * radius, y * radius, z * radius);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export class SolarSystemScene {
  public readonly probe: GravityProbe;
  public onRingPick?: (radiusKm: number | null) => void;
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
  private skyGroup: THREE.Group;
  private starMaterial: THREE.ShaderMaterial;
  private milkyWayMat: THREE.ShaderMaterial;
  private skyTexLoader = new THREE.TextureLoader();
  private gravityWellMesh: THREE.Mesh;
  private gravityWellMat: THREE.ShaderMaterial;
  private eclipticGridGroup: THREE.Group;
  public barycenterGroup: THREE.Group;
  private barycenterLinkLine: THREE.Line;
  private barycenterLabelEl: HTMLDivElement;
  private keplerSweepGroup: THREE.Group;
  public readonly overlays: Overlays;
  public wellDepth = 1;
  private rulerEnds: [string, string] | null = null;
  private rulerCenter = new THREE.Vector3();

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
    bend: new THREE.Vector3(),
    aim: new FlightAim(),
    startTarget: new THREE.Vector3(),
    endTarget: new THREE.Vector3(),
  };

  // Picking
  private raycaster = new THREE.Raycaster();
  private pointerDownPos = new THREE.Vector2();
  private onBodySelectCallback: (bodyId: string) => void;

  // Shared geometries
  private unitSphereGeo = new THREE.SphereGeometry(1, 96, 64);
  private mediumSphereGeo = new THREE.SphereGeometry(1, 48, 32);
  private smallSphereGeo = new THREE.SphereGeometry(1, 20, 14);
  private detail = new Detail();
  private nucleusGeo = createNucleusGeometry();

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
      // The final draw is a fullscreen post-processing quad. MSAA on the
      // canvas would only multisample that quad, not the HDR scene.
      antialias: false,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(this.detail.ratio(width, height, window.devicePixelRatio || 1));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.overlays = new Overlays(this.scene);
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
    this.renderer.domElement.addEventListener('wheel', this.cancelFlight, { passive: true });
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
    const ambient = new THREE.AmbientLight(0x425481, 0.39);
    this.scene.add(ambient);

    // Real-orientation infinite celestial sky (responds ONLY to camera rotation, zero translation parallax)
    // Assets: NASA SVS 4851 starless Milky Way 4K + ESA Hipparcos Vmag <= 6 catalog (5,041 stars)
    this.skyGroup = new THREE.Group();
    this.scene.add(this.skyGroup);

    this.milkyWayMat = createMilkyWayMaterial();
    const milkyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(5000, 64, 40),
      this.milkyWayMat
    );
    milkyMesh.frustumCulled = false;
    milkyMesh.renderOrder = -100;
    this.skyGroup.add(milkyMesh);
    this.loadSkyTexture(assetUrl('milkyway_2020_4k.jpg'));

    this.starMaterial = createStarfieldMaterial();
    this.buildStarfield();

    // Height field with compressed masses for legible planetary wells.
    this.gravityWellMat = createGravityWellMaterial();
    this.probe = new GravityProbe(this.scene, this.gravityWellMat);
    const wellGeo = createGravityWellGeometry(170, 204, 320);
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

    // Solar System Barycenter Marker (renders cleanly over solar glare via depthTest: false)
    this.barycenterGroup = this.buildBarycenterMarker();
    this.barycenterGroup.visible = this.options.showBarycenter;
    this.scene.add(this.barycenterGroup);

    const linkGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const linkMat = new THREE.LineBasicMaterial({
      color: 0x58e1ff,
      transparent: true,
      opacity: 0.78,
      depthTest: false,
      depthWrite: false,
    });
    this.barycenterLinkLine = new THREE.Line(linkGeo, linkMat);
    this.barycenterLinkLine.renderOrder = 29;
    this.barycenterLinkLine.frustumCulled = false;
    this.barycenterLinkLine.visible = this.options.showBarycenter;
    this.scene.add(this.barycenterLinkLine);

    this.barycenterLabelEl = document.createElement('div');
    this.barycenterLabelEl.className = 'body-label body-label--ssb';
    this.barycenterLabelEl.innerHTML = `<span class="body-label__dot" style="background:#58e1ff"></span><span class="body-label__name">SSB 太阳系质心</span>`;
    this.barycenterLabelEl.style.opacity = '0';
    this.labelLayer.appendChild(this.barycenterLabelEl);

    // Kepler's 2nd Law Area Sweep Visualizer Group
    this.keplerSweepGroup = new THREE.Group();
    this.scene.add(this.keplerSweepGroup);

    // Asteroid Belt & Kuiper Belt
    this.buildBelts();

    // Sync all initial celestial bodies
    this.syncBodiesWithPhysics();
    this.applyResolution();

    // Event listeners
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerCancel);
    this.renderer.domElement.addEventListener('pointerleave', this.clearHighlight);
  }

  /**
   * Load equirectangular celestial backdrop texture (relative subpath safe for GitHub Pages).
   * Can also swap to starmap preview URL during orientation verification.
   */
  public loadSkyTexture(relativeOrAbsoluteUrl: string): void {
    const resolvedUrl = new URL(relativeOrAbsoluteUrl, window.location.href).toString();
    this.skyTexLoader.load(
      resolvedUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        // Disable mipmaps to prevent any 1px atan2 wrap-seam derivative artifact at RA=12h
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;

        const prevTex = this.milkyWayMat.uniforms.uMilkyMap.value as THREE.Texture | null;
        this.milkyWayMat.uniforms.uMilkyMap.value = tex;
        this.milkyWayMat.uniforms.uHasMap.value = 1.0;
        if (prevTex && prevTex !== tex) prevTex.dispose();
      },
      undefined,
      (err) => {
        console.warn('Failed to load Milky Way backdrop texture:', resolvedUrl, err);
      }
    );
  }

  /**
   * Convert Johnson B-V color index to realistic stellar RGB via Ballesteros (2012) T_eff -> blackbody RGB.
   * Missing B-V falls back to neutral starlight white.
   */
  private bvToRgb(bv: number | null): [number, number, number] {
    if (bv === null || !Number.isFinite(bv)) {
      return [0.98, 0.98, 0.96];
    }
    const clamped = THREE.MathUtils.clamp(bv, -0.4, 2.0);
    // Ballesteros (2012) empirical formula for effective blackbody temperature (Kelvin)
    const tempK = 4600 * (1 / (0.92 * clamped + 1.7) + 1 / (0.92 * clamped + 0.62));
    const t = tempK / 100;

    let r: number;
    let g: number;
    let b: number;

    if (t <= 66) {
      r = 255;
      g = 99.4708025861 * Math.log(Math.max(1, t)) - 161.1195681661;
      b = t <= 19 ? 0 : 138.5177312231 * Math.log(Math.max(1, t - 10)) - 305.0447927307;
    } else {
      r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
      g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
      b = 255;
    }

    // Subtle desaturation toward natural visual starlight so colors feel astronomical rather than neon
    const rn = THREE.MathUtils.clamp(r / 255, 0, 1);
    const gn = THREE.MathUtils.clamp(g / 255, 0, 1);
    const bn = THREE.MathUtils.clamp(b / 255, 0, 1);
    return [
      THREE.MathUtils.lerp(1.0, rn, 0.72),
      THREE.MathUtils.lerp(1.0, gn, 0.72),
      THREE.MathUtils.lerp(1.0, bn, 0.72),
    ];
  }

  /**
   * Build real ESA Hipparcos Vmag <= 6 starfield (5,041 stars) in exact J2000 Ecliptic -> Scene coordinates,
   * placed on a fixed-radius infinite celestial sphere attached to skyGroup.
   */
  private buildStarfield(): void {
    const { count, data } = decodeHipparcosCatalog();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const spikes = new Float32Array(count);

    const SKY_RADIUS = 4000;

    for (let i = 0; i < count; i++) {
      const o = i * 5;
      let dx = data[o] / 32767;
      let dy = data[o + 1] / 32767;
      let dz = data[o + 2] / 32767;
      const len = Math.hypot(dx, dy, dz) || 1;
      dx /= len;
      dy /= len;
      dz /= len;

      const vmag = data[o + 3] / 1000;
      const bvRaw = data[o + 4];
      const bv = bvRaw === HIPPARCOS_BV_MISSING_SENTINEL ? null : bvRaw / 1000;

      positions[i * 3] = dx * SKY_RADIUS;
      positions[i * 3 + 1] = dy * SKY_RADIUS;
      positions[i * 3 + 2] = dz * SKY_RADIUS;

      // Photometric visual mapping: smaller Vmag -> brighter & larger star point
      // Vmag spans roughly -1.44 (Sirius) to +6.00
      const norm = THREE.MathUtils.clamp((6.15 - vmag) / 7.6, 0, 1);
      const flux = 0.24 + Math.pow(norm, 2.05) * 1.45 + (vmag < 0.6 ? (0.6 - vmag) * 0.35 : 0);
      const size = 1.45 + Math.pow(norm, 2.25) * 7.6;
      const [cr, cg, cb] = this.bvToRgb(bv);

      colors[i * 3] = cr * flux;
      colors[i * 3 + 1] = cg * flux;
      colors[i * 3 + 2] = cb * flux;
      sizes[i] = size;
      phases[i] = (i * 1.6180339) % TWO_PI;
      spikes[i] = vmag < 1.25 ? THREE.MathUtils.clamp((1.25 - vmag) / 2.2, 0.15, 1.0) : 0.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpike', new THREE.BufferAttribute(spikes, 1));

    const stars = new THREE.Points(geo, this.starMaterial);
    stars.frustumCulled = false;
    stars.renderOrder = -99;
    this.skyGroup.add(stars);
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
      emissiveIntensity: 0.14,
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
      emissiveIntensity: 0.16,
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

  private lastBeltJD = NaN;
  private lastBeltMode?: ScaleMode;
  private lastBeltScale = 0;

  private updateBelts(jd: number, density = this.detail.density): void {
    const range = this.camera.position.distanceTo(this.controls.target);
    const visible = this.options.showBelts && !this.options.showGravityWell && !this.overlays.experiment.visible && range > 16;
    this.asteroidBeltMesh.visible = visible;
    this.kuiperBeltMesh.visible = visible;
    if (!visible) return;

    const dt = jd - 2451545.0;
    const mode = this.options.scaleMode;
    const falloff = THREE.MathUtils.smoothstep(range, 16, 89);
    const rockScaleMult = (mode === 'true_size' ? 0.28 : mode === 'true_orbit' ? 1.15 : 0.75)
      * falloff;
    // At survey scale these motions are sub-pixel for small time increments.
    if (Math.abs(this.lastBeltJD - jd) < 0.05 && this.lastBeltMode === mode &&
        Math.abs(this.lastBeltScale - rockScaleMult) < 0.002) return;
    this.lastBeltJD = jd;
    this.lastBeltMode = mode;
    this.lastBeltScale = rockScaleMult;

    const updateOneBelt = (mesh: THREE.InstancedMesh, seeds: AsteroidSeed[]) => {
      mesh.count = Math.round(seeds.length * density);
      for (let i = 0; i < mesh.count; i++) {
        const s = seeds[i];
        // The mean anomaly, not the true anomaly, increases uniformly.
        const mean = s.angle0 + s.omegaSpeed * dt;
        let E = mean + s.e * Math.sin(mean);
        E -= (E - s.e * Math.sin(E) - mean) / (1 - s.e * Math.cos(E));
        const xOrb = s.a * (Math.cos(E) - s.e);
        const zOrb = -s.a * Math.sqrt(1 - s.e * s.e) * Math.sin(E);

        const yTilt = zOrb * Math.sin(s.inc);
        const zTilt = zOrb * Math.cos(s.inc);

        const cosO = Math.cos(s.Omega);
        const sinO = Math.sin(s.Omega);
        const wx = xOrb * cosO - zTilt * sinO;
        const wz = xOrb * sinO + zTilt * cosO;

        mapHeliocentricVec3(this.tmpV1.set(wx, yTilt, wz), mode, this.dummyMatrix.position);
        this.dummyMatrix.rotation.set(s.rotX + dt * 0.02, s.rotY + dt * 0.03, s.rotZ);
        const sc = s.scale * rockScaleMult;
        this.dummyMatrix.scale.set(sc, sc * 0.78, sc * 0.9);
        this.dummyMatrix.updateMatrix();
        mesh.setMatrixAt(i, this.dummyMatrix.matrix);
      }
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateOneBelt(this.asteroidBeltMesh, this.asteroidSeeds);
    updateOneBelt(this.kuiperBeltMesh, this.kuiperSeeds);
  }

  private rebuildEclipticGrid(): void {
    const materials = new Set<THREE.Material>();
    while (this.eclipticGridGroup.children.length > 0) {
      const child = this.eclipticGridGroup.children[0];
      materials.add((child as THREE.Line).material as THREE.Material);
      this.eclipticGridGroup.remove(child);
      if ((child as THREE.Line).geometry) (child as THREE.Line).geometry.dispose();
    }

    materials.forEach(mat => mat.dispose());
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
    const mat = new THREE.LineBasicMaterial({
      color: 0x58e1ff,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
      depthWrite: false,
    });
    const outerMat = new THREE.LineBasicMaterial({
      color: 0x58e1ff,
      transparent: true,
      opacity: 0.52,
      depthTest: false,
      depthWrite: false,
    });

    const size = 5.6;
    const pts = [
      new THREE.Vector3(-size, 0, 0), new THREE.Vector3(size, 0, 0),
      new THREE.Vector3(0, -size, 0), new THREE.Vector3(0, size, 0),
      new THREE.Vector3(0, 0, -size), new THREE.Vector3(0, 0, size),
    ];
    const crosshair = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat);
    crosshair.renderOrder = 30;
    group.add(crosshair);

    const innerRingPts: THREE.Vector3[] = [];
    const outerRingPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * TWO_PI;
      innerRingPts.push(new THREE.Vector3(Math.cos(a) * 1.8, 0, Math.sin(a) * 1.8));
      outerRingPts.push(new THREE.Vector3(Math.cos(a) * 3.6, 0, Math.sin(a) * 3.6));
    }
    const innerRing = new THREE.Line(new THREE.BufferGeometry().setFromPoints(innerRingPts), mat);
    innerRing.renderOrder = 30;
    const outerRing = new THREE.Line(new THREE.BufferGeometry().setFromPoints(outerRingPts), outerMat);
    outerRing.renderOrder = 30;
    group.add(innerRing, outerRing);

    const coreBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 14, 14),
      new THREE.MeshBasicMaterial({
        color: 0x9cf4ff,
        depthTest: false,
        depthWrite: false,
      })
    );
    coreBeacon.renderOrder = 31;
    group.add(coreBeacon);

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
    // Per-instance GPU resources are released here. The unit spheres, nucleus,
    // surface maps and ArrowHelper geometries belong to shared caches.
    const local = [vis.root, vis.orbitLine, vis.trailLine, vis.velArrow, vis.accArrow];
    for (const node of local) {
      if (!node) continue;
      this.scene.remove(node);
      node.traverse(obj => {
        if (obj instanceof THREE.Sprite) obj.material.map?.dispose();
        else if (!(node instanceof THREE.ArrowHelper) && 'geometry' in obj) {
          const geo = (obj as THREE.Mesh).geometry;
          if (geo !== this.unitSphereGeo && geo !== this.mediumSphereGeo &&
              geo !== this.smallSphereGeo && geo !== this.nucleusGeo) geo.dispose();
        }
        if ('material' in obj) {
          const mat = (obj as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach(m => m.dispose());
          else mat.dispose();
        }
      });
    }
    vis.labelEl.remove();
  }

  private createBodyVisual(body: SimulationBody): BodyVisual {
    const spec = body.spec;
    const mode = this.options.scaleMode;
    const radius = getBodyVisualRadius(spec, mode);

    const root = new THREE.Group();
    const tiltGroup = new THREE.Group();
    const axes = equatorialFrame(spec.id);
    if (axes) {
      const x = new THREE.Vector3().copy(axes.node), y = new THREE.Vector3().copy(axes.pole);
      tiltGroup.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
    } else {
      tiltGroup.rotation.z = spec.obliquityDeg * DEG2RAD;
    }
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
    let ringParticles: RingParticles | undefined;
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
        const tubeGeo = new THREE.TubeGeometry(curve, 44, 0.014, 8, false);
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
      const tex = getPlanetTextures('earth', spec.colorHex);
      earthMat = createEarthMaterial(tex.map, tex.nightMap!, tex.cloudsMap!);
      mesh = new THREE.Mesh(this.unitSphereGeo, earthMat);
      tiltGroup.add(mesh);

      // Upgraded volumetric-feel cloud deck with warm sunset terminator & moonlit night side
      cloudMat = createCloudLayerMaterial({
        cloudMap: tex.cloudsMap,
        colorHex: '#f6f9ff',
        sunsetColorHex: '#ff9662',
        opacity: 0.81,
      });
      cloudsMesh = new THREE.Mesh(this.unitSphereGeo, cloudMat);
      cloudsMesh.scale.setScalar(1.008);
      cloudsMesh.userData.isFx = true;
      tiltGroup.add(cloudsMesh);

      // Shimmering North & South Polar Aurora Borealis / Australis Curtains
      const auroraGroup = this.createPolarAuroras('#3ef5a8', '#8a6cff', 0.54);
      auroraGroup.userData.isFx = true;
      auroraGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).material instanceof THREE.ShaderMaterial) {
          fxShaderMats.push((obj as THREE.Mesh).material as THREE.ShaderMaterial);
        }
      });
      tiltGroup.add(auroraGroup);
    } else {
      const textureKey = spec.id.startsWith('custom_')
        ? (spec.category === 'comet' ? 'halley' : spec.radiusKm > 5000 ? 'rogue' : 'asteroid')
        : spec.id;
      const tex = getPlanetTextures(textureKey, spec.colorHex);
      const irregular = spec.category === 'comet' || textureKey === 'asteroid';
      const mat = new THREE.MeshStandardMaterial({
        map: tex.map,
        bumpMap: tex.bumpMap ?? null,
        bumpScale: tex.map === tex.bumpMap ? 0.0022 * radius : 0.016 * radius,
        roughness:
          spec.category === 'planet' &&
          (spec.id === 'jupiter' || spec.id === 'saturn' || spec.id === 'uranus' || spec.id === 'neptune')
            ? 0.72
            : 0.88,
        metalness: 0.04,
      });
      mesh = new THREE.Mesh(irregular ? this.nucleusGeo : this.unitSphereGeo, mat);
      if (spec.id === 'pluto') shadePlutoPole(mat);
      if (irregular) mesh.scale.set(1.36, 0.77, 0.90);
      // Gas giants are oblate. Apply flattening within the tilt frame, never to their rings.
      const polarRatio: Record<string, number> = { jupiter: 0.935, saturn: 0.902, uranus: 0.977, neptune: 0.983 };
      if (polarRatio[spec.id]) mesh.scale.y = polarRatio[spec.id];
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
          opacity: mp.opacity * (spec.id === 'titan' ? 0.78 : spec.id === 'venus' ? 0.48 : spec.id === 'uranus' ? 0.16 : 0.28),
          bandStretch: mp.band,
          flowSpeed: mp.speed,
          coverage: mp.cov,
        });
        cloudsMesh = new THREE.Mesh(this.unitSphereGeo, cloudMat);
        cloudsMesh.scale.copy(mesh.scale).multiplyScalar(1 + (mp.scale - 1) * 0.50);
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
        const jAurora = this.createPolarAuroras('#54e8ff', '#9c6bff', 0.43);
        jAurora.scale.y = mesh.scale.y;
        jAurora.userData.isFx = true;
        jAurora.traverse((obj) => {
          if ((obj as THREE.Mesh).material instanceof THREE.ShaderMaterial) {
            fxShaderMats.push((obj as THREE.Mesh).material as THREE.ShaderMaterial);
          }
        });
        tiltGroup.add(jAurora);

        ringParticles = new RingParticles(spec, 420, 1.28, 1.82, '#d8b68c', 0.28);
      } else if (spec.id === 'neptune') {
        // Faint Adams ring arcs dust particles
        ringParticles = new RingParticles(spec, 240, 1.55, 1.92, '#7cb4ff', 0.34);
      } else if (spec.id === 'pluto') {
        // Sublimating pale-blue nitrogen ice haze motes
        const pMotes = this.createSurfacePlumePoints(110, '#c2e4ff', '#78a8e8', 0.18, 0.38, false);
        pMotes.userData.isFx = true;
        fxShaderMats.push(pMotes.material as THREE.ShaderMaterial);
        tiltGroup.add(pMotes);
      } else if (spec.id === 'io') {
        // Active sulfurous volcanic ballistic umbrella plumes!
        const ioPlumes = this.createSurfacePlumePoints(1560, '#ffbd67', '#b8a694', 0.09, 0.19, true);
        ioPlumes.userData.isFx = true;
        fxShaderMats.push(ioPlumes.material as THREE.ShaderMaterial);
        mesh.add(ioPlumes);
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
      atmosphereMesh = new THREE.Mesh(this.unitSphereGeo, atmosphereMat);
      atmosphereMesh.scale.copy(mesh.scale).multiplyScalar(spec.id === 'titan' ? 1.068 : 1.035);
      tiltGroup.add(atmosphereMesh);
    }

    // Planetary Rings (Saturn & Uranus) with real-time planet shadow casting + sparkling ice-crystal particles!
    if (spec.hasRings && spec.ringInnerRatio && spec.ringOuterRatio) {
      const ringKind = spec.id === 'uranus' ? 'uranus' : 'saturn';
      const ringTex = createPlanetaryRingTexture(ringKind, spec.ringInnerRatio, spec.ringOuterRatio);
      const ringGeo = new THREE.RingGeometry(spec.ringInnerRatio, spec.ringOuterRatio, 256, 1);
      const pole = new THREE.Vector3(0, 1, 0).applyQuaternion(tiltGroup.quaternion);
      ringMat = createPlanetaryRingMaterial(ringTex, spec.ringInnerRatio, spec.ringOuterRatio, pole, mesh.scale.y);
      if (mesh.material instanceof THREE.MeshStandardMaterial) {
        receiveRingShadow(mesh.material, ringMat);
      }
      ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      tiltGroup.add(ringMesh);

      const sparkleCount = ringKind === 'saturn' ? 1400 : 380;
      const sparkleColor = ringKind === 'saturn' ? '#fff3d6' : '#b8eeff';
      ringParticles = new RingParticles(
        spec, sparkleCount, spec.ringInnerRatio, spec.ringOuterRatio, sparkleColor,
        ringKind === 'saturn' ? 0.26 : 0.19, ringTex,
      );

      // Soft translucent outer E-ring icy mist halo for Saturn
      if (ringKind === 'saturn') {
        const eRingGeo = new THREE.RingGeometry(180000 / EQUATOR_KM.saturn, 480000 / EQUATOR_KM.saturn, 160, 1);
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
              float band = smoothstep(2.98, 3.9, r) * (1.0 - smoothstep(4.0, 7.96, r));
              float alpha = band * 0.041;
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

    if (ringParticles) {
      const u = ringParticles.material.uniforms;
      u.uRingNormal.value.set(0, 1, 0).applyQuaternion(tiltGroup.quaternion);
      u.uPolarRatio.value = mesh.scale.y;
      fxShaderMats.push(ringParticles.material);
      tiltGroup.add(ringParticles);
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
        const geo = new THREE.ConeGeometry(widthRatio, 1, 72, 32, true);
        geo.translate(0, -0.5, 0);
        geo.rotateX(-Math.PI / 2);
        const mat = new THREE.ShaderMaterial({
          uniforms: {
            uColor: { value: new THREE.Color(colorHex) },
            uOpacity: { value: opacity },
            uBend: { value: new THREE.Vector3() },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          vertexShader: /* glsl */ `
            uniform vec3 uBend;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              vUv = uv;
              vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
              mvPos.xyz += mat3(viewMatrix) * uBend * position.z * position.z;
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
              float along = pow(clamp(vUv.y, 0.0, 1.0), 1.95) * (1.0 - smoothstep(0.90, 1.0, vUv.y));
              float weave = 0.73 + 0.17 * cos(vUv.x * 75.398) + 0.10 * sin(vUv.x * 163.36 + vUv.y * 4.0);
              float alpha = along * edgeSoft * uOpacity * weave;
              gl_FragColor = vec4(uColor * 1.16, alpha);
            }
          `,
        });
        return new THREE.Mesh(geo, mat);
      };

      ionTailMesh = createTailCone('#4ab5ff', 0.53, 0.41);
      dustTailMesh = createTailCone('#ffe0b5', 0.35, 0.96);
      cometTailGroup.add(ionTailMesh);
      cometTailGroup.add(dustTailMesh);
      root.add(cometTailGroup);

      // Streaming GPU Ion & Dust Particles flowing off the comet nucleus
      const ionPts = this.createStreamPoints(580, '#d8feff', '#38c8ff', 0.58);
      ionStreamMat = ionPts.material as THREE.ShaderMaterial;
      ionStreamMat.uniforms.uSpread.value = 0.035;
      fxShaderMats.push(ionStreamMat);
      fxGroup.add(ionPts);

      const dustPts = this.createStreamPoints(430, '#fff3d6', '#f2a44c', 0.48);
      dustStreamMat = dustPts.material as THREE.ShaderMaterial;
      dustStreamMat.uniforms.uSpread.value = 0.085;
      fxShaderMats.push(dustStreamMat);
      fxGroup.add(dustPts);
    }

    root.add(fxGroup);

    mesh.userData.bodyId = spec.id;
    if (ringMesh) ringMesh.userData.bodyId = spec.id;

    tiltGroup.scale.setScalar(radius);
    if (coronaMesh) coronaMesh.scale.setScalar(radius * 1.24);
    this.scene.add(root);

    // Analytic Reference Orbit Line
    let orbitLine: OrbitRibbon | undefined;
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
      opacity: spec.id.startsWith('custom_') ? 0.84 : 0.42,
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
    labelEl.onpointerenter = e => { if (e.pointerType === 'mouse') this.highlight(spec.id); };
    labelEl.onpointerleave = this.clearHighlight;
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
      ringParticles,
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
    const northGeo = new THREE.CylinderGeometry(0.38, 0.35, 0.085, 72, 1, true);
    const southGeo = new THREE.CylinderGeometry(0.35, 0.38, 0.085, 72, 1, true);
    const mat = createAuroraMaterial(colorLowHex, colorHighHex, intensity);

    const north = new THREE.Mesh(northGeo, mat);
    north.position.y = 0.935;
    const south = new THREE.Mesh(southGeo, mat);
    south.position.y = -0.935;

    group.add(north, south);
    return group;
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

    // Schematic Io vents. Their local coordinates rotate with the texture.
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
        vTmp.copy(vent).add(new THREE.Vector3((rand() - 0.5) * 0.018, (rand() - 0.5) * 0.018, (rand() - 0.5) * 0.018)).normalize();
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

  private createOrbitLine(spec: CelestialBodySpec): OrbitRibbon {
    const line = new OrbitRibbon(spec.orbitColorHex, spec.category === 'moon', spec.category === 'comet');
    this.updateOrbitGeometry(line, spec);
    return line;
  }

  private updateOrbitGeometry(line: OrbitRibbon, spec: CelestialBodySpec): void {
    const el = getElementsForEpoch(spec, this.physics.julianDate);
    if (!el) return;
    const segs = spec.category === 'comet' ? 320 : spec.category === 'moon' ? 96 : 220;
    const rawPts = sampleKeplerOrbit(el, segs);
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

    line.setPoints(mapped);
  }

  public refreshEpochOrbits(): void {
    for (const body of this.physics.bodies) {
      const vis = this.visuals.get(body.spec.id);
      if (vis?.orbitLine) {
        this.updateOrbitGeometry(vis.orbitLine, body.spec);
      }
    }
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
    this.frame(this.focusedBodyId, this.isOverview, false);
  }

  public isOverview = true;
  public get flying(): boolean { return this.camTransition.active; }
  public readonly reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  public orbitRate = 0;
  private viewInset = 0;
  private targetInset = 0;
  private viewBottom = 0;
  private targetBottom = 0;
  private zoomFactor = 1;
  private profileView = false;

  public setPanelInset(pixels: number, bottom = 0): void {
    this.targetInset = pixels;
    this.targetBottom = bottom;
  }

  public setSkyBrightness(factor: number): void {
    this.milkyWayMat.uniforms.uExposure.value = 0.62 * factor;
  }

  public setDetail(mode: DetailMode): void {
    this.detail.select(mode);
    this.applyResolution();
  }

  public sampleFrame(seconds: number): void {
    if (this.detail.sample(seconds)) this.applyResolution();
  }

  private applyResolution(photo = false): void {
    const w = this.container.clientWidth || innerWidth, h = this.container.clientHeight || innerHeight;
    const display = this.detail.ratio(w, h, window.devicePixelRatio || 1);
    const ratio = photo ? this.detail.photoRatio(w, h, display) : display;
    if (this.renderer.getPixelRatio() !== ratio) {
      this.renderer.setPixelRatio(ratio);
      this.composer.setPixelRatio(ratio);
    }
    const bloomRatio = Math.min(1.25, ratio) * (!photo && this.detail.density < 0.65 ? 0.68 : 1);
    this.bloomPass.setSize(Math.round(w * bloomRatio), Math.round(h * bloomRatio));
    this.starMaterial.uniforms.uPixelRatio.value = ratio;
    this.starMaterial.uniforms.uViewportHeight.value = h;
    for (const visual of this.visuals.values()) {
      for (const mat of visual.fxShaderMats) if (mat.uniforms.uPixelRatio) mat.uniforms.uPixelRatio.value = ratio;
    }
    this.lastBeltJD = NaN;
  }

  private selectGeometry(): void {
    const focal = this.renderer.domElement.height * this.camera.zoom * 0.5 / Math.tan(this.camera.fov * DEG2RAD / 2);
    for (const v of this.visuals.values()) {
      const pixels = focal * v.tiltGroup.scale.x / Math.max(0.001, this.camera.position.distanceTo(v.root.position));
      const sphere = pixels > 76 ? this.unitSphereGeo : pixels > 13 ? this.mediumSphereGeo : this.smallSphereGeo;
      if (v.mesh.geometry !== this.nucleusGeo) v.mesh.geometry = sphere;
      if (v.atmosphereMesh) v.atmosphereMesh.geometry = sphere;
      if (v.coronaMesh) v.coronaMesh.geometry = sphere;
      if (v.cloudsMesh) v.cloudsMesh.geometry = sphere;
      if (v.id === 'io' && v.mesh.children[0]) v.mesh.children[0].visible = this.options.showEffects && pixels > 13;
    }
  }

  public viewExperiment(instant = false): void {
    this.resetOverview(instant);
    const distance = (this.options.scaleMode === 'true_orbit' ? 235 : 104) * Math.max(1, 0.87 / this.camera.aspect);
    this.instrumentView(this.sunScenePos, new THREE.Vector3(0.12, 1.45, 1), distance);
  }

  private instrumentView(center: THREE.Vector3, direction: THREE.Vector3, distance: number): void {
    const end = direction.normalize().multiplyScalar(distance).add(center);
    if (this.camTransition.active) {
      this.planCameraFlight(end, center);
    } else {
      this.controls.target.copy(center);
      this.camera.position.copy(end);
    }
  }

  public setRuler(pair: [string, string] | null, instant = false): void {
    this.rulerEnds = pair;
    this.overlays.ruler.visible = false;
    if (!pair) return;
    this.resetOverview(instant);
    const a = this.visuals.get(pair[0])!, b = this.visuals.get(pair[1])!;
    const v = new THREE.Vector3().subVectors(b.root.position, a.root.position);
    this.rulerCenter.copy(a.root.position).lerp(b.root.position, 0.5);
    const distance = (v.length() + 2.3 * Math.max(a.baseRadius, b.baseRadius))
      * Math.max(1.1, 1.6 / this.camera.aspect);
    const direction = new THREE.Vector3(-v.z, 0.5 * v.length(), v.x);
    this.instrumentView(this.rulerCenter, direction, distance);
    this.controls.minDistance = 0.15;
  }

  public setGravityWell(enabled: boolean): void {
    this.options.showGravityWell = enabled;
    this.profileView = false;
    this.resetOverview();
  }

  public viewWellProfile(side: boolean): void {
    this.profileView = side;
    this.resetOverview();
  }

  private overviewDistance(well: boolean): number {
    const mode = this.options.scaleMode;
    const range = (mode === 'true_orbit' ? 295 : mode === 'true_size' ? 161 : 112)
      * Math.max(1, 0.74 / this.camera.aspect);
    if (!well) return range;
    const height = 32 * this.wellDepth * Math.pow(this.physics.solarMassMultiplier, 0.61);
    return Math.max(range * (this.profileView ? 0.79 : 0.94), (height * 0.62 + 5) / 0.31);
  }

  public fitProbe(): void {
    const r = mapHeliocentricDistance(this.probe.radiusAU, this.options.scaleMode);
    const { clientWidth: w } = this.container;
    const width = Math.max(0.4, 1 - this.targetInset / w) * this.camera.aspect;
    const distance = Math.max(this.overviewDistance(true),
      1.18 * r / (Math.min(1.6, width) * Math.tan(this.camera.fov * DEG2RAD * 0.5)));
    const fly = this.camTransition;
    const target = fly.active ? fly.endTarget : this.controls.target;
    const offset = this.tmpV3.copy(fly.active ? fly.endPos : this.camera.position).sub(target);
    if (fly.active) {
      fly.endPos.copy(offset.setLength(distance)).add(target);
      fly.aim.plan(fly.startPos, fly.startTarget, fly.endPos, target);
    }
    else this.zoomFactor = distance / offset.length();
  }

  public zoom(factor: number): void {
    this.camTransition.active = false;
    this.zoomFactor = THREE.MathUtils.clamp(this.zoomFactor * factor, 0.3, 3);
  }

  public resetOverview(instant = false): void {
    this.options.cameraMode = 'free';
    this.frame('sun', true, instant);
  }

  public focusBody(bodyId: string, instant = false): void {
    this.frame(bodyId, false, instant);
  }

  public setCameraMode(mode: CameraMode): void {
    this.options.cameraMode = mode;
    this.frame(this.focusedBodyId, this.isOverview, false);
  }

  // Choose between similarly illuminated angles. Keep nearby moons in the
  // composition, but avoid eclipsing the subject with an unrelated planet.
  private inspectionDirection(vis: BodyVisual, distance: number, sunward: THREE.Vector3, side: THREE.Vector3): THREE.Vector3 {
    const body = this.physics.bodyMap.get(vis.id)!.spec;
    const group = body.category === 'moon' ? body.parentId : vis.id;
    const pole = new THREE.Vector3(0, 1, 0).applyQuaternion(vis.tiltGroup.quaternion);
    const view = new THREE.Vector3(), best = new THREE.Vector3();
    const delta = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
    const halfHeight = Math.tan(this.camera.fov * DEG2RAD * 0.5);
    const subject = vis.baseRadius / distance;
    let minimum = Infinity;
    for (const sign of [1, -1]) {
      for (const altitude of [0.34, 0.52, 0.14, -0.32]) {
        view.copy(sunward).multiplyScalar(0.66).addScaledVector(side, 0.76 * sign);
        view.y += altitude;
        view.normalize();
        const alignment = pole.dot(view);
        if (body.hasRings && Math.abs(alignment) < 0.35) {
          view.addScaledVector(pole, (alignment < 0 ? -0.41 : 0.41) - alignment).normalize();
        }
        right.crossVectors(this.camera.up, view).normalize();
        up.crossVectors(view, right);
        let score = 0.07 * Math.abs(altitude - 0.34) + (sign < 0 ? 0.012 : 0);
        if (vis.id === 'pluto') score += Math.abs(alignment - 0.35) * 0.45;
        for (const other of this.visuals.values()) {
          if (other === vis) continue;
          delta.subVectors(other.root.position, vis.root.position).addScaledVector(view, -distance);
          if (delta.length() < other.baseRadius * 1.2) score += 100;
          const depth = -delta.dot(view);
          if (depth <= 0) continue;
          const r = other.baseRadius / depth;
          const x = Math.abs(delta.dot(right) / depth), y = Math.abs(delta.dot(up) / depth);
          if (x > halfHeight * this.camera.aspect + r || y > halfHeight + r) continue;
          const d = Math.hypot(x, y);
          if (d < subject + r && depth < distance) score += 20;
          if (d + r < subject && depth > distance) continue;
          const related = other.id === group || this.physics.bodyMap.get(other.id)?.spec.parentId === group;
          score += (related ? 0.03 : 1) * r / subject;
          if (d < subject * 1.13 + r) score += 0.6;
        }
        if (score < minimum) { minimum = score; best.copy(view); }
      }
    }
    return best;
  }

  private frame(bodyId: string, overview: boolean, instant: boolean): void {
    const body = this.physics.bodyMap.get(bodyId);
    const vis = this.visuals.get(bodyId);
    if (!body || !vis) return;
    this.isOverview = overview;
    this.focusedBodyId = bodyId;
    this.zoomFactor = 1;
    this.updateBodyTransforms(0);
    const target = vis.root.position.clone();
    const mode = this.options.scaleMode;
    const portrait = this.camera.aspect < 0.9;
    const well = overview && this.options.showGravityWell;
    const fit = Math.max(1, (body.spec.hasRings ? 1.16 : 0.80) / this.camera.aspect);
    const dir = new THREE.Vector3();
    let dist = getFocusCameraDistance(body.spec, mode) * fit;
    if (overview) {
      dist = this.overviewDistance(well);
      dir.set(0.05, portrait ? 0.55 : 0.395, 1);
      if (well) {
        dir.set(0.025, this.profileView ? 0.035 : 0.315, 1);
        const height = 32 * this.wellDepth * Math.pow(this.physics.solarMassMultiplier, 0.61);
        target.y -= Math.max(this.profileView ? 12 : 9, 0.405 * height - 4);
      }
    } else if (bodyId === 'sun') {
      dir.set(0.33, 0.26, 1);
    } else {
      const sunward = this.sunScenePos.clone().sub(target).normalize();
      const side = new THREE.Vector3().crossVectors(this.camera.up, sunward).normalize();
      dir.copy(sunward).multiplyScalar(0.66).addScaledVector(side, 0.76);
      dir.y += 0.34;
      if (this.options.cameraMode === 'free' && body.spec.category !== 'comet') {
        dir.copy(this.inspectionDirection(vis, dist, sunward, side));
      }
      if (body.spec.category === 'comet') {
        dist = 11.8 * Math.max(1, 0.9 / this.camera.aspect);
        dir.copy(side).addScaledVector(sunward, 0.17);
        dir.y += 0.48;
        target.addScaledVector(sunward, -2.85);
      }
    }
    if (this.options.cameraMode === 'top_down') dir.set(0, 1, 0.001);
    dir.normalize();
    if (body.spec.ringOuterRatio) {
      // Fit the actual ring projection inside the available screen. Its nearer
      // edge appears larger, especially on Uranus with its nearly upright rings.
      const { clientWidth: w, clientHeight: h } = this.container;
      const small = w < 760 && h > 520;
      const margin = small ? 197 : h <= 520 ? 65 : h <= 740 ? 92 : 110;
      const halfH = Math.tan(this.camera.fov * DEG2RAD * 0.5);
      const right = new THREE.Vector3().crossVectors(this.camera.up, dir).normalize();
      const up = new THREE.Vector3().crossVectors(dir, right);
      const pole = new THREE.Vector3(0, 1, 0).applyQuaternion(vis.tiltGroup.quaternion);
      const extent = (axis: THREE.Vector3, slope: number) => Math.max(
        dir.clone().addScaledVector(axis, 1 / slope).projectOnPlane(pole).length(),
        dir.clone().addScaledVector(axis, -1 / slope).projectOnPlane(pole).length(),
      );
      const vertical = extent(up, halfH * Math.max(0.30, 1 - 2 * margin / Math.max(1, h)));
      const horizontal = extent(right, halfH * this.camera.aspect * (small ? 0.90 : 0.78));
      dist = Math.max(dist, vis.baseRadius * body.spec.ringOuterRatio * Math.max(vertical, horizontal));
    }
    const end = target.clone().addScaledVector(dir, dist);
    this.controls.minDistance = overview ? Math.max(1, vis.baseRadius * 1.22) :
      Math.max(0.13, vis.baseRadius * (body.spec.category === 'comet' ? 1.9 : 1.22));
    this.prevFocusPos.copy(vis.root.position);
    this.hasPrevFocus = true;
    const fly = this.camTransition;
    fly.active = !(instant || this.reduceMotion.matches);
    if (!fly.active) {
      this.camera.position.copy(end);
      this.controls.target.copy(target);
      this.camera.lookAt(target);
      return;
    }
    this.planCameraFlight(end, target);
  }

  private planCameraFlight(end: THREE.Vector3, target: THREE.Vector3): void {
    const fly = this.camTransition;
    fly.elapsed = 0;
    fly.startPos.copy(this.camera.position);
    fly.endPos.copy(end);
    fly.startTarget.copy(this.controls.target);
    fly.endTarget.copy(target);
    const angle = fly.aim.plan(fly.startPos, fly.startTarget, end, target);
    const travel = 0.76 + Math.sqrt(fly.startPos.distanceTo(end)) * 0.051;
    fly.duration = Math.max(Math.min(1.65, travel), 0.75 + angle * 0.32);
    const obstacles = [...this.visuals.values()].map(v => ({
      center: v.root.position, radius: v.tiltGroup.scale.x * 1.16 + 0.042,
    })).filter(o => o.center.distanceTo(fly.startPos) > o.radius && o.center.distanceTo(end) > o.radius);
    fly.bend.copy(planFlight(fly.startPos, end, obstacles));
  }

  /** Queue the same HDR material variants as RenderPass. On drivers with
   * parallel shader linking, the GPU works during the opening eclipse. */
  public prepareArrival(): void {
    const previous = this.renderer.getRenderTarget();
    try {
      this.renderer.setRenderTarget(this.composer.readBuffer);
      this.renderer.compile(this.scene, this.camera);
    } finally {
      this.renderer.setRenderTarget(previous);
    }
  }

  // Feed the final segment of the opening into the same real camera used by exploration.
  public enterSystem(t: number): void {
    const p = 1 - THREE.MathUtils.clamp(t, 0, 1);
    const dist = this.overviewDistance(false);
    const target = this.sunScenePos;
    this.controls.target.copy(target);
    this.camera.position.set(0.05 - p * 0.75, (this.camera.aspect < 0.9 ? 0.55 : 0.395) + p * 0.38, 1)
      .normalize().multiplyScalar(dist * (1 + p * p * (1.1 + p * 5.5))).add(target);
  }

  /** Get a clean WebGL exposure without DOM markers, even with preserveDrawingBuffer off. */
  public capture(): Promise<Blob | null> {
    // Canvas takes its snapshot synchronously before the asynchronous PNG encode.
    // Restore the live buffer in the same task, without stepping the camera,
    // animation, or adaptive detail controller.
    const renderStill = (photo: boolean) => {
      this.applyResolution(photo);
      this.selectGeometry();
      this.updateBelts(this.physics.julianDate, photo ? 1 : this.detail.density);
      this.composer.render();
    };
    try {
      renderStill(true);
      return new Promise(resolve => this.renderer.domElement.toBlob(resolve, 'image/png'));
    } finally {
      renderStill(false);
    }
  }

  /**
   * Per-frame scene update + render pass.
   */
  public render(realDtSec: number): void {
    this.elapsedRealTime += realDtSec;
    if (this.visuals.size !== this.physics.bodies.length) this.syncBodiesWithPhysics();

    // Update shader clocks
    this.starMaterial.uniforms.uTime.value = this.elapsedRealTime;

    // Update all celestial positions, rotations, shaders, tails, trails, and vectors
    this.updateBodyTransforms(realDtSec);
    this.overlays.experiment.position.copy(this.sunScenePos);
    if (this.rulerEnds) {
      const a = this.visuals.get(this.rulerEnds[0])?.root.position;
      const b = this.visuals.get(this.rulerEnds[1])?.root.position;
      if (a && b) {
        const center = this.tmpV1.copy(a).lerp(b, 0.5);
        const shift = this.tmpV2.copy(center).sub(this.rulerCenter);
        this.rulerCenter.copy(center);
        if (this.camTransition.active) {
          this.camTransition.endTarget.add(shift);
          this.camTransition.endPos.add(shift);
        } else {
          this.controls.target.add(shift);
          this.camera.position.add(shift);
        }
        this.prevFocusPos.copy(this.sunScenePos);
        this.overlays.measure(a, b, this.reduceMotion.matches ? 0.5 : this.elapsedRealTime / 3,
          this.camera.position.distanceTo(this.controls.target));
      }
    }
    this.updateGravityWell();
    this.updateKeplerSweepVisuals();

    // Update Solar System Barycenter marker from live physical center of mass (exact same scale mapping as bodies)
    const baryAU = this.physics.getBarycenterAU();
    mapHeliocentricVec3(baryAU, this.options.scaleMode, this.barycenterGroup.position);

    // Toggle auxiliary layers
    this.eclipticGridGroup.visible = this.options.showEclipticGrid;
    this.barycenterGroup.visible = this.options.showBarycenter;
    this.barycenterLinkLine.visible = this.options.showBarycenter;
    if (this.options.showBarycenter) {
      const sunVis = this.visuals.get('sun');
      const sunR = sunVis ? sunVis.baseRadius : 4.6;
      const markerScale = Math.max(0.85, sunR / 4.6);
      this.barycenterGroup.scale.setScalar(markerScale);
      this.barycenterGroup.rotation.y = this.elapsedRealTime * 0.4;

      const linkPos = this.barycenterLinkLine.geometry.attributes.position as THREE.BufferAttribute;
      linkPos.setXYZ(0, this.sunScenePos.x, this.sunScenePos.y, this.sunScenePos.z);
      linkPos.setXYZ(
        1,
        this.barycenterGroup.position.x,
        this.barycenterGroup.position.y,
        this.barycenterGroup.position.z
      );
      linkPos.needsUpdate = true;
    }

    // Update camera tracking & smooth transitions
    this.updateCamera(realDtSec);
    this.updateBelts(this.physics.julianDate);
    this.selectGeometry();
    this.probe.update(this.options.scaleMode, this.camera, this.container.clientHeight);

    // Lock celestial sky sphere to camera position so stars & Milky Way respond strictly to camera rotation
    this.skyGroup.position.copy(this.camera.position);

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
      this.eclipticGridGroup.position.copy(this.sunScenePos);
      this.asteroidBeltMesh.position.copy(this.sunScenePos);
      this.kuiperBeltMesh.position.copy(this.sunScenePos);
    }

    // First pass: heliocentric bodies
    for (const body of this.physics.bodies) {
      if (body.spec.category === 'moon') continue;
      const vis = this.visuals.get(body.spec.id);
      if (!vis) continue;

      // Apply the nonlinear mapping in the same heliocentric frame as the orbits.
      if (sunBody && body !== sunBody) {
        this.tmpV1.copy(body.pos).sub(sunBody.pos);
        mapHeliocentricVec3(this.tmpV1, mode, vis.root.position).add(this.sunScenePos);
        vis.trailLine.position.copy(this.sunScenePos);
      } else {
        vis.root.position.copy(this.sunScenePos);
      }
      // The New Horizons mosaic is centered on the encounter hemisphere.
      vis.mesh.rotation.y = body.rotationAngle + (body.spec.id === 'pluto' ? Math.PI : 0);
      if (vis.cloudsMesh) {
        // Avoid a phase jump when the physical spin angle wraps through 2π.
        vis.cloudsMesh.rotation.y = vis.mesh.rotation.y + this.elapsedRealTime * 0.009;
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
      vis.ringParticles?.update(this.physics.julianDate, this.sunScenePos, vis.root.position, vis.baseRadius);

      // Sun shader uniforms & mass-dependent scale feedback
      if (vis.sunMat) {
        vis.sunMat.uniforms.uTime.value = this.elapsedRealTime;
        if (vis.glowSprite) {
          const far = THREE.MathUtils.smoothstep(this.camera.position.distanceTo(vis.root.position) / vis.baseRadius, 6, 20);
          vis.sunMat.uniforms.uDistanceFade.value = far;
          vis.glowSprite.material.opacity = 0.20 + 0.53 * far;
          vis.glowSprite.scale.setScalar(vis.baseRadius * (5.25 + 2.65 * far));
        }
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
        vis.earthMat.uniforms.uCloudShift.value = -this.elapsedRealTime * 0.009 / TWO_PI;
        vis.earthMat.uniforms.uCloudShadow.value = fxOn ? 1 : 0;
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

        // Charged particles follow the solar wind. Slower dust curves back
        // in the orbital plane, with curvature set by the transverse velocity.
        this.tmpV2.addScaledVector(this.tmpV1, -this.tmpV2.dot(this.tmpV1));
        this.tmpV3.copy(this.tmpV1).addScaledVector(this.tmpV2, 0.12).normalize();
        const dust = vis.dustTailMesh.material as THREE.ShaderMaterial;
        dust.uniforms.uBend.value.copy(this.tmpV2).multiplyScalar(tailLen * 0.18);
        dust.uniforms.uOpacity.value = 0.35 * Math.min(1, activity);
        (vis.ionTailMesh.material as THREE.ShaderMaterial).uniforms.uOpacity.value = 0.53 * Math.min(1, activity);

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
          vis.glowSprite.scale.setScalar(vis.baseRadius * (4.8 + activity * 1.22));
          vis.glowSprite.material.opacity = Math.min(0.35, activity * 0.19);
        }
      }

      // Orbit visibility (highlight focused planet's orbit)
      if (vis.orbitLine) {
        // Hide static analytic reference ellipse if solar mass changed from 1.0 (N-body trails tell the true story!)
        const massPerturbed = Math.abs(this.physics.solarMassMultiplier - 1.0) > 0.02;
        const wide = this.isOverview || this.camera.position.distanceTo(this.controls.target) > 32;
        vis.orbitLine.visible = this.options.showOrbits && !massPerturbed && (wide || this.options.showVectors);
        vis.orbitLine.position.copy(this.sunScenePos);
        const mat = vis.orbitLine.material;
        const isFocused = this.focusedBodyId === body.spec.id;
        mat.uniforms.uOpacity.value = (this.hoverId === body.spec.id ? 0.7 : isFocused ? 0.45 : body.spec.category === 'comet' ? 0.18 : 0.135)
          * (this.options.showGravityWell ? 0.42 : 1);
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
      for (const child of vis.mesh.children) if (child.userData.isFx) child.visible = this.options.showEffects;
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
        vis.orbitLine.visible = this.options.showOrbits && camDistToParent < 45 && (this.isOverview || this.focusedBodyId === moon.spec.parentId || this.focusedBodyId === moon.spec.id);
        vis.orbitLine.material.uniforms.uOpacity.value = 0.10;
      }

      // Moon trails only shown when inspecting parent or moon closely
      const camDistToParent = this.camera.position.distanceTo(parentVis.root.position);
      vis.trailLine.visible = this.options.showTrails && camDistToParent < 42 && this.options.showVectors;
      (vis.trailLine.material as THREE.LineBasicMaterial).opacity = 0.24;
      if (vis.trailLine.visible) {
        this.updateMoonTrail(moon, parentBody.spec, parentVis.root.position, vis, mode);
      }
    }

    void realDtSec;
  }

  private updateTrail(body: SimulationBody, vis: BodyVisual, mode: ScaleMode): void {
    const show = this.options.showTrails && body.trail.length > 1 &&
      (this.isOverview || this.camera.position.distanceTo(this.controls.target) > 32 || this.options.showVectors);
    vis.trailLine.visible = show;
    if (!show) return;

    const pts = body.trail;
    const cache = vis.trailLine.userData;
    if (cache.last === pts[pts.length - 1] && cache.mode === mode) return;
    cache.last = pts[pts.length - 1];
    cache.mode = mode;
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
    vis.trailLine.position.copy(parentScenePos);
    const cache = vis.trailLine.userData;
    if (cache.last === pts[pts.length - 1] && cache.mode === mode) return;
    cache.last = pts[pts.length - 1];
    cache.mode = mode;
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

    const primary = this.physics.getHeliocentricBodies().sort((a, b) => b.massSolar - a.massSolar);
    const posArr = this.gravityWellMat.uniforms.uSourcesPos.value as THREE.Vector3[];
    const weightArr = this.gravityWellMat.uniforms.uSourcesWeight.value as number[];

    let count = 0;
    for (let i = 0; i < primary.length && count < MAX_GRAVITY_SOURCES; i++) {
      const b = primary[i];
      const vis = this.visuals.get(b.spec.id);
      if (!vis) continue;
      posArr[count].copy(vis.root.position);
      weightArr[count] = b.spec.id === 'sun' ? 0 : Math.log10(1 + b.massSolar * 1e8) * 1.01;
      count++;
    }
    const u = this.gravityWellMat.uniforms;
    u.uSourceCount.value = count;
    u.uMaxRadius.value = this.options.scaleMode === 'true_orbit' ? 425 : 170;
    u.uSoftening.value = this.options.scaleMode === 'true_size' ? 6.1 : 3.4;
    u.uStretch.value = this.wellDepth;
    u.uDepth.value = 32 * Math.pow(this.physics.solarMassMultiplier, 0.61);
  }

  private updateKeplerSweepVisuals(): void {
    const group = this.keplerSweepGroup;
    group.visible = this.options.showKeplerArea;
    if (!group.visible) {
      this.physics.setSweepBody(null);
      return;
    }
    const focus = this.physics.bodyMap.get(this.focusedBodyId);
    const id = focus && focus.spec.id !== 'sun' && focus.spec.category !== 'moon' ? focus.spec.id : 'mercury';
    this.physics.setSweepBody(id);
    const completed = this.physics.sweepWedges;
    const active = this.physics.activeSweepWedge;
    const count = completed.length + (active ? 1 : 0);
    group.position.copy(this.sunScenePos);
    while (group.children.length < count) {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array((MAX_KEPLER_SWEEP_POINTS - 1) * 9);
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
      const material = new THREE.MeshBasicMaterial({
        color: group.children.length % 2 ? 0x58d8ff : 0xf5b963,
        transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    for (let i = 0; i < group.children.length; i++) {
      const mesh = group.children[i] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
      const wedge = i === completed.length ? active : completed[i];
      mesh.visible = !!wedge && wedge.points.length >= 2;
      if (!mesh.visible || !wedge) continue;
      mesh.material.opacity = wedge === active ? 0.35 : 0.2 + (i / count) * 0.14;
      if (mesh.userData.wedge === wedge && mesh.userData.mode === this.options.scaleMode &&
          mesh.userData.age === wedge.ageDays) continue;
      mesh.userData = { wedge, mode: this.options.scaleMode, age: wedge.ageDays };
      const positions = mesh.geometry.getAttribute('position');
      const points = wedge.points;
      mapHeliocentricVec3(points[0], this.options.scaleMode, this.tmpV1);
      for (let k = 1; k < points.length; k++) {
        positions.setXYZ(3 * k - 2, this.tmpV1.x, this.tmpV1.y, this.tmpV1.z);
        mapHeliocentricVec3(points[k], this.options.scaleMode, this.tmpV1);
        positions.setXYZ(3 * k - 1, this.tmpV1.x, this.tmpV1.y, this.tmpV1.z);
      }
      positions.needsUpdate = true;
      mesh.geometry.setDrawRange(0, (points.length - 1) * 3);
    }
  }

  private updateCamera(realDtSec: number): void {
    const focus = this.visuals.get(this.focusedBodyId);
    if (!focus) return;
    const position = focus.root.position;
    const camera = this.camera;
    const target = this.controls.target;
    const fly = this.camTransition;
    const delta = this.tmpV1.copy(position).sub(this.prevFocusPos);
    if (!this.hasPrevFocus) delta.setScalar(0);
    const damping = this.reduceMotion.matches ? 1 : 1 - Math.exp(-realDtSec * 11);

    if (fly.active) {
      fly.elapsed += realDtSec;
      const t = THREE.MathUtils.smootherstep(fly.elapsed, 0, fly.duration);
      fly.endTarget.add(delta);
      fly.endPos.add(delta);
      flyPoint(camera.position, fly.startPos, fly.endPos, fly.bend, t);
      fly.aim.apply(target, camera.position, t);
      if (fly.elapsed >= fly.duration) fly.active = false;
    } else {
      camera.position.add(delta);
      target.add(delta);
      if (this.options.cameraMode === 'sun_locked' && this.focusedBodyId !== 'sun') {
        const dist = camera.position.distanceTo(target);
        const dir = this.tmpV2.copy(this.sunScenePos).sub(position).normalize();
        const side = this.tmpV3.crossVectors(camera.up, dir).normalize();
        dir.multiplyScalar(0.66).addScaledVector(side, 0.76);
        dir.y += 0.34;
        camera.position.lerp(dir.normalize().multiplyScalar(dist).add(target), damping);
      }
      if (this.orbitRate && !this.reduceMotion.matches) {
        camera.position.sub(target).applyAxisAngle(camera.up, this.orbitRate * realDtSec).add(target);
      }
      if (Math.abs(this.zoomFactor - 1) > 0.0001) {
        const z = Math.pow(this.zoomFactor, damping);
        camera.position.sub(target).multiplyScalar(z).add(target);
        this.zoomFactor /= z;
      }
    }

    if (Math.abs(this.targetInset - this.viewInset) > 0.1 || Math.abs(this.targetBottom - this.viewBottom) > 0.1) {
      this.viewInset = THREE.MathUtils.lerp(this.viewInset, this.targetInset, damping);
      this.viewBottom = THREE.MathUtils.lerp(this.viewBottom, this.targetBottom, damping);
      const { clientWidth: w, clientHeight: h } = this.container;
      if (Math.max(this.viewInset, this.viewBottom) < 0.15) {
        camera.zoom = 1;
        camera.clearViewOffset();
      } else if (w && h) {
        camera.zoom = Math.max(0.42, Math.min(1, 1.12 - this.viewInset / w, 1.37 - 1.37 * this.viewBottom / h));
        camera.setViewOffset(w, h, this.viewInset / 2, this.viewBottom / 2, w, h);
      }
    }
    // OrbitControls can retain drag inertia across a flight. Keep its target
    // current while avoiding the overshoot caused by updating a second time.
    if (fly.active) camera.lookAt(target);
    else this.controls.update(realDtSec);
    // A moving planet can cross a precomputed arc, or enter the lens during a drag.
    for (const v of this.visuals.values()) {
      const r = v.tiltGroup.scale.x * (v.mesh.geometry === this.nucleusGeo ? 1.56 : 1.045) + 0.045;
      const d = this.tmpV1.copy(camera.position).sub(v.root.position);
      if (d.lengthSq() >= r * r) continue;
      if (d.lengthSq() < 1e-12) d.copy(camera.up);
      camera.position.copy(v.root.position).addScaledVector(d.normalize(), r);
      camera.lookAt(target);
    }
    this.prevFocusPos.copy(position);
    this.hasPrevFocus = true;
  }

  private updateLabels(): void {
    const { clientWidth: width, clientHeight: height } = this.container;
    const portrait = width < 760 && height > 520;
    const detail = !this.isOverview && this.camera.position.distanceTo(this.controls.target) < 32;
    const focused = this.physics.bodyMap.get(this.focusedBodyId)?.spec;
    const host = focused?.category === 'moon' ? focused.parentId : this.focusedBodyId;
    const scale = height * 0.5 * this.camera.zoom / Math.tan(this.camera.fov * DEG2RAD * 0.5);
    const boxes: { x: number; y: number; half: number }[] = [];
    const projected = [];
    for (const [id, vis] of this.visuals) {
      const body = this.physics.bodyMap.get(id)!;
      const clip = this.tmpV1.copy(vis.root.position).applyMatrix4(this.camera.matrixWorldInverse);
      const z = -clip.z;
      clip.applyMatrix4(this.camera.projectionMatrix);
      const x = (clip.x * 0.5 + 0.5) * width;
      const y = (0.5 - clip.y * 0.5) * height;
      const r = scale * vis.tiltGroup.scale.x / Math.max(z, 0.01);
      projected.push({ vis, body, x, y, z, r });
    }
    const byDistance = projected.sort((a, b) => a.z - b.z);
    const priority = [...byDistance].sort((a, b) => {
      const rank = (v: typeof a) => v.vis.id === this.focusedBodyId ? 0 :
        v.vis.id.startsWith('custom_') ? 1 : v.body.spec.category === 'moon' ? 3 : 2;
      return rank(a) - rank(b);
    });
    for (const { vis, body, x, y, r, z } of priority) {
      const label = vis.labelEl;
      const isFocused = vis.id === this.focusedBodyId;
      const isMoon = body.spec.category === 'moon';
      const parent = isMoon && body.spec.parentId ? this.visuals.get(body.spec.parentId) : undefined;
      const left = portrait ? 4 : 119;
      const right = width - this.viewInset - (portrait ? 6 : 62);
      const half = 11 + body.spec.nameZh.length * (portrait ? 5.5 : 6.3);
      const offset = Math.max(4, r) + (portrait ? 13 : 17);
      let sy = y - offset;
      const related = vis.id === host || body.spec.parentId === host;
      let show = this.options.showLabels && z > 0 && (!detail || related || this.hoverId === vis.id) &&
        x > left + half && x < right - half && y > 50 && y < height - 47 &&
        !(isFocused && !this.isOverview) && r < Math.min(width, height) * 0.17 &&
        (!parent || this.camera.position.distanceTo(parent.root.position) < 31) &&
        !byDistance.some(p => p.z > 0 && p.z < z && (x - p.x) ** 2 + (y - p.y) ** 2 < (p.r + 1) ** 2);
      if (show) {
        const free = (cy: number) => cy > (portrait ? 109 : 84) && cy < height - (portrait ? 147 : 104) &&
          !(portrait && cy < 175 && x + half > width - 117) &&
          !boxes.some(b => Math.abs(cy - b.y) < 24 && Math.abs(x - b.x) < b.half + half + 4) &&
          !byDistance.some(p => p.z > 0 && p.vis !== vis &&
            Math.hypot(Math.max(Math.abs(x - p.x) - half, 0), Math.max(Math.abs(cy - p.y) - 9, 0)) < p.r + 2);
        if (!free(sy)) {
          sy = y + offset;
          show = free(sy);
        }
      }
      if (label.hidden === show) label.hidden = !show;
      if (!show) continue;
      boxes.push({ x, y: sy, half });
      label.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(sy) + 'px,0) translate(-50%,-50%)';
      label.classList.toggle('is-active', isFocused);
    }

    const badge = this.barycenterLabelEl;
    badge.hidden = !this.options.showBarycenter || !this.options.showLabels;
    if (!badge.hidden) {
      this.tmpV1.copy(this.barycenterGroup.position).project(this.camera);
      const x = (this.tmpV1.x * 0.5 + 0.5) * width;
      const y = (0.5 - this.tmpV1.y * 0.5) * height;
      badge.hidden = Math.abs(this.tmpV1.z) > 1 || x < 55 || x > width - 55 || y < 60 || y > height - 110;
      badge.style.opacity = '1';
      badge.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (y + 18).toFixed(1) + 'px,0) translate(-50%,0)';
    }
  }

  private cancelFlight = (): void => {
    this.camTransition.active = false;
    this.zoomFactor = 1;
  };

  private pointerId = -1;
  private dragged = false;
  private hoverId = '';

  /** Prefer actual surface hits, then allow a small, fixed-size touch target in screen space. */
  private pick(e: PointerEvent): string {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const tolerance = e.pointerType === 'touch' ? 18 : 10;
    const p = this.tmpV1;
    const focal = rect.height * this.camera.zoom * 0.5 / Math.tan(this.camera.fov * DEG2RAD * 0.5);
    let near = Infinity, best = '';
    const candidates: THREE.Object3D[] = [];
    for (const v of this.visuals.values()) {
      p.copy(v.root.position).applyMatrix4(this.camera.matrixWorldInverse);
      if (p.z >= 0) continue;
      const r = v.tiltGroup.scale.x * focal / -p.z;
      p.applyMatrix4(this.camera.projectionMatrix);
      const d = Math.hypot((p.x + 1) * rect.width / 2 - x, (1 - p.y) * rect.height / 2 - y);
      if (d < r * 2.7) {
        candidates.push(v.mesh);
        if (v.ringMesh) candidates.push(v.ringMesh);
      }
      if (d < tolerance && d < near) {
        best = v.id;
        near = d;
      }
    }
    if (!candidates.length) return best;
    this.raycaster.setFromCamera(new THREE.Vector2(x * 2 / rect.width - 1, 1 - y * 2 / rect.height), this.camera);
    return this.raycaster.intersectObjects(candidates, false)[0]?.object.userData.bodyId ?? best;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.dragged = this.pointerId !== -1 || !e.isPrimary || e.button !== 0;
    this.pointerId = e.pointerId;
    this.pointerDownPos.set(e.clientX, e.clientY);
    this.cancelFlight();
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.buttons) {
      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 5) this.dragged = true;
      return;
    }
    if (e.pointerType !== 'mouse') return;
    if (!this.probe.active && !this.onRingPick) this.highlight(this.pick(e));
  };

  private clearHighlight = (): void => this.highlight('');

  public highlight(id: string): void {
    if (this.hoverId === id) return;
    this.visuals.get(this.hoverId)?.labelEl.classList.remove('is-hovered');
    this.hoverId = id;
    this.visuals.get(id)?.labelEl.classList.add('is-hovered');
    this.renderer.domElement.style.cursor = id ? 'pointer' : '';
  }

  private handlePointerCancel = (): void => {
    this.pointerId = -1;
    this.dragged = true;
  };

  public get ringProfile(): THREE.DataTexture | undefined {
    return this.visuals.get(this.focusedBodyId)?.ringMat?.uniforms.uRingMap.value;
  }

  public scanRing(radiusKm?: number): void {
    for (const vis of this.visuals.values()) {
      if (!vis.ringMat) continue;
      vis.ringMat.uniforms.uScanRadius.value = radiusKm && this.focusedBodyId === vis.id
        ? radiusKm / EQUATOR_KM[vis.id] : -1;
    }
  }

  private handlePointerUp = (e: PointerEvent): void => {
    const tap = e.pointerId === this.pointerId && !this.dragged;
    this.pointerId = -1;
    if (!tap || Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 5) return;
    if (this.probe.active || this.onRingPick) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2);
      this.raycaster.setFromCamera(ndc, this.camera);
      if (this.onRingPick) {
        const v = this.visuals.get(this.focusedBodyId);
        if (!v?.ringMesh) return;
        // The near side of the planet blocks rays aimed at the far side of a ring.
        const hit = this.raycaster.intersectObjects([v.mesh, v.ringMesh], false)[0];
        this.onRingPick(hit?.object === v.ringMesh
          ? hit.point.distanceTo(v.root.position) * EQUATOR_KM[v.id] / v.baseRadius : null);
      } else this.probe.pick(this.raycaster.ray, this.options.scaleMode);
      return;
    }
    const id = this.pick(e);
    if (!id) return;
    this.focusBody(id);
    this.onBodySelectCallback(id);
  };

  private handleResize = (): void => {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const portraitChanged = Math.abs(this.camera.aspect - width / height) > 0.14;
    this.camera.aspect = width / height;
    if (this.camera.view?.enabled) {
      this.camera.clearViewOffset();
      this.camera.zoom = 1;
      this.viewInset = 0;
      this.viewBottom = 0;
    }
    if (portraitChanged) {
      if (this.rulerEnds) this.setRuler(this.rulerEnds, true);
      else if (this.overlays.experiment.visible) this.viewExperiment(true);
      else this.frame(this.focusedBodyId, this.isOverview, true);
      if (this.probe.active) this.fitProbe();
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.applyResolution();
    for (const vis of this.visuals.values()) vis.orbitLine?.material.uniforms.uViewport.value.set(width, height);
  };

  public dispose(): void {
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerCancel);
    this.renderer.domElement.removeEventListener('pointerleave', this.clearHighlight);
    this.renderer.domElement.removeEventListener('wheel', this.cancelFlight);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
