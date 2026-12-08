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
 * Animated solar photosphere shader: boiling supergranulation, magnetic plage faculae,
 * sunspot umbrae/penumbrae, Eddington limb darkening, and fiery chromospheric rim.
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
        vec3 p = vObjPos * 4.0;
        float t = uTime * 0.14;

        // Multi-scale domain-warped convective boiling plasma
        vec3 q = vec3(
          fbm(p + vec3(0.0, t, 0.0)),
          fbm(p + vec3(5.2, -t * 0.8, 1.3)),
          fbm(p + vec3(-2.7, 1.9, t * 0.9))
        );
        float gran = fbm(p * 2.0 + q * 1.75 + vec3(t * 0.35));
        float fineCells = snoise(vObjPos * 28.0 + q * 2.6 - vec3(0.0, t * 1.6, 0.0));
        float filaments = 1.0 - abs(snoise(vObjPos * 10.5 + q * 2.0 + vec3(t * 0.25)));

        // Active mid-latitude sunspot groups with bright surrounding magnetic faculae
        float spotField = snoise(vObjPos * 5.4 + vec3(t * 0.06, 0.0, -t * 0.06));
        float latBand = exp(-pow((abs(vObjPos.y) - 0.24) * 4.3, 2.0));
        float spotVal = spotField * latBand;
        float sunspot = smoothstep(0.56, 0.78, spotVal);
        float plage = smoothstep(0.36, 0.56, spotVal) * (1.0 - sunspot);

        float heat = clamp(
          0.52 + gran * 0.42 + fineCells * 0.14 + pow(filaments, 3.0) * 0.18 + plage * 0.28 - sunspot * 0.72,
          0.0,
          1.0
        );

        // Temperature shift with solar mass multiplier (cooler M/K red-orange -> G gold -> F/A blue-white)
        vec3 colDeep = mix(vec3(0.55, 0.08, 0.015), vec3(0.86, 0.25, 0.04), clamp(uMassScale * 0.85, 0.0, 1.0));
        vec3 colMid  = mix(vec3(1.00, 0.46, 0.08), vec3(1.06, 0.68, 0.20), clamp(uMassScale * 0.85, 0.0, 1.0));
        vec3 colHot  = mix(vec3(1.38, 1.04, 0.54), vec3(1.52, 1.48, 1.42), smoothstep(0.85, 2.2, uMassScale));

        vec3 color = mix(colDeep, colMid, smoothstep(0.10, 0.56, heat));
        color = mix(color, colHot, smoothstep(0.50, 0.94, heat));

        // Eddington solar limb darkening + fiery chromospheric spicule edge
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float limbDark = 0.40 + 0.60 * pow(ndv, 0.50);
        float spicule = 0.75 + 0.45 * snoise(vObjPos * 32.0 + vec3(0.0, t * 2.2, 0.0));
        float chromoRim = pow(1.0 - ndv, 3.2) * 1.05 * spicule;

        color = color * limbDark + vec3(1.22, 0.44, 0.10) * chromoRim;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/**
 * Volumetric additive solar corona shell with animated radial streamers.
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
        float streamer1 = snoise(vObjPos * 4.8 + vec3(uTime * 0.14, -uTime * 0.09, 0.0)) * 0.5 + 0.5;
        float streamer2 = snoise(vObjPos * 11.0 - vec3(uTime * 0.22, uTime * 0.15, 0.0)) * 0.5 + 0.5;
        float glow = pow(rim, 3.5) * (0.62 + 0.42 * streamer1 + 0.22 * streamer2);

        vec3 baseCol = mix(vec3(1.0, 0.42, 0.10), vec3(1.0, 0.80, 0.54), smoothstep(0.6, 2.0, uMassScale));
        vec3 color = baseCol * glow * 1.5;
        gl_FragColor = vec4(color, glow);
      }
    `,
  });
}

/**
 * Magnetic solar prominence plasma loop shader (arches leaping from solar limb).
 */
