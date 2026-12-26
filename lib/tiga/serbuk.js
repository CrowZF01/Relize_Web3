import * as THREE from 'three';
import { CAHAYA } from './dasar';

// Foto yang tersusun dari ribuan titik. Letaknya dihitung dalam piksel layar, warnanya dari foto aslinya.
export function buatSerbuk(hp, rapat) {
  const [kolom, baris] = hp ? [66, 44] : [108, 72];
  const n = kolom * baris;
  const petak = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) petak.set([((i % kolom) + 0.5) / kolom, (Math.floor(i / kolom) + 0.5) / baris, 0], i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(petak, 3));
  g.setAttribute('benih', new THREE.BufferAttribute(Float32Array.from({ length: n * 4 }, Math.random), 4));
  const v2 = () => ({ value: new THREE.Vector2() });
  const u = {
    lama: { value: null }, baru: { value: null }, rasioLama: { value: 1.5 }, rasioBaru: { value: 1.5 }, susun: { value: 0 }, campur: { value: 1 }, sumber: { value: 1 }, pudar: { value: 1 }, waktu: { value: 0 },
    pusat: v2(), asal: v2(), ukuran: v2(), layar: { value: new THREE.Vector2(1, 1) }, angin: { value: new THREE.Vector2(1, 0) }, warna: { value: new THREE.Color() }, rapat, kolom: { value: kolom },
  };
  const vertexShader = `
    attribute vec4 benih; uniform sampler2D lama; uniform sampler2D baru; uniform float rasioLama; uniform float rasioBaru;
    uniform float susun; uniform float sumber; uniform float waktu; uniform vec2 pusat; uniform vec2 asal; uniform vec2 ukuran; uniform vec2 layar; uniform vec2 angin; uniform vec3 warna; uniform float rapat; uniform float kolom;
    varying vec3 w; varying float utuh;
    vec2 penuh(vec2 p, float rasio) { vec2 k = rasio > 1.5 ? vec2(1.5 / rasio, 1.0) : vec2(1.0, rasio / 1.5); vec2 q = (p - 0.5) * k + 0.5; return vec2(q.x, 1.0 - q.y); }
    void main() {
      vec2 p = position.xy;
      // Buyar dari sisi yang searah angin; tersusun dari bawah kalau datang dari titik cahayanya
      float sisi = dot(p - 0.5, -angin) * 0.7 + 0.5;
      float tunda = mix(sisi * 0.65 + benih.x * 0.35, (1.0 - p.y) * 0.55 + benih.x * 0.45, sumber);
      float e = clamp(susun * 1.75 - tunda * 0.75, 0.0, 1.0); e = e * e * (3.0 - 2.0 * e);
      float lepas = 1.0 - e;

      vec2 gambar = pusat + (p - 0.5) * ukuran;
      // Awan: pusaran pipih dengan ekor yang tertiup ke belakang
      float a = benih.y * 6.2832 + waktu * (1.5 + benih.z * 1.9), j = (0.16 + 0.84 * sqrt(benih.w)) * ukuran.x * 0.60;
      vec2 awan = pusat + vec2(cos(a), sin(a) * 0.46 + sin(a * 0.5 + benih.x * 6.0) * 0.14) * j;
      awan -= angin * pow(benih.x, 3.0) * ukuran.x * (0.55 + 0.30 * sin(waktu * 2.4 + benih.y * 12.0));
      vec2 titik = asal + (benih.yz - 0.5) * 12.0;
      vec2 q = mix(mix(awan, titik, sumber), gambar, e);
      // Jalurnya melengkung, tidak lurus
      float lengkung = sin(e * 3.1416);
      q += vec2(cos(benih.y * 6.2832 + lepas * 5.0), sin(benih.y * 6.2832 + lepas * 5.0) * 0.7) * lengkung * ukuran.x * (0.07 + 0.15 * benih.z);
      gl_Position = vec4(q.x / layar.x * 2.0 - 1.0, 1.0 - q.y / layar.y * 2.0, 0.0, 1.0);

      float rapi = smoothstep(0.82, 1.0, e);
      gl_PointSize = mix(1.7 + pow(benih.w, 5.0) * 2.8, ukuran.x / kolom + 0.9, rapi) * rapat;
      vec3 c = mix(texture2D(lama, penuh(p, rasioLama)).rgb, texture2D(baru, penuh(p, rasioBaru)).rgb, smoothstep(0.1, 0.8, e));
      w = mix(mix(c, warna, 0.30) * (1.05 + benih.z * 0.9) + 0.03, c, rapi);
      utuh = rapi;
      if (sumber > 0.5) utuh = e < 0.02 ? -1.0 : utuh;
    }`;
  const bahan = (fragmentShader, lain) => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: u, vertexShader, fragmentShader, ...lain });
  const isi = `
    float r = length(gl_PointCoord - 0.5);
    if (utuh < -0.5) discard;
    float k = mix(smoothstep(0.5, 0.18, r), 1.0, smoothstep(0.3, 0.95, utuh)) * pudar;`;
  const titik = new THREE.Points(g, bahan(`uniform float pudar; varying vec3 w; varying float utuh; void main() {${isi} gl_FragColor = vec4(w, k);
    #include <colorspace_fragment>
  }`));
  // Salinan yang hanya ikut dipancarkan, dan padam begitu fotonya tersusun
  const cahaya = new THREE.Points(g, bahan(`uniform float pudar; varying vec3 w; varying float utuh; void main() {${isi} gl_FragColor = vec4(w * k * (1.0 - max(utuh, 0.0)) * 0.13, 0.0); }`, { ...CAHAYA, depthTest: false }));
  cahaya.layers.set(1);
  for (const o of [titik, cahaya]) { o.frustumCulled = false; o.renderOrder = 9; o.visible = false; }
  return { u, titik, cahaya };
}
