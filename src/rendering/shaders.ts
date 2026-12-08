import * as THREE from 'three';

const SIMPLEX_NOISE_3D_GLSL = /* glsl */ `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy,h.x);
  vec3 p1 = vec3(a0.zw,h.y);
  vec3 p2 = vec3(a1.xy,h.z);
  vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

float fbm(vec3 p) {
  float val = 0.0;
  float amp = 0.52;
  for (int i = 0; i < 5; i++) {
    val += amp * snoise(p);
    p *= 2.08;
    amp *= 0.5;
  }
  return val;
}
`;

/**
 * Animated solar photosphere shader: boiling plasma granules, magnetic active regions,
 * sunspot umbrae, and physically authentic Eddington limb darkening.
 */
export function createSunMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMassScale: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vObjPos;
      varying vec3 vViewDir;

      void main() {
        vObjPos = normalize(position);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uMassScale;
      varying vec3 vNormal;
      varying vec3 vObjPos;
      varying vec3 vViewDir;

      ${SIMPLEX_NOISE_3D_GLSL}

      void main() {
        vec3 p = vObjPos * 3.8;
        float t = uTime * 0.14;

        // Domain-warped convective boiling plasma
        vec3 q = vec3(
          fbm(p + vec3(0.0, t, 0.0)),
          fbm(p + vec3(5.2, -t * 0.8, 1.3)),
          fbm(p + vec3(-2.7, 1.9, t * 0.9))
        );
        float gran = fbm(p * 1.9 + q * 1.65 + vec3(t * 0.4));
        float fine = snoise(vObjPos * 24.0 + q * 2.2 - vec3(0.0, t * 1.5, 0.0));

        // Magnetic sunspot active regions near solar mid-latitudes
        float spotField = snoise(vObjPos * 5.2 + vec3(t * 0.08, 0.0, -t * 0.08));
        float latBand = exp(-pow((abs(vObjPos.y) - 0.25) * 4.2, 2.0));
        float sunspot = smoothstep(0.56, 0.78, spotField * latBand);

        float heat = clamp(0.54 + gran * 0.45 + fine * 0.14 - sunspot * 0.65, 0.0, 1.0);

        // Temperature shift with solar mass multiplier (cooler red-orange < 1 M_sun, hotter blue-white > 1.6 M_sun)
        vec3 colDeep = mix(vec3(0.62, 0.10, 0.02), vec3(0.85, 0.28, 0.05), clamp(uMassScale * 0.8, 0.0, 1.0));
        vec3 colMid  = mix(vec3(1.00, 0.48, 0.08), vec3(1.05, 0.68, 0.22), clamp(uMassScale * 0.8, 0.0, 1.0));
        vec3 colHot  = mix(vec3(1.35, 1.02, 0.52), vec3(1.55, 1.48, 1.38), smoothstep(0.8, 2.2, uMassScale));

        vec3 color = mix(colDeep, colMid, smoothstep(0.12, 0.58, heat));
        color = mix(color, colHot, smoothstep(0.52, 0.95, heat));

        // Eddington solar limb darkening + bright chromospheric rim edge
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float limbDark = 0.42 + 0.58 * pow(ndv, 0.52);
        float chromoRim = pow(1.0 - ndv, 3.6) * 0.95;

        color = color * limbDark + vec3(1.15, 0.46, 0.12) * chromoRim;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/**
 * Volumetric additive solar corona shell surrounding the Sun.
 */
export function createSunCoronaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMassScale: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vObjPos;
      void main() {
        vObjPos = normalize(position);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uMassScale;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vObjPos;

      ${SIMPLEX_NOISE_3D_GLSL}

      void main() {
        float rim = clamp(dot(-normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float streamer = snoise(vObjPos * 5.0 + vec3(uTime * 0.12, -uTime * 0.08, 0.0)) * 0.5 + 0.5;
        float glow = pow(rim, 3.8) * (0.72 + 0.48 * streamer);

        vec3 baseCol = mix(vec3(1.0, 0.44, 0.12), vec3(1.0, 0.82, 0.56), smoothstep(0.6, 2.0, uMassScale));
        vec3 color = baseCol * glow * 1.45;
        gl_FragColor = vec4(color, glow);
      }
    `,
  });
}

/**
 * Custom PBR-inspired Earth Day/Night shader:
 * - Sunlit diffuse with warm sunset twilight scattering along the terminator
 * - Ocean specular sunlight glint masked by roughness map
 * - Golden city lights emerging strictly on the dark night hemisphere
 */
export function createEarthMaterial(
  dayMap: THREE.Texture,
  nightMap: THREE.Texture,
  roughnessMap: THREE.Texture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uDayMap: { value: dayMap },
      uNightMap: { value: nightMap },
      uRoughnessMap: { value: roughnessMap },
      uSunPosition: { value: new THREE.Vector3(0, 0, 0) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDayMap;
      uniform sampler2D uNightMap;
      uniform sampler2D uRoughnessMap;
      uniform vec3 uSunPosition;

      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunPosition - vWorldPos);
        vec3 V = normalize(cameraPosition - vWorldPos);

        float ndl = dot(N, L);
        float dayMask = smoothstep(-0.14, 0.18, ndl);
        float diffuse = max(ndl, 0.0);

        vec3 dayCol = texture2D(uDayMap, vUv).rgb;
        vec3 nightCol = texture2D(uNightMap, vUv).rgb;
        float rough = texture2D(uRoughnessMap, vUv).r;
        float oceanMask = 1.0 - smoothstep(0.25, 0.65, rough);

        // Specular sunlight glint on oceans
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 42.0) * oceanMask * 0.62 * smoothstep(0.0, 0.15, ndl);

        // Warm atmospheric Rayleigh sunset tint along the terminator
        float terminator = exp(-pow((ndl + 0.01) * 7.5, 2.0));
        vec3 twilight = vec3(0.85, 0.34, 0.14) * terminator * 0.28;

        // Subtle ambient starlight on dark side so continents remain dimly legible
        vec3 litDay = dayCol * (diffuse * 1.18 + 0.032) + vec3(1.0, 0.96, 0.88) * spec + twilight;

        // Night hemisphere city lights
        float nightMask = smoothstep(0.08, -0.22, ndl);
        vec3 litNight = dayCol * 0.025 + nightCol * nightMask * 1.55;

        // Subtle blue Rayleigh limb lift on sunlit edge
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        vec3 limb = vec3(0.32, 0.62, 1.0) * fresnel * smoothstep(-0.18, 0.35, ndl) * 0.45;

        vec3 finalCol = mix(litNight, litDay, dayMask) + limb;
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

/**
 * Physical Rayleigh atmospheric scattering Fresnel halo that responds to the live Sun direction.
 */
export function createAtmosphereMaterial(colorHex: string, intensity = 0.8): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
      uSunPosition: { value: new THREE.Vector3(0, 0, 0) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform vec3 uSunPosition;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunPosition - vWorldPos);

        // BackSide normal faces outward; rim glows strongly near silhouette
        float rim = pow(clamp(0.72 - dot(N, V), 0.0, 1.0), 3.2);
        float sunLight = smoothstep(-0.32, 0.45, dot(N, L));
        float alpha = rim * (0.14 + 0.86 * sunLight) * uIntensity;

        gl_FragColor = vec4(uColor * (1.15 * alpha), alpha);
      }
    `,
  });
}

/**
 * Physically lit planetary ring shader with REAL-TIME analytic planet shadow casting!
 * Computes ray-sphere intersection from every ring point toward the Sun so Saturn's
 * globe casts an authentic umbra shadow across the rings.
 */
export function createPlanetaryRingMaterial(
  ringTex: THREE.Texture,
  innerRadius: number,
  outerRadius: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRingMap: { value: ringTex },
      uSunPosition: { value: new THREE.Vector3(0, 0, 0) },
      uPlanetPosition: { value: new THREE.Vector3(0, 0, 0) },
      uPlanetRadius: { value: 1.0 },
      uInnerRadius: { value: innerRadius },
      uOuterRadius: { value: outerRadius },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uRingMap;
      uniform vec3 uSunPosition;
      uniform vec3 uPlanetPosition;
      uniform float uPlanetRadius;
      uniform float uInnerRadius;
      uniform float uOuterRadius;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        float r = length(vLocalPos.xy);
        float u = (r - uInnerRadius) / max(0.0001, (uOuterRadius - uInnerRadius));
        if (u < 0.0 || u > 1.0) discard;

        vec4 tex = texture2D(uRingMap, vec2(u, 0.5));
        if (tex.a < 0.01) discard;

        // Analytic ray-sphere intersection from ring fragment toward the Sun
        vec3 toSun = normalize(uSunPosition - vWorldPos);
        vec3 rel = vWorldPos - uPlanetPosition;
        float proj = dot(rel, toSun);
        float shadow = 1.0;

        // If fragment is on the anti-solar side of the planet (proj < 0)
        if (proj < 0.0) {
          float perpDistSq = dot(rel, rel) - proj * proj;
          float perpDist = sqrt(max(0.0, perpDistSq));
          // Smooth penumbra edge across ~6% of planet radius
          shadow = smoothstep(uPlanetRadius * 0.96, uPlanetRadius * 1.05, perpDist);
        }

        // Subtle forward/back ice-crystal scattering phase boost
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float scatter = 0.86 + 0.24 * pow(max(dot(-toSun, viewDir), 0.0), 2.0);

        vec3 color = tex.rgb * scatter * (0.08 + 0.92 * shadow);
        gl_FragColor = vec4(color, tex.a);
      }
    `,
  });
}

/**
 * Interactive 3D Spacetime Curvature / Gravitational Potential Well Grid Shader.
 * Deforms vertices downward according to the live gravitational potential Phi(x) of
 * the Sun and all major planets.
 */
export const MAX_GRAVITY_SOURCES = 12;

export function createGravityWellMaterial(): THREE.ShaderMaterial {
  const initialPos = Array.from({ length: MAX_GRAVITY_SOURCES }, () => new THREE.Vector3());
  const initialMass = new Array<number>(MAX_GRAVITY_SOURCES).fill(0);

  return new THREE.ShaderMaterial({
    uniforms: {
      uSourcesPos: { value: initialPos },
      uSourcesWeight: { value: initialMass },
      uSourceCount: { value: 0 },
      uGridScale: { value: 1.0 },
      uMaxRadius: { value: 260.0 },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform vec3 uSourcesPos[${MAX_GRAVITY_SOURCES}];
      uniform float uSourcesWeight[${MAX_GRAVITY_SOURCES}];
      uniform int uSourceCount;
      uniform float uMaxRadius;

      varying float vDepth;
      varying vec2 vWorldXZ;
      varying float vRadialFade;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        float phi = 0.0;

        for (int i = 0; i < ${MAX_GRAVITY_SOURCES}; i++) {
          if (i >= uSourceCount) break;
          vec2 d = worldPos.xz - uSourcesPos[i].xz;
          float dist = length(d);
          float soft = (i == 0) ? 7.5 : 2.8;
          phi += uSourcesWeight[i] / sqrt(dist * dist + soft * soft);
        }

        float depression = min(phi * 14.5, 42.0);
        worldPos.y -= depression;

        vDepth = depression;
        vWorldXZ = worldPos.xz;
        float rad = length(worldPos.xz) / uMaxRadius;
        vRadialFade = 1.0 - smoothstep(0.68, 1.0, rad);

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying float vDepth;
      varying vec2 vWorldXZ;
      varying float vRadialFade;

      void main() {
        // Crisp anti-aliased Cartesian + radial spacetime grid lines
        float spacing = 10.0;
        vec2 grid = abs(fract(vWorldXZ / spacing - 0.5) - 0.5) / fwidth(vWorldXZ / spacing);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);

        // Equipotential contour rings that highlight curvature depth
        float contourVal = vDepth * 0.45;
        float contour = 1.0 - min(abs(fract(contourVal - 0.5) - 0.5) / max(0.001, fwidth(contourVal)), 1.0);

        float wellFactor = clamp(vDepth / 18.0, 0.0, 1.0);
        vec3 colFlat = vec3(0.22, 0.46, 0.72);
        vec3 colDeep = vec3(0.98, 0.68, 0.28);
        vec3 col = mix(colFlat, colDeep, wellFactor);

        float alpha = (line * 0.34 + contour * 0.28 * wellFactor) * vRadialFade;
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(col * (1.0 + wellFactor * 0.55), alpha);
      }
    `,
  });
}

