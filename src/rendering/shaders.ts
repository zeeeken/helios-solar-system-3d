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

/** PIA11707 has no imagery south of part of its coverage boundary.
 * Fade into a neutral procedural polar cap before the no-data strip. */
export function shadePlutoPole(surface: THREE.MeshStandardMaterial): void {
  surface.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vIcePosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nvIcePosition = position;'
    );
    shader.fragmentShader = `varying vec3 vIcePosition;\n${SIMPLEX_NOISE_3D_GLSL}\n` +
      shader.fragmentShader.replace('#include <map_fragment>', `
        vec3 ice = normalize(vIcePosition);
        vec3 measured = texture2D(map, vMapUv).rgb;
        float patches = fbm(ice * 6.3) + snoise(ice * 72.0) * 0.15;
        float observed = smoothstep(0.35, 0.43, vMapUv.y + 0.011 * patches);
        vec3 polar = mix(vec3(0.24, 0.114, 0.085), vec3(0.52, 0.40, 0.33),
                         smoothstep(-0.48, 0.55, patches - (ice.y + 0.62) * 1.5));
        diffuseColor.rgb *= mix(polar, measured, observed);
      `);
  };
}

/**
 * Animated solar photosphere shader: boiling supergranulation, magnetic plage faculae,
 * sunspot umbrae/penumbrae, Eddington limb darkening, and fiery chromospheric rim.
 */
