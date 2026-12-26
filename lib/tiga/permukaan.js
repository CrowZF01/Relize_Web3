// Permukaan bumi: siang, malam dengan lampu kota, awan, laut, dan udara tipis di tepinya.
import * as THREE from 'three';
import { R } from './dasar';

const { lerp } = THREE.MathUtils;

// Butiran halus yang bisa disambung ke segala arah. Dihitung sekali, lalu dipakai sebagai tekstur.
export function buatButir() {
  const n = 256;
  const nilai = new Float32Array(n * n);
  let kuat = 1;
  for (const kisi of [8, 16, 32, 64, 128]) {
    const a = Float32Array.from({ length: kisi * kisi }, Math.random);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const [u, v] = [(x / n) * kisi, (y / n) * kisi];
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const h = (t) => t * t * (3 - 2 * t);
        const [f, g] = [h(u - i), h(v - j)];
        const di = (p, q) => a[(q % kisi) * kisi + (p % kisi)];
        nilai[y * n + x] += kuat * lerp(lerp(di(i, j), di(i + 1, j), f), lerp(di(i, j + 1), di(i + 1, j + 1), f), g);
      }
    }
    kuat *= 0.62;
  }
  const [lo, hi] = nilai.reduce(([l, t], v) => [Math.min(l, v), Math.max(t, v)], [9, -9]);
  const t = new THREE.DataTexture(Uint8Array.from(nilai, (v) => ((v - lo) / (hi - lo)) * 255), n, n, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// Relief, daratan, dan lampu kota digabung sekali di awal menjadi satu tekstur.
// Tiap titik bumi jadi cukup membaca satu gambar, bukan empat.
export function gabungPeta(renderer, relief, malam) {
  const { width, height } = malam.image;
  const paket = new THREE.WebGLRenderTarget(width, height, {
    depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, anisotropy: 4,
  });
  const juru = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { relief: { value: relief }, malam: { value: malam } },
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D relief; uniform sampler2D malam; varying vec2 v;
      void main() {
        vec4 h = texture2D(relief, v);
        float x = texture2D(relief, v + vec2(0.0006, 0.0)).r - h.r, y = texture2D(relief, v + vec2(0.0, 0.0012)).r - h.r;
        gl_FragColor = vec4(x * 6.0 + 0.5, y * 6.0 + 0.5, h.g, texture2D(malam, v).r);
      }`,
  }));
  juru.frustumCulled = false;
  renderer.setRenderTarget(paket);
  renderer.render(new THREE.Scene().add(juru), new THREE.Camera());
  renderer.setRenderTarget(null);
  juru.geometry.dispose();
  juru.material.dispose();
  relief.dispose();
  return paket;
}

export const BUMI_V = `
  varying vec3 vN; varying vec3 vP; varying vec2 vU;
  void main() { vN = normal; vU = uv; vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
export const BUMI_F = `
  uniform sampler2D siang; uniform sampler2D paket; uniform sampler2D awan; uniform sampler2D butiran;
  uniform vec3 surya; uniform float geser; uniform float rinci; uniform float redup; uniform vec4 pantul; uniform float jadi; uniform vec3 atas;
  varying vec3 vN; varying vec3 vP; varying vec2 vU;
  void main() {
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
    vec3 E = normalize(cross(vec3(0.0, 1.0, 0.0), N)), T = cross(N, E);
    vec4 h = texture2D(paket, vU);                 // lereng x, lereng y, daratan, lampu kota
    float darat = smoothstep(0.25, 0.6, h.b);
    vec2 lereng = (h.rg - 0.5) / 6.0;
    vec3 B = normalize(N - (E * lereng.x + T * lereng.y) * 5.0 * darat);
    float s = dot(N, surya), sb = dot(B, surya);
    float batas = jadi < 1.0 ? jadi * 1.45 - 0.12 - (dot(N, atas) * 0.5 + 0.5 + (texture2D(butiran, vU * vec2(3.0, 2.0)).r - 0.5) * 0.30 + (texture2D(butiran, vU * vec2(31.0, 17.0)).r - 0.5) * 0.12) : 1.0;
    if (batas < 0.0) discard;

    // Foto satelitnya 4096 piksel. Butiran halus ini menjaga ketajamannya saat kamera dekat, dan dilewati saat jauh.
    float butir = 0.5, serat = 0.5;
    if (rinci > 0.0) {
      butir = texture2D(butiran, vU * vec2(44.0, 22.0)).r * 0.6 + texture2D(butiran, vU * vec2(118.0, 59.0) + 0.3).r * 0.4;
      serat = texture2D(butiran, vU * vec2(26.0, 19.0) + 0.7).r * 0.6 + texture2D(butiran, vU * vec2(70.0, 47.0)).r * 0.4;
      butir = mix(0.5, butir, rinci); serat = mix(0.5, serat, rinci);
    }
    vec3 c = texture2D(siang, vU).rgb;
    c *= mix(1.0, 0.55 + butir * 0.9, darat);
    c = mix(c * vec3(0.62, 0.86, 1.18), c * 1.12, darat);

    vec2 uA = vU + vec2(geser, 0.0);
    float a = texture2D(awan, uA).r;
    a = smoothstep(0.10, 0.92, a + (serat - 0.5) * 0.6 * rinci * smoothstep(0.02, 0.4, a));
    float bayang = smoothstep(0.15, 0.95, texture2D(awan, uA + vec2(dot(surya, E), dot(surya, T) * 2.0) * 0.0016).r);

    float terang = smoothstep(-0.10, 0.24, s);
    vec3 senja = mix(vec3(1.0, 0.42, 0.18), vec3(1.0, 0.97, 0.92), smoothstep(0.02, 0.42, s));
    vec3 o = c * senja * max(sb, 0.0) * terang * 2.5 * (1.0 - 0.6 * bayang * (1.0 - a));
    vec3 H = normalize(surya + V);
    float kilau = max(dot(N, H), 0.0);
    o += senja * (pow(kilau, 160.0) * 0.32 + pow(kilau, 20.0) * 0.025) * vec3(0.75, 0.88, 1.0) * (1.0 - darat) * terang * (1.0 - a);

    // Lampu kota di sisi malam
    float L = h.a;
    float gelap = 1.0 - smoothstep(-0.16, 0.10, s);
    vec3 kota = mix(vec3(1.0, 0.52, 0.18), vec3(1.0, 0.86, 0.62), L) * (pow(L, 1.35) * 2.9 + L * 0.18);
    o += kota * (0.45 + butir * 1.1) * gelap * (1.0 - 0.75 * a);
    o += c * vec3(0.030, 0.055, 0.115) * gelap + vec3(0.0012, 0.003, 0.0085) * gelap;

    vec3 cA = senja * (max(s, 0.0) * 1.35 + 0.02) * terang * (0.82 + serat * 0.3) + vec3(0.012, 0.020, 0.042) * gelap;
    o = mix(o, cA, a * 0.93);

    // Cahaya tangan menerangi sisi bawah bumi
    float p = pow(max(dot(N, pantul.xyz), 0.0), 2.2) * pantul.w;
    o += (c * 2.4 + vec3(0.03, 0.05, 0.10) + a * 0.55) * vec3(0.80, 0.90, 1.0) * p;

    // Udara tipis di tepi bumi
    float hadap = max(dot(N, V), 0.0), tepi = 1.0 - hadap;
    float u = smoothstep(-0.30, 0.45, s);
    o = mix(o, vec3(0.10, 0.34, 0.92) * (0.25 + u), pow(tepi, 2.6) * 0.75 * u);
    o += mix(vec3(1.0, 0.45, 0.2), vec3(0.35, 0.65, 1.0), smoothstep(-0.1, 0.35, s)) * pow(tepi, 7.0) * u * 1.3;
    // Tepinya menyambung ke cahaya udara, jadi tidak bergerigi
    float uT = smoothstep(-0.42, 0.55, s);
    o = mix(mix(vec3(1.0, 0.40, 0.16), vec3(0.55, 0.80, 1.0), smoothstep(-0.18, 0.22, s)) * uT * 1.1, o, smoothstep(0.0, 0.10, hadap));
    o *= redup;
    o = (o * (2.51 * o + 0.03)) / (o * (2.43 * o + 0.59) + 0.14);
    gl_FragColor = vec4(o, 1.0);
    o += vec3(0.55, 0.80, 1.0) * (smoothstep(0.05, 0.0, batas) * 1.1 + smoothstep(0.26, 0.0, batas) * 0.3);
    gl_FragColor.rgb = o;
    #include <colorspace_fragment>
  }`;

// Cahaya atmosfer dihitung dari jarak garis pandang ke tepi bumi, jadi selalu tipis dan tajam
export const UDARA_F = `
  uniform vec3 surya; uniform float redup; varying vec3 vP;
  void main() {
    vec3 D = normalize(vP - cameraPosition);
    vec3 dekat = cameraPosition - D * dot(cameraPosition, D);
    float d = length(dekat), t = max(d - ${R.toFixed(1)}, 0.0);
    float s = dot(dekat / d, surya);
    float u = smoothstep(-0.42, 0.55, s);
    vec3 biru = mix(vec3(0.12, 0.36, 1.0), vec3(0.55, 0.80, 1.0), exp(-t * 26.0));
    vec3 w = mix(vec3(1.0, 0.40, 0.16), biru, smoothstep(-0.18, 0.22, s));
    float k = exp(-t * 17.0) * 1.05 + exp(-t * 4.6) * 0.30;
    gl_FragColor = vec4(w, 1.0) * k * u * redup;
  }`;

export function buatBintang(rapat) {
  const n = 1900;
  const titik = new Float32Array(n * 3);
  const benih = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const y = Math.random() * 2 - 1;
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    titik.set([Math.cos(a) * r * 120, y * 120, Math.sin(a) * r * 120], i * 3);
    benih[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(titik, 3));
  g.setAttribute('benih', new THREE.BufferAttribute(benih, 1));
  // Beberapa bintang paling terang berwarna dan berkilau dengan empat sinar
  const bintang = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { waktu: { value: 0 }, rapat },
    vertexShader: `attribute float benih; uniform float waktu; uniform float rapat; varying float k; varying float kilau; varying vec3 w;
      void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); float b = pow(benih, 9.0); kilau = step(0.984, benih);
        float acak = fract(benih * 971.0); w = acak < 0.6 ? vec3(0.88, 0.93, 1.0) : acak < 0.8 ? vec3(1.0, 0.84, 0.68) : vec3(0.70, 0.78, 1.0);
        gl_PointSize = mix(1.1 + b * 2.2, 15.0 + acak * 15.0, kilau) * rapat;
        k = (0.26 + b * 0.75) * (0.75 + 0.25 * sin(waktu * (0.6 + acak * 1.4) + benih * 500.0)); }`,
    fragmentShader: `varying float k; varying float kilau; varying vec3 w;
      void main() {
        vec2 p = gl_PointCoord - 0.5; float r = length(p), titik = smoothstep(0.5, 0.15, r);
        vec2 q = abs(p) * 2.0;
        float sinar = exp(-r * r * 260.0) + exp(-r * r * 30.0) * 0.16 + (exp(-q.y * 34.0) * pow(max(0.0, 1.0 - q.x), 3.0) + exp(-q.x * 34.0) * pow(max(0.0, 1.0 - q.y), 3.0)) * 0.55;
        gl_FragColor = vec4(w, min(1.0, mix(titik, sinar * smoothstep(0.5, 0.4, r), kilau)) * k);
      }`,
  }));
  bintang.renderOrder = -15;      // di belakang planet
  return bintang;
}