export function createSolarProminenceMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: 0 },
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
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        // Taper smoothly into photosphere footpoints at both ends of tube (vUv.x = 0 and 1)
        float along = sin(vUv.x * 3.14159265);
        float pulse = 0.55 + 0.45 * sin(vUv.x * 14.0 - uTime * 2.2 + uPhase);
        float ribbon = 0.65 + 0.35 * sin(vUv.y * 12.566 + uTime * 1.4 + vUv.x * 8.0);
        float core = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.6);

        float intensity = pow(along, 1.25) * pulse * ribbon * (0.45 + 0.55 * core);
        vec3 col = mix(vec3(1.18, 0.22, 0.03), vec3(1.55, 0.84, 0.24), intensity);
        gl_FragColor = vec4(col * intensity * 1.48, clamp(intensity * 0.92, 0.0, 1.0));
      }
    `,
  });
}

/**
 * GPU-driven Parker-spiral solar wind particle stream radiating outward from the Sun.
 */
export function createSolarWindMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uBaseRadius: { value: 4.6 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aDir;
      attribute float aSeed;
      attribute float aSpeed;
      attribute float aSize;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uBaseRadius;

      varying float vLife;
      varying float vSeed;

      void main() {
        float life = fract(aSeed + uTime * aSpeed * 0.085);
        vLife = life;
        vSeed = aSeed;

        // Radial expansion from chromosphere out into inner corona / heliosphere
        float dist = uBaseRadius * (1.06 + pow(life, 1.25) * 4.8);
        // Subtle Parker spiral twist around solar rotation axis (Y)
        float twist = life * 0.55;
        float ct = cos(twist);
        float st = sin(twist);
        vec3 dir = vec3(
          aDir.x * ct - aDir.z * st,
          aDir.y * (1.0 - life * 0.22),
          aDir.x * st + aDir.z * ct
        );

        vec3 pos = normalize(dir) * dist;
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float sizeFade = sin(life * 3.14159265);
        gl_PointSize = aSize * uPixelRatio * (0.5 + 0.7 * sizeFade) * (120.0 / max(18.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.0, 9.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vLife;
      varying float vSeed;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float glow = exp(-d * d * 4.2);
        float fade = smoothstep(0.0, 0.14, vLife) * (1.0 - smoothstep(0.52, 1.0, vLife));
        vec3 col = mix(vec3(1.0, 0.88, 0.58), vec3(1.0, 0.46, 0.16), vLife);
        float alpha = glow * fade * 0.55;
        gl_FragColor = vec4(col * alpha * 1.4, alpha);
      }
    `,
  });
}

/**
 * Custom PBR-inspired Earth Day/Night shader with screen-space bump relief:
 * - Sunlit diffuse with subtle terrain normal relief near the terminator
 * - Ocean specular sunlight glint masked by roughness map
 * - Golden-coral sunset twilight scattering along the terminator
 * - Warm glowing city lights strictly on the dark night hemisphere
 */