export function createSunMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMassScale: { value: 1.0 },
      uDistanceFade: { value: 0 },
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
      uniform float uDistanceFade;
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
        float latitudeOffset = (abs(vObjPos.y) - 0.24) * 4.3;
        float latBand = exp(-latitudeOffset * latitudeOffset);
        float spotVal = spotField * latBand;
        float sunspot = smoothstep(0.56, 0.78, spotVal);
        float plage = smoothstep(0.36, 0.56, spotVal) * (1.0 - sunspot);

        float heat = clamp(
          0.52 + gran * 0.42 + fineCells * 0.14 + filaments * filaments * filaments * 0.18 + plage * 0.28 - sunspot * 0.72,
          0.0,
          1.0
        );

        // Temperature shift with solar mass multiplier (cooler M/K red-orange -> G gold -> F/A blue-white)
        vec3 colDeep = mix(vec3(0.35, 0.023, 0.002), vec3(0.51, 0.06, 0.007), clamp(uMassScale * 0.85, 0.0, 1.0));
        vec3 colMid  = mix(vec3(1.00, 0.21, 0.025), vec3(1.48, 0.55, 0.085), clamp(uMassScale * 0.85, 0.0, 1.0));
        vec3 colHot  = mix(vec3(2.32, 1.62, 0.59), vec3(1.52, 1.48, 1.42), smoothstep(0.85, 2.2, uMassScale));

        vec3 color = mix(colDeep, colMid, smoothstep(0.10, 0.56, heat));
        color = mix(color, colHot, smoothstep(0.50, 0.94, heat));

        // Eddington solar limb darkening + fiery chromospheric spicule edge
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float limbDark = 0.29 + 0.71 * pow(ndv, 0.72);
        float spicule = 0.75 + 0.45 * snoise(vObjPos * 32.0 + vec3(0.0, t * 2.2, 0.0));
        float chromoRim = pow(1.0 - ndv, 3.2) * 1.05 * spicule;

        color = color * limbDark + vec3(1.62, 0.36, 0.032) * chromoRim;
        color *= (0.73 + 0.08 * fineCells) * (1.0 - 0.77 * sunspot);
        // Resolve granulation up close. At a distance it falls below pixel
        // size, so transition to the large scale radiance of the disk.
        color *= vec3(1.0, 0.78, 0.69);
        vec3 distant = mix(colMid, colHot, 0.27 + 0.37 * ndv);
        distant *= (0.53 + 0.57 * ndv) * (1.0 + 0.19 * q.x - 0.21 * sunspot);
        color = mix(color, distant, uDistanceFade);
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
        float threads = snoise(normalize(vObjPos) * 30.0 + vec3(uTime * 0.25)) * 0.5 + 0.5;
        float glow = pow(rim, 1.95) * (0.28 + 0.61 * streamer1 + 0.51 * streamer2 + 0.39 * threads);

        vec3 baseCol = mix(vec3(1.0, 0.19, 0.023), vec3(1.0, 0.65, 0.25), smoothstep(0.6, 2.0, uMassScale));
        vec3 color = baseCol * glow * 2.15;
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
        float along = max(0.0, sin(vUv.x * 3.14159265));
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
        gl_PointSize = clamp(gl_PointSize, 1.0, 3.2);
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
        float alpha = glow * fade * 0.31;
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
  cloudMap: THREE.Texture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uDayMap: { value: dayMap },
      uNightMap: { value: nightMap },
      uCloudMap: { value: cloudMap },
      uCloudShift: { value: 0 },
      uCloudShadow: { value: 1 },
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
        vWorldNormal = normalize(transpose(mat3(viewMatrix)) * normalMatrix * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDayMap;
      uniform sampler2D uNightMap;
      uniform sampler2D uCloudMap;
      uniform float uCloudShift;
      uniform float uCloudShadow;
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
        // Estimate open water from hue. A second sample of the rotating
        // weather deck projects a short shadow onto the sunlit surface.
        float ocean = smoothstep(0.004, 0.028, dayCol.b - max(dayCol.r, dayCol.g));
        float ndl = dot(N, L);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float sunlit = smoothstep(-0.075, 0.125, ndl);
        float shadow = texture2D(uCloudMap, vUv + vec2(uCloudShift + 0.001, 0.0015)).r;
        vec3 H = (L + V) / max(0.0001, length(L + V));
        float glint = pow(max(0.0, dot(N, H)), 128.0) * ocean * smoothstep(0.02, 0.25, ndl);
        float atmosphere = pow(1.0 - ndv, 2.65);
        float terminator = exp(-pow(abs(ndl) * 18.0, 2.0));
        vec3 daylight = dayCol * vec3(1.14, 1.23, 1.36) * (max(ndl, 0.0) + 0.072);
        daylight += vec3(1.0, 0.86, 0.65) * glint * (0.20 + 0.25 * atmosphere);
        daylight *= 1.0 - shadow * uCloudShadow * 0.45;
        vec3 night = dayCol * 0.018 + nightCol * vec3(1.2, 0.98, 0.82) * (1.0 - sunlit);
        vec3 scattered = vec3(0.035, 0.24, 0.72) * (0.014 + atmosphere * 1.2) * sunlit;
        scattered += vec3(0.088, 0.028, 0.012) * terminator * (0.24 + atmosphere);
        gl_FragColor = vec4(mix(night, daylight, sunlit) + scattered, 1.0);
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
        vWorldNormal = normalize(transpose(mat3(viewMatrix)) * normalMatrix * normal);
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
          density = smoothstep(0.045, 0.98, texture2D(uCloudMap, vUv).r);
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
          float threshold = 0.55 - (uCoverage - 0.44) * 0.75;
          density = smoothstep(threshold - 0.20, threshold + 0.20, n * 0.5 + 0.5);
        }

        if (density < 0.015) discard;

        float ndl = dot(N, L);
        float dayLit = smoothstep(-0.20, 0.28, ndl);
        float sunsetOffset = (ndl + 0.02) * 6.5;
        float sunsetBand = exp(-sunsetOffset * sunsetOffset);
        float limbMist = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);

        vec3 dayCol = mix(uColor, uSunsetColor, sunsetBand * 0.24);
        vec3 nightCol = uColor * 0.018;
        vec3 finalCol = mix(nightCol, dayCol * (0.16 + 0.92 * max(ndl, 0.0)), dayLit);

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
        vWorldNormal = normalize(transpose(mat3(viewMatrix)) * normalMatrix * normal);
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
        float rim = smoothstep(0.0, 0.30, clamp(-dot(N, V), 0.0, 1.0));
        float sunLight = smoothstep(-0.34, 0.45, ndl);
        float twilightOffset = (ndl + 0.04) * 5.2;
        float twilight = exp(-twilightOffset * twilightOffset);

        vec3 tint = mix(uColor, uSunsetColor, twilight * 0.52);
        float alpha = rim * (0.06 + 0.94 * sunLight) * uIntensity * 0.83;

        gl_FragColor = vec4(tint * (1.2 * alpha), alpha);
      }
    `,
  });
}

// Inverse polar scaling turns the oblate planet into a unit sphere for the
// shadow test. Use the same limb for the opaque ring bands and the ice flecks.
const ringOcclusion = /* glsl */ `
  uniform vec3 uRingNormal;
  uniform float uPolarRatio;
  vec3 ringSpace(vec3 p) {
    return p + uRingNormal * dot(p, uRingNormal) * (1.0 / uPolarRatio - 1.0);
  }
  float ringLight(vec3 p, vec3 sunDir) {
    vec3 offset = ringSpace(p - uPlanetPosition) / uPlanetRadius;
    vec3 ray = normalize(ringSpace(sunDir));
    float nearest = length(offset - min(0.0, dot(offset, ray)) * ray);
    return smoothstep(0.986, 1.014, nearest);
  }
