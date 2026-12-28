// Langit di belakang bumi: kabut nebula, bima sakti, galaksi jauh, dan planet khayalan.
import * as THREE from 'three';
import { CAHAYA } from './dasar';

const { lerp } = THREE.MathUtils;

// Tempat tiap benda: [x, y, jari-jari]. x dalam bagian lebar layar, y dan jari-jari dalam bagian tinggi layar.
// tangan = saat bumi di atas tangan, globe = saat memilih kampanye. geser = seberapa ikut gerakan kursor.
const LAYAR_LEBAR = {
  galaksi: { tangan: [0.155, 0.45, 0.17], globe: [0.06, 0.18, 0.11], geser: 10 },
  cincin: { tangan: [0.865, 0.52, 0.074], globe: [0.385, 0.18, 0.043], geser: 34 },
  biru: { tangan: [0.105, 0.77, 0.052], globe: [0.955, 0.2, 0.036], geser: 24 },
  mawar: { tangan: [0.745, 0.375, 0.017], globe: [0.045, 0.9, 0.022], geser: 16 },
};
const LAYAR_HP = {
  galaksi: { tangan: [0.12, 0.31, 0.055], globe: [0.86, 0.125, 0.05], geser: 0 },
  cincin: { tangan: [0.885, 0.3, 0.021], globe: [0.15, 0.135, 0.021], geser: 0 },
  biru: { tangan: [0.075, 0.425, 0.016], globe: [0.93, 0.5, 0.014], geser: 0 },
  mawar: { tangan: [0.94, 0.425, 0.007], globe: [0.08, 0.5, 0.008], geser: 0 },
};

