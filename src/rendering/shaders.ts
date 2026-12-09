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
 * Black-Hole-Inspired Schwarzschild Gravity Well (Flamm embedding funnel):
 * - Exact Schwarzschild-style depth profile d(r) = D * (1 - sqrt(1 - r_s / r)):
 *   Newtonian 1/r tail far away, vertical throat wall at the "event horizon" r_s.
 * - Dark, restrained palette using normal (non-additive) blending: the throat fades
 *   into an opaque black void that swallows the starfield behind it.
 * - Grid lines dim and redden toward the horizon by the gravitational redshift
 *   factor sqrt(1 - r_s / r), like light climbing out of a deep potential.
 * - Faint photon-sphere ring at r = 1.5 r_s plus slow frame-dragging inflow spirals.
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
      uHorizon: { value: 3.0 },
      uDepth: { value: 36.0 },
      uBaseY: { value: -3.0 },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform vec3 uSourcesPos[${MAX_GRAVITY_SOURCES}];
      uniform float uSourcesWeight[${MAX_GRAVITY_SOURCES}];
      uniform int uSourceCount;
      uniform float uMaxRadius;
      uniform float uHorizon;
      uniform float uDepth;
      uniform float uBaseY;

      varying vec3 vWorldPos;
      varying float vR;
      varying float vU;
      varying float vRedshift;
      varying float vPlanetDepth;
      varying float vRadialNorm;
      varying float vAngle;

      void main() {
        // Mesh is a parametric annulus: uv.x = radial parameter, uv.y = azimuth fraction.
        float u = uv.x;
        float ang = uv.y * 6.2831853;
        // Gently taper inner throat inward as u -> 0 so it flows gracefully rather than ending as a cut pipe
        float throatTaper = mix(0.68, 1.0, smoothstep(0.0, 0.22, u));
        float r = uHorizon * throatTaper + (uMaxRadius - uHorizon) * pow(u, 2.05);
        vec3 c = uSourcesPos[0];
        vec3 wp = vec3(c.x + cos(ang) * r, 0.0, c.z + sin(ang) * r);

        // Smooth regularized Schwarzschild redshift & Flamm-style relativistic funnel curvature
        float rEff = max(r, uHorizon * 1.005);
        float z = sqrt(max(0.0, 1.0 - uHorizon / (rEff + 0.14 * uHorizon)));
        float dSun = uDepth * pow(1.0 - z, 1.22) * (1.0 + 0.32 * (1.0 - smoothstep(0.0, 0.18, u)));

        // Shallow Newtonian dimples beneath every massive planet
        float phiP = 0.0;
        for (int i = 1; i < ${MAX_GRAVITY_SOURCES}; i++) {
          if (i >= uSourceCount) break;
          vec2 d = wp.xz - uSourcesPos[i].xz;
          phiP += uSourcesWeight[i] / sqrt(dot(d, d) + 4.8);
        }
        float dP = 6.0 * tanh(phiP * 7.0 / 6.0);

        wp.y = c.y + uBaseY - dSun - dP;

        vWorldPos = wp;
        vR = r;
        vU = u;
        vRedshift = z;
        vPlanetDepth = dP;
        vRadialNorm = r / max(1.0, uMaxRadius);
        vAngle = ang;

        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uHorizon;

      varying vec3 vWorldPos;
      varying float vR;
      varying float vU;
      varying float vRedshift;
      varying float vPlanetDepth;
      varying float vRadialNorm;
      varying float vAngle;

      // Anti-aliased line that fades out cleanly before becoming sub-pixel (eliminates moire & ring clustering)
      float aaLine(float coord, float width) {
        float w = max(fwidth(coord), 1e-4);
        float d = abs(fract(coord - 0.5) - 0.5) / w;
        float line = 1.0 - smoothstep(width * 0.5, width * 0.5 + 1.0, d);
        return line * (1.0 - smoothstep(0.14, 0.36, w));
      }

      void main() {
        float r = vR;
        float z = vRedshift;
        float edgeFade = 1.0 - smoothstep(0.55, 1.0, vRadialNorm);
        // Hard-zero alpha buffer before u=0.04 so the inner mesh termination edge can never show a cutoff rim
        float bottomFade = smoothstep(0.045, 0.16, vU);
        float innerGlowFade = smoothstep(0.08, 0.20, vU);

        vec3 N = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = abs(dot(N, V));

        // --- Spacetime grid: log-spaced rings + radial geodesics ---
        float lr = log(max(r / uHorizon, 0.25));
        float ringClearance = smoothstep(uHorizon * 1.18, uHorizon * 1.65, r);
        float rings = aaLine(lr * 3.8, 1.0) * ringClearance;
        float spokes = aaLine(vAngle / 6.2831853 * 48.0, 0.9) * smoothstep(0.06, 0.24, vU);
        float grid = max(rings, spokes * 0.72);

        // Gravitational redshift: lines cool silver far away -> dim ember red near the horizon
        vec3 coolLine = vec3(0.44, 0.53, 0.66);
        vec3 emberLine = vec3(0.46, 0.13, 0.06);
        vec3 lineCol = mix(emberLine, coolLine, smoothstep(0.28, 0.92, z));
        float lineA = grid * (0.03 + 0.17 * pow(z, 0.85)) * edgeFade;

        // Faint equipotential contours around planetary dimples
        float pc = aaLine(vPlanetDepth * 1.5, 1.0) * smoothstep(0.2, 1.4, vPlanetDepth);
        lineCol = mix(lineCol, vec3(0.40, 0.58, 0.72), pc * 0.55);
        lineA = max(lineA, pc * 0.16 * edgeFade);

        // --- Event-horizon void: deep dark throat swallowing starlight, dissolving smoothly at bottom ---
        float voidA = (1.0 - smoothstep(0.08, 0.64, z)) * smoothstep(0.02, 0.20, vU);
        float fillA = 0.05 * edgeFade + voidA * 0.93;
        vec3 fillCol = vec3(0.004, 0.005, 0.009);

        float a = fillA + lineA * (1.0 - fillA);
        vec3 col = (fillCol * fillA + lineCol * lineA * (1.0 - fillA)) / max(a, 1e-4);

        // Subtle grazing sheen on the funnel wall to read its 3D curvature (very low intensity)
        float sheen = pow(1.0 - ndv, 3.0) * 0.065 * edgeFade * smoothstep(0.18, 0.78, z);
        col += vec3(0.26, 0.34, 0.50) * sheen;
        a = max(a, sheen * 0.55);

        // --- Photon sphere ring at r = 1.65 r_s (sits cleanly on the mid-shoulder, well above the bottom fade) ---
        float pr = exp(-pow((r - uHorizon * 1.65) / (uHorizon * 0.11), 2.0)) * innerGlowFade;
        float shimmer = 0.80 + 0.20 * sin(vAngle * 5.0 - uTime * 1.6);
        col += vec3(0.95, 0.56, 0.26) * pr * 0.38 * shimmer;
        a = max(a, pr * 0.48);

        // --- Frame-dragging inflow spirals sinking toward the horizon ---
        float spiralCoord = vAngle / 6.2831853 * 3.0 + lr * 1.15 + uTime * 0.12;
        float streak = aaLine(spiralCoord, 1.5) * smoothstep(0.96, 0.58, z) * smoothstep(0.12, 0.28, vU);
        col += vec3(0.62, 0.34, 0.16) * streak * 0.18;
        a = max(a, streak * 0.13);

        // Dissolve color & alpha cleanly into space well before mesh boundary
        col *= bottomFade;
        a = clamp(a * bottomFade * bottomFade, 0.0, 0.96);
        if (a < 0.005) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });
}

