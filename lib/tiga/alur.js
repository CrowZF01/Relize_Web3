// Panggung 3D "Where your gift goes": tangan memberi hati, rumah kaca yang terkunci di atas bulan, dan proyek yang tumbuh bertahap.
// Semua bendanya terbuat dari cahaya, dan pancarannya sama dengan tangan di beranda (lib/tiga/pancaran.js).
import * as THREE from 'three';
import { AWAL, GAGAL, ISI, LAMA, PORSI_HATI, TAHAP, alun, antara, halus, lurus, pegas } from './alurWaktu';
import { CAHAYA, muatRingan } from './dasar';
import { buatPancaran } from './pancaran';
import { buatTangan, muatTangan } from './tangan';

const { lerp } = THREE.MathUtils;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const EMAS = 0xffd43b;
const N = 30;                                          // banyaknya hati dari pemberi lain
const RUMAH = V(0, 0, 0);
const PROYEK = V(8.6, 0.1, 0);
const TELAPAK = V(-8.3, 1.75, 0.6);
const acak = (n) => { const x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };

function bentukHati() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.92);
  s.bezierCurveTo(-0.35, -0.58, -1.02, -0.12, -1.02, 0.4);
  s.bezierCurveTo(-1.02, 0.98, -0.28, 1.08, 0, 0.52);
  s.bezierCurveTo(0.28, 1.08, 1.02, 0.98, 1.02, 0.4);
  s.bezierCurveTo(1.02, -0.12, 0.35, -0.58, 0, -0.92);
  return new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.15, bevelSegments: 5, curveSegments: 14 }).center();
}

