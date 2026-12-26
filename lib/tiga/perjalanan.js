// "Perjalanan satu donasi": ribuan titik cahaya yang berubah bentuk saat halaman digulir.
// Koin rupiah -> tanda centang -> rantai blok -> peta Indonesia dengan pilar di lokasi kampanye.
import * as THREE from 'three';

// Koordinat [bujur, lintang] untuk nama kota, kabupaten, dan provinsi yang umum dipakai.
// Lokasi yang tidak ada di daftar ini tidak digambar di peta. Tambahkan di sini bila perlu.
const KOORDINAT = {
  aceh: [95.3, 5.5], medan: [98.7, 3.6], padang: [100.4, -0.9], pekanbaru: [101.4, 0.5], batam: [104, 1.1], jambi: [103.6, -1.6],
  palembang: [104.7, -3], bengkulu: [102.3, -3.8], lampung: [105.3, -5.4], jakarta: [106.8, -6.2], bogor: [106.8, -6.6],
  depok: [106.8, -6.4], bekasi: [107, -6.2], tangerang: [106.6, -6.2], serang: [106.2, -6.1], bandung: [107.6, -6.9],
  cianjur: [107.1, -6.8], garut: [107.9, -7.2], cirebon: [108.6, -6.7], semarang: [110.4, -7], solo: [110.8, -7.6],
  surakarta: [110.8, -7.6], magelang: [110.2, -7.5], yogyakarta: [110.4, -7.8], jogja: [110.4, -7.8], sleman: [110.3, -7.7],
  bantul: [110.3, -7.9], gunungkidul: [110.6, -8], 'kulon progo': [110.2, -7.8], surabaya: [112.7, -7.3], malang: [112.6, -8],
  jember: [113.7, -8.2], banyuwangi: [114.4, -8.2], madura: [113.5, -7], bali: [115.2, -8.5], denpasar: [115.2, -8.7],
  lombok: [116.3, -8.6], mataram: [116.1, -8.6], ntb: [117.4, -8.7], ntt: [121.1, -8.7], 'nusa tenggara timur': [121.1, -8.7],
  kupang: [123.6, -10.2], pontianak: [109.3, 0], palangkaraya: [113.9, -2.2], banjarmasin: [114.6, -3.3], samarinda: [117.1, -0.5],
  balikpapan: [116.8, -1.2], tarakan: [117.6, 3.3], makassar: [119.4, -5.1], mamasa: [119.4, -2.9], mamuju: [118.9, -2.7],
  palu: [119.9, -0.9], kendari: [122.5, -4], gorontalo: [123.1, 0.5], manado: [124.8, 1.5], ternate: [127.4, 0.8],
  ambon: [128.2, -3.7], sorong: [131.3, -0.9], manokwari: [134.1, -0.9], nabire: [135.5, -3.4], jayapura: [140.7, -2.5],
  merauke: [140.4, -8.5], papua: [138.5, -4.3],
};

const W = Object.fromEntries(Object.entries({
  emas: '#ff9a08', emasTerang: '#ffd98a', perunggu: '#8f6408', daun: '#3fae7c', mint: '#c8ffe3', laut: '#1f7f63',
}).map(([k, v]) => [k, new THREE.Color(v).convertLinearToSRGB()]));

const r = Math.random;
const antara = (a, b) => a + r() * (b - a);

// Setiap pembuat mengembalikan [x, y, z, warna, terang] untuk satu titik
function pembuatKoin() {
  const s = 220;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = '800 112px Unbounded, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('Rp', s / 2, s / 2 + 6);
  const data = g.getImageData(0, 0, s, s).data;
  const adaHuruf = (x, y) => data[((Math.round((0.5 - y / 3) * s) * s + Math.round((x / 3 + 0.5) * s)) * 4) + 3] > 100;
  return () => {
    if (r() < 0.2) {
      const a = r() * Math.PI * 2;
      return [Math.cos(a) * 1.5, Math.sin(a) * 1.5, antara(-0.15, 0.15), W.emas, 0.9];
    }
    const a = r() * Math.PI * 2;
    const jari = Math.sqrt(r()) * 1.48;
    const x = Math.cos(a) * jari;
    const y = Math.sin(a) * jari;
    const depan = r() < 0.86;
    const huruf = depan && adaHuruf(x, y);
    const tepi = jari > 1.3;
    return [x, y, (depan ? 1 : -1) * (huruf || tepi ? 0.17 : 0.13), huruf ? W.emasTerang : tepi ? W.emas : W.perunggu, huruf ? 1.1 : tepi ? 0.8 : 0.5];
  };
}