/**
 * Multi-spectral starfield shader with realistic airy-disk PSF glow, gentle scintillation,
 * and delicate 4-point observatory diffraction spikes on the brightest landmark stars.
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
      varying float vBright;

      void main() {
        vColor = aColor;
        vTwinkle = 0.85 + 0.15 * sin(uTime * 1.35 + aPhase);
        vBright = smoothstep(3.8, 7.8, aSize);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (380.0 / max(110.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.0, 28.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vBright;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 9.0);
        float halo = exp(-d * d * 2.5) * 0.34;

        // Crisp 4-point JWST/Hubble telescope diffraction spikes on brightest landmark stars
        float sx = exp(-abs(uv.y) * 32.0) * exp(-abs(uv.x) * 3.2);
        float sy = exp(-abs(uv.x) * 32.0) * exp(-abs(uv.y) * 3.2);
        float spikes = (sx + sy) * 0.72 * vBright;

        float intensity = (core + halo + spikes) * vTwinkle;
        gl_FragColor = vec4(vColor * intensity * 1.48, clamp(intensity, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Rich Deep-Cosmos Celestial Sky Dome Shader:
 * - Sculpted Milky Way galactic band (tilted 60.2 deg) with golden Sagittarius core
 *   and high-contrast dark molecular dust rifts
 * - Painterly H-II rose-crimson & ionized O-III teal emission nebulae, sapphire reflection
 *   veils, and delicate supernova remnant filaments
 * - Subtle unresolved background star-cloud micro-sparkle for true cosmic scale
 */