export function createEarthMaterial(
  dayMap: THREE.Texture,
  nightMap: THREE.Texture,
  roughnessMap: THREE.Texture,
  bumpMap: THREE.Texture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uDayMap: { value: dayMap },
      uNightMap: { value: nightMap },
      uRoughnessMap: { value: roughnessMap },
      uBumpMap: { value: bumpMap },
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
      uniform sampler2D uBumpMap;
      uniform vec3 uSunPosition;

      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunPosition - vWorldPos);
        vec3 V = normalize(cameraPosition - vWorldPos);

        vec3 dayCol = texture2D(uDayMap, vUv).rgb;
        vec3 nightCol = texture2D(uNightMap, vUv).rgb;
        float rough = texture2D(uRoughnessMap, vUv).r;
        float oceanMask = 1.0 - smoothstep(0.25, 0.65, rough);

        // Screen-space derivative terrain bump relief (land only)
        float h = texture2D(uBumpMap, vUv).r;
        vec3 dPosX = dFdx(vWorldPos);
        vec3 dPosY = dFdy(vWorldPos);
        float dHx = dFdx(h);
        float dHy = dFdy(h);
        vec3 surfGrad = normalize(dPosX * dHx + dPosY * dHy + vec3(1e-6));
        float bumpStrength = (1.0 - oceanMask) * clamp(length(vec2(dHx, dHy)) * 18.0, 0.0, 0.24);
        vec3 bumpedN = normalize(N - surfGrad * bumpStrength);

        float ndlSmooth = dot(N, L);
        float ndlRelief = dot(bumpedN, L);
        float dayMask = smoothstep(-0.14, 0.16, ndlSmooth);
        float diffuse = max(ndlRelief, 0.0);

        // Specular sunlight glint on oceans
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 48.0) * oceanMask * 0.72 * smoothstep(0.0, 0.16, ndlSmooth);

        // Warm atmospheric Rayleigh sunset tint along the terminator
        float terminator = exp(-pow((ndlSmooth + 0.015) * 7.8, 2.0));
        vec3 twilight = vec3(0.92, 0.36, 0.15) * terminator * 0.32;

        vec3 litDay = dayCol * (diffuse * 1.2 + 0.032) + vec3(1.0, 0.96, 0.88) * spec + twilight;

        // Night hemisphere golden city lights
        float nightMask = smoothstep(0.06, -0.22, ndlSmooth);
        vec3 litNight = dayCol * 0.025 + nightCol * nightMask * 1.65;

        // Subtle blue Rayleigh limb lift on sunlit edge
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        vec3 limb = vec3(0.32, 0.65, 1.0) * fresnel * smoothstep(-0.18, 0.35, ndlSmooth) * 0.48;

        vec3 finalCol = mix(litNight, litDay, dayMask) + limb;
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

/**
 * Multi-purpose atmospheric cloud / mist / haze shell shader.
 * Supports either an explicit cloud texture (Earth) or animated 3D procedural
 * wispy planetary clouds/mist (Venus, Mars, Jupiter, Uranus, Neptune, Titan).
 * Lights up organically from live Sun direction with warm terminator twilight!
 */