function titikCentang() {
  if (r() < 0.34) {
    const a = r() * Math.PI * 2;
    const j = antara(1.42, 1.5);
    return [Math.cos(a) * j, Math.sin(a) * j, antara(-0.08, 0.08), W.daun, 0.9];
  }
  // Dua garis tebal: (-.72,.02) ke (-.18,-.52) ke (.8,.58)
  const pendek = r() < 0.34;
  const [x1, y1, x2, y2] = pendek ? [-0.72, 0.02, -0.18, -0.52] : [-0.18, -0.52, 0.8, 0.58];
  const t = r();
  const dx = x2 - x1;
  const dy = y2 - y1;
  const p = Math.hypot(dx, dy);
  const lebar = antara(-0.15, 0.15);
  return [x1 + dx * t - (dy / p) * lebar, y1 + dy * t + (dx / p) * lebar, antara(-0.16, 0.16), W.mint, 1.1];
}

function titikBlok() {
  const n = 5;
  const pusat = (i) => [(i - (n - 1) / 2) * 1.22, Math.sin(i * 1.3) * 0.42, Math.cos(i * 1.7) * 0.3];
  if (r() < 0.12) {
    const i = Math.floor(r() * (n - 1));
    const a = pusat(i);
    const b = pusat(i + 1);
    const t = antara(0.3, 0.7);
    return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t + antara(-0.035, 0.035)).concat(W.emas, 1.2);
  }
  const i = Math.floor(r() * n);
  const p = pusat(i);
  const h = 0.4;
  const v = [antara(-h, h), antara(-h, h), antara(-h, h)];
  const sumbu = Math.floor(r() * 3);
  v[sumbu] = r() < 0.5 ? -h : h;
  const rusuk = r() < 0.62;
  if (rusuk) v[(sumbu + 1) % 3] = r() < 0.5 ? -h : h;
  const terakhir = i === n - 1;
  const warna = terakhir ? (rusuk ? W.emasTerang : W.emas) : (rusuk ? W.mint : W.daun);
  return [p[0] + v[0], p[1] + v[1], p[2] + v[2], warna, rusuk ? 1.1 : 0.4];
}

function pembuatPeta(peta, lokasi) {
  const skala = 0.142;
  const keX = (bujur) => (bujur - 118) * skala;
  const keZ = (lintang) => -(lintang + 2.4) * skala;
  const pilar = lokasi.map((l) => KOORDINAT[l.trim().toLowerCase()]).filter(Boolean);
  const bagianPilar = pilar.length ? Math.min(0.26, 0.05 + pilar.length * 0.03) : 0;
  return () => {
    if (r() < bagianPilar) {
      const [bujur, lintang] = pilar[Math.floor(r() * pilar.length)];
      const t = r();
      const a = r() * Math.PI * 2;
      // Sebagian titik membentuk cincin di kaki pilar
      if (t < 0.25) return [keX(bujur) + Math.cos(a) * 0.12, 0.02, keZ(lintang) + Math.sin(a) * 0.12, W.emas, 1.1];
      const lebar = 0.022 * (1.3 - t);
      return [keX(bujur) + Math.cos(a) * lebar, (t - 0.25) * 1.25, keZ(lintang) + Math.sin(a) * lebar, W.emasTerang, 1.5 - t];
    }
    const i = Math.floor(r() * (peta.length / 2)) * 2;
    return [keX(peta[i] / 100) + antara(-0.007, 0.007), 0, keZ(peta[i + 1] / 100) + antara(-0.007, 0.007), r() < 0.7 ? W.laut : W.daun, 0.95];
  };
}

