// Bumi dari foto satelit yang ditopang sepasang tangan cahaya, lalu menjadi globe berisi semua kampanye.
import * as THREE from 'three';
import { WARNA_KATEGORI } from '@/lib/konfigurasi';
import { R, RAD, kePosisi, muatGambar, muatRingan } from './dasar';
import { buatLangit } from './langit';
import { buatPancaran } from './pancaran';
import { LAMA_PEMBUKA, buatPembuka } from './pembuka';
import { BUMI_F, BUMI_V, UDARA_F, buatBintang, buatButir, gabungPeta } from './permukaan';
import { buatSerbuk } from './serbuk';
import { buatTangan, muatTangan } from './tangan';

const FOV = 30;
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const kosong = () => {};

// polos: hanya globe yang bisa diputar dan ditunjuk, tanpa tangan, pembuka, dan foto (untuk formulir kampanye).
// signal dibatalkan saat pengunjung sudah pindah halaman.
export async function buatBumi({
  canvas, kampanye, letak, signal: batal, diam = false, polos = false, denganPembuka = true,
  saatPilih = kosong, saatTunjuk = kosong, saatGeser = kosong, saatGambar = kosong, saatPembuka = kosong, saatFoto = kosong, ukuranFoto = () => ({ lebar: 300, tali: 60 }),
}) {
  const hp = window.innerWidth < 760;
  const [siang, malam, awan, relief, bentuk] = await Promise.all([
    muatGambar('/bumi/day-s.webp', true), muatGambar('/bumi/night-s.webp'), muatGambar('/bumi/cloud-s.webp'), muatGambar('/bumi/relief.webp'),
    polos ? null : muatTangan('/bumi/hand.json'),
  ]);
  if (batal.aborted) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // Layar besar beresolusi tinggi dibatasi sekitar 2,6 juta piksel, supaya tetap ringan
  let rapat = Math.min(window.devicePixelRatio, hp ? 1.75 : 2, Math.max(1, Math.sqrt(2.6e6 / (window.innerWidth * window.innerHeight))));
  const selesai = new AbortController();
  const { signal } = selesai;
  const scene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(FOV, 1, 0.3, 200);

  const butiran = buatButir();
  const paket = gabungPeta(renderer, relief, malam);
  const rinci = { value: 0 };           // seberapa halus permukaannya digambar
  const kerapatan = { value: rapat };   // dipakai bersama semua titik cahaya
  const surya = { value: new THREE.Vector3(0, 1, 0) };
  const redup = { value: 0 };
  const jadi = { value: 1 };
  const udara = { value: 0 };
  const ATAS = new THREE.Vector3(0, 1, 0);
  const pantul = { value: new THREE.Vector4(0, -1, 0, 0) };
  const geser = { value: 0 };
  const bola = new THREE.SphereGeometry(R, hp ? 128 : 224, hp ? 80 : 144);
  const peta = { siang: { value: siang }, paket: { value: paket.texture }, awan: { value: awan } };
  scene.add(new THREE.Mesh(bola, new THREE.ShaderMaterial({
    vertexShader: BUMI_V, fragmentShader: BUMI_F,
    uniforms: { jadi, atas: { value: ATAS }, ...peta, butiran: { value: butiran }, pantul, surya, redup, geser, rinci },
  })));

  // Foto berukuran penuh baru diunduh saat pengunjung menuju globe, karena baru di sana detailnya terlihat.
  // Dipasang satu per satu di sela waktu luang, supaya gerakannya tidak tersendat.
  const isian = [siang, malam, awan, relief, paket];
  let ditajamkan = hp || polos || diam;
  const luang = () => new Promise((ya) => { (window.requestIdleCallback ?? setTimeout)(ya, { timeout: 1500 }); });
  async function tajamkan() {
    if (ditajamkan) return;
    ditajamkan = true;
    for (const nama of ['day', 'cloud', 'night']) {
      const t = await muatRingan(`/bumi/${nama}.webp`, nama === 'day').catch(() => null);
      if (t) await luang();
      if (!t || signal.aborted) { t?.dispose(); return; }
      isian.push(t);
      renderer.initTexture(t);
      if (nama === 'day') peta.siang.value = t;
      else if (nama === 'cloud') peta.awan.value = t;
      else { const p = gabungPeta(renderer, relief, t); isian.push(p); peta.paket.value = p.texture; }
    }
  }
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.5, 64, 48), new THREE.ShaderMaterial({
    vertexShader: BUMI_V, fragmentShader: UDARA_F, uniforms: { surya, redup: udara }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  })));
  // Formulir kampanye cukup memakai bintang saja
  const langit = polos ? null : buatLangit(renderer, hp, butiran, kerapatan);
  if (langit) scene.add(langit.benda);
  const bintang = buatBintang(kerapatan);
  scene.add(bintang);
  const tangan = polos ? null : buatTangan(bentuk, hp, kerapatan);
  if (tangan) scene.add(tangan);
  // Bumi yang tidak terlihat: menahan pancaran supaya jari di belakangnya tidak tembus
  const penahan = new THREE.Mesh(bola, new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', blending: THREE.NoBlending }));
  penahan.layers.set(1);
  scene.add(penahan);
  const pancaran = polos ? null : buatPancaran(renderer);
  const pembuka = diam || polos || !denganPembuka ? null : buatPembuka(bentuk, siang.image, malam.image, hp, kerapatan, ATAS);
  if (pembuka) { scene.add(pembuka.bumi, pembuka.gelombang); tangan.children.forEach((t, i) => t.add(pembuka.tangan[i])); }
  let detik = pembuka ? 0 : 99;       // umur adegan pembuka
  let cepat = 1;

  // ─── PROYEK ───
  // Setiap proyek adalah pilar cahaya di lokasi aslinya. Fotonya ditampilkan halaman di ujung pilar yang dipilih.
  const bidang = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0);
  const lempeng = new THREE.PlaneGeometry(2, 2);
  const proyek = [];
  const Z = new THREE.Vector3(0, 0, 1);
  function pasang(k) {
    const arah = kePosisi(k.bujur, k.lintang);
    const u = { warna: { value: new THREE.Color(WARNA_KATEGORI[k.kategori]) }, arah: { value: arah }, ukuran: { value: new THREE.Vector2(0.1, 1) }, kuat: { value: 0 }, waktu: { value: 0 }, aktif: { value: 0 } };
    const l = { ...k, arah, u, muncul: 0, x: 0, y: 0 };
    l.pilar = new THREE.Mesh(bidang, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, side: THREE.DoubleSide,
      // Pilar selalu menghadap kamera, tapi tetap tegak lurus dari permukaan bumi
      vertexShader: `
        uniform vec3 arah; uniform vec2 ukuran; varying vec2 v;
        void main() {
          vec3 b = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          vec3 sisi = normalize(cross(arah, cameraPosition - b));
          v = vec2(position.x, position.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(b + sisi * position.x * ukuran.x + arah * position.y * ukuran.y, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 warna; uniform float kuat; uniform float waktu; varying vec2 v;
        void main() {
          float x = abs(v.x), naik = 1.0 - v.y;
          float inti = exp(-x * x * 90.0), pijar = exp(-x * x * 9.0) * 0.42;
          float k = (inti + pijar) * pow(naik, 1.25) * smoothstep(1.0, 0.86, x);
          k *= 0.86 + 0.14 * sin(v.y * 16.0 - waktu * 3.0);
          gl_FragColor = vec4(mix(warna, vec3(1.0), inti * 0.55), 1.0) * k * kuat;
        }`,
    }));
    l.kaki = new THREE.Mesh(lempeng, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
      vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 warna; uniform float kuat; uniform float waktu; uniform float aktif; varying vec2 v;
        void main() {
          float r = length(v), t = fract(waktu * 0.45);
          float k = exp(-r * r * 60.0) * 1.6 + exp(-r * r * 9.0) * 0.45;
          k += aktif * smoothstep(0.045, 0.0, abs(r - t * 0.92)) * (1.0 - t);
          gl_FragColor = vec4(mix(warna, vec3(1.0), exp(-r * r * 90.0)), 1.0) * k * kuat * smoothstep(1.0, 0.8, r);
        }`,
    }));
    l.pilar.position.copy(arah).multiplyScalar(R * 1.001);
    l.kaki.position.copy(arah).multiplyScalar(R * 1.003);
    l.kaki.quaternion.setFromUnitVectors(Z, arah);
    l.pilar.frustumCulled = false;
    l.pilar.renderOrder = 4;
    l.kaki.renderOrder = 3;
    scene.add(l.pilar, l.kaki);
    proyek.push(l);
    return proyek.length - 1;
  }
  kampanye.forEach(pasang);

  // ─── FOTO ───
  // kosong -> kumpul -> utuh -> buyar -> awan -> kumpul (foto berikutnya), atau utuh -> pulang ke titik cahayanya
  const serbuk = diam || polos ? null : buatSerbuk(hp, kerapatan);
  if (serbuk) scene.add(serbuk.titik, serbuk.cahaya);
  const gambarFoto = new Map();
  function siapkanFoto(l) {
    if (!l || !serbuk) return null;
    let g = gambarFoto.get(l.foto);
    if (!g) {
      g = { tekstur: null };
      gambarFoto.set(l.foto, g);
      muatRingan(l.foto, true).then((t) => { t.wrapS = THREE.ClampToEdgeWrapping; g.tekstur = t; }, () => {
        const c = new THREE.Color(WARNA_KATEGORI[l.kategori]).multiplyScalar(110);
        g.tekstur = new THREE.DataTexture(new Uint8Array([c.r, c.g, c.b, 255]), 1, 1);
        g.tekstur.needsUpdate = true;
      });
    }
    return g.tekstur;
  }
  const foto = { tahap: 'kosong', i: -1, t: 0, tampil: false, x: 0, y: 0 };
  const tampilkanFoto = (ya) => { if (foto.tampil !== ya) { foto.tampil = ya; saatFoto(ya, foto.i); } };
  function aturFoto(dt, t, dekat, sisa) {
    const l = proyek[dipilih];
    const tiba = dekat > 0.62 && sisa < 7 && l.depan;
    const jauh = tuju.z < 0.5 || kini.p < 0.7;
    if (diam) { foto.i = dipilih; tampilkanFoto(tiba); return; }
    const siap = siapkanFoto(l);
    const u = serbuk.u;
    const { lebar, tali } = ukuranFoto();
    const mulai = (tahap) => { foto.tahap = tahap; foto.t = 0; };
    const pakai = (dariTitik) => {
      u.lama.value = u.baru.value || siap;
      u.rasioLama.value = u.rasioBaru.value;
      u.baru.value = siap;
      u.rasioBaru.value = siap.image.width / siap.image.height;
      if (dariTitik) { u.lama.value = siap; u.rasioLama.value = u.rasioBaru.value; }
      u.sumber.value = dariTitik ? 1 : 0;
      foto.i = dipilih;
      u.warna.value.set(WARNA_KATEGORI[l.kategori]);
      mulai('kumpul');
    };
    foto.t += dt;
    const m = foto.tahap;
    if (m === 'kosong') { if (tiba && siap) pakai(true); }
    else if (m === 'kumpul') {
      u.susun.value = Math.min(1, foto.t / (u.sumber.value ? 1.25 : 1.05));
      u.campur.value = 1;
      if (u.susun.value >= 1) { mulai('utuh'); tampilkanFoto(true); }
      else if (jauh) mulai('padam');
    } else if (m === 'utuh') {
      if (jauh) { u.sumber.value = 1; tampilkanFoto(false); mulai('pulang'); }
      else if (foto.i !== dipilih) {
        const d = l.x - foto.x;
        const n = Math.hypot(d, l.y - foto.y) || 1;
        u.angin.value.set(l.depan ? d / n : Math.sign(tuju.bujur - kini.bujur) || 1, l.depan ? (l.y - foto.y) / n : -0.15);
        u.sumber.value = 0;
        tampilkanFoto(false);
        mulai('buyar');
      }
    } else if (m === 'buyar') {
      u.susun.value = Math.max(0, 1 - foto.t / 0.85);
      u.lama.value = u.baru.value; u.rasioLama.value = u.rasioBaru.value;
      if (u.susun.value <= 0) mulai('awan');
    } else if (m === 'awan') {
      if (jauh) mulai('padam'); else if (tiba && siap) pakai(false);
    } else if (m === 'pulang') {
      u.susun.value = Math.max(0, 1 - foto.t / 0.8);
      if (u.susun.value <= 0) mulai('kosong');
    } else if (m === 'padam') {
      u.pudar.value = Math.max(0, 1 - foto.t / 0.4);
      if (u.pudar.value <= 0) mulai('kosong');
    }
    if (foto.tahap !== 'padam') u.pudar.value = 1;
    // Awan titiknya menunggu di tempat foto, sementara bumi berputar di bawahnya
    const milik = proyek[foto.i];
    if (milik && ['kumpul', 'utuh', 'pulang'].includes(foto.tahap)) {
      const [x, y] = [milik.x, milik.y];
      const ikut = foto.tahap === 'kumpul' && !u.sumber.value ? Math.min(1, foto.t * 2.2) : 1;
      foto.x += (x - foto.x) * ikut; foto.y += (y - foto.y) * ikut;
    }
    u.pusat.value.set(foto.x, foto.y - tali - lebar / 3);
    u.asal.value.set(foto.x, foto.y);
    u.ukuran.value.set(lebar, lebar / 1.5);
    u.layar.value.set(w, h);
    u.waktu.value = t;
    // Setelah foto aslinya tampil, titiknya tidak perlu digambar lagi
    serbuk.titik.visible = foto.tahap !== 'kosong' && !(foto.tahap === 'utuh' && foto.t > 0.35);
    serbuk.cahaya.visible = serbuk.titik.visible && foto.tahap !== 'utuh';
  }

  // ─── KAMERA ───
  const kini = { bujur: 100, lintang: 14, z: 0, p: 0 };
  const tuju = { bujur: 100, lintang: 14, z: 0, p: 0 };
  if (polos) kini.p = tuju.p = 1;
  let dipilih = 0;
  let menunjuk = false;
  let satuan = 1;
  let jarak = 20;
  let tempat = [];
  let w = 1;
  let h = 1;
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const S = new THREE.Vector3();
  const M = new THREE.Vector3();
  const kursor = { x: 0, y: 0, hx: 0, hy: 0 };
  const dekatkan = (dari, ke) => dari + ((((ke - dari) % 360) + 540) % 360) - 180;
  function lihat(bujur, lintang, z) {
    tuju.bujur = dekatkan(kini.bujur, bujur);
    tuju.lintang = clamp(lintang, -70, 75);
    if (z !== undefined) tuju.z = z;
    if (diam) { Object.assign(kini, tuju); gambar(0, 1); }
  }

  // Arah matahari menurut kamera: dari samping saat pembuka, lebih ke depan saat memilih proyek
  const MATAHARI = [[-0.62, 0.52, 0.50], [-0.46, 0.44, 0.78]].map((v) => new THREE.Vector3(...v).normalize());

  function aturKamera() {
    const B = smoothstep(kini.p, 0.22, 0.8);        // bumi di tangan -> globe interaktif
    const sisa = Math.hypot(tuju.bujur - kini.bujur, tuju.lintang - kini.lintang);
    const z = kini.z * B * (1 - 0.8 * smoothstep(sisa, 8, 60));
    const dekat = z * z * (3 - 2 * z);
    const [a0, a1] = tempat;
    const r = Math.exp(lerp(Math.log(a0.r), Math.log(a1.r), B));
    kamera.setViewOffset(w, h, w / 2 - lerp(a0.x, a1.x, B), h / 2 - lerp(a0.y, a1.y, B) - dekat * h * (hp ? 0.09 : 0.15), w, h);      // saat dekat, ada ruang untuk foto di atasnya
    kamera.updateProjectionMatrix();
    const jauh = R / Math.sin(Math.atan(r / satuan));
    kePosisi(kini.bujur, kini.lintang, 1, N);
    S.set(0, -1, 0).addScaledVector(N, N.y).normalize();
    const miring = lerp(lerp(4, 16, B), 50, dekat) * RAD;
    T.copy(N).multiplyScalar(R * smoothstep(z, 0, 0.7));
    jarak = Math.exp(lerp(Math.log(jauh), Math.log(hp ? 8 : 7), dekat));
    kamera.position.copy(T).addScaledVector(N, Math.cos(miring) * jarak).addScaledVector(S, Math.sin(miring) * jarak);
    kamera.up.copy(S).negate();
    kamera.lookAt(T);
    kamera.rotateY(-kursor.hx * 0.012);
    kamera.rotateX(-kursor.hy * 0.012);
    kamera.updateMatrixWorld();
    surya.value.copy(MATAHARI[0]).lerp(MATAHARI[1], B).normalize().applyQuaternion(kamera.quaternion);
    return { B, dekat, sisa };
  }

  function ukurUlang() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(rapat);
    kerapatan.value = rapat;
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    satuan = h / 2 / Math.tan((FOV * RAD) / 2);
    tempat = letak(w, h);      // { x, y, r } bumi di layar untuk pembuka dan globe
    pancaran?.ukur(w, h);
    if (diam) gambar(0, 1);
  }

  const q = new THREE.Vector3();
  function gambar(t, dt) {
    const e = (k) => (diam ? 1 : 1 - Math.exp(-dt * k));
    kini.p += (tuju.p - kini.p) * e(5);
    if (kini.p < 0.5 && !diam) { tuju.bujur += dt * 1.6; if (tuju.z) tuju.z = 0; }     // berputar pelan selama cerita
    kini.bujur += (tuju.bujur - kini.bujur) * e(3);
    kini.lintang += (tuju.lintang - kini.lintang) * e(3);
    kini.z += (tuju.z - kini.z) * e(2.6);
    kursor.hx += (kursor.x - kursor.hx) * e(3);
    kursor.hy += (kursor.y - kursor.hy) * e(3);
    // ─── Adegan pembuka: galaksi -> tangan -> tangan menyala -> pusaran naik -> bumi ───
    const main = detik < LAMA_PEMBUKA;
    let kilat = 0;
    if (main) {
      detik += dt * cepat;
      const k = (a, b) => smoothstep(detik, a, b);
      pembuka.u.waktu.value = detik;
      pembuka.u.kumpul.value = clamp((detik - 0.1) / 1.9, 0, 1);
      pembuka.u.pudar.value = 1 - k(1.9, 2.5);
      pembuka.u.naik.value = clamp((detik - 1.95) / 1.75, 0, 1);
      pembuka.u.pudarBumi.value = 1 - k(3.2, 4.0);
      penahan.visible = jadi.value > 0.2;
      redup.value = k(1.75, 2.15);
      kilat = k(1.75, 2.0) * (1 - k(2.0, 2.9)) * 2.1 + k(3.45, 3.65) * (1 - k(3.65, 4.6)) * 0.7;
      jadi.value = clamp((detik - 2.95) / 1.15, 0, 1);
      udara.value = k(3.35, 4.2);
      const g = clamp((detik - 3.5) / 1.5, 0, 1);
      pembuka.gelombang.visible = g > 0 && g < 1;
      pembuka.gelombang.material.uniforms.t.value = g;
      pembuka.gelombang.quaternion.copy(kamera.quaternion);
      pembuka.kanan.setFromMatrixColumn(kamera.matrixWorld, 0);
      if (detik >= LAMA_PEMBUKA) { pembuka.buang(); penahan.visible = true; Object.assign(redup, { value: 1 }); jadi.value = udara.value = 1; }
      saatPembuka(detik);
    } else { redup.value = 1; udara.value = 1; }
    geser.value = t * 0.00045;
    const { B, dekat, sisa } = aturKamera();
    rinci.value = polos ? 0 : smoothstep(dekat, 0.02, 0.45);

    // Tangan selalu di bawah layar menurut kamera, dan turun saat kamera mendekat
    const pergi = smoothstep(dekat, 0, 0.5);
    const turun = Math.max(pergi, hp ? B : 0);        // di HP tempatnya dipakai kartu proyek
    const nyala = redup.value * (1 - turun);
    ATAS.set(0, 1, 0).applyQuaternion(kamera.quaternion);
    if (tangan) {
      tangan.visible = nyala > 0.01 || main;
      for (const t of tangan.children) t.children[0].visible = nyala > 0.01;
      tangan.quaternion.copy(kamera.quaternion);
      tangan.position.set(0, -12.3 - turun * 9 + Math.sin(t * 0.7) * 0.07, -6.5).applyQuaternion(kamera.quaternion);
      tangan.userData.u.nyala.value = nyala;
      tangan.userData.u.waktu.value = t;
      M.set(0, -0.93, 0.36).applyQuaternion(kamera.quaternion);
      pantul.value.set(M.x, M.y, M.z, nyala * 0.85);
    }
    bintang.material.uniforms.waktu.value = t;
    langit?.atur({ lebar: w, tinggi: h, t, dt, B, dekat, bujur: kini.bujur, lintang: kini.lintang, kursor, cahaya: main ? smoothstep(detik, 2.9, LAMA_PEMBUKA) : 1 });

    proyek.forEach((l, i) => {
      const pilih = i === dipilih;
      l.muncul += ((B > 0.35 ? 1 : 0) - l.muncul) * e(2.2 + (i % 7) * 0.4);
      q.copy(l.pilar.position);
      M.copy(kamera.position).sub(q);
      const d = M.length();
      l.depan = M.dot(l.arah) / d > 0;
      q.project(kamera);
      l.x = ((q.x + 1) / 2) * w;
      l.y = ((1 - q.y) / 2) * h;
      const px = d / satuan;                         // besar satu piksel di lokasi itu
      const besar = lerp(1, 1.5, dekat) * (hp ? 0.8 : 1);
      l.u.ukuran.value.set(px * (pilih ? 38 : 28) * besar, px * (44 + Math.min(l.persen, 100) * 1.0) * besar * (pilih ? 1.35 : 1) * l.muncul);
      l.kaki.scale.setScalar(px * (pilih ? 58 : 34) * besar);
      l.u.kuat.value = l.muncul * (pilih ? 1.9 : 1.5);
      l.u.aktif.value = pilih ? 1 : 0;
      l.u.waktu.value = t + i;
      l.pilar.visible = l.kaki.visible = l.muncul > 0.01;
    });

    if (proyek[dipilih] && !polos) aturFoto(dt, t, dekat, sisa);
    const pancar = tangan?.visible || main || serbuk?.cahaya.visible;
    if (pancar) pancaran.ambil(scene, kamera);
    renderer.render(scene, kamera);
    if (pancar) pancaran.tampil(Math.max(nyala, main ? 0.8 : 0, serbuk?.cahaya.visible ? 0.75 : 0) * (1 + kilat));
    saatGambar({ p: kini.p, B, dekat, titik: proyek[dipilih] });
  }

  // ─── SENTUHAN ───
  const sinar = new THREE.Raycaster();
  const permukaan = new THREE.Sphere(new THREE.Vector3(), R);
  function titikBumi(ev) {
    const k = canvas.getBoundingClientRect();
    sinar.setFromCamera(new THREE.Vector2(((ev.clientX - k.left) / k.width) * 2 - 1, 1 - ((ev.clientY - k.top) / k.height) * 2), kamera);
    const p = sinar.ray.intersectSphere(permukaan, new THREE.Vector3());
    return p && { lintang: Math.asin(p.y / R) / RAD, bujur: Math.atan2(-p.z, p.x) / RAD };
  }
  function proyekDi(ev) {
    const k = canvas.getBoundingClientRect();
    let terbaik = -1;
    let batas = hp ? 34 : 28;
    proyek.forEach((l, i) => {
      if (!l.depan) return;
      const d = Math.hypot(ev.clientX - k.left - l.x, ev.clientY - k.top - l.y);
      if (d < batas) { batas = d; terbaik = i; }
    });
    return terbaik;
  }
  const aktif = () => kini.p > 0.75;
  let tarik = null;
  canvas.addEventListener('pointerdown', (ev) => {
    if (!aktif()) return;
    tarik = { x: ev.clientX, y: ev.clientY, total: 0 };
    canvas.setPointerCapture(ev.pointerId);
  }, { signal });
  canvas.addEventListener('pointermove', (ev) => {
    if (!tarik) {
      if (ev.pointerType === 'mouse') canvas.style.cursor = !aktif() ? 'default' : menunjuk ? 'crosshair' : proyekDi(ev) >= 0 ? 'pointer' : 'grab';
      return;
    }
    const dx = ev.clientX - tarik.x;
    const dy = ev.clientY - tarik.y;
    tarik.x = ev.clientX;
    tarik.y = ev.clientY;
    tarik.total += Math.abs(dx) + Math.abs(dy);
    if (tarik.total < 6) return;
    canvas.style.cursor = 'grabbing';
    const perPiksel = ((jarak - R * (1 - smoothstep(kini.z, 0, 0.7))) / satuan / R) * 57.3;
    tuju.bujur -= (dx * perPiksel) / Math.max(0.35, Math.cos(kini.lintang * RAD));
    if (ev.pointerType === 'mouse' || Math.abs(dy) < Math.abs(dx)) tuju.lintang = clamp(tuju.lintang + dy * perPiksel, -70, 75);
    if (diam) { Object.assign(kini, tuju); gambar(0, 1); }
    saatGeser();
  }, { signal });
  canvas.addEventListener('pointerup', (ev) => {
    const klik = tarik && tarik.total < 6;
    tarik = null;
    if (!klik) return;
    if (menunjuk) {
      const p = titikBumi(ev);
      if (p) saatTunjuk(p);
      return;
    }
    const i = proyekDi(ev);
    if (i >= 0) saatPilih(i);
  }, { signal });
  canvas.addEventListener('pointercancel', () => { tarik = null; }, { signal });
  if (!diam) {
    window.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse') return;
      kursor.x = ev.clientX / window.innerWidth - 0.5;
      kursor.y = ev.clientY / window.innerHeight - 0.5;
    }, { passive: true, signal });
  }

  // ─── PUTARAN ANIMASI ───
  let lalu = 0;
  let sampel = -20;       // gambar-gambar pertama selalu lambat, jadi tidak ikut dihitung
  let total = 0;
  // Kalau perangkatnya belum sanggup sekitar 55 gambar per detik, ketajaman 3D-nya diturunkan. Teks tidak terpengaruh.
  // Kalau ternyata tidak menjadi lebih lancar, penyebabnya bukan ketajaman, jadi dikembalikan seperti semula.
  const rapatAwal = rapat;
  let mengukur = true;
  let sebelumnya = 0;
  function aturKetajaman(rata) {
    if (sebelumnya && rata > sebelumnya * 0.88) {
      rapat = rapatAwal;
      mengukur = false;
      ukurUlang();
    } else if (rata > 18.5 && rapat > 0.7) {
      sebelumnya = rata;
      rapat = Math.max(0.7, rapat * 0.72);
      ukurUlang();
    } else sebelumnya = 0;
  }
  function animasi(ms) {
    if (mengukur && lalu && detik >= LAMA_PEMBUKA && ++sampel > 0) {
      total += Math.min(ms - lalu, 100);
      if (sampel === 40) { aturKetajaman(total / 40); [sampel, total] = [-6, 0]; }
    }
    const nyata = lalu ? (ms - lalu) / 1000 : 0;
    lalu = ms;
    // Perangkat lambat tetap menyelesaikan adegan pembuka dalam waktu yang hampir sama
    if (detik < LAMA_PEMBUKA) detik += clamp(nyata - 0.05, 0, 0.12) * cepat;
    gambar(ms / 1000, Math.min(nyata, 0.05));
  }
  let [tampak, dijeda] = [true, false];
  const jalankan = () => { lalu = 0; renderer.setAnimationLoop(tampak && !dijeda && !diam ? animasi : null); };
  const terlihat = new IntersectionObserver(([e]) => { tampak = e.isIntersecting; jalankan(); });
  const ukuran = new ResizeObserver(ukurUlang);
  ukurUlang();
  terlihat.observe(canvas);
  ukuran.observe(canvas);

  return {
    gulir(p, langsung) { if (p > 0.03) tajamkan(); tuju.p = p; if (langsung) kini.p = p; if (p > 0.03) cepat = 5; if (diam) gambar(0, 1); },
    lewati() { cepat = 5; },
    jeda(ya) { dijeda = ya; jalankan(); },
    pilih(i, z) { dipilih = i; siapkanFoto(proyek[i]); lihat(proyek[i].bujur, proyek[i].lintang, z); },
    dekat(z) { lihat(tuju.bujur, tuju.lintang, clamp(z, 0, 1)); },
    get z() { return tuju.z; },
    // Untuk formulir: memindahkan satu-satunya titik ke tempat yang ditunjuk
    pindah(k) {
      proyek.splice(0).forEach((l) => { scene.remove(l.pilar, l.kaki); l.pilar.material.dispose(); l.kaki.material.dispose(); });
      dipilih = 0;
      pasang(k);
    },
    ubahPersen(i, persen) { proyek[i].persen = persen; if (diam) gambar(0, 1); },
    modeTunjuk(ya) { menunjuk = ya; },
    info: () => ({ langkah: renderer.info.render.calls, segitiga: renderer.info.render.triangles, titik: renderer.info.render.points }),
    hentikan() {
      selesai.abort();
      terlihat.disconnect();
      ukuran.disconnect();
      renderer.setAnimationLoop(null);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      [...isian, butiran].forEach((x) => x.dispose());
      langit?.buang();
      pancaran?.buang();
      gambarFoto.forEach((g) => g.tekstur?.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