// Bulan kecil yang puncaknya rata, dan bagian bawahnya memudar ke langit
function bulan(jari, warna, kulit) {
  const [cincin, ruas, sudut] = [40, 72, 2.05];
  const turun = jari - Math.sqrt(jari * jari - 2.3 * 2.3);
  const [P, U, I] = [[], [], []];
  for (let i = 0; i <= cincin; i++) {
    const a = (i / cincin) * sudut;
    for (let j = 0; j <= ruas; j++) {
      const b = (j / ruas) * Math.PI * 2;
      const y = Math.cos(a) * jari - jari + turun;
      const k = Math.min(1, Math.max(0, 0.5 + (0.5 * -y) / 0.3));
      P.push(Math.sin(a) * Math.cos(b) * jari, y * k - 0.3 * k * (1 - k), Math.sin(a) * Math.sin(b) * jari);
      U.push(0.5 + (Math.cos(b) * i) / cincin / 2, 0.5 - (Math.sin(b) * i) / cincin / 2);
      if (i < cincin && j < ruas) { const n = i * (ruas + 1) + j; I.push(n, n + 1, n + ruas + 1, n + 1, n + ruas + 2, n + ruas + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: warna, roughness: 1, normalMap: kulit, normalScale: new THREE.Vector2(1.5, 1.5), transparent: true });
  m.onBeforeCompile = (x) => {
    x.vertexShader = x.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY; varying vec2 vL;').replace('#include <project_vertex>', '#include <project_vertex>\nvY = position.y; vL = gl_Position.yw;');
    x.fragmentShader = x.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY; varying vec2 vL;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= smoothstep(-2.6, -0.3, vY) * smoothstep(-1.0, -0.66, vL.x / vL.y);');
  };
  return new THREE.Mesh(g, m);
}

// Benda dari cahaya: putih di tengah, dan warnanya terlihat di tepi. Sama dengan bahan tangan di beranda.
const CAHAYA_V = `varying vec3 vN; varying vec3 vP; varying vec3 vW;
  void main() {
    vec4 p = vec4(position, 1.0); vec3 n = normal; vW = vec3(1.0);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vW = instanceColor;
    #endif
    p = modelMatrix * p; vP = p.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * p;
  }`;
const CAHAYA_F = `uniform vec3 warna; uniform float putih; uniform float alfa; varying vec3 vN; varying vec3 vP; varying vec3 vW;
  void main() {
    vec3 n = normalize(vN), w = warna * vW;
    float hadap = abs(dot(n, normalize(cameraPosition - vP)));
    vec3 c = mix(w * 0.92, mix(w, vec3(1.0), putih), smoothstep(0.12, 0.88, hadap)) * (0.93 + 0.09 * n.y);
    gl_FragColor = vec4(c, alfa);
    #include <colorspace_fragment>
  }`;

function geometriBintang() {
  const x = new THREE.Shape();
  for (let i = 0; i < 8; i++) { const [a, d] = [(i * Math.PI) / 4, i % 2 ? 0.26 : 1]; x[i ? 'lineTo' : 'moveTo'](Math.sin(a) * d, Math.cos(a) * d); }
  return new THREE.ShapeGeometry(x);
}

function teksturTulisan(teks) {
  const k = Object.assign(document.createElement('canvas'), { width: 256, height: 128 });
  const x = k.getContext('2d');
  x.font = '600 62px Unbounded, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#fff';
  x.fillText(teks, 128, 68);
  const t = new THREE.CanvasTexture(k);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function teksturPijar() {
  const k = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const x = k.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 12; i++) { const v = Math.round(((1 - i / 12) ** 3.2) * 225); g.addColorStop(i / 12, `rgb(${v},${v},${v})`); }
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(k);
}

// Memberi browser kesempatan menggambar halaman di antara dua pekerjaan berat
const napas = () => new Promise((ya) => { requestAnimationFrame(() => setTimeout(ya)); });

export async function buatAlur({ canvas, signal }) {
  const [bentuk, kulit] = await Promise.all([muatTangan('/bumi/hand.json'), muatRingan('/bumi/kulit-bulan.webp')]);
  await document.fonts?.load('600 62px Unbounded').catch(() => {});
  if (signal.aborted) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(26, 2, 1, 120);
  const buang = [kulit];
  const simpan = (x) => { buang.push(x); return x; };
  const bahan = (isi) => simpan(new THREE.MeshStandardMaterial({ roughness: 0.75, ...isi }));
  const mesh = (g, m) => new THREE.Mesh(g, m);
  const cahaya = (warna, putih = 0.8, alfa = 1) => simpan(new THREE.ShaderMaterial({ transparent: alfa < 1, vertexShader: CAHAYA_V, fragmentShader: CAHAYA_F, uniforms: { warna: { value: new THREE.Color(warna) }, putih: { value: putih }, alfa: { value: alfa } } }));
  const pancarkan = (...benda) => benda.forEach((b) => b.traverse((x) => x.layers.enable(1)));      // ikut memancar
  const pancaran = buatPancaran(renderer, { dekat: [0.52, 0.56, 0.68], jauh: [0.66, 0.74, 1.12], tembus: true, baris: 180 });

  // ─── CAHAYA ───
  scene.add(new THREE.HemisphereLight(0x8fa6e8, 0x0c1240, 0.9));
  const surya = new THREE.DirectionalLight(0xf2f4ff, 1.9);
  surya.position.set(-10, 7, 5);
  const tepi = new THREE.DirectionalLight(0x5b8dff, 2.4);
  tepi.position.set(8, 3, -9);
  scene.add(surya, tepi);
  const pijarPeta = simpan(teksturPijar());
  const pijar = (warna, besar) => { const s = new THREE.Sprite(simpan(new THREE.SpriteMaterial({ map: pijarPeta, color: warna, ...CAHAYA, toneMapped: false }))); s.scale.setScalar(besar); return s; };

  const bersihkan = () => {
    buang.forEach((x) => x.dispose());
    pancaran.buang();
    scene.traverse((x) => { x.geometry?.dispose(); x.material?.dispose?.(); });
    renderer.dispose();
    renderer.forceContextLoss();
  };
  // Disusun sepotong demi sepotong, karena pengunjung biasanya sedang menggulir
  await napas();

  // ─── TANGAN ───
  const duaTangan = buatTangan(bentuk, true, { value: 0 });
  const tangan = duaTangan.children[0];
  tangan.children[1].visible = false;                  // titik cahayanya hanya untuk beranda
  // Modelnya tegak menghadap ke depan. Di sini direbahkan: telapak ke atas, jari ke arah rumah.
  tangan.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)));
  tangan.scale.setScalar(0.29);
  tangan.position.set(1.9, 0, -1.05);
  const lengan = new THREE.Group().add(tangan);
  const uTangan = duaTangan.userData.u;
  uTangan.nyala.value = 1;
  uTangan.putih.value = 0.35;
  scene.add(lengan);

  // ─── HATI ───
  const gHati = simpan(bentukHati());
  const hatiku = mesh(gHati, cahaya(0xffc21f, 0.3));
  const haloHati = pijar(0xffb52e, 3);
  scene.add(hatiku, haloHati);
  const lain = new THREE.InstancedMesh(gHati, cahaya(0xffffff, 0.16), N);
  lain.frustumCulled = false;
  const WARNA = [0xff86a0, 0x79b1ff, 0x58e0a0, 0xffc061, 0xc99bff].map((w) => new THREE.Color(w));
  for (let i = 0; i < N; i++) lain.setColorAt(i, WARNA[i % 5]);
  scene.add(lain);
  pancarkan(hatiku, lain);

  // Tempat tiap hati di dalam rumah: empat lapis, dari bawah ke atas
  const tumpuk = Array.from({ length: N }, (_, i) => {
    const lapis = Math.floor(i / 8);
    const x = (i % 4) - 1.5;
    const z = Math.floor((i % 8) / 4) - 0.5;
    return V(x * 0.62 + (acak(i) - 0.5) * 0.16 + (lapis % 2) * 0.12, 0.36 + lapis * 0.53 + (acak(i + 50) - 0.5) * 0.1, z * 0.78 + (acak(i + 90) - 0.5) * 0.12);
  });
  const datangDari = tumpuk.map((_, i) => V(-9 + acak(i + 7) * 15, 7.5 + acak(i + 17) * 3, -5 + acak(i + 27) * 8));
  const giliran = tumpuk.map((_, i) => { const j = ((N - 1 - i) / N) * 100; return j < 20 ? 0 : j < 50 ? 1 : 2; });

  await napas();

  // ─── RUMAH KACA ───
  const rumah = new THREE.Group();
  rumah.position.copy(RUMAH);
  const bulanRumah = bulan(4.3, 0xaab4d6, kulit);
  const dinding = new THREE.Shape([[-1.6, 0], [1.6, 0], [1.6, 2.5], [0, 3.75], [-1.6, 2.5]].map(([x, y]) => new THREE.Vector2(x, y)));
  const gDinding = simpan(new THREE.ExtrudeGeometry(dinding, { depth: 2.2, bevelEnabled: false }).translate(0, 0, -1.1));
  const kaca = new THREE.Mesh(gDinding, simpan(new THREE.MeshStandardMaterial({ color: 0x9fc0ff, transparent: true, opacity: 0.13, roughness: 0.08, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false })));
  kaca.renderOrder = 3;
  // Rangkanya batang-batang cahaya di tiap rusuk
  const mRangka = cahaya(0x9dbdff, 0.9);
  const sudut = dinding.getPoints();
  const rangka = new THREE.Group();
  const garis = (a, b) => { const x = mesh(simpan(new THREE.CylinderGeometry(0.038, 0.038, a.distanceTo(b), 6)), mRangka); x.position.lerpVectors(a, b, 0.5); x.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); rangka.add(x); };
  sudut.slice(0, 5).forEach((a, i) => {
    const b = sudut[(i + 1) % 5];
    [-1.1, 1.1].forEach((z) => garis(V(a.x, a.y, z), V(b.x, b.y, z)));
    garis(V(a.x, a.y, -1.1), V(a.x, a.y, 1.1));
  });
  const mAtap = cahaya(0x9dbdff, 0.92);
  const atap = [-1, 1].map((s) => {
    const engsel = new THREE.Group();
    engsel.position.set(s * 1.86, 2.34, 0);
    const papan = mesh(simpan(new THREE.BoxGeometry(2.46, 0.17, 2.7)), mAtap);
    papan.position.x = -s * 1.2;
    engsel.add(papan);
    engsel.userData = { s, tutup: -s * Math.atan2(1.25, 1.6) };
    return engsel;
  });
  const lantai = mesh(simpan(new THREE.BoxGeometry(3.7, 0.16, 2.7)), mAtap);
  lantai.position.y = 0.04;
  const bulatan = new THREE.Mesh(simpan(new THREE.SphereGeometry(0.3, 28, 20)), simpan(new THREE.MeshBasicMaterial({ color: EMAS, toneMapped: false })));
  const haloBulatan = pijar(0xffc93b, 2.1);
  const lampuRumah = new THREE.PointLight(0xffc04a, 0, 9, 1.6);
  lampuRumah.position.y = 1.5;

  // Gembok di pintunya
  const gembok = new THREE.Group();
  gembok.position.set(0, 0.95, 1.36);
  const mGembok = cahaya(0xffae12, 0.08);
  const kotak = new THREE.Shape();
  const [kw, kh, kr] = [0.52, 0.42, 0.14];
  kotak.moveTo(-kw + kr, -kh); kotak.lineTo(kw - kr, -kh); kotak.quadraticCurveTo(kw, -kh, kw, -kh + kr); kotak.lineTo(kw, kh - kr); kotak.quadraticCurveTo(kw, kh, kw - kr, kh);
  kotak.lineTo(-kw + kr, kh); kotak.quadraticCurveTo(-kw, kh, -kw, kh - kr); kotak.lineTo(-kw, -kh + kr); kotak.quadraticCurveTo(-kw, -kh, -kw + kr, -kh);
  const badanGembok = mesh(simpan(new THREE.ExtrudeGeometry(kotak, { depth: 0.2, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }).translate(0, 0, -0.1)), mGembok);
  const lubang = new THREE.Mesh(simpan(new THREE.CapsuleGeometry(0.07, 0.16, 4, 12)), simpan(new THREE.MeshBasicMaterial({ color: 0x1b2138 })));
  lubang.position.z = 0.12;
  const kait = new THREE.Group();
  kait.position.set(0.3, 0.42, 0);
  const lengkung = new THREE.CurvePath();
  lengkung.add(new THREE.LineCurve3(V(0, 0, 0), V(0, 0.22, 0)));
  lengkung.add(new THREE.CubicBezierCurve3(V(0, 0.22, 0), V(0, 0.64, 0), V(-0.6, 0.64, 0), V(-0.6, 0.22, 0)));
  lengkung.add(new THREE.LineCurve3(V(-0.6, 0.22, 0), V(-0.6, 0, 0)));
  kait.add(mesh(simpan(new THREE.TubeGeometry(lengkung, 40, 0.075, 12)), cahaya(0xa9c4ff, 0.9)));
  gembok.add(badanGembok, lubang, kait);
  const haloGembok = pijar(0x58e0a0, 0);
  haloGembok.position.set(0, 1, 1.7);
  // Cahaya rumahnya jatuh ke tanah di sekitarnya
  const mSinar = simpan(new THREE.MeshBasicMaterial({ map: pijarPeta, color: 0xffc860, ...CAHAYA, toneMapped: false }));
  const sinarTanah = mesh(simpan(new THREE.PlaneGeometry(9, 6.4)), mSinar);
  sinarTanah.rotation.x = -Math.PI / 2;
  sinarTanah.position.set(0, 0.03, 0.5);
  rumah.add(bulanRumah, sinarTanah, kaca, rangka, ...atap, lantai, bulatan, haloBulatan, lampuRumah, gembok, haloGembok);
  pancarkan(rangka, ...atap, lantai, bulatan, badanGembok, kait);
  scene.add(rumah);
  await napas();

  // ─── PROYEK ───
  const proyek = new THREE.Group();
  proyek.position.copy(PROYEK);
  const bulanProyek = bulan(4.1, 0xaab4d6, kulit);
  bulanProyek.rotation.y = 2.2;
  const KERING = new THREE.Color(0xaab4d6);
  const HIJAU = new THREE.Color(0x2fae86);
  const [MATI, NYALA, PUTIH, TINTA] = [0x6f8cf0, 0xffc42e, 0xffffff, 0x1b2138].map((w) => new THREE.Color(w));
  proyek.add(bulanProyek);
  // Tiga anak tangga, makin besar porsinya makin tinggi
  const anak = PORSI_HATI.map((persen, i) => {
    const tinggi = 0.42 + i * 0.42;
    const m = cahaya(0x6f8cf0, 0.12, 0.42);
    const b = mesh(simpan(new THREE.BoxGeometry(1.06, tinggi, 1.2)), m);
    b.position.set(-2.1 + i * 1.08, tinggi / 2, 0.95);
    b.add(new THREE.LineSegments(simpan(new THREE.EdgesGeometry(b.geometry)), simpan(new THREE.LineBasicMaterial({ color: 0xcfdcff }))));

    const t = new THREE.Mesh(simpan(new THREE.PlaneGeometry(1.2, 0.6)), simpan(new THREE.MeshBasicMaterial({ map: simpan(teksturTulisan(`${persen}%`)), transparent: true, toneMapped: false })));
    t.position.set(0, Math.max(0, tinggi / 2 - 0.27), 0.61);
    b.add(t);
    t.renderOrder = 5;
    b.userData.tulisan = t.material;
    proyek.add(b);
    return b;
  });
  const mBatang = cahaya(0xd9a56a, 0.45);
  const daunMuda = cahaya(0x6df0a4, 0.5);
  const daunTua = cahaya(0x3fdc9b, 0.36);
  const gumpal = (x, y, z, r, m) => { const d = mesh(simpan(new THREE.IcosahedronGeometry(r, 1)), m); d.position.set(x, y, z); d.rotation.set(x * 3, y * 2, z); return d; };
  const batang = (tinggi, a, b) => { const k = mesh(simpan(new THREE.CylinderGeometry(a, b, tinggi, 9)), mBatang); k.position.y = tinggi / 2; return k; };
  const tanah = mesh(simpan(new THREE.SphereGeometry(0.85, 20, 10, 0, 6.3, 0, 1.5)), bahan({ color: 0x7f8bb8 }));
  tanah.scale.y = 0.32;
  const daunTunas = [-1, 1].map((s) => { const d = mesh(simpan(new THREE.SphereGeometry(0.34, 14, 10)), daunMuda); d.scale.set(1, 0.22, 0.55); d.position.set(s * 0.3, 0.8 + (s > 0 ? 0.1 : 0), 0); d.rotation.z = s * 0.5; return d; });
  const tunas = new THREE.Group().add(batang(0.8, 0.05, 0.08), ...daunTunas);
  const muda = new THREE.Group().add(batang(1.5, 0.09, 0.15), gumpal(0, 1.9, 0, 0.72, daunMuda), gumpal(0.42, 1.5, 0.2, 0.42, daunMuda));
  const pohon = new THREE.Group().add(batang(2.2, 0.17, 0.3), gumpal(0, 3.4, 0, 1.12, daunTua), gumpal(-0.92, 2.72, 0.2, 0.82, daunMuda), gumpal(0.95, 2.8, 0.1, 0.86, daunTua), gumpal(0.15, 2.6, 0.75, 0.7, daunMuda));
  const mBuah = cahaya(0xffc21f, 0.3);
  const buah = [[-0.95, 2.6, 1], [0.3, 3.3, 1.1], [1.05, 2.75, 0.95], [-0.25, 4.1, 0.75], [0.55, 2.35, 1.35]].map(([x, y, z]) => { const h = new THREE.Mesh(gHati, mBuah); h.position.set(x, y, z); pohon.add(h); return h; });
  const kebun = new THREE.Group().add(tanah, tunas, muda, pohon);
  kebun.position.set(1.85, 0, 0.1);
  proyek.add(kebun);
  pancarkan(tunas, muda, pohon, ...anak);
  const riak = new THREE.Mesh(simpan(new THREE.RingGeometry(0.92, 1, 64)), simpan(new THREE.MeshBasicMaterial({ color: 0xffd98a, ...CAHAYA, side: THREE.DoubleSide, toneMapped: false })));
  riak.rotation.x = -Math.PI / 2;
  riak.position.set(1.85, 0.06, 0.1);
  proyek.add(riak);
  scene.add(proyek);
  await napas();

  // Foto bukti yang terbang dari proyek ke gembok
  const foto = new THREE.Group();
  const bingkai = mesh(simpan(new THREE.BoxGeometry(1.72, 1.44, 0.07)), bahan({ color: 0xffffff, emissive: 0x8899cc, emissiveIntensity: 0.25 }));
  const mFoto = simpan(new THREE.MeshBasicMaterial({ color: 0x3d7a5c, toneMapped: false }));
  const gambarFoto = new THREE.Mesh(simpan(new THREE.PlaneGeometry(1.52, 1.02)), mFoto);
  gambarFoto.position.set(0, 0.11, 0.04);
  const cap = new THREE.Mesh(simpan(new THREE.CircleGeometry(0.27, 28)), simpan(new THREE.MeshBasicMaterial({ color: 0x1fb573, toneMapped: false })));
  cap.position.set(0.68, -0.5, 0.06);
  const mCentang = simpan(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  for (const [x, y, p, r] of [[-0.075, -0.03, 0.15, -0.8], [0.045, 0.015, 0.27, 0.85]]) {
    const c = new THREE.Mesh(simpan(new THREE.PlaneGeometry(p, 0.055)), mCentang);
    c.position.set(x, y, 0.01);
    c.rotation.z = r;
    cap.add(c);
  }
  foto.add(bingkai, gambarFoto, cap);
  scene.add(foto);
  await muatRingan('/contoh/kecil/forest-regrowth.webp', true).then((t) => { mFoto.map = simpan(t); mFoto.color.set(0xffffff); }, () => {});

  // ─── JALUR ───
  // Titik-titik kecil di sepanjang lengkungan, menyala mengikuti hadiahnya
  const lengkungan = (a, b, naik) => new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).setY(Math.max(a.y, b.y) + naik), b);
  const MULUT = V(RUMAH.x, 3.5, 0);
  const jalan = { pergi: lengkungan(TELAPAK, MULUT, 2.4), keluar: lengkungan(MULUT, PROYEK.clone().add(V(-0.6, 1.5, 0.4)), 2.2) };
  const TITIK = 26;
  const gTitik = simpan(geometriBintang());
  const jejak = Object.fromEntries(Object.entries(jalan).map(([nama, k]) => {
    const m = new THREE.InstancedMesh(gTitik, simpan(new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide })), TITIK);
    const o = new THREE.Object3D();
    for (let i = 0; i < TITIK; i++) { k.getPoint((i + 1) / (TITIK + 1), o.position); o.scale.setScalar(i % 3 ? 0.075 : 0.13); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color(0x5068c8)); }
    m.frustumCulled = false;
    m.layers.enable(1);
    scene.add(m);
    return [nama, m];
  }));
  const REDUP = new THREE.Color(0x5068c8);
  const TERANG = new THREE.Color(EMAS);
  const c = new THREE.Color();
  const warnaiJejak = (nama, sampai, dari = 0) => {
    for (let i = 0; i < TITIK; i++) { const x = (i + 1) / (TITIK + 1); jejak[nama].setColorAt(i, c.lerpColors(REDUP, TERANG, x <= sampai && x >= dari ? 1 : 0)); }
    jejak[nama].instanceColor.needsUpdate = true;
  };

  // Batu bulan kecil yang melayang
  const gBatu = simpan(new THREE.IcosahedronGeometry(1, 0));
  const mBatu = bahan({ color: 0x8f9cc8, flatShading: true });
  const batuan = Array.from({ length: 9 }, (_, i) => {
    const b = mesh(gBatu, mBatu);
    b.userData = { y: -2.6 + acak(i + 3) * 3.4, i };
    b.position.set(-4.4 + i * 2.1 + acak(i) * 0.8, 0, -4 + acak(i + 11) * 3);
    b.scale.setScalar(0.1 + acak(i + 21) * 0.2);
    scene.add(b);
    return b;
  });

  // ─── GAMBAR ───
  const o = new THREE.Object3D();
  const p = V(0, 0, 0);
  const q = V(0, 0, 0);
  let [lebar, tinggi, hp] = [2, 1, false];
  const pandang = { x: 0, dekat: 0, mx: 0, my: 0 };
  const kursor = { x: 0, y: 0 };
  // Sasaran kamera: siapa yang sedang bercerita
  function sorot(t, akhir) {
    const kananan = akhir === 'gagal' ? -alun(t, GAGAL.pulang, GAGAL.sampai) : alun(t, TAHAP[0] - 0.2, TAHAP[0] + 2);
    const mula = alun(t, AWAL.lempar, AWAL.masuk);
    if (hp) {
      const diRumah = lerp(TELAPAK.x + 1.1, 0, mula);
      if (akhir === 'gagal') return lerp(diRumah, TELAPAK.x + 1.1, -kananan);
      // Di HP kameranya ikut foto bukti ke rumah, lalu ikut hatinya kembali ke proyek
      const mundur = [0, 1].reduce((n, i) => n + alun(t, TAHAP[i] + 3, TAHAP[i] + 4.1) * (1 - alun(t, TAHAP[i + 1] + 0.1, TAHAP[i + 1] + 1.8)), 0);
      return lerp(diRumah, PROYEK.x, kananan) - mundur * PROYEK.x * 0.8;
    }
    return lerp(-1.3, 0, mula) + kananan * 1.3;
  }

  function gambar(t, akhir, detik, langsung = false, d = 1 / 60) {
    const berhasil = akhir === 'berhasil';
    const reda = berhasil ? 1 : 1 - antara(t, GAGAL.goyang, GAGAL.goyang + 0.8);
    const apung = Math.sin(detik * 0.8) * 0.07;
    rumah.position.y = apung;
    proyek.position.y = PROYEK.y + Math.sin(detik * 0.7 + 2) * 0.08;
    batuan.forEach((b) => { b.position.y = b.userData.y + Math.sin(detik * 0.6 + b.userData.i) * 0.16; b.rotation.set(detik * 0.1 + b.userData.i, detik * 0.14, 0); });

    // Tangan mengulur saat memberi, mundur sedikit sesudahnya, dan maju lagi menerima hatinya kembali
    const pulang = berhasil ? 0 : alun(t, GAGAL.pulang, GAGAL.sampai);
    const ulur = alun(t, AWAL.ulur, 1.3) - 0.45 * alun(t, AWAL.lempar + 0.3, AWAL.masuk + 0.4) + 0.45 * pulang;
    const lambai = alun(t, 0.8, AWAL.lempar + 0.05) * (1 - alun(t, AWAL.lempar + 0.05, AWAL.lempar + 1.3));
    lengan.position.set(TELAPAK.x - 2.7 + ulur * 2.1, TELAPAK.y - 1.1 + apung * 0.6 - lambai * 0.22, TELAPAK.z);
    lengan.rotation.set(0.62, 0, 0.1 + lambai * 0.12);
    uTangan.waktu.value = detik;

    // Hati yang diikuti ceritanya
    const terbang = alun(t, AWAL.lempar, AWAL.masuk);
    const dalam = alun(t, AWAL.masuk - 0.45, AWAL.masuk + 0.6);
    const diTangan = V(lengan.position.x + 2.15, TELAPAK.y + 0.42 + Math.sin(detik * 1.7) * 0.06 + lambai * -0.1, TELAPAK.z);
    if (pulang > 0) {
      jalan.pergi.getPoint(1 - pulang, p);
      p.lerp(diTangan, halus((pulang - 0.62) / 0.38)).lerp(q.set(0, 1.1, 0.35), 1 - halus(pulang / 0.28));
    } else if (terbang > 0) {
      jalan.pergi.getPoint(terbang, p);
      p.lerp(diTangan, 1 - halus(terbang / 0.24)).lerp(q.set(0, 1.1 + apung, 0.35), dalam);
    } else p.copy(diTangan);
    const sisaHati = berhasil ? 1 - TAHAP.reduce((n, mulai, i) => n + (PORSI_HATI[i] / 100) * alun(t, mulai, mulai + 1.7), 0) : 1;
    const detak = 1 + Math.max(0, Math.sin(detik * 4.2)) ** 6 * 0.1;
    const besar = lerp(0.62, 0.5, dalam) * (pulang > 0 ? lerp(1, 1.24, pulang) : 1) * pegas(t, -0.2, 0.9) * detak * Math.cbrt(Math.max(0, sisaHati));
    hatiku.visible = besar > 0.02;
    hatiku.position.copy(p);
    hatiku.scale.setScalar(Math.max(0.001, besar));
    hatiku.rotation.set(0, Math.sin(detik * 0.9) * 0.45 + (terbang * (1 - dalam) + pulang) * Math.PI * 2, 0);
    haloHati.position.copy(p).z -= 0.3;
    haloHati.scale.setScalar(besar * 5);
    warnaiJejak('pergi', pulang > 0 ? 1 : terbang, pulang > 0 ? 1 - pulang : 0);

    // Hati dari pemberi lain: datang satu per satu, menumpuk, lalu keluar menurut tahapnya
    const masukN = Math.round((N * ISI[akhir]) / 100);
    for (let i = 0; i < N; i++) {
      const mulai = AWAL.masuk - 0.2 + (i / masukN) * (AWAL.putus - AWAL.masuk - 1.3);
      const k = i < masukN ? alun(t, mulai, mulai + 1.5) : 0;
      let s = 0.27 * Math.min(1, k * 4);
      const rumahnya = tumpuk[i];
      p.lerpVectors(datangDari[i], rumahnya, k);
      p.x = lerp(datangDari[i].x, rumahnya.x, halus(k * 1.5));
      p.z = lerp(datangDari[i].z, rumahnya.z, halus(k * 1.5));
      if (berhasil) {
        const g = giliran[i];
        const kel = alun(t, TAHAP[g] + acak(i + 5) * 0.75, TAHAP[g] + 1.55 + acak(i + 5) * 0.75);
        if (kel > 0) {
          jalan.keluar.getPoint(kel, q);
          q.y += Math.sin(i * 2.3) * 0.3 * Math.sin(kel * 3.14);
          q.z += Math.cos(i * 1.9) * 0.4 * Math.sin(kel * 3.14);
          const a = anak[g].position;
          q.lerp(o.position.set(PROYEK.x + a.x, PROYEK.y + a.y * 2 + 0.2, a.z), halus((kel - 0.45) / 0.55));
          p.lerp(q, halus(kel / 0.34));
          s *= 1 - halus((kel - 0.86) / 0.14);
        }
      } else if (t > GAGAL.pulang) {
        const kel = alun(t, GAGAL.pulang + acak(i + 5) * 0.9, GAGAL.pulang + 2.2 + acak(i + 5) * 0.9);
        p.lerp(datangDari[i], kel);
        p.y += Math.sin(kel * 3.14) * 1.2;
        s *= 1 - halus((kel - 0.7) / 0.3);
      }
      o.position.copy(p);
      o.position.y += apung;
      o.rotation.set((acak(i + 60) - 0.5) * 0.9, acak(i + 70) * 6 + (k < 1 ? detik * 2 : 0), (acak(i + 80) - 0.5) * 1.1);
      o.scale.setScalar(Math.max(0.0001, s));
      o.updateMatrix();
      lain.setMatrixAt(i, o.matrix);
    }
    lain.instanceMatrix.needsUpdate = true;

    // Rumah: isinya menyala, lalu gembok dan atapnya terbuka. Kalau gagal, gemboknya bergetar tetapi tidak pernah terbuka.
    const terisi = antara(t, AWAL.masuk, AWAL.putus);
    const buka = berhasil ? pegas(t, AWAL.putus - 0.1, AWAL.putus + 0.6) * (t > AWAL.putus - 0.1 ? 1 : 0) : 0;
    const goyang = berhasil ? 0 : Math.sin(t * 34) * 0.13 * (lurus(t, GAGAL.goyang, GAGAL.goyang + 0.1) - lurus(t, GAGAL.goyang + 0.6, GAGAL.goyang + 1));
    // Atapnya menutup lagi di antara tahap, dan baru terbuka setelah buktinya sampai
    const celah = berhasil ? TAHAP.reduce((n, mulai) => n + alun(t, mulai - 0.55, mulai + 0.35) * (1 - alun(t, mulai + 1.9, mulai + 2.9)), 0) : alun(t, GAGAL.pulang - 0.6, GAGAL.pulang + 0.3) * (1 - alun(t, GAGAL.sampai - 0.7, GAGAL.sampai + 0.4));
    atap.forEach((a) => { a.rotation.z = a.userData.tutup - a.userData.s * celah * 1.25; });
    bulatan.position.set(0, 4.5 + celah * 0.75 + Math.sin(detik * 1.3) * 0.05, 0);
    haloBulatan.position.copy(bulatan.position);
    const terkunci = berhasil ? Math.max(0, Math.min(1, buka)) * Math.min(1, celah + (t > TAHAP[2] + 1 ? 1 : 0)) : 0;
    kait.rotation.y = terkunci * 0.9;
    kait.position.y = 0.42 + terkunci * 0.2;
    gembok.rotation.z = goyang;
    gembok.position.y = 0.95;
    const isi = terisi * Math.max(0, sisaHati) * reda;
    lampuRumah.intensity = 26 * isi + 4;
    mSinar.color.setHex(0xffc860).multiplyScalar(0.14 + isi * 0.75);
    const sampai = berhasil ? [0, 1].reduce((n, i) => n + alun(t, TAHAP[i] + 3.65, TAHAP[i] + 4) * (1 - alun(t, TAHAP[i] + 4, TAHAP[i] + 5)), 0) + antara(t, AWAL.putus - 0.1, AWAL.putus + 0.15) * (1 - antara(t, AWAL.putus + 0.15, AWAL.putus + 0.9)) : 0;
    haloGembok.scale.setScalar(0.001 + sampai * 4.6);

    // Proyek: tangganya menyala, lalu tanamannya tumbuh satu tingkat tiap tahap
    const tumbuh = TAHAP.map((mulai) => (berhasil && t > mulai + 1.5 ? pegas(t, mulai + 1.5, mulai + 2.9) : 0));
    const hidup = berhasil ? lurus(t, TAHAP[0] + 1, TAHAP[2] + 2.6) : 0;
    bulanProyek.material.color.lerpColors(KERING, HIJAU, hidup);
    anak.forEach((b, i) => {
      const nyala = berhasil ? alun(t, TAHAP[i] + 0.9, TAHAP[i] + 2) : 0;
      const m = b.material.uniforms;
      m.warna.value.lerpColors(MATI, NYALA, nyala);
      m.putih.value = lerp(0.12, 0.5, nyala);
      m.alfa.value = lerp(0.42, 1, nyala);
      b.userData.tulisan.color.lerpColors(PUTIH, TINTA, nyala);
    });
    const ayun = Math.sin(detik * 1.1) * 0.025;
    [tunas, muda, pohon].forEach((x, i) => {
      const s = Math.max(0, tumbuh[i]) * (i < 2 ? 1 - Math.min(1, Math.max(0, tumbuh[i + 1]) * 1.6) : 1);
      x.visible = s > 0.01;
      x.scale.setScalar(Math.max(0.001, s * (i === 2 ? 0.94 : 1)));
      x.rotation.z = ayun * (1 + i * 0.3);
    });
    buah.forEach((h, i) => { h.scale.setScalar(Math.max(0.001, 0.19 * (berhasil && t > TAHAP[2] + 2.5 ? pegas(t, TAHAP[2] + 2.5 + i * 0.16, TAHAP[2] + 3.5 + i * 0.16) * (t > TAHAP[2] + 2.5 + i * 0.16 ? 1 : 0) : 0))); h.rotation.y = Math.sin(detik + i) * 0.5; });
    const [baru] = berhasil ? TAHAP.filter((m) => t > m + 1.5 && t < m + 3.4) : [];
    const rk = baru ? 1 - (1 - lurus(t, baru + 1.5, baru + 3.4)) ** 2 : 0;
    riak.scale.setScalar(0.4 + rk * 3);
    riak.material.color.setHex(0xffd98a).multiplyScalar(rk ? (1 - rk) * 1.1 : 0);
    const keluarK = berhasil ? Math.max(...TAHAP.map((m) => (t > m && t < m + 2.2 ? alun(t, m, m + 2) : 0)), t > TAHAP[2] + 2 ? 1 : 0) : 0;
    warnaiJejak('keluar', keluarK);

    // Foto bukti: muncul di proyek, dilihat sebentar, lalu terbang ke gembok
    const giliranFoto = berhasil ? [0, 1].find((i) => t > TAHAP[i] + 2.4 && t < TAHAP[i] + 4) : undefined;
    foto.visible = giliranFoto !== undefined;
    if (foto.visible) {
      const mulai = TAHAP[giliranFoto];
      const k = alun(t, mulai + 2.95, mulai + 3.95);
      p.set(PROYEK.x - 1, 3.15, 1.9);
      q.set(RUMAH.x + 0.1, 1.2, 1.9);
      foto.position.lerpVectors(p, q, k).y += Math.sin(k * 3.14) * 1.3;
      foto.scale.setScalar(pegas(t, mulai + 2.4, mulai + 3) * (1 - 0.82 * halus((k - 0.55) / 0.45)));
      foto.rotation.set(0, Math.sin(k * 3.14) * -0.5, 0.06 - k * 0.2);
    }

    // ─── KAMERA ───
    const lekat = langsung ? 1 : 1 - Math.exp(-d * 2.6);
    const ikut = 1 - Math.exp(-d * 3);
    pandang.x += (sorot(t, akhir) - pandang.x) * lekat;
    pandang.mx += (kursor.x - pandang.mx) * ikut;
    pandang.my += (kursor.y - pandang.my) * ikut;
    const rasio = lebar / tinggi;
    // Jaraknya dihitung supaya lebar panggung yang perlu terlihat selalu muat
    const muat = hp ? 8.4 : 26.5;
    const tanFov = Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
    const jarak = Math.max(muat / (2 * tanFov * rasio), 9 / (2 * tanFov));
    const pusat = hp ? pandang.x : pandang.x * 0.5;
    kamera.position.set(pusat + pandang.mx * 3.4 + (hp ? 0 : pandang.x * 0.4), 1.3 + jarak * 0.2 - pandang.my * 1.6, jarak * 0.98);
    kamera.lookAt(pusat, 1.75, 0);
    pancaran.ambil(scene, kamera);
    renderer.render(scene, kamera);
    pancaran.tampil(1);
  }

  let tajam = 1;
  function ukur() {
    lebar = canvas.clientWidth || 2;
    tinggi = canvas.clientHeight || 1;
    hp = lebar < 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2, Math.max(1, Math.sqrt(2.2e6 / (lebar * tinggi)))) * tajam);
    renderer.setSize(lebar, tinggi, false);
    kamera.aspect = lebar / tinggi;
    kamera.updateProjectionMatrix();
    pancaran.ukur(lebar, tinggi);
  }
  ukur();

  // Shader dan bentuknya dikirim ke kartu grafis sekarang, saat panggungnya belum terlihat
  await napas();
  if (!signal.aborted) await pancaran.siapkan(scene, kamera);
  for (const t of [TAHAP[0] + 3.2, LAMA.berhasil - 1, 0]) {
    await napas();
    if (signal.aborted) { bersihkan(); return null; }
    gambar(t, 'berhasil', 0, true, 0);
  }
  // Posisi label HTML di atas rumah dan proyek
  const kelayar = (v) => { p.copy(v).project(kamera); return [(p.x * 0.5 + 0.5) * lebar, (0.5 - p.y * 0.5) * tinggi]; };

  return {
    gambar, ukur,
    // Untuk perangkat yang belum sanggup: gambarnya dibuat sedikit lebih kecil
    ringankan() {
      if (tajam > 0.75) { tajam *= 0.87; ukur(); }
      return tajam > 0.75;
    },
    kursor(x, y) { kursor.x = x; kursor.y = y; },
    label: () => ({ rumah: kelayar(q.set(RUMAH.x, 5.75, 0)), proyek: kelayar(q.set(PROYEK.x + 0.6, 5.35, 0)) }),
    info: () => ({ panggilan: renderer.info.render.calls, segitiga: renderer.info.render.triangles }),
    hentikan: bersihkan,
  };
}