export function createCloudLayerMaterial(options: {
  cloudMap?: THREE.Texture;
  colorHex: string;
  sunsetColorHex?: string;
  opacity?: number;
  bandStretch?: number;
  flowSpeed?: number;
  coverage?: number;
}): THREE.ShaderMaterial {
  const hasMap = Boolean(options.cloudMap);
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunPosition: { value: new THREE.Vector3(0, 0, 0) },
      uCloudMap: { value: options.cloudMap ?? null },
      uHasMap: { value: hasMap ? 1.0 : 0.0 },
      uColor: { value: new THREE.Color(options.colorHex) },
      uSunsetColor: { value: new THREE.Color(options.sunsetColorHex ?? options.colorHex) },
      uOpacity: { value: options.opacity ?? 0.6 },
      uBandStretch: { value: options.bandStretch ?? 2.2 },
      uFlowSpeed: { value: options.flowSpeed ?? 0.08 },
      uCoverage: { value: options.coverage ?? 0.48 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vObjPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vObjPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunPosition;
      uniform sampler2D uCloudMap;
      uniform float uHasMap;
      uniform vec3 uColor;
      uniform vec3 uSunsetColor;
      uniform float uOpacity;
      uniform float uBandStretch;
      uniform float uFlowSpeed;
      uniform float uCoverage;

      varying vec2 vUv;
      varying vec3 vObjPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      ${SIMPLEX_NOISE_3D_GLSL}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunPosition - vWorldPos);
        vec3 V = normalize(cameraPosition - vWorldPos);

        float density = 0.0;
        if (uHasMap > 0.5) {
          density = texture2D(uCloudMap, vUv).a;
        } else {
          float t = uTime * uFlowSpeed;
          // Zonal jet shear along latitude + animated 3D wispy mist
          float shear = sin(vObjPos.y * 9.0) * 0.35;
          vec3 p = vec3(
            vObjPos.x * 3.0 + t + shear,
            vObjPos.y * 3.0 * uBandStretch,
            vObjPos.z * 3.0 - t * 0.65
          );
          float warp = fbm(p * 0.85 + vec3(0.0, t * 0.25, 0.0));
          float n = fbm(p * 1.45 + vec3(warp * 1.35, warp * 0.4, -warp * 1.1));
          density = smoothstep(1.0 - uCoverage * 1.35, 0.55, n * 0.5 + 0.5);
        }

        if (density < 0.015) discard;

        float ndl = dot(N, L);
        float dayLit = smoothstep(-0.20, 0.28, ndl);
        float sunsetBand = exp(-pow((ndl + 0.02) * 6.5, 2.0));
        float limbMist = pow(1.0 - max(dot(N, V), 0.0), 2.2);

        vec3 dayCol = mix(uColor, uSunsetColor, sunsetBand * 0.62);
        vec3 nightCol = uColor * 0.055;
        vec3 finalCol = mix(nightCol, dayCol * (0.45 + 0.72 * max(ndl, 0.0)), dayLit);

        // Soft grazing forward-scatter rim glow in atmospheric mist
        finalCol += uColor * limbMist * smoothstep(-0.15, 0.45, ndl) * 0.26;

        float alpha = density * uOpacity * (0.35 + 0.65 * dayLit + limbMist * 0.25);
        gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.92));
      }
    `,
  });
}

/**
 * Shimmering polar aurora curtain shader (Earth emerald-violet / Jupiter UV-cyan ovals).
 */
export function createAuroraMaterial(
  colorLowHex: string,
  colorHighHex: string,
  intensity = 0.85
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorLow: { value: new THREE.Color(colorLowHex) },
      uColorHigh: { value: new THREE.Color(colorHighHex) },
      uIntensity: { value: intensity },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        // Gentle magnetic curtain ripple
        float wave = sin(uv.x * 18.84955 + uTime * 1.45) * 0.032 + cos(uv.x * 31.4159 - uTime * 0.95) * 0.018;
        pos.x += normalize(pos.xz).x * wave * uv.y;
        pos.z += normalize(pos.xz).y * wave * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorLow;
      uniform vec3 uColorHigh;
      uniform float uIntensity;
      varying vec2 vUv;

      void main() {
        // Vertical glowing curtain streaks
        float angle = vUv.x * 6.2831853;
        float rays =
          0.5 + 0.5 * sin(angle * 16.0 + uTime * 1.6) *
          (0.6 + 0.4 * sin(angle * 29.0 - uTime * 2.1 + vUv.y * 2.5));
        float fine = 0.5 + 0.5 * cos(angle * 48.0 + uTime * 3.1);

        // Bright lower edge, ethereal fading upper curtain
        float vertProfile = smoothstep(0.0, 0.22, vUv.y) * pow(1.0 - vUv.y, 1.75);
        float alpha = vertProfile * (0.35 + 0.65 * rays) * (0.65 + 0.35 * fine) * uIntensity;

        vec3 col = mix(uColorLow, uColorHigh, smoothstep(0.15, 0.85, vUv.y));
        gl_FragColor = vec4(col * alpha * 1.5, alpha);
      }
    `,
  });
}

/**
 * Physical Rayleigh/Mie dual-tone atmospheric scattering Fresnel halo that responds
 * to the live Sun direction with a subtle warm twilight shift across the terminator.
 */