/**
 * Multi-spectral starfield shader with realistic airy-disk PSF glow and gentle scintillation.
 */
export function createStarfieldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vColor = aColor;
        vTwinkle = 0.84 + 0.16 * sin(uTime * 1.4 + aPhase);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (340.0 / max(120.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.1, 14.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        // Sharp core + soft Gaussian halo
        float core = exp(-d * d * 7.5);
        float halo = exp(-d * d * 2.2) * 0.32;
        float intensity = (core + halo) * vTwinkle;
        gl_FragColor = vec4(vColor * intensity * 1.35, intensity);
      }
    `,
  });
}

/**
 * Procedural Milky Way galactic plane backdrop sphere shader tilted at real 60.2° to ecliptic.
 */
export function createMilkyWayMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    transparent: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      ${SIMPLEX_NOISE_3D_GLSL}

      void main() {
        // Rotate into galactic coordinates (inclined 60.2 deg to ecliptic)
        float inc = 1.0507;
        float c = cos(inc), s = sin(inc);
        vec3 g = vec3(
          vDir.x,
          vDir.y * c - vDir.z * s,
          vDir.y * s + vDir.z * c
        );

        float band = exp(-pow(g.y * 5.2, 2.0));
        float wideBand = exp(-pow(g.y * 2.1, 2.0));

        float clouds = fbm(g * 3.8 + vec3(1.2, 0.0, -0.8));
        float fineDust = fbm(g * 9.5 - vec3(2.4, 1.1, 3.0));
        // Dark galactic dust rift along the equator
        float rift = smoothstep(-0.18, 0.25, fineDust) * exp(-pow(g.y * 14.0, 2.0));

        // Brighter warm galactic core toward Sagittarius direction (+X, -Z)
        float coreDir = max(0.0, dot(normalize(vec3(g.x, 0.0, g.z)), normalize(vec3(0.7, 0.0, -0.7))));
        float coreGlow = pow(coreDir, 3.2) * exp(-pow(g.y * 3.8, 2.0));

        vec3 spaceBg = vec3(0.008, 0.011, 0.022);
        vec3 milkyCool = vec3(0.075, 0.098, 0.165) * wideBand * (0.45 + 0.55 * clamp(clouds + 0.5, 0.0, 1.0));
        vec3 milkyWarm = vec3(0.18, 0.13, 0.095) * (band * 0.45 + coreGlow * 0.85) * clamp(clouds + 0.6, 0.0, 1.2);

        vec3 col = spaceBg + (milkyCool + milkyWarm) * (1.0 - rift * 0.68);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
