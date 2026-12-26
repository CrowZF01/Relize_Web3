import * as THREE from 'three';
import { CAHAYA, R } from './dasar';

export const LAMA_PEMBUKA = 5.1;      // detik

// Titik-titik cahaya untuk adegan pembuka. Dibuang setelah selesai.
export function buatPembuka({ posisi, sisi }, siang, malam, hp, rapat, atas) {
  const kanan = new THREE.Vector3(1, 0, 0);
  const u = { waktu: { value: 0 }, kumpul: { value: 0 }, naik: { value: 0 }, pudar: { value: 1 }, pudarBumi: { value: 1 }, rapat, atas: { value: atas }, kanan: { value: kanan } };
  const bulat = 'varying vec3 w; varying float k; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(w, 1.0) * smoothstep(0.5, 0.05, r) * k; }';
  const bahan = (vertexShader) => new THREE.ShaderMaterial({ ...CAHAYA, uniforms: u, vertexShader, fragmentShader: bulat });
  const acakan = (n, m) => new THREE.BufferAttribute(Float32Array.from({ length: n * m }, Math.random), m);

  // Tangan: titik disebar merata di permukaannya
  const banyak = hp ? 5000 : 11000;
  const luas = new Float32Array(sisi.length / 3);
  const V = [0, 1, 2].map(() => new THREE.Vector3());
  let jumlah = 0;
  for (let i = 0; i < luas.length; i++) {
    V.forEach((v, n) => v.fromArray(posisi, sisi[i * 3 + n] * 3));
    const y = V[0].y;
    if (y > -5) jumlah += V[1].sub(V[0]).cross(V[2].sub(V[0])).length();
    luas[i] = jumlah;
  }
  const P = new Float32Array(banyak * 3);
  for (let n = 0, i = 0; n < banyak; n++) {
    const target = ((n + Math.random()) / banyak) * jumlah;
    while (luas[i] < target && i < luas.length - 1) i++;
    let [s, t] = [Math.random(), Math.random()];
    if (s + t > 1) { s = 1 - s; t = 1 - t; }
    for (let q = 0; q < 3; q++) P[n * 3 + q] = posisi[sisi[i * 3] * 3 + q] * (1 - s - t) + posisi[sisi[i * 3 + 1] * 3 + q] * s + posisi[sisi[i * 3 + 2] * 3 + q] * t;
  }
  const g1 = new THREE.BufferGeometry();
  g1.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g1.setAttribute('benih', acakan(banyak, 4));
  const m1 = bahan(`
    attribute vec4 benih; uniform float kumpul; uniform float waktu; uniform float pudar; uniform float rapat; uniform vec3 atas; uniform vec3 kanan; varying vec3 w; varying float k;
    void main() {
      float g = clamp((kumpul - 0.12 - benih.x * 0.40) / 0.48, 0.0, 1.0); g = g * g * g * (g * (g * 6.0 - 15.0) + 10.0);
      vec4 akhir = modelMatrix * vec4(position, 1.0);
      float cermin = step((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).x * kanan.x + (modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).y * kanan.y + (modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).z * kanan.z, 0.0);
      // Galaksi berlengan dua: tiap tangan berasal dari satu lengannya
      float inti = step(0.80, benih.y), j = mix(2.0 + pow(benih.z, 0.75) * 21.0, pow(benih.z, 0.8) * 4.6, inti);
      float lebar = (benih.w - 0.5) * mix(1.5, 6.28, inti) * (1.25 - 0.5 * benih.z);
      float a = cermin * 3.1416 + lebar + j * 0.21 - waktu * (0.55 + 2.2 / (2.0 + j)) - kumpul * kumpul * 2.4;
      j *= 1.0 - 0.45 * smoothstep(0.1, 1.0, kumpul);
      vec3 depan = cross(kanan, atas);
      vec3 awal = kanan * cos(a) * j + (atas * 0.44 + depan * 0.86) * sin(a) * j + atas * ((fract(benih.x * 7.0) - 0.5) * (0.5 + 2.4 * exp(-j * 0.35) * min(j * 0.6, 1.0)) - 0.6);
      vec3 p = mix(awal, akhir.xyz, g);
      p += normalize(cross(akhir.xyz - awal, depan) + 0.001) * sin(g * 3.1416) * (1.0 + benih.z * 2.6);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      gl_PointSize = (1.5 + pow(benih.z, 9.0) * 3.6 + inti * 0.4) * rapat;
      vec3 galaksi = mix(mix(vec3(0.42, 0.62, 1.0), vec3(0.72, 0.52, 1.0), smoothstep(8.0, 20.0, j) * benih.x), vec3(1.0, 0.86, 0.62), exp(-j * 0.24));
      w = mix(galaksi, vec3(0.94, 0.97, 1.0), g);
      k = pudar * smoothstep(0.0, 0.55, waktu - benih.x * 0.3) * mix(0.95, 1.7, g) * (0.75 + 0.25 * sin(waktu * 6.0 + benih.z * 50.0));
    }`);

  // Bumi: titik berwarna dari foto satelitnya, naik berpusar dari telapak
  const c = document.createElement('canvas');
  [c.width, c.height] = [512, 256];
  const x = c.getContext('2d', { willReadFrequently: true });
  const baca = (gambar) => { x.drawImage(gambar, 0, 0, 512, 256); return x.getImageData(0, 0, 512, 256).data; };
  const D = baca(siang);
  const L = baca(malam);
  const n2 = hp ? 9000 : 22000;
  const P2 = new Float32Array(n2 * 3);
  const W2 = new Float32Array(n2 * 3);
  for (let i = 0; i < n2; i++) {
    const y = 1 - (2 * (i + 0.5)) / n2;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.399963;
    const [px, pz] = [Math.cos(a) * r, Math.sin(a) * r];
    P2.set([px * R, y * R, pz * R], i * 3);
    const o = (Math.min(255, Math.floor((0.5 - Math.asin(y) / Math.PI) * 256)) * 512 + Math.floor(((Math.atan2(-pz, px) / (Math.PI * 2) + 0.5) % 1) * 512)) * 4;
    const darat = D[o] > D[o + 2] * 0.82 ? 1 : 0;
    const kota = L[o] / 255;
    W2.set(darat ? [0.55 + kota, 0.62 + kota * 0.4, 0.45] : [0.08, 0.24, 0.62], i * 3);
  }
  const g2 = new THREE.BufferGeometry();
  g2.setAttribute('position', new THREE.BufferAttribute(P2, 3));
  g2.setAttribute('warna', new THREE.BufferAttribute(W2, 3));
  g2.setAttribute('benih', acakan(n2, 4));
  const m2 = bahan(`
    attribute vec4 benih; attribute vec3 warna; uniform float naik; uniform float waktu; uniform float pudarBumi; uniform float rapat; uniform vec3 atas; uniform vec3 kanan; varying vec3 w; varying float k;
    vec3 putar(vec3 p, vec3 s, float a) { return p * cos(a) + cross(s, p) * sin(a) + s * dot(s, p) * (1.0 - cos(a)); }
    void main() {
      float tinggi = dot(position, atas) / ${(R * 2).toFixed(1)} + 0.5;             // bagian bawah terbentuk lebih dulu
      float t0 = tinggi * 0.26 + benih.x * 0.32;
      float g = clamp((naik - t0) / 0.40, 0.0, 1.0), h = g * g * (3.0 - 2.0 * g), lepas = 1.0 - h;
      vec3 depan = cross(kanan, atas);
      float a = benih.y * 6.2832;
      vec3 awal = atas * (-8.6 + benih.z * 1.5) + (kanan * cos(a) * 5.2 + depan * sin(a) * 1.6) * sqrt(benih.w);
      vec3 p = mix(awal, position * (1.004 + 0.012 * benih.z), h);
      p = putar(p, atas, -lepas * 5.0 * smoothstep(0.0, 0.12, g));
      p += normalize(p - atas * dot(p, atas) + 0.001) * sin(g * 3.1416) * (1.2 + benih.z * 2.2);
      vec4 d = viewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * d;
      gl_PointSize = (1.4 + pow(benih.w, 6.0) * 3.2 + sin(g * 3.1416) * 1.1) * rapat;
      w = mix(vec3(0.90, 0.95, 1.0), warna * 1.25, smoothstep(0.55, 1.0, g));
      float hadap = dot(normalize(position), normalize(cameraPosition - position));
      k = smoothstep(0.0, 0.06, g) * pudarBumi * (0.45 + 0.55 * benih.z) * mix(1.0, smoothstep(-0.1, 0.25, hadap), h);
    }`);

  // Gelombang cahaya saat bumi selesai
  const gelombang = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({
    ...CAHAYA, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; varying vec2 v;
      void main() {
        float r = length(v), j = 5.0 + (1.0 - pow(1.0 - t, 3.0)) * 22.0, l = 0.12 + t * 1.3;
        float a = exp(-pow((r - j) / l, 2.0)), b = exp(-pow((r - j * 0.86) / (l * 0.5), 2.0)) * 0.35;
        float ekor = smoothstep(j - 7.0 * t - 0.4, j, r) * step(r, j) * 0.10;
        gl_FragColor = vec4(mix(vec3(0.45, 0.70, 1.0), vec3(1.0, 0.84, 0.55), smoothstep(-6.0, 9.0, v.x)), 1.0) * (a + b + ekor) * pow(1.0 - t, 1.6) * 0.75;
      }`,
  }));
  gelombang.visible = false;
  gelombang.renderOrder = -1;

  const titik = (g, m) => { const o = new THREE.Points(g, m); o.frustumCulled = false; o.layers.enable(1); o.renderOrder = 6; return o; };
  const tangan = [1, -1].map((c2) => { const o = titik(g1, m1); o.scale.x = c2; return o; });
  const bumi = titik(g2, m2);
  return {
    u, tangan, bumi, gelombang, kanan,
    buang() {
      [...tangan, bumi, gelombang].forEach((o) => o.removeFromParent());
      [g1, g2, gelombang.geometry, m1, m2, gelombang.material].forEach((o) => o.dispose());
    },
  };
}