export function createAtmosphereMaterial(
  colorHex: string,
  intensity = 0.8,
  sunsetHex?: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSunsetColor: { value: new THREE.Color(sunsetHex ?? colorHex) },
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
      uniform vec3 uSunsetColor;
      uniform float uIntensity;
      uniform vec3 uSunPosition;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunPosition - vWorldPos);

        float ndl = dot(N, L);
        float rim = pow(clamp(0.74 - dot(N, V), 0.0, 1.0), 3.1);
        float sunLight = smoothstep(-0.34, 0.45, ndl);
        float twilight = exp(-pow((ndl + 0.04) * 5.2, 2.0));

        vec3 tint = mix(uColor, uSunsetColor, twilight * 0.52);
        float alpha = rim * (0.14 + 0.86 * sunLight) * uIntensity;

        gl_FragColor = vec4(tint * (1.2 * alpha), alpha);
      }
    `,
  });
}

/**
 * Physically lit planetary ring shader with REAL-TIME analytic planet shadow casting.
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

        if (proj < 0.0) {
          float perpDistSq = dot(rel, rel) - proj * proj;
          float perpDist = sqrt(max(0.0, perpDistSq));
          shadow = smoothstep(uPlanetRadius * 0.95, uPlanetRadius * 1.05, perpDist);
        }

        // Ice-crystal Mie forward/back scattering phase boost
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float scatter = 0.88 + 0.26 * pow(max(dot(-toSun, viewDir), 0.0), 2.2);

        vec3 color = tex.rgb * scatter * (0.075 + 0.925 * shadow);
        gl_FragColor = vec4(color, tex.a);
      }
    `,
  });
}

/**
 * GPU-animated glittering ring particles (Saturn ice crystals, Uranus icy ringlets,
 * Jupiter gossamer dust ring) orbiting at Keplerian angular speed omega ~ r^(-3/2)
 * with real-time planetary shadow dimming!
 */