function susun(pembuat, JUMLAH) {
  const posisi = new Float32Array(JUMLAH * 3);
  const warna = new Float32Array(JUMLAH * 3);
  for (let i = 0; i < JUMLAH; i++) {
    const [x, y, z, w, terang] = pembuat();
    posisi.set([x, y, z], i * 3);
    warna.set([w.r * terang, w.g * terang, w.b * terang], i * 3);
  }
  return { posisi: new THREE.BufferAttribute(posisi, 3), warna: new THREE.BufferAttribute(warna, 3) };
}

const VERTEX = `
  attribute vec3 p1; attribute vec3 p2; attribute vec3 p3;
  attribute vec3 w0; attribute vec3 w1; attribute vec3 w2; attribute vec3 w3;
  attribute vec4 benih;
  uniform float uT; uniform float uMasuk; uniform float uWaktu; uniform float uUkuran;
  varying vec3 vWarna; varying float vPudar;

  vec3 putarY(vec3 p, float a) { float s = sin(a), c = cos(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
  vec3 putarX(vec3 p, float a) { float s = sin(a), c = cos(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
  // Titik tidak berpindah serentak, sehingga perubahan bentuk terlihat mengalir
  float giliran(float x) { return smoothstep(benih.x * 0.45, 0.55 + benih.x * 0.45, x); }

  void main() {
    vec3 a = putarY(position, sin(uWaktu * 0.55) * 0.75);
    vec3 b = putarY(p1, sin(uWaktu * 0.5 + 1.0) * 0.45);
    vec3 c = putarX(putarY(p2, 0.55 + sin(uWaktu * 0.35) * 0.3), 0.32);
    vec3 d = putarX(putarY(p3, sin(uWaktu * 0.25) * 0.07), 0.92);
    float g1 = giliran(uT), g2 = giliran(uT - 1.0), g3 = giliran(uT - 2.0);

    vec3 p = mix(mix(mix(a, b, g1), c, g2), d, g3);
    vWarna = mix(mix(mix(w0, w1, g1), w2, g2), w3, g3);

    // Di tengah perpindahan, titik berhamburan mengikuti pusaran
    float kabur = sin(g1 * 3.1416) + sin(g2 * 3.1416) + sin(g3 * 3.1416);
    float awal = 1.0 - smoothstep(benih.y * 0.4, 0.6 + benih.y * 0.4, uMasuk);
    vec3 arah = normalize(benih.yzw - 0.5 + 0.001);
    float sudut = uWaktu * 0.4 + benih.z * 6.28;
    p += arah * kabur * (0.35 + benih.w * 0.9) + vec3(cos(sudut), sin(sudut * 1.3), sin(sudut)) * kabur * 0.22;
    p += arah * awal * (3.0 + benih.w * 4.0);
    p += arah * sin(uWaktu * 1.4 + benih.x * 40.0) * 0.008;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uUkuran * (0.55 + benih.w * 0.75) / -mv.z;
    vPudar = (1.0 - awal * 0.8) * (0.8 + 0.2 * sin(uWaktu * 2.0 + benih.y * 30.0));
  }`;

const FRAGMENT = `
  varying vec3 vWarna; varying float vPudar;
  void main() {
    float j = length(gl_PointCoord - 0.5);
    float bentuk = smoothstep(0.5, 0.12, j);
    gl_FragColor = vec4(vWarna, bentuk * vPudar * 0.8);
  }`;