`;

export function createPlanetaryRingMaterial(
  ringTex: THREE.Texture,
  innerRadius: number,
  outerRadius: number,
  normal: THREE.Vector3,
  polarRatio: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uRingMap: { value: ringTex },
      uScanRadius: { value: -1 },
      uRingNormal: { value: normal },
      uPolarRatio: { value: polarRatio },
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
      uniform float uScanRadius;
      uniform vec3 uSunPosition;
      uniform vec3 uPlanetPosition;
      uniform float uPlanetRadius;
      uniform float uInnerRadius;
      uniform float uOuterRadius;
      ${ringOcclusion}

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        float r = length(vLocalPos.xy);
        float u = (r - uInnerRadius) / max(0.0001, (uOuterRadius - uInnerRadius));
        vec4 tex = texture2D(uRingMap, vec2(u, 0.5));
        float width = max(fwidth(r), 0.00001);
        float d = (r - uScanRadius) / width;
        float line = uScanRadius > 0.0 ? exp(-d * d * 0.77) : 0.0;
        if (u < 0.0 || u > 1.0 || max(line, tex.a) < 0.01) discard;

        vec3 toSun = normalize(uSunPosition - uPlanetPosition);
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float sunSide = dot(uRingNormal, toSun);
        float eyeSide = dot(uRingNormal, viewDir);
        float shadow = ringLight(vWorldPos, toSun);
        // Thin rings become more opaque at grazing angles. A dense band
        // transmits less light when the viewer is on its unlit underside.
        float opacity = 1.0 - pow(max(0.001, 1.0 - tex.a), 1.0 / max(0.18, abs(eyeSide)));
        float backlit = 1.0 - smoothstep(-0.025, 0.025, eyeSide * sunSide);
        float forward = pow(max(dot(-toSun, viewDir), 0.0), 3.0);
        float scatter = 0.46 + 0.46 * sqrt(abs(sunSide)) + 0.45 * forward * (1.0 - tex.a);
        scatter *= 1.0 - backlit * 0.74 * tex.a;
        vec3 color = tex.rgb * scatter * (0.052 + 0.948 * shadow);
        color = mix(color, vec3(0.21, 1.54, 2.25), line);
        gl_FragColor = vec4(color, max(opacity, sqrt(line)));
      }
    `,
  });
}

/**
 * Trace the surface-to-Sun ray through the same annulus that is rendered above.
 * Ring opacity includes the Cassini division and changes with the incidence angle.
 */