export function createRingParticlesMaterial(colorHex: string, opacity = 0.78): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uSunPosition: { value: new THREE.Vector3(0, 0, 0) },
      uPlanetPosition: { value: new THREE.Vector3(0, 0, 0) },
      uPlanetRadius: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aRadius;
      attribute float aAngle;
      attribute float aHeight;
      attribute float aSize;
      attribute float aPhase;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform vec3 uSunPosition;
      uniform vec3 uPlanetPosition;
      uniform float uPlanetRadius;

      varying float vSparkle;
      varying float vShadow;

      void main() {
        // Real Kepler's 3rd Law differential ring rotation (inner particles orbit faster!)
        float omega = 0.42 / pow(max(1.0, aRadius), 1.5);
        float ang = aAngle + uTime * omega;
        vec3 localPos = vec3(cos(ang) * aRadius, aHeight, sin(ang) * aRadius);

        vec4 worldPos = modelMatrix * vec4(localPos, 1.0);
        vec4 mvPosition = viewMatrix * worldPos;

        // Analytic planet shadow test on every sparkling ring ice particle
        vec3 toSun = normalize(uSunPosition - worldPos.xyz);
        vec3 rel = worldPos.xyz - uPlanetPosition;
        float proj = dot(rel, toSun);
        float shadow = 1.0;
        if (proj < 0.0) {
          float perpDist = sqrt(max(0.0, dot(rel, rel) - proj * proj));
          shadow = smoothstep(uPlanetRadius * 0.94, uPlanetRadius * 1.06, perpDist);
        }

        vShadow = 0.10 + 0.90 * shadow;
        vSparkle = 0.58 + 0.42 * sin(uTime * 3.4 + aPhase);

        gl_PointSize = aSize * uPixelRatio * (46.0 / max(4.5, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 0.9, 6.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vSparkle;
      varying float vShadow;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 6.5);
        float alpha = core * uOpacity * vSparkle * vShadow;
        gl_FragColor = vec4(uColor * (1.25 * alpha), alpha);
      }
    `,
  });
}

/**
 * GPU-driven directional particle stream shader used for:
 * - Halley's Comet & custom comets (anti-solar cyan ion stream + curved golden dust fan)
 * - Mercury's faint anti-solar sodium exosphere tail
 */
export function createParticleStreamMaterial(
  colorStartHex: string,
  colorEndHex: string,
  opacity = 0.72
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uDirection: { value: new THREE.Vector3(0, 0, 1) },
      uLength: { value: 6.0 },
      uSpread: { value: 0.25 },
      uOriginRadius: { value: 0.25 },
      uColorStart: { value: new THREE.Color(colorStartHex) },
      uColorEnd: { value: new THREE.Color(colorEndHex) },
      uOpacity: { value: opacity },
      uActivity: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute vec2 aOffset;
      attribute float aSpeed;
      attribute float aSize;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform vec3 uDirection;
      uniform float uLength;
      uniform float uSpread;
      uniform float uOriginRadius;
      uniform float uActivity;

      varying float vLife;

      void main() {
        float life = fract(aSeed + uTime * aSpeed * 0.42);
        vLife = life;

        vec3 fwd = normalize(uDirection);
        vec3 upRef = abs(fwd.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 right = normalize(cross(upRef, fwd));
        vec3 up = cross(fwd, right);

        // Conical streaming expansion + subtle solar-wind wave curl
        float dist = uOriginRadius * 0.8 + pow(life, 1.12) * uLength;
        float coneR = uOriginRadius * 0.55 + life * uLength * uSpread;
        float flutter = sin(life * 8.0 - uTime * 2.4 + aSeed * 19.0) * 0.08 * uLength * life;

        vec3 pos = fwd * dist + (right * aOffset.x + up * aOffset.y) * coneR + right * flutter;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (0.65 + 0.65 * life) * (88.0 / max(8.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.0, 9.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorStart;
      uniform vec3 uColorEnd;
      uniform float uOpacity;
      uniform float uActivity;
      varying float vLife;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float soft = exp(-d * d * 4.4);
        float fade = smoothstep(0.0, 0.10, vLife) * pow(1.0 - vLife, 1.45);
        vec3 col = mix(uColorStart, uColorEnd, vLife);
        float alpha = soft * fade * uOpacity * clamp(uActivity, 0.25, 1.8);
        gl_FragColor = vec4(col * alpha * 1.4, alpha);
      }
    `,
  });
}

/**
 * GPU-driven volcanic ballistic plume / atmospheric dust mote particle shader
 * (Io sulfurous volcanic fountains, Mars dust motes, Pluto sublimating ice haze).
 */
