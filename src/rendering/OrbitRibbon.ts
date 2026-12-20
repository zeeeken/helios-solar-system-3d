import * as THREE from 'three';

/** A thin, analytically filtered strip. Width is in CSS pixels even in HDR targets without MSAA. */
export class OrbitRibbon extends THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  constructor(color: string, moon: boolean, comet: boolean) {
    super(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      uniforms: {
        uViewport: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uTint: { value: new THREE.Color(color).lerp(new THREE.Color(0x9fb7dc), comet ? 0.2 : 0.46) },
        uOpacity: { value: 0.16 },
        uWidth: { value: moon ? 1.1 : 1.56 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aTangent;
        attribute float aEdge;
        uniform vec2 uViewport;
        uniform float uWidth;
        varying float vEdge;
        varying float vDepth;
        void main() {
          vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec4 d = projectionMatrix * modelViewMatrix * vec4(aTangent, 0.0);
          vec2 tangent = (d.xy * clip.w - clip.xy * d.w) * uViewport;
          vec2 n = vec2(-tangent.y, tangent.x) * inversesqrt(max(dot(tangent, tangent), 1.e-12));
          clip.xy += n * (aEdge * uWidth * 2.0 / uViewport) * clip.w;
          vEdge = aEdge;
          vDepth = clip.w;
          gl_Position = clip;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vEdge;
        varying float vDepth;
        uniform vec3 uTint;
        uniform float uOpacity;
        void main() {
          float d = abs(vEdge);
          float profile = exp(-d * d * 8.5) * (1.0 - smoothstep(0.8, 1.0, d));
          float fade = mix(1.08, 0.52, smoothstep(65.0, 210.0, vDepth));
          gl_FragColor = vec4(uTint, profile * fade * uOpacity);
        }
      `,
    }));
    this.frustumCulled = false;
  }

  public setPoints(points: THREE.Vector3[]): void {
    const count = points.length - 1; // The sampled orbit duplicates its first point at the end.
    const positions: number[] = [], tangents: number[] = [], edges: number[] = [], indices: number[] = [];
    const tangent = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % count;
      const p = points[i];
      tangent.subVectors(points[next], points[(i + count - 1) % count]).normalize();
      for (const sign of [-1, 1]) {
        positions.push(p.x, p.y, p.z);
        tangents.push(tangent.x, tangent.y, tangent.z);
        edges.push(sign);
      }
      const a = 2 * i, b = 2 * next;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
    this.geometry.dispose();
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    this.geometry.setAttribute('aTangent', new THREE.Float32BufferAttribute(tangents, 3));
    this.geometry.setAttribute('aEdge', new THREE.Float32BufferAttribute(edges, 1));
    this.geometry.setIndex(indices);
  }
}