export function createMilkyWayMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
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
      uniform float uTime;
      varying vec3 vDir;
      ${SIMPLEX_NOISE_3D_GLSL}

      float ridgedFbm(vec3 p) {
        float val = 0.0;
        float amp = 0.55;
        for (int i = 0; i < 4; i++) {
          float n = 1.0 - abs(snoise(p));
          val += amp * n * n;
          p *= 2.12;
          amp *= 0.48;
        }
        return val;
      }

      void main() {
        vec3 d = normalize(vDir);

        // Rotate into galactic coordinates (inclined 60.2 deg to ecliptic, rotated so rich nebula/core frame nicely in default overview)
        float inc = 1.0507;
        float ci = cos(inc), si = sin(inc);
        vec3 g = vec3(
          d.x,
          d.y * ci - d.z * si,
          d.y * si + d.z * ci
        );

        // --- 1. Deep abyssal space gradient (never flat black: subtle cold cosmic dust veil) ---
        float voidFlow = fbm(d * 2.1 + vec3(0.4, -0.7, 1.1)) * 0.5 + 0.5;
        vec3 col = mix(vec3(0.005, 0.008, 0.017), vec3(0.014, 0.020, 0.042), voidFlow);

        // --- 2. Sculpted Milky Way Galactic Plane & Dark Molecular Dust Rift ---
        float lat = g.y;
        float bandTight = exp(-pow(lat * 6.2, 2.0));
        float bandWide  = exp(-pow(lat * 2.35, 2.0));

        vec3 warp = vec3(
          fbm(g * 3.0 + vec3(1.2, 0.0, -0.8)),
          fbm(g * 3.0 + vec3(-2.1, 1.4, 0.6)),
          fbm(g * 3.0 + vec3(0.5, -1.7, 2.2))
        );
        float starClouds = clamp(fbm(g * 4.2 + warp * 0.85) * 0.65 + 0.55, 0.0, 1.25);
        float filaments  = ridgedFbm(g * 5.8 + warp * 0.65);

        // High-contrast dark Barnard dust lanes carving dramatically across the bright galactic equator
        float dustNoise = fbm(g * 8.5 + warp * 1.15 - vec3(2.4, 0.8, 3.0));
        float fineDust  = ridgedFbm(g * 14.0 + warp * 0.7);
        float darkRift  = smoothstep(-0.14, 0.34, dustNoise + fineDust * 0.28) * exp(-pow((lat + warp.y * 0.06) * 11.5, 2.0));

        // Luminous warm Sagittarius Galactic Core (angled to appear in the dramatic rear-left/back vista)
        vec3 coreAxis = normalize(vec3(-0.35, 0.0, -0.93));
        float coreAlign = max(0.0, dot(normalize(vec3(g.x, 0.0, g.z)), coreAxis));
        float coreBulge = pow(coreAlign, 3.0) * exp(-pow(lat * 3.6, 2.0));

        vec3 milkySapphire = vec3(0.052, 0.082, 0.172) * bandWide * starClouds;
        vec3 milkyGold     = vec3(0.22, 0.152, 0.098) * (bandTight * 0.46 + coreBulge * 0.96) * (0.55 + 0.55 * starClouds);
        vec3 milkyFilament = vec3(0.11, 0.15, 0.24) * bandTight * pow(filaments, 1.8) * 0.56;

        col += (milkySapphire + milkyGold + milkyFilament) * (1.0 - darkRift * 0.86);

        // Subtle unresolved galactic star-dust micro-shimmer along the Milky Way
        float microStars = smoothstep(0.66, 0.94, snoise(g * 115.0));
        col += vec3(0.55, 0.64, 0.82) * microStars * bandTight * (1.0 - darkRift * 0.88) * 0.28;

        // --- 3. Sculpted Emission & Reflection Nebulae (JWST / Hubble Observatory Palette) ---
        // Region A: Carina / Orion-inspired ionized teal & deep rose-crimson emission nebula
        vec3 nebADir = normalize(vec3(-0.48, 0.22, -0.85));
        float maskA = smoothstep(0.54, 0.96, dot(d, nebADir));
        float wispsA = fbm(d * 6.5 + warp * 1.1);
        float ridgeA = ridgedFbm(d * 9.5 + warp * 0.8);
        vec3 tealIon = vec3(0.045, 0.185, 0.27) * smoothstep(-0.08, 0.55, wispsA) * maskA;
        vec3 roseHa  = vec3(0.25, 0.065, 0.13) * pow(ridgeA, 1.6) * smoothstep(0.05, 0.65, wispsA + 0.2) * maskA;
        col += (tealIon + roseHa * 1.1) * (1.0 - darkRift * 0.62);

        // Region B: Deep sapphire & violet-indigo reflection nebula cloud (opposite quadrant)
        vec3 nebBDir = normalize(vec3(0.68, -0.18, -0.71));
        float maskB = smoothstep(0.45, 0.95, dot(d, nebBDir));
        float wispsB = fbm(d * 5.2 - warp * 0.95);
        float ridgeB = ridgedFbm(d * 8.2 + warp * 0.7);
        vec3 indigoVeil = vec3(0.11, 0.09, 0.28) * smoothstep(-0.15, 0.55, wispsB) * maskB;
        vec3 azureGlow  = vec3(0.08, 0.22, 0.40) * pow(ridgeB, 1.8) * maskB;
        col += indigoVeil + azureGlow * 0.85;

        // Region C: Amber-copper & cyan Veil supernova remnant delicate shock filaments (upper sky)
        vec3 nebCDir = normalize(vec3(0.18, 0.62, 0.76));
        float maskC = smoothstep(0.58, 0.96, dot(d, nebCDir));
        float shockC = pow(ridgedFbm(d * 11.0 + warp * 1.25), 2.6);
        vec3 remAmber = vec3(0.34, 0.16, 0.08) * shockC * maskC;
        vec3 remCyan  = vec3(0.08, 0.28, 0.36) * pow(ridgedFbm(d * 13.5 - warp), 2.8) * maskC;
        col += (remAmber + remCyan) * 0.95;

        // Region D: Soft dusty crimson-gold nursery glow along southern sky
        vec3 nebDDir = normalize(vec3(-0.62, -0.45, 0.64));
        float maskD = smoothstep(0.48, 0.94, dot(d, nebDDir));
        float wispsD = smoothstep(-0.12, 0.58, fbm(d * 5.6 + warp));
        col += vec3(0.22, 0.09, 0.15) * wispsD * maskD * 0.78;

        // Gentle atmospheric breathing & deep-space vignette polish
        float subtlePulse = 0.97 + 0.03 * sin(uTime * 0.15);
        gl_FragColor = vec4(col * subtlePulse, 1.0);
      }
    `,
  });
}

/**
 * Procedural Distant Spiral / Lenticular Galaxy Shader (Andromeda, Whirlpool, Sombrero styles).
 * Renders tilted multi-arm logarithmic spiral structure with warm golden bulge, sapphire arms,
 * rose star-forming knots, dark spiral dust lanes, and zero-edge circular falloff.
 */
export function createDistantGalaxyMaterial(options: {
  coreColorHex: string;
  armColorHex: string;
  knotColorHex?: string;
  armCount?: number;
  twist?: number;
  opacity?: number;
  edgeOnDust?: boolean;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(options.coreColorHex) },
      uArmColor: { value: new THREE.Color(options.armColorHex) },
      uKnotColor: { value: new THREE.Color(options.knotColorHex ?? '#e06c9f') },
      uArmCount: { value: options.armCount ?? 2.0 },
      uTwist: { value: options.twist ?? 5.4 },
      uOpacity: { value: options.opacity ?? 0.85 },
      uEdgeOnDust: { value: options.edgeOnDust ? 1.0 : 0.0 },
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
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uArmColor;
      uniform vec3 uKnotColor;
      uniform float uArmCount;
      uniform float uTwist;
      uniform float uOpacity;
      uniform float uEdgeOnDust;

      varying vec2 vUv;
      ${SIMPLEX_NOISE_3D_GLSL}

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        float angle = atan(p.y, p.x);
        float slowSpin = uTime * 0.008;

        // Warm glowing galactic bulge core
        float bulge = exp(-r * r * 14.0) * 1.15 + exp(-r * 4.2) * 0.42;

        // Logarithmic spiral arm phase
        float logR = log(max(r, 0.025));
        float spiralPhase = angle * uArmCount - logR * uTwist - slowSpin;
        float armWave = pow(0.5 + 0.5 * cos(spiralPhase), 2.4);
        float secondaryArm = pow(0.5 + 0.5 * cos(spiralPhase + 3.14159), 4.0) * 0.35;

        // Organic cloudy star-cluster texture along spiral arms
        float n1 = fbm(vec3(p * 4.8, 1.3)) * 0.5 + 0.5;
        float n2 = snoise(vec3(p * 14.0, 2.7)) * 0.5 + 0.5;
        float radialDisk = smoothstep(1.0, 0.14, r) * smoothstep(0.03, 0.22, r);
        float arms = (armWave + secondaryArm) * radialDisk * (0.42 + 0.78 * n1);

        // Dark dust lane carving the trailing inner edge of spiral arms (or equatorial belt for edge-on)
        float dust = pow(0.5 + 0.5 * cos(spiralPhase - 0.55), 3.2) * radialDisk * smoothstep(0.35, 0.75, n1);
        float eqDust = uEdgeOnDust * exp(-pow(p.y * 16.0, 2.0)) * smoothstep(0.95, 0.15, abs(p.x)) * 0.78;

        // Faint rose H-II star-forming knots sparkling along outer spiral ridges
        float knots = smoothstep(0.68, 0.92, n2) * armWave * radialDisk * 0.55;

        vec3 col = uCoreColor * bulge + uArmColor * arms * 0.95 + uKnotColor * knots;
        col *= (1.0 - dust * 0.45) * (1.0 - eqDust);

        float edgeFade = smoothstep(1.0, 0.45, r);
        float alpha = clamp((bulge * 0.85 + arms * 0.75 + knots * 0.4) * edgeFade * uOpacity, 0.0, 1.0);
        if (alpha < 0.004) discard;

        gl_FragColor = vec4(col * alpha * 1.15, alpha);
      }
    `,
  });
}