export function createSurfacePlumeMaterial(
  colorStartHex: string,
  colorEndHex: string,
  maxAltitude = 0.42,
  opacity = 0.72
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uMaxAlt: { value: maxAltitude },
      uColorStart: { value: new THREE.Color(colorStartHex) },
      uColorEnd: { value: new THREE.Color(colorEndHex) },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aOrigin;
      attribute vec3 aTangent;
      attribute float aSeed;
      attribute float aSpeed;
      attribute float aSize;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uMaxAlt;

      varying float vLife;

      void main() {
        float life = fract(aSeed + uTime * aSpeed * 0.35);
        vLife = life;

        // Parabolic ballistic umbrella arc: rises radially then fans out & settles
        float arc = 4.0 * life * (1.0 - life);
        float alt = 1.0 + arc * uMaxAlt;
        vec3 pos = normalize(aOrigin + aTangent * (life * 0.28)) * alt;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (48.0 / max(3.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 0.9, 6.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorStart;
      uniform vec3 uColorEnd;
      uniform float uOpacity;
      varying float vLife;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float glow = exp(-d * d * 4.5);
        float fade = smoothstep(0.0, 0.16, vLife) * (1.0 - smoothstep(0.55, 1.0, vLife));
        vec3 col = mix(uColorStart, uColorEnd, vLife);
        float alpha = glow * fade * uOpacity;
        gl_FragColor = vec4(col * alpha * 1.35, alpha);
      }
    `,
  });
}

/**
 * Custom High-Density Polar-Radial Curved Spacetime Mesh Geometry for the Gravity Well.
 * Uses power-law radial concentration (r = R * u^1.78) so the steep solar gravitational
 * funnel and inner-planet wells curve with silky-smooth, zero-faceted relativistic geodesics!
 */
export function createGravityWellGeometry(
  maxRadius = 240,
  radialSegments = 176,
  angularSegments = 224
): THREE.BufferGeometry {
  const vertexCount = (radialSegments + 1) * (angularSegments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);

  let ptr = 0;
  let uvPtr = 0;

  for (let ir = 0; ir <= radialSegments; ir++) {
    const u = ir / radialSegments;
    // Smooth non-linear radial spacing: dense near Sun (r=0..40), graceful spacing out to Kuiper Belt
    const r = maxRadius * Math.pow(u, 1.78);
    for (let ia = 0; ia <= angularSegments; ia++) {
      const v = ia / angularSegments;
      const theta = v * Math.PI * 2;
      positions[ptr++] = Math.cos(theta) * r;
      positions[ptr++] = 0;
      positions[ptr++] = Math.sin(theta) * r;
      uvs[uvPtr++] = u;
      uvs[uvPtr++] = v;
    }
  }

  const indices: number[] = [];
  const stride = angularSegments + 1;
  for (let ir = 0; ir < radialSegments; ir++) {
    for (let ia = 0; ia < angularSegments; ia++) {
      const a = ir * stride + ia;
      const b = (ir + 1) * stride + ia;
      const c = (ir + 1) * stride + (ia + 1);
      const d = ir * stride + (ia + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Redesigned Relativistic Spacetime Curvature / Gravitational Potential Well Shader:
 * - C-infinity smooth hyperbolic-tangent potential funnel (zero flat-bottom clipping!)
 * - Crisp anti-aliased polar geodesic curves + logarithmic concentric rings + organic
 *   equipotential contour loops wrapping around both the Sun and every massive planet!
 * - Subtle curvature-driven sapphire -> cyan -> molten solar gold luminous gradient.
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
      uMaxRadius: { value: 240.0 },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform vec3 uSourcesPos[${MAX_GRAVITY_SOURCES}];
      uniform float uSourcesWeight[${MAX_GRAVITY_SOURCES}];
      uniform int uSourceCount;
      uniform float uMaxRadius;

      varying float vDepth;
      varying float vSlope;
      varying float vPlanetWell;
      varying vec2 vWorldXZ;
      varying float vRadialNorm;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        float phiSun = 0.0;
        float phiPlanets = 0.0;
        vec2 grad = vec2(0.0);

        for (int i = 0; i < ${MAX_GRAVITY_SOURCES}; i++) {
          if (i >= uSourceCount) break;
          vec2 d = worldPos.xz - uSourcesPos[i].xz;
          float r2 = dot(d, d);
          float soft = (i == 0) ? 7.8 : 2.35;
          float denom = sqrt(r2 + soft * soft);
          float contrib = uSourcesWeight[i] / denom;

          if (i == 0) {
            phiSun += contrib;
          } else {
            // Sharper local dimple under each planet so planetary wells read clearly!
            phiPlanets += contrib * 1.18;
          }
          grad += d * (uSourcesWeight[i] / (denom * denom * denom));
        }

        // Smooth C-infinity hyperbolic tangent throat (Flamm's paraboloid aesthetic, zero flat bottom)
        float rawSunDepth = phiSun * 19.5;
        float sunDepression = 38.0 * tanh(rawSunDepth / 38.0);
        float planetDepression = 11.5 * tanh((phiPlanets * 12.0) / 11.5);
        float totalDepression = sunDepression + planetDepression;

        worldPos.y -= totalDepression;

        vDepth = totalDepression;
        vPlanetWell = planetDepression;
        vSlope = clamp(length(grad) * 28.0, 0.0, 1.0);
        vWorldXZ = worldPos.xz;
        vRadialNorm = length(worldPos.xz) / max(1.0, uMaxRadius);

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uMaxRadius;

      varying float vDepth;
      varying float vSlope;
      varying float vPlanetWell;
      varying vec2 vWorldXZ;
      varying float vRadialNorm;

      float antiAliasedLine(float coord, float thickness) {
        float w = max(fwidth(coord), 0.0005);
        float dist = abs(fract(coord - 0.5) - 0.5) / w;
        return 1.0 - smoothstep(thickness * 0.5, thickness * 0.5 + 1.2, dist);
      }

      void main() {
        float r = length(vWorldXZ);
        if (vRadialNorm > 1.0) discard;

        // 1. Smooth logarithmic radial concentric curves (balanced density from inner well to outer rim)
        float logR = log(1.0 + r * 0.145) * 6.8;
        float ringMajor = antiAliasedLine(logR, 1.15);
        float ringMinor = antiAliasedLine(logR * 2.0, 0.75) * 0.36;

        // 2. Smooth polar geodesic spokes curving down into the solar funnel (36 spokes)
        float angle = atan(vWorldXZ.y, vWorldXZ.x);
        float spokeCoord = (angle / 6.2831853 + 0.5) * 36.0;
        // Gently fade spoke density near r->0 pole so lines never clump into a bright knot
        float poleFade = smoothstep(2.6, 11.0, r);
        float spokes = antiAliasedLine(spokeCoord, 1.05) * poleFade;

        // 3. Flowing gravitational equipotential contour curves (wrap organically around Sun & planets!)
        float contourCoord = vDepth * 0.42;
        float contours = antiAliasedLine(contourCoord, 1.25);

        // 4. Subtle outward/inward relativistic phase ripple along curvature potential
        float pulse = 0.84 + 0.16 * sin(vDepth * 1.15 + uTime * 1.35);

        // Combine curve layers harmoniously
        float baseWeb = max(ringMajor, max(ringMinor, spokes * 0.85));
        float wellFactor = clamp(vDepth / 26.0, 0.0, 1.0);
        float planetGlow = clamp(vPlanetWell / 4.2, 0.0, 1.0);

        // Refined Observatory color ramp: deep indigo -> luminous cyan -> solar gold -> molten amber
        vec3 colOuter = vec3(0.14, 0.34, 0.64);
        vec3 colMid   = vec3(0.24, 0.72, 0.98);
        vec3 colWarm  = vec3(0.98, 0.72, 0.34);
        vec3 colCore  = vec3(1.00, 0.46, 0.18);

        vec3 col = mix(colOuter, colMid, smoothstep(0.03, 0.36, wellFactor + vSlope * 0.25));
        col = mix(col, colWarm, smoothstep(0.28, 0.72, wellFactor));
        col = mix(col, colCore, smoothstep(0.72, 1.0, wellFactor));

        // Highlight localized planetary gravity dimples in crisp cyan-gold
        col = mix(col, vec3(0.45, 0.88, 1.0), planetGlow * 0.55);

        float edgeFade = 1.0 - smoothstep(0.66, 1.0, vRadialNorm);
        float surfaceSheen = (0.035 + 0.11 * wellFactor + 0.14 * planetGlow) * edgeFade;
        float lineAlpha = (baseWeb * 0.44 + contours * (0.34 + 0.32 * wellFactor + 0.35 * planetGlow)) * edgeFade;

        float alpha = clamp(lineAlpha * pulse + surfaceSheen, 0.0, 0.92);
        if (alpha < 0.01) discard;

        vec3 finalRgb = col * (1.0 + wellFactor * 0.5 + contours * 0.35);
        gl_FragColor = vec4(finalRgb, alpha);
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
        float rift = smoothstep(-0.18, 0.25, fineDust) * exp(-pow(g.y * 14.0, 2.0));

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