const LEBAR_KABUT = 2.6;      // kabut berulang setiap selebar ini, jadi bisa bergeser terus tanpa sambungan
const PENUH = 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0.99999, 1.0); }';
const ACAK = `
  float acak(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;

// Digambar sekali saja ke sebuah tekstur, karena perhitungannya berat
const KABUT_F = `
  varying vec2 v; ${ACAK}
  float butir(vec2 p, float ulang) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    float k = mod(i.x, ulang), l = mod(i.x + 1.0, ulang);
    return mix(mix(acak(vec2(k, i.y)), acak(vec2(l, i.y)), f.x), mix(acak(vec2(k, i.y + 1.0)), acak(vec2(l, i.y + 1.0)), f.x), f.y);
  }
  float kabut(vec2 p, float ulang) { float n = 0.0, k = 0.5; for (int i = 0; i < 6; i++) { n += k * butir(p, ulang); p = p * 2.0 + vec2(0.0, 17.3); ulang *= 2.0; k *= 0.5; } return n; }
  void main() {
    vec2 p = vec2((v.x * 0.5 + 0.5) * 13.0, v.y * 3.6 + 20.0);
    vec2 lekuk = vec2(kabut(p * 0.999 + vec2(0.0, 3.1), 13.0), kabut(p + vec2(0.0, 31.7), 13.0)) - 0.5;
    float n = kabut(p + lekuk * 2.6, 13.0);
    float m = kabut(p * 2.0 + vec2(0.0, 61.0) + lekuk * 3.0, 26.0);
    float x = v.x * 3.14159;
    // Bima sakti: pita yang melengkung, dengan jalur debu gelap di tengahnya
    float d = v.y - (0.30 * sin(x - 0.5)) + lekuk.y * 0.75;
    float pita = exp(-d * d * 9.0), inti = exp(-d * d * 46.0);
    float debu = smoothstep(0.42, 0.66, m) * exp(-d * d * 26.0);
    float awan = smoothstep(0.24, 0.90, n);
    vec3 c = vec3(0.030, 0.075, 0.30) * awan * (0.5 + pita);
    c += mix(vec3(0.10, 0.16, 0.62), vec3(0.42, 0.15, 0.62), smoothstep(-0.4, 0.7, sin(x * 2.0 + 1.0 + lekuk.x * 3.0))) * pita * awan * 0.62;
    c += vec3(0.78, 0.36, 0.55) * inti * smoothstep(0.38, 0.75, n) * 0.36;
    // Gumpalan hijau kebiruan jauh dari pita
    c += vec3(0.03, 0.34, 0.42) * smoothstep(0.50, 0.80, m) * smoothstep(0.25, 0.9, abs(d)) * 0.42;
    c *= (1.0 - debu * 0.75) * 0.92;
    gl_FragColor = vec4(c, pita);
  }`;

const LANGIT_F = `
  uniform sampler2D kabut; uniform vec2 layar; uniform vec2 geser; uniform float dekat; uniform float waktu;
  varying vec2 v;
  void main() {
    vec2 q = vec2(v.x * layar.x / layar.y, v.y) * (0.5 - dekat * 0.05);      // tinggi layar = 1
    vec4 k = texture2D(kabut, vec2((q.x + geser.x) / ${LEBAR_KABUT.toFixed(1)} + 0.5, (q.y + geser.y) * 0.80 + 0.5));
    vec3 c = k.rgb;
    // Aurora di belakang bumi: dua tirai yang melambai, tepi bawahnya terang dan memudar ke atas
    for (int i = 0; i < 2; i++) {
      float j = float(i), x = (q.x + geser.x) * (1.7 + j * 0.5) + j * 2.6;
      float tepi = 0.02 + j * 0.13 + geser.y * 0.4 + 0.075 * sin(x * 1.6 + waktu * 0.17 + j * 2.0) + 0.035 * sin(x * 3.7 - waktu * 0.26);
      float d = q.y - tepi;
      float sinar = 0.35 + texture2D(kabut, vec2(x * 0.42 - waktu * 0.007, 0.25 + j * 0.3 + waktu * 0.0015)).b * 2.4;
      float hidup = 0.35 + 0.65 * (0.5 + 0.5 * sin(x * 1.1 - waktu * 0.11 + j * 3.0));
      c += mix(vec3(0.05, 0.62, 0.50), vec3(0.36, 0.20, 0.92), smoothstep(0.0, 0.26, d)) * smoothstep(-0.015, 0.05, d) * exp(-max(d, 0.0) * 5.5) * sinar * hidup * (0.46 - 0.12 * j);
    }
    // Teks dan menu di bagian atas tetap mudah dibaca
    c *= 1.0 - 0.42 * smoothstep(0.42, 0.95, v.y) * smoothstep(1.0, 0.45, abs(v.x));
    gl_FragColor = vec4(c, 1.0);
  }`;

// Kabut dan auroranya lembut, jadi cukup dihitung pada seperempat ukuran lalu dibesarkan di sini.
// Yang tajam (bintang jatuh dan derau penghalus gradasi) tetap digambar pada ukuran penuh.
const TEMPEL_F = `
  uniform sampler2D kecil; uniform vec2 layar; uniform float dekat; uniform float terang; uniform float waktu; uniform vec4 jatuh; uniform float ekor;
  varying vec2 v; ${ACAK}
  void main() {
    vec3 c = texture2D(kecil, v * 0.5 + 0.5).rgb;
    if (ekor > 0.0) {
      vec2 q = vec2(v.x * layar.x / layar.y, v.y) * (0.5 - dekat * 0.05);
      vec2 arah = normalize(jatuh.zw), b = q - jatuh.xy;
      float maju = dot(b, arah), samping = length(b - arah * maju);
      c += vec3(0.85, 0.92, 1.0) * ekor * smoothstep(0.0022, 0.0, samping) * smoothstep(-0.26, 0.0, maju) * step(maju, 0.0);
    }
    c = c * terang + (acak(gl_FragCoord.xy + fract(waktu)) - 0.5) / 255.0;
    gl_FragColor = vec4(max(c, 0.0), 1.0);
  }`;

// Serbuk bintang yang bergeser bersama kabutnya, paling rapat di pita bima sakti
const SERBUK_V = `
  uniform sampler2D kabut; uniform vec2 layar; uniform vec2 geser; uniform float dekat; uniform float terang; uniform float waktu; uniform float rapat; varying float k;
  void main() {
    vec2 luas = vec2(${LEBAR_KABUT.toFixed(1)}, 1.25);
    vec2 q = mod(position.xy * luas - geser, luas) - luas * 0.5;
    float pita = texture2D(kabut, vec2((q.x + geser.x) / luas.x + 0.5, (q.y + geser.y) * 0.80 + 0.5)).a;
    float benih = position.z, lain = fract(benih * 91.7);
    k = step(benih, 0.24 + pita * 0.76) * (0.24 + 0.5 * lain * lain) * (0.75 + 0.25 * sin(waktu * (0.8 + lain) + benih * 900.0)) * terang;
    vec2 p = q / (0.5 - dekat * 0.05);
    k *= 1.0 - 0.42 * smoothstep(0.42, 0.95, p.y) * smoothstep(1.0, 0.45, abs(p.x * layar.y / layar.x));
    gl_Position = vec4(p.x * layar.y / layar.x, p.y, 0.99995, 1.0);
    gl_PointSize = (1.15 + lain * 0.9) * max(rapat, 1.0);
  }`;

const BENDA_V = `
  uniform vec3 tempat; uniform vec2 layar; uniform float luas; varying vec2 v;
  void main() { v = position.xy * luas; vec2 p = tempat.xy + position.xy * vec2(1.0, -1.0) * tempat.z * luas; gl_Position = vec4(p.x / layar.x * 2.0 - 1.0, 1.0 - p.y / layar.y * 2.0, 0.9999, 1.0); }`;

const GALAKSI_F = `
  uniform float waktu; uniform float terang; varying vec2 v; ${ACAK}
  void main() {
    vec2 p = mat2(0.86, 0.5, -0.5, 0.86) * v; p.y *= 2.5;
    float r = length(p), a = atan(p.y, p.x);
    float lengan = pow(0.5 + 0.5 * cos(2.0 * a - log(r + 0.03) * 5.2 - waktu * 0.05), 1.8);
    float k = (0.14 + lengan * 1.5) * exp(-r * 2.7) * smoothstep(1.0, 0.55, r);
    vec2 g = floor(p * 46.0); k *= 0.72 + 0.75 * step(0.80, acak(g)) * acak(g + 2.0);
    vec3 c = mix(vec3(0.86, 0.62, 0.95), vec3(0.28, 0.46, 1.0), smoothstep(0.05, 0.5, r)) * k * 0.95;
    c += vec3(1.0, 0.86, 0.72) * (exp(-r * r * 70.0) * 0.95 + exp(-r * r * 13.0) * 0.26);
    gl_FragColor = vec4(c * terang * smoothstep(1.0, 0.8, length(v)), 1.0);
  }`;

// Bola yang dihitung per piksel, jadi tepinya selalu halus. cincin = 0 untuk planet tanpa cincin.
const PLANET_F = `
  uniform sampler2D butiran; uniform vec3 w1; uniform vec3 w2; uniform vec3 w3; uniform vec3 udara;
  uniform float cincin; uniform float miring; uniform float garis; uniform float waktu; uniform float terang; varying vec2 v;
  const vec3 SURYA = vec3(-0.64, 0.50, 0.58);
  void main() {
    float r = length(v), halus = fwidth(r) * 1.2;
    float cs = cos(miring), sn = sin(miring); vec2 p = mat2(cs, -sn, sn, cs) * v;
    vec3 n = vec3(p, sqrt(max(0.0, 1.0 - r * r)));
    vec3 l = vec3(mat2(cs, -sn, sn, cs) * SURYA.xy, SURYA.z);
    vec2 u = vec2(atan(n.x, n.z) / 6.2832 + waktu * 0.006, asin(clamp(n.y, -1.0, 1.0)) / 3.1416);
    float a = texture2D(butiran, u * vec2(1.0, 1.4)).r, b = texture2D(butiran, u * vec2(3.0, 3.0) + a * 0.25).r;
    // Planet gas bergaris, atau planet berbatu dengan lautan
    float pita = 0.5 + 0.5 * sin(u.y * 34.0 + (a - 0.5) * 3.6 + (b - 0.5) * 1.6);
    float t = mix(smoothstep(0.40, 0.62, a * 0.65 + b * 0.35), pita, garis);
    vec3 c = mix(w1, w2, t); c = mix(c, w3, smoothstep(0.52, 0.80, b) * 0.75);
    float siang = dot(n, l);
    c *= smoothstep(-0.12, 0.85, siang) * 1.15;
    c += udara * pow(1.0 - n.z, 2.6) * smoothstep(-0.35, 0.7, siang) * 1.1;
    c += vec3(0.002, 0.004, 0.016);
    float bola = 1.0 - smoothstep(1.0 - halus, 1.0, r);
    vec4 o = vec4(c, 1.0) * bola;
    // Udara tipis di luar bola, hanya di sisi yang terkena cahaya
    o.rgb += udara * exp(-max(r - 1.0, 0.0) * 9.0) * (1.0 - bola) * smoothstep(-0.5, 0.9, dot(v / max(r, 0.001), normalize(SURYA.xy))) * 0.42 * smoothstep(1.7, 1.3, r);
    if (cincin > 0.5) {
      vec2 q = vec2(p.x, p.y / 0.27); float s = length(q), lebar = fwidth(s);
      float isi = texture2D(butiran, vec2(s * 0.55, 0.37)).r;
      float k = smoothstep(1.36, 1.36 + lebar * 1.5, s) * (1.0 - smoothstep(2.28 - lebar * 1.5, 2.28, s));
      k *= mix(0.22, 0.95, smoothstep(0.30, 0.66, isi)) * (1.0 - 0.85 * smoothstep(0.05, 0.0, abs(s - 1.88)));
      vec2 bayang = normalize(vec2(l.x, l.y / 0.27 * 0.35));
      float gelap = step(dot(q, bayang), 0.0) * smoothstep(1.05, 0.85, abs(q.x * bayang.y - q.y * bayang.x));
      vec3 wc = mix(w2, vec3(1.0, 0.90, 0.80), 0.55) * mix(0.95, 0.10, gelap);
      vec4 g = vec4(wc, 1.0) * k * 0.92;
      o = p.y < 0.0 ? g + o * (1.0 - g.a) : o + g * (1.0 - bola);              // separuh di depan bola, separuh di belakangnya
    }
    gl_FragColor = o * terang;
    #include <colorspace_fragment>
  }`;

export function buatLangit(renderer, hp, butiran, rapat) {
  const benda = new THREE.Group();
  const kotak = new THREE.PlaneGeometry(2, 2);
  const layar = { value: new THREE.Vector2(1, 1) };
  const waktu = { value: 0 };
  const terang = { value: 1 };
  const buang = [kotak];
  const pasang = (bahan, urutan) => {
    const m = new THREE.Mesh(kotak, bahan);
    m.frustumCulled = false;
    m.renderOrder = urutan;           // paling belakang
    benda.add(m);
    return m;
  };

  // Kabut dihitung sekali ke tekstur
  const kabut = new THREE.WebGLRenderTarget(hp ? 768 : 1536, hp ? 384 : 768, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping });
  const juru = new THREE.Mesh(kotak, new THREE.ShaderMaterial({ vertexShader: PENUH, fragmentShader: KABUT_F, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
  juru.frustumCulled = false;
  renderer.setRenderTarget(kabut);
  renderer.render(new THREE.Scene().add(juru), new THREE.Camera());
  renderer.setRenderTarget(null);
  juru.material.dispose();
  buang.push(kabut);

  const u = { kabut: { value: kabut.texture }, layar, waktu, terang, geser: { value: new THREE.Vector2() }, dekat: { value: 0 }, rapat, jatuh: { value: new THREE.Vector4(9, 9, 1, -0.4) }, ekor: { value: 0 } };
  const kecil = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  u.kecil = { value: kecil.texture };
  const bidangKecil = new THREE.Mesh(kotak, new THREE.ShaderMaterial({ uniforms: u, vertexShader: PENUH, fragmentShader: LANGIT_F, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
  bidangKecil.frustumCulled = false;
  const adeganKecil = new THREE.Scene().add(bidangKecil);
  const mata = new THREE.Camera();
  buang.push(kecil, bidangKecil.material);
  pasang(new THREE.ShaderMaterial({ ...CAHAYA, uniforms: u, vertexShader: PENUH, fragmentShader: TEMPEL_F }), -20);
  const titik = new THREE.BufferGeometry();
  titik.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: (hp ? 2200 : 4200) * 3 }, Math.random), 3));
  const serbuk = new THREE.Points(titik, new THREE.ShaderMaterial({ ...CAHAYA, uniforms: u, vertexShader: SERBUK_V, fragmentShader: 'varying float k; void main() { gl_FragColor = vec4(vec3(0.80, 0.87, 1.0) * k, 1.0); }' }));
  serbuk.frustumCulled = false;
  serbuk.renderOrder = -18;
  benda.add(serbuk);

  const letak = hp ? LAYAR_HP : LAYAR_LEBAR;
  const galaksi = { ...letak.galaksi, u: { layar, waktu, terang: { value: 1 }, luas: { value: 1 }, tempat: { value: new THREE.Vector3() } } };
  pasang(new THREE.ShaderMaterial({ ...CAHAYA, uniforms: galaksi.u, vertexShader: BENDA_V, fragmentShader: GALAKSI_F }), -19);

  const w = (kode) => ({ value: new THREE.Color(kode) });
  const planet = (nama, warna, isi) => {
    const b = { ...letak[nama], u: { layar, waktu, terang: { value: 1 }, butiran: { value: butiran }, tempat: { value: new THREE.Vector3() }, w1: w(warna[0]), w2: w(warna[1]), w3: w(warna[2]), udara: w(warna[3]), cincin: { value: 0 }, garis: { value: 0 }, miring: { value: 0 }, luas: { value: 1.75 } } };
    for (const [k, v] of Object.entries(isi)) b.u[k].value = v;
    pasang(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: b.u, vertexShader: BENDA_V, fragmentShader: PLANET_F,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }), -10);
    return b;
  };
  const semua = [
    galaksi,
    planet('mawar', ['#7d2f55', '#f08aa8', '#ffe0d2', '#ff9ec4'], { miring: 0.3 }),
    planet('biru', ['#0c5a78', '#2fc3b8', '#e2fff6', '#58e4ff'], { miring: -0.35 }),
    planet('cincin', ['#6a3fa8', '#f0a878', '#ffd9b8', '#c79bff'], { garis: 1, cincin: 1, miring: 0.42, luas: 2.36 }),
  ];

  let berikut = 4;        // detik bintang jatuh yang pertama
  let mulai = -9;
  let ekorBujur = null;
  let genap = true;
  return {
    benda,
    atur({ lebar, tinggi, t, dt, B, dekat, bujur, lintang, kursor, cahaya }) {
      const [lk, tk] = [Math.ceil(lebar / 4), Math.ceil(tinggi / 4)];
      const berubah = kecil.width !== lk || kecil.height !== tk || dt >= 1;
      if (berubah) kecil.setSize(lk, tk);
      layar.value.set(lebar, tinggi);
      waktu.value = t % 3600;
      terang.value = cahaya;
      u.dekat.value = dekat;
      u.geser.value.set(0.12 + (bujur * 0.0022) % LEBAR_KABUT + kursor.hx * 0.012, lintang * 0.0016 - kursor.hy * 0.012);
      // Saat bumi berputar cepat ke kampanye lain, planetnya tertinggal sedikit lalu menyusul
      ekorBujur = ekorBujur === null ? bujur : ekorBujur + (bujur - ekorBujur) * (1 - Math.exp(-dt * 1.6));
      const ayun = Math.max(-60, Math.min(60, ekorBujur - bujur));
      semua.forEach((b, i) => {
        const [x, y, r] = [0, 1, 2].map((n) => lerp(b.tangan[n], b.globe[n], B));
        const naik = Math.sin(B * Math.PI) * 0.05 * (i + 1);                     // jalurnya melengkung
        b.u.tempat.value.set(
          x * lebar - kursor.hx * b.geser + ayun * b.geser * 0.05,
          (y - naik) * tinggi - kursor.hy * b.geser - dekat * tinggi * 0.05 + Math.sin(t * 0.25 + i * 2) * tinggi * 0.004,
          r * tinggi,
        );
        b.u.terang.value = cahaya * (1 - 0.45 * dekat);
      });
      // Bintang jatuh sesekali
      if (cahaya > 0.9 && t > berikut) {
        const kiri = Math.random() < 0.5 ? 1 : -1;
        const setengah = lebar / tinggi / 2;
        mulai = t;
        berikut = t + 6 + Math.random() * 7;
        u.jatuh.value.set(-kiri * setengah * (0.95 - Math.random() * 0.4), 0.2 + Math.random() * 0.25, kiri, -0.35 - Math.random() * 0.25);
        u.jatuh.awal = u.jatuh.value.clone();
      }
      const jalan = (t - mulai) / 0.95;
      if (u.jatuh.awal && jalan < 1.2) {
        const { x, y, z, w: turun } = u.jatuh.awal;
        const n = Math.hypot(z, turun);
        u.jatuh.value.set(x + (z / n) * jalan * 0.75, y + (turun / n) * jalan * 0.75, z, turun);
        u.ekor.value = Math.max(0, Math.sin(Math.min(1, jalan) * Math.PI)) * 0.9;
      } else u.ekor.value = 0;
      // Langitnya bergerak pelan, jadi cukup digambar ulang setiap dua gambar
      if (berubah || u.ekor.value || genap) {
        renderer.setRenderTarget(kecil);
        renderer.render(adeganKecil, mata);
        renderer.setRenderTarget(null);
      }
      genap = !genap;
    },
    buang() { buang.forEach((x) => x.dispose()); },
  };
}