// Mengembalikan fungsi untuk menghentikan animasi. signal dibatalkan jika pengunjung sudah pindah halaman.
export async function mulaiPerjalanan({ bagian, canvas, lokasi, signal }) {
  const babak = [...bagian.querySelectorAll('.babak')];
  const kurangiGerak = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const JUMLAH = window.innerWidth < 760 ? 9000 : 16000;
  const [peta] = await Promise.all([
    fetch('/peta-indonesia.json', { signal }).then((x) => x.json()),
    document.fonts.load('800 112px Unbounded', 'Rp').catch(() => {}),
  ]);
  signal.throwIfAborted();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  renderer.setClearColor('#03231d'); // sama dengan warna latar .perjalanan di CSS
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
  kamera.position.z = 7;

  const geometri = new THREE.BufferGeometry();
  [pembuatKoin(), titikCentang, titikBlok, pembuatPeta(peta, lokasi)].forEach((pembuat, i) => {
    const { posisi, warna } = susun(pembuat, JUMLAH);
    geometri.setAttribute(i === 0 ? 'position' : `p${i}`, posisi);
    geometri.setAttribute(`w${i}`, warna);
  });
  geometri.setAttribute('benih', new THREE.BufferAttribute(Float32Array.from({ length: JUMLAH * 4 }, r), 4));

  const uniforms = { uT: { value: 0 }, uMasuk: { value: 0 }, uWaktu: { value: 0 }, uUkuran: { value: 30 } };
  const titik = new THREE.Points(geometri, new THREE.ShaderMaterial({
    uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  titik.frustumCulled = false;
  scene.add(titik);

  // Di layar lebar gambar ada di kanan teks, di layar sempit ada di atasnya
  let lebar = true;
  function ukurUlang() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
    lebar = w / h > 1.05;
    uniforms.uUkuran.value = h * renderer.getPixelRatio() * (lebar ? 0.042 : 0.034);
    if (kurangiGerak) gambar(1000, 1);
  }

  function hitungGulir() {
    const kotak = bagian.getBoundingClientRect();
    const jarak = kotak.height - window.innerHeight;
    const maju = THREE.MathUtils.clamp(-kotak.top / jarak, 0, 1) * 4;
    let t = 0;
    // Bentuk diam di tengah babak dan berubah di sekitar pergantian babak
    for (let i = 1; i < 4; i++) t += THREE.MathUtils.smoothstep(maju, i - 0.42, i + 0.3);
    const masuk = THREE.MathUtils.clamp(1.15 - kotak.top / window.innerHeight, 0, 1);
    return { t, masuk };
  }

  let halus = 0;
  let aktif = -1;
  let lalu = 0;
  function gambar(ms, dt) {
    const { t, masuk } = hitungGulir();
    halus = kurangiGerak ? Math.round(t) : halus + (t - halus) * (1 - Math.exp(-dt * 7));
    uniforms.uT.value = halus;
    uniforms.uMasuk.value = kurangiGerak ? 1 : masuk;
    uniforms.uWaktu.value = kurangiGerak ? 0.6 : ms / 1000;

    const kePeta = THREE.MathUtils.clamp(halus - 2, 0, 1);
    const keBlok = THREE.MathUtils.clamp(halus - 1, 0, 1);
    if (lebar) {
      const muat = Math.min(1, kamera.aspect / 1.75);
      titik.position.set((1.9 + keBlok * 0.12 - kePeta * 1.82) * muat, kePeta * -1.0, 0);
      titik.scale.setScalar(muat * (1.08 - keBlok * 0.32 + kePeta * 0.3));
    } else {
      titik.position.set(0, 0.7, 0);
      titik.scale.setScalar(kamera.aspect * (1.3 - keBlok * 0.55 - kePeta * 0.08));
    }

    const sekarang = Math.round(halus);
    if (sekarang !== aktif) {
      aktif = sekarang;
      babak.forEach((b, i) => b.classList.toggle('babak-aktif', i === aktif));
    }
    renderer.render(scene, kamera);
  }

  bagian.classList.add('perjalanan-3d');
  const pantauUkuran = new ResizeObserver(ukurUlang);
  pantauUkuran.observe(canvas);
  ukurUlang();
  const pantauTerlihat = new IntersectionObserver(([entri]) => {
    renderer.setAnimationLoop(entri.isIntersecting ? (ms) => {
      const dt = Math.min((ms - lalu) / 1000, 0.05);
      lalu = ms;
      gambar(ms, dt);
    } : null);
  });
  if (kurangiGerak) window.addEventListener('scroll', () => gambar(1000, 1), { passive: true, signal });
  else pantauTerlihat.observe(bagian);

  signal.addEventListener('abort', () => {
    pantauUkuran.disconnect();
    pantauTerlihat.disconnect();
    renderer.setAnimationLoop(null);
    geometri.dispose();
    titik.material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    bagian.classList.remove('perjalanan-3d');
  });
}