export function receiveRingShadow(
  surface: THREE.MeshStandardMaterial, ring: THREE.ShaderMaterial,
): void {
  surface.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, ring.uniforms);
    shader.vertexShader = `varying vec3 vRingSurface;\n` + shader.vertexShader.replace(
      '#include <worldpos_vertex>', `#include <worldpos_vertex>
      vRingSurface = (modelMatrix * vec4(transformed, 1.0)).xyz;`
    );
    shader.fragmentShader = `
      uniform sampler2D uRingMap;
      uniform vec3 uSunPosition, uPlanetPosition, uRingNormal;
      uniform float uPlanetRadius, uInnerRadius, uOuterRadius;
      varying vec3 vRingSurface;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 ray = normalize(uSunPosition - uPlanetPosition);
      vec3 origin = (vRingSurface - uPlanetPosition) / uPlanetRadius;
      float incidence = dot(ray, uRingNormal);
      float tRing = -dot(origin, uRingNormal) * sign(incidence) / max(0.0001, abs(incidence));
      float uRing = (length(origin + tRing * ray) - uInnerRadius) / (uOuterRadius - uInnerRadius);
      float ringOpacity = texture2D(uRingMap, vec2(uRing, 0.5)).a;
      if (tRing > 0.0 && uRing > 0.0 && uRing < 1.0) {
        float transmission = pow(max(0.001, 1.0 - ringOpacity), 1.0 / max(0.26, abs(incidence)));
        outgoingLight *= mix(0.23, 1.0, transmission);
      }
      #include <opaque_fragment>
    `);
  };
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
      uOrbitPhase: { value: 0 },
      uRingNormal: { value: new THREE.Vector3(0, 1, 0) },
      uPolarRatio: { value: 1 },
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

      uniform float uOrbitPhase;
      ${ringOcclusion}
      varying float vSparkle;
      varying float vShadow;

      void main() {
        float ang = aAngle + uOrbitPhase / pow(max(1.0, aRadius), 1.5);
        vec3 localPos = vec3(cos(ang) * aRadius, aHeight, sin(ang) * aRadius);

        vec4 worldPos = modelMatrix * vec4(localPos, 1.0);
        vec4 mvPosition = viewMatrix * worldPos;

        // Analytic planet shadow test on every sparkling ring ice particle
        vec3 toSun = normalize(uSunPosition - uPlanetPosition);
        vShadow = 0.055 + 0.945 * ringLight(worldPos.xyz, toSun);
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
        float flutter = sin(life * 8.0 - uTime * 2.4 + aSeed * 19.0) * 0.016 * uLength * life;

        vec3 pos = fwd * dist + (right * aOffset.x + up * aOffset.y) * coneR + right * flutter;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (0.65 + 0.65 * life) * (11.0 / max(7.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 0.9, 3.8);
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
        float alt = 1.0 + arc * uMaxAlt * mix(0.42, 1.0, aSpeed / 1.4);
        vec3 pos = normalize(aOrigin + aTangent * (life * uMaxAlt * 1.5)) * alt;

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
        float fade = smoothstep(0.0, 0.03, vLife) * (1.0 - smoothstep(0.25, 0.94, vLife));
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
 * Height field for an illustrative softened potential. Horizontal distances
 * follow the selected projection. Planet masses are compressed independently
 * of the N-body solver to resolve small wells against the Sun.
 */
export const MAX_GRAVITY_SOURCES = 24;

export function createGravityWellMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSourcesPos: { value: Array.from({ length: MAX_GRAVITY_SOURCES }, () => new THREE.Vector3()) },
      uSourcesWeight: { value: new Array<number>(MAX_GRAVITY_SOURCES).fill(0) },
      uSourceCount: { value: 0 },
      uMaxRadius: { value: 170 },
      uSoftening: { value: 3.4 },
      uProbeRadius: { value: -1 },
      uDepth: { value: 31 },
      uStretch: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    vertexShader: /* glsl */ `
      uniform vec3 uSourcesPos[${MAX_GRAVITY_SOURCES}];
      uniform float uSourcesWeight[${MAX_GRAVITY_SOURCES}];
      uniform int uSourceCount;
      uniform float uMaxRadius;
      uniform float uSoftening;
      uniform float uDepth;
      uniform float uStretch;
      varying vec3 vWorld;
      varying vec4 vGrid;

      void main() {
        float r = uMaxRadius * pow(uv.x, 1.9);
        float theta = uv.y * 6.28318530718;
        vec3 center = uSourcesPos[0];
        vec2 coord = center.xz + r * vec2(cos(theta), sin(theta));
        float solar = uDepth * uSoftening * inversesqrt(r * r + uSoftening * uSoftening);
        float local = 0.0;
        for (int i = 1; i < ${MAX_GRAVITY_SOURCES}; i++) {
          if (i >= uSourceCount) break;
          vec2 d = coord - uSourcesPos[i].xz;
          float mass = uSourcesWeight[i];
          float soft = 1.28 + mass * 0.21;
          local += mass * soft * inversesqrt(dot(d, d) + soft * soft);
        }
        float depth = solar + local;
        vWorld = vec3(coord.x, center.y - 2.15 - depth * uStretch, coord.y);
        vGrid = vec4(r, uv.y, depth, local);
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uMaxRadius;
      uniform float uProbeRadius;
      varying vec3 vWorld;
      varying vec4 vGrid;

      float thread(float value, float width) {
        float dx = max(fwidth(value), 0.00001);
        float distance = abs(fract(value + 0.5) - 0.5) / dx;
        return (1.0 - smoothstep(0.0, width, distance)) * (1.0 - smoothstep(0.20, 0.54, dx));
      }

      void main() {
        float r = vGrid.x;
        float depth = vGrid.z;
        float edge = 1.0 - smoothstep(0.39, 1.0, r / uMaxRadius);
        float throat = smoothstep(4.0, 21.0, depth);
        float rim = smoothstep(1.4, 4.3, vGrid.w);
        float rings = thread(log(1.0 + 0.087 * r) * 8.0, 1.1);
        float spokes = thread(vGrid.y * 36.0, 1.05) * smoothstep(0.6, 6.0, r);
        float contours = thread(depth * 0.55, 1.24);
        float contourFade = smoothstep(0.012, 0.075, fwidth(depth));
        float net = max(rings * 0.85, spokes * 0.64) * (1.0 - 0.62 * throat);
        float equipotential = contours * contourFade;

        vec3 normal = cross(dFdx(vWorld), dFdy(vWorld));
        normal *= inversesqrt(max(1.e-16, dot(normal, normal)));
        float grazing = 1.0 - clamp(abs(dot(normal, normalize(cameraPosition - vWorld))), 0.0, 1.0);
        vec3 nearLine = mix(vec3(0.11, 0.59, 0.95), vec3(1.0, 0.37, 0.072), smoothstep(11.0, 26.0, depth));
        vec3 tint = mix(vec3(0.092, 0.22, 0.42), nearLine, max(throat, rim * 0.8));
        float glow = (0.016 + 0.10 * throat + 0.044 * rim) * (0.46 + grazing * grazing);
        float stroke = net * 0.21 + equipotential * (0.13 + throat * 0.34 + rim * 0.14);
        float alpha = edge * (0.075 + 0.26 * throat + glow + stroke);
        vec3 light = tint * (glow + stroke) + vec3(0.002, 0.004, 0.014);
        if (uProbeRadius > 0.0) {
          float separation = abs(r - uProbeRadius) / max(0.0001, fwidth(r));
          float trace = 1.0 - smoothstep(0.18, 1.5, separation);
          trace += 0.14 * (1.0 - smoothstep(0.0, 5.8, separation));
          light += vec3(0.16, 0.96, 1.32) * trace;
          alpha = max(alpha, trace * edge);
        }
        gl_FragColor = vec4(light * edge / max(alpha, 0.0001), clamp(alpha, 0.0, 0.91));
      }
    `,
  });
}