/**
 * Distant Enigmatic Supermassive Black Hole Shader (Interstellar Gargantua / M87* aesthetic):
 * - Jet-black circular event horizon shadow swallowing starlight behind it (NormalBlending)
 * - Incandescent razor-thin photon ring & gravitationally lensed upper/lower halo arcs
 * - Relativistic Doppler-beamed swirling accretion disk (approaching side brighter ivory-gold,
 *   receding side deeper ember-crimson) + delicate ionized polar jets
 */
export function createDistantBlackHoleMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      ${SIMPLEX_NOISE_3D_GLSL}

      void main() {
        // Slightly tilt black hole coordinates by 18 degrees for dramatic astronomical composition
        vec2 pRaw = (vUv - 0.5) * 2.0;
        float ca = cos(0.32), sa = sin(0.32);
        vec2 p = vec2(pRaw.x * ca - pRaw.y * sa, pRaw.x * sa + pRaw.y * ca);

        float r = length(p);
        if (r > 1.0) discard;

        float rShadow = 0.21;
        float angle = atan(p.y, p.x);

        // 1. Jet-black Event Horizon Shadow (occludes Milky Way & stars behind it!)
        float shadowMask = 1.0 - smoothstep(rShadow * 0.94, rShadow * 1.06, r);

        // 2. Razor-thin Einstein Photon Ring right around the shadow rim
        float photonRing = exp(-pow((r - rShadow * 1.09) / 0.018, 2.0));

        // 3. Gravitationally Lensed Upper & Lower Halo Arcs (warped far side of the accretion disk!)
        float lensedBand = exp(-pow((r - rShadow * 1.32) / 0.095, 2.0)) * smoothstep(0.05, 0.42, abs(p.y) / max(r, 0.001));
        float lensedFlow = fbm(vec3(angle * 2.2 - uTime * 0.28, r * 12.0, 0.7)) * 0.5 + 0.5;
        float lensedGlow = lensedBand * (0.45 + 0.75 * lensedFlow);

        // 4. Relativistic Equatorial Accretion Disk (foreshortened elliptical plane crossing in front!)
        vec2 diskCoord = vec2(p.x, p.y * 5.2);
        float rDisk = length(diskCoord);
        float diskRing = smoothstep(rShadow * 0.92, rShadow * 1.25, rDisk) * exp(-pow(max(0.0, rDisk - rShadow * 1.22) / 0.34, 1.55));
        float diskAngle = atan(diskCoord.y, diskCoord.x);
        float swirl = fbm(vec3(cos(diskAngle) * 3.5 + rDisk * 6.0 - uTime * 0.35, sin(diskAngle) * 3.5, rDisk * 9.0)) * 0.5 + 0.5;
        float fineRings = 0.65 + 0.35 * sin(rDisk * 42.0 - uTime * 1.4 + swirl * 3.0);
        float diskIntensity = diskRing * (0.4 + 0.8 * swirl) * fineRings;

        // Relativistic Doppler beaming: left approaching side brighter warm ivory-gold, right receding side deep crimson-amber
        float doppler = clamp(0.68 - p.x * 0.78, 0.22, 1.45);
        vec3 colHot  = vec3(1.18, 0.86, 0.52);
        vec3 colWarm = vec3(0.95, 0.44, 0.16);
        vec3 colCool = vec3(0.52, 0.14, 0.10);

        vec3 diskCol = mix(colCool, colWarm, smoothstep(0.25, 0.85, doppler));
        diskCol = mix(diskCol, colHot, smoothstep(0.75, 1.35, doppler));

        // 5. Ultra-delicate relativistic ionized polar jets (M87* style mystery)
        float jetWidth = 0.032 + abs(p.y) * 0.075;
        float jetCore = exp(-pow(p.x / jetWidth, 2.0)) * smoothstep(rShadow * 0.95, rShadow * 1.6, abs(p.y)) * exp(-abs(p.y) * 2.6);
        float jetNoise = 0.6 + 0.4 * snoise(vec3(p.x * 16.0, p.y * 9.0 - sign(p.y) * uTime * 0.6, 1.1));
        vec3 jetCol = vec3(0.32, 0.58, 0.95) * jetCore * jetNoise * 0.42;

        // 6. Outer faint gravitational dust halo
        float outerAura = exp(-r * r * 5.2) * (1.0 - shadowMask) * 0.18;
        vec3 auraCol = vec3(0.45, 0.24, 0.18) * outerAura;

        // Combine emission (front disk passes over shadow, lensed halo sits outside shadow)
        float frontDiskMask = smoothstep(-0.08, 0.06, -p.y + 0.04) * diskIntensity;
        float glowStrength = photonRing * 1.05 + lensedGlow * 0.62 * doppler + diskIntensity * 0.95 * doppler;

        vec3 emitCol =
          diskCol * (diskIntensity * 0.92 + lensedGlow * 0.56) * doppler +
          vec3(1.25, 0.88, 0.55) * photonRing * 0.85 +
          jetCol +
          auraCol;

        // Shadow dominates inside event horizon except where front accretion disk crosses in front
        float darkAlpha = shadowMask * (1.0 - clamp(frontDiskMask * 1.2, 0.0, 0.92));
        float glowAlpha = clamp(glowStrength * 0.65 + jetCore * 0.22 + outerAura, 0.0, 0.95);
        float edgeFade = smoothstep(1.0, 0.72, r);

        float finalA = clamp((darkAlpha + glowAlpha * (1.0 - darkAlpha)) * edgeFade, 0.0, 0.98);
        vec3 finalCol = mix(emitCol, vec3(0.002, 0.002, 0.004), darkAlpha / max(finalA, 0.001));

        if (finalA < 0.004) discard;
        gl_FragColor = vec4(finalCol, finalA);
      }
    `,
  });
}

/**
 * 3D Volumetric Parallax Deep-Space Nebula Veil Card Shader.
 * Placed at staggered distances around the Solar System to create genuine 3D spatial depth
 * and parallax as the camera orbits.
 */
export function createNebulaCloudMaterial(
  colorPrimaryHex: string,
  colorSecondaryHex: string,
  opacity = 0.24,
  seed = 1.0
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorPrimaryHex) },
      uColorB: { value: new THREE.Color(colorSecondaryHex) },
      uOpacity: { value: opacity },
      uSeed: { value: seed },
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
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      uniform float uSeed;
      varying vec2 vUv;
      ${SIMPLEX_NOISE_3D_GLSL}

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        float t = uTime * 0.015;
        vec3 q = vec3(p * 2.2 + vec2(uSeed * 3.1, -uSeed * 1.7), uSeed + t);
        float warp = fbm(q);
        float cloud = fbm(q * 1.65 + vec3(warp * 1.3, -warp * 1.1, t * 0.5));
        float detail = 1.0 - abs(snoise(q * 3.4 + vec3(warp)));

        float mask = smoothstep(1.0, 0.18, r);
        float density = smoothstep(-0.12, 0.58, cloud) * mask * (0.65 + 0.35 * detail);

        vec3 col = mix(uColorA, uColorB, smoothstep(-0.2, 0.5, warp + detail * 0.35));
        float alpha = density * uOpacity;
        if (alpha < 0.003) discard;

        gl_FragColor = vec4(col * alpha * 1.25, alpha);
      }
    `,
  });
}