/**
 * Real ESA Hipparcos Starfield Shader (Vmag <= 6, J2000 ICRS -> Ecliptic -> Scene axes).
 * Placed on a camera-locked celestial sphere (infinite distance, rotation-only response).
 * Smaller Vmag produces brighter/larger points; B-V color index drives blackbody color.
 */
export function createStarfieldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uViewportHeight: { value: window.innerHeight || 900 },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      attribute float aSpike;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uViewportHeight;

      varying vec3 vColor;
      varying float vTwinkle;
      varying float vSpike;

      void main() {
        vColor = aColor;
        // Subtle atmospheric-free scintillation only on bright stars
        vTwinkle = 0.94 + 0.06 * sin(uTime * 1.15 + aPhase);
        vSpike = aSpike;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        // Perspective-invariant angular point size on infinite sky sphere
        float hScale = clamp(uViewportHeight / 900.0, 0.75, 1.5);
        gl_PointSize = clamp(aSize * uPixelRatio * hScale, 1.25, 22.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vSpike;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 10.5);
        float halo = exp(-d * d * 2.8) * 0.28;

        // Subtle 4-point diffraction glint strictly on brightest hero stars (Vmag < 1.2)
        float sx = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 3.6);
        float sy = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 3.6);
        float spikes = (sx + sy) * 0.48 * vSpike;

        float intensity = (core + halo + spikes) * vTwinkle;
        gl_FragColor = vec4(vColor * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Real-Orientation NASA SVS 4851 Deep Star Maps Milky Way Backdrop Shader.
 * Samples equirectangular celestial texture in exact ICRS/J2000 equatorial coordinates:
 * - Scene (X, Y, Z) -> J2000 Ecliptic (X, -Z, Y) -> J2000 Equatorial (obliquity 23.4392911 deg)
 * - NASA SVS 4851 convention: image center u=0.5 is RA 0h, RA increases to the LEFT
 * - Controlled exposure & contrast so planet limbs, orbits, and labels remain crisp against Sagittarius.
 */
export function createMilkyWayMaterial(milkyMap?: THREE.Texture): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMilkyMap: { value: milkyMap ?? null },
      uHasMap: { value: milkyMap ? 1.0 : 0.0 },
      uExposure: { value: 0.62 },
      uContrast: { value: 1.14 },
    },
    side: THREE.BackSide,
    depthTest: false,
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
      uniform sampler2D uMilkyMap;
      uniform float uHasMap;
      uniform float uExposure;
      uniform float uContrast;
      varying vec3 vDir;

      void main() {
        vec3 bg = vec3(0.0022, 0.0035, 0.010);
        if (uHasMap < 0.5) {
          gl_FragColor = vec4(bg, 1.0);
          return;
        }

        vec3 d = normalize(vDir);
        // Scene (X, Y, Z) -> J2000 Ecliptic (xEcl, yEcl, zEcl) = (X, -Z, Y)
        vec3 ecl = vec3(d.x, -d.z, d.y);

        // J2000 Ecliptic -> ICRS/J2000 Equatorial (obliquity 23.4392911 deg)
        const float COS_EPS = 0.917482062;
        const float SIN_EPS = 0.397777156;
        vec3 eq = vec3(
          ecl.x,
          ecl.y * COS_EPS - ecl.z * SIN_EPS,
          ecl.y * SIN_EPS + ecl.z * COS_EPS
        );

        // NASA SVS 4851 celestial equirectangular convention: center u=0.5 is RA 0h, RA increases left
        float ra = atan(eq.y, eq.x);
        float dec = asin(clamp(eq.z, -1.0, 1.0));
        float u = fract(0.5 - ra / 6.28318530718);
        float v = clamp(0.5 + dec / 3.14159265359, 0.0005, 0.9995);

        vec3 texCol = texture2D(uMilkyMap, vec2(u, v)).rgb;
        // Restrained exposure & gentle contrast curve keeps Sagittarius galactic core legible behind planets/labels
        vec3 graded = pow(max(texCol, vec3(0.0)), vec3(uContrast)) * uExposure;
        // Preserve the survey structure. Separate cold dust and warm core light.
        float luma = dot(graded, vec3(0.28, 0.60, 0.12));
        float dust = smoothstep(0.0007, 0.055, luma);
        vec3 cold = vec3(0.39, 0.68, 1.31);
        vec3 warm = vec3(1.32, 0.86, 0.61);
        vec3 haze = mix(cold, vec3(0.81, 0.57, 1.18), smoothstep(-0.5, 0.3, d.x));
        vec3 col = bg + graded * mix(haze, warm, smoothstep(0.043, 0.41, luma));
        col += haze * dust * 0.007;
        gl_FragColor = vec4(col, 1.0);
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
        float radialDisk = (1.0 - smoothstep(0.14, 1.0, r)) * smoothstep(0.03, 0.22, r);
        float arms = (armWave + secondaryArm) * radialDisk * (0.42 + 0.78 * n1);

        // Dark dust lane carving the trailing inner edge of spiral arms (or equatorial belt for edge-on)
        float dust = pow(max(0.0, 0.5 + 0.5 * cos(spiralPhase - 0.55)), 3.2) * radialDisk * smoothstep(0.35, 0.75, n1);
        float eqDustY = p.y * 16.0;
        float eqDust = uEdgeOnDust * exp(-eqDustY * eqDustY) * (1.0 - smoothstep(0.15, 0.95, abs(p.x))) * 0.78;

        // Faint rose H-II star-forming knots sparkling along outer spiral ridges
        float knots = smoothstep(0.68, 0.92, n2) * armWave * radialDisk * 0.55;

        vec3 col = uCoreColor * bulge + uArmColor * arms * 0.95 + uKnotColor * knots;
        col *= (1.0 - dust * 0.45) * (1.0 - eqDust);

        float edgeFade = 1.0 - smoothstep(0.45, 1.0, r);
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
        float prDist = (r - rShadow * 1.09) / 0.018;
        float photonRing = exp(-prDist * prDist);

        // 3. Gravitationally Lensed Upper & Lower Halo Arcs (warped far side of the accretion disk!)
        float lbDist = (r - rShadow * 1.32) / 0.095;
        float lensedBand = exp(-lbDist * lbDist) * smoothstep(0.05, 0.42, abs(p.y) / max(r, 0.001));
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
        float jetX = p.x / jetWidth;
        float jetCore = exp(-jetX * jetX) * smoothstep(rShadow * 0.95, rShadow * 1.6, abs(p.y)) * exp(-abs(p.y) * 2.6);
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
        float edgeFade = 1.0 - smoothstep(0.72, 1.0, r);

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

        float mask = 1.0 - smoothstep(0.18, 1.0, r);
        float density = smoothstep(-0.12, 0.58, cloud) * mask * (0.65 + 0.35 * detail);

        vec3 col = mix(uColorA, uColorB, smoothstep(-0.2, 0.5, warp + detail * 0.35));
        float alpha = density * uOpacity;
        if (alpha < 0.003) discard;

        gl_FragColor = vec4(col * alpha * 1.25, alpha);
      }
    `,
  });
}
