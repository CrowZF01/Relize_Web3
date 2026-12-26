// Planet kampanye saat fajar, dibuat dengan Three.js.
// Setiap kampanye menjadi satu bangunan di garis khatulistiwa planet. Koin di puncak pilar cahaya
// melayang makin tinggi seiring persentase dana yang sudah terkumpul.
import * as THREE from 'three';

const R = 9;               // jari-jari planet
const MIN_SLOT = 9;        // jarak antarkampanye tidak pernah lebih lebar dari 1/9 putaran
const W = {
  rumput: '#2f8f63', rumputGelap: '#1f6e4c', daun: '#1d6b48', daunTerang: '#4fb07a', batang: '#7a4f35',
  krem: '#fff4d6', atap: '#ff7a59', kuning: '#f6d73a', putih: '#ffffff', merah: '#e5383b',
  air: '#7fd6d0', batu: '#a9bfae', biru: '#3c8fa3', tinta: '#0c2a23',
};

const bahan = new Map();
function cat(warna, nyala = 0) {
  const kunci = warna + nyala;
  if (!bahan.has(kunci)) {
    bahan.set(kunci, new THREE.MeshStandardMaterial({ color: warna, roughness: 0.75, emissive: warna, emissiveIntensity: nyala }));
  }
  return bahan.get(kunci);
}

export function buatPlanet({ canvas, kampanye, diam, berawan = true, mendarat = false, saatDipilih, saatDigeser }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // Satu sinyal untuk melepas semua pendengar event saat pengunjung pindah halaman
  const selesai = new AbortController();
  const { signal } = selesai;

  const scene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);

  // Cahaya langit hijau dari atas, matahari fajar dari kiri depan
  scene.add(new THREE.HemisphereLight('#d3f5e4', '#0a3d31', 1.05));
  const matahari = new THREE.DirectionalLight('#ffe2a0', 2.9);
  matahari.position.set(-6, 7, 6);
  matahari.castShadow = true;
  matahari.shadow.mapSize.set(1024, 1024);
  Object.assign(matahari.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 26 });
  matahari.shadow.bias = -0.0005;
  matahari.shadow.normalBias = 0.03;
  scene.add(matahari);
  // Cahaya fajar dari balik cakrawala, membuat tepi bangunan menyala
  const tepi = new THREE.DirectionalLight('#ffd35c', 5);
  tepi.position.set(3, 3.2, -8);
  scene.add(tepi);

  scene.add(buatBintang());

  // Titik (0,0,0) adalah puncak planet yang dilihat kamera
  const planet = new THREE.Group();
  planet.position.y = -R;
  scene.add(planet);
  const bola = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), cat(W.rumput));
  bola.receiveShadow = true;
  planet.add(bola);
  planet.add(buatAtmosfer());

  const langkah = (Math.PI * 2) / Math.max(kampanye.length, MIN_SLOT);
  const slot = kampanye.map((k, i) => {
    const grup = new THREE.Group();
    const bangunan = (BANGUNAN[k.kategori] || buatRumah)(i, k.persen / 100);
    const pilar = buatPilar(k.persen);
    grup.add(bangunan, pilar);
    tempel(grup, i * langkah, 0);
    grup.userData = { indeks: i, bangunan, pilar, lompat: 0 };
    planet.add(grup);
    return grup;
  });
  tanamHiasan(planet, kampanye.length, langkah);
  planet.add(tanamRumput(kampanye.length, langkah));
  const kunang = buatKunang();
  scene.add(kunang);

  const awan = [];
  for (let i = 0; berawan && i < 9; i++) {
    const a = buatAwan(i, langkah);
    planet.add(a);
    awan.push(a);
  }

  // === GERAK ===
  let sudut = 0;
  let tujuan = 0;
  let koin = null;
  let geser = null;

  function putarKe(indeks, arah = 0) {
    const dasar = indeks * langkah;
    const penuh = Math.PI * 2;
    let selisih = (((dasar - tujuan) % penuh) + penuh) % penuh;
    // Tanpa arah khusus, planet memilih jalan terpendek
    if (arah < 0 || (arah === 0 && selisih > Math.PI)) selisih -= selisih === 0 ? 0 : penuh;
    tujuan += selisih;
    if (diam) {
      sudut = tujuan;
      gambar();
    }
  }

  function jatuhkanKoin(indeks) {
    if (diam) return;
    const objek = buatKoin();
    scene.add(objek);
    koin = { objek, indeks, umur: -0.9 };
  }

  const penunjuk = new THREE.Vector2();
  const sinar = new THREE.Raycaster();
  function slotDi(ev) {
    const kotak = canvas.getBoundingClientRect();
    penunjuk.set(((ev.clientX - kotak.left) / kotak.width) * 2 - 1, 1 - ((ev.clientY - kotak.top) / kotak.height) * 2);
    sinar.setFromCamera(penunjuk, kamera);
    const kena = sinar.intersectObjects([bola, ...slot.map((s) => s.userData.bangunan)], true)[0];
    let o = kena && kena.object;
    while (o && o.userData.indeks === undefined) o = o.parent;
    return o ? o.userData.indeks : -1;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    geser = { x: ev.clientX, total: 0 };
    canvas.setPointerCapture(ev.pointerId);
  }, { signal });
  canvas.addEventListener('pointermove', (ev) => {
    if (!geser) {
      if (ev.pointerType === 'mouse') canvas.style.cursor = slotDi(ev) >= 0 ? 'pointer' : 'grab';
      return;
    }
    const dx = ev.clientX - geser.x;
    geser.x = ev.clientX;
    geser.total += Math.abs(dx);
    tujuan -= (dx / canvas.clientHeight) * 0.75;
    sudut = tujuan;
    if (diam) gambar();
  }, { signal });
  canvas.addEventListener('pointerup', (ev) => {
    if (!geser) return;
    const digeser = geser.total > 6;
    geser = null;
    if (digeser) {
      // Berhenti di kampanye terdekat
      saatDigeser();
      const putaran = Math.PI * 2;
      const posisi = ((tujuan % putaran) + putaran) % putaran;
      let terdekat = 0;
      let jarak = Infinity;
      slot.forEach((s, i) => {
        const d = Math.abs(posisi - i * langkah);
        const melingkar = Math.min(d, putaran - d);
        if (melingkar < jarak) { jarak = melingkar; terdekat = i; }
      });
      if (slot.length) saatDipilih(terdekat);
    } else {
      const indeks = slotDi(ev);
      if (indeks >= 0) saatDipilih(indeks);
    }
  }, { signal });
  canvas.addEventListener('pointercancel', () => { geser = null; }, { signal });

  const gambar = () => {
    planet.rotation.z = sudut;
    // Bangunan di balik planet tidak perlu digambar
    slot.forEach((s, i) => { s.visible = Math.cos(i * langkah - sudut) > 0.45; });
    renderer.render(scene, kamera);
  };

  // Kamera: mendarat dari luar angkasa saat pertama dibuka, lalu mengikuti kursor dan gulir
  let jarakKamera = 11.5;
  let pendaratan = mendarat && !diam ? 0 : 1;
  const kursor = { x: 0, y: 0, hx: 0, hy: 0 };
  if (!diam) {
    window.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse') return;
      kursor.x = ev.clientX / window.innerWidth - 0.5;
      kursor.y = ev.clientY / window.innerHeight - 0.5;
    }, { passive: true, signal });
  }
  function aturKamera() {
    const p = 1 - (1 - pendaratan) ** 4;
    const gulir = diam ? 0 : Math.min(window.scrollY / window.innerHeight, 1);
    kamera.position.set(kursor.hx * 1.3, 2.1 + (1 - p) * 9 + gulir * 2.4 - kursor.hy * 0.7, jarakKamera + (1 - p) * 26 + gulir * 3);
    kamera.lookAt(0, 0.62 - (1 - p) * 4 - gulir * 0.6, 0);
    kamera.rotation.z = (1 - p) * -0.35;
  }

  function ukurUlang() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    // Layar sempit: kamera sedikit mundur supaya bangunan tidak terpotong
    const mundur = THREE.MathUtils.clamp(1.25 - kamera.aspect, 0, 0.7) * 5;
    jarakKamera = 11.5 + mundur;
    aturKamera();
    kamera.updateProjectionMatrix();
    gambar();
  }

  // Jika 40 gambar pertama rata-rata di bawah 25 fps, kualitas diturunkan supaya tetap lancar
  let sampel = 0;
  let totalWaktu = 0;
  function ukurKecepatan(ms) {
    if (sampel > 40 || !lalu) return;
    totalWaktu += Math.min(ms - lalu, 500);
    if (++sampel === 40 && totalWaktu / 40 > 40) {
      renderer.shadowMap.enabled = false;
      matahari.castShadow = false;
      renderer.setPixelRatio(1);
      ukurUlang();
    }
  }

  let lalu = 0;
  function animasi(ms) {
    ukurKecepatan(ms);
    const dt = Math.min((ms - lalu) / 1000, 0.05);
    lalu = ms;
    const t = ms / 1000;

    if (pendaratan < 1) pendaratan = Math.min(1, pendaratan + dt / 3.2);
    kursor.hx += (kursor.x - kursor.hx) * (1 - Math.exp(-dt * 3));
    kursor.hy += (kursor.y - kursor.hy) * (1 - Math.exp(-dt * 3));
    aturKamera();
    kunang.material.uniforms.waktu.value = t;
    sudut += (tujuan - sudut) * (1 - Math.exp(-dt * 2.6));
    awan.forEach((a) => { a.rotation.z = Math.sin(t * 0.12 + a.userData.fase) * 0.06; });

    slot.forEach((s, i) => {
      if (!s.visible) return;
      const u = s.userData;
      u.lompat = Math.max(0, u.lompat - dt * 1.1);
      u.bangunan.scale.setScalar(1 + Math.sin(u.lompat * Math.PI * 4) * 0.16 * u.lompat);
      u.pilar.material.uniforms.kuat.value = 0.62 + Math.sin(t * 1.3 + i) * 0.08 + u.lompat * 0.9;
      s.traverse((o) => { if (o.userData.gerak) o.userData.gerak(o, t); });
    });

    if (koin) {
      koin.umur += dt;
      const jatuh = Math.max(0, koin.umur);
      const y = 4.6 - jatuh * jatuh * 4.2;
      koin.objek.visible = koin.umur > -0.5;
      koin.objek.position.set(0, y, 0.75);
      koin.objek.rotation.y = t * 7;
      if (y < 0.5) {
        slot[koin.indeks].userData.lompat = 1;
        scene.remove(koin.objek);
        koin = null;
      }
    }
    gambar();
  }

  // Animasi berhenti saat planet tidak terlihat, supaya hemat baterai
  const pantauTerlihat = new IntersectionObserver(([entri]) => {
    renderer.setAnimationLoop(entri.isIntersecting && !diam ? animasi : null);
  });
  const pantauUkuran = new ResizeObserver(ukurUlang);
  pantauTerlihat.observe(canvas);
  pantauUkuran.observe(canvas);
  ukurUlang();

  // Dipanggil saat pindah halaman. Tanpa ini, memori kartu grafis terus bertambah.
  function hentikan() {
    selesai.abort();
    pantauTerlihat.disconnect();
    pantauUkuran.disconnect();
    renderer.setAnimationLoop(null);
    scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    bahan.clear();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return { putarKe, jatuhkanKoin, hentikan };
}

// Menempelkan objek di permukaan planet. lintang > 0 berarti mendekat ke kamera.
function tempel(objek, bujur, lintang, tinggi = 0) {
  const arah = new THREE.Vector3(Math.sin(bujur) * Math.cos(lintang), Math.cos(bujur) * Math.cos(lintang), Math.sin(lintang));
  objek.position.copy(arah).multiplyScalar(R + tinggi);
  objek.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah);
}

// ==========================================
// LANGIT
// ==========================================

function acak(benih) {
  const x = Math.sin(benih * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function buatBintang() {
  const titik = [];
  for (let i = 0; i < 130; i++) titik.push((acak(i) - 0.5) * 46, 3 + acak(i + 500) * 12, -22);
  const geometri = new THREE.BufferGeometry();
  geometri.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3));
  return new THREE.Points(geometri, new THREE.PointsMaterial({ color: '#eafff0', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.65 }));
}

// Kunang-kunang di sekitar bangunan
function buatKunang() {
  const n = 70;
  const titik = [];
  const benih = [];
  for (let i = 0; i < n; i++) {
    titik.push((acak(i + 11) - 0.5) * 11, 0.1 + acak(i + 22) * 1.9, -0.5 + acak(i + 33) * 3.5);
    benih.push(acak(i + 44));
  }
  const geometri = new THREE.BufferGeometry();
  geometri.setAttribute('position', new THREE.Float32BufferAttribute(titik, 3));
  geometri.setAttribute('benih', new THREE.Float32BufferAttribute(benih, 1));
  return new THREE.Points(geometri, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { waktu: { value: 0 } },
    vertexShader: `
      attribute float benih; uniform float waktu; varying float vNyala;
      void main() {
        vec3 p = position;
        float a = waktu * (0.25 + benih * 0.4) + benih * 40.0;
        p += vec3(sin(a) * 0.5, sin(a * 1.7) * 0.25 - p.x * p.x * 0.05, cos(a * 0.8) * 0.4);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (50.0 + benih * 70.0) / -mv.z;
        vNyala = pow(0.5 + 0.5 * sin(waktu * (0.8 + benih) + benih * 60.0), 2.0);
      }`,
    fragmentShader: `
      varying float vNyala;
      void main() {
        float j = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(1.0, 0.9, 0.45, (smoothstep(1.0, 0.0, j) * 0.35 + smoothstep(0.3, 0.1, j)) * vNyala);
      }`,
  }));
}

// Ribuan helai rumput di sisi planet yang menghadap kamera
function tanamRumput(jumlahKampanye, langkah) {
  const helai = new THREE.ConeGeometry(0.022, 0.2, 3).translate(0, 0.08, 0);
  const jumlah = window.innerWidth < 760 ? 3500 : 8000;
  const mesh = new THREE.InstancedMesh(helai, new THREE.MeshStandardMaterial({ roughness: 0.9 }), jumlah);
  mesh.receiveShadow = true;
  const bantu = new THREE.Object3D();
  const warna = new THREE.Color();
  const gelap = new THREE.Color('#2a8a5e');
  const terang = new THREE.Color('#9fdc7a');
  const lingkar = Math.max(jumlahKampanye, Math.round((Math.PI * 2) / langkah));
  for (let i = 0; i < jumlah; i++) {
    const bujur = acak(i * 1.7) * Math.PI * 2;
    const lintang = -0.14 + acak(i * 2.3 + 9) * 0.5;
    const slot = Math.round(bujur / langkah);
    const diAlas = slot % lingkar < jumlahKampanye && Math.hypot(bujur - slot * langkah, lintang) < 0.145;
    tempel(bantu, bujur, lintang);
    bantu.rotateY(acak(i) * 6);
    bantu.rotateX((acak(i + 5) - 0.5) * 0.7);
    bantu.scale.setScalar(diAlas ? 0 : 0.6 + acak(i + 7) * 0.8);
    bantu.updateMatrix();
    mesh.setMatrixAt(i, bantu.matrix);
    // Warna mengelompok supaya padang rumputnya tampak bergelombang
    const kelompok = 0.5 + 0.5 * Math.sin(bujur * 14 + Math.sin(lintang * 18) * 1.5);
    mesh.setColorAt(i, warna.lerpColors(gelap, terang, kelompok * 0.7 + acak(i + 3) * 0.3));
  }
  return mesh;
}

function buatAtmosfer() {
  return new THREE.Mesh(new THREE.SphereGeometry(R * 1.075, 96, 64), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vN; varying vec3 vP;
      void main() {
        vN = normalize(normalMatrix * normal);
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vP = p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 vN; varying vec3 vP;
      void main() {
        float k = clamp(dot(vN, normalize(vP)), 0.0, 1.0);
        gl_FragColor = vec4(1.0, 0.93, 0.55, pow(k * 2.3, 2.6) * 0.75);
      }`,
  }));
}

// Pilar cahaya dengan koin di puncaknya; tingginya mewakili persentase dana
function buatPilar(persen) {
  const tinggi = 1.5 + (persen / 100) * 0.5;
  const geometri = new THREE.CylinderGeometry(0.34, 0.95, tinggi, 48, 1, true);
  geometri.translate(0, tinggi / 2, 0);
  const pilar = new THREE.Mesh(geometri, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    uniforms: { kuat: { value: 0.62 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float kuat; void main() { gl_FragColor = vec4(1.0, 0.94, 0.55, (0.25 + 0.75 * (1.0 - vUv.y)) * kuat); }',
  }));
  pilar.position.set(0, 0, -0.45);
  const koin = buatKoin();
  koin.scale.setScalar(0.62);
  koin.position.y = tinggi + 0.12;
  koin.userData.gerak = (o, t) => { o.rotation.y = t * 1.6; };
  pilar.add(koin);
  return pilar;
}

// Awan melayang di celah antarbangunan supaya tidak menutupi kampanye di puncak
function buatAwan(i, langkah) {
  const awan = new THREE.Group();
  const isi = new THREE.Group();
  const putih = new THREE.MeshStandardMaterial({ color: '#fffbe8', roughness: 1, emissive: '#ffe9b0', emissiveIntensity: 0.25 });
  [[0, 0, 0.36], [0.4, -0.05, 0.27], [-0.42, -0.06, 0.25], [0.12, 0.17, 0.27], [0.75, -0.12, 0.16]].forEach(([x, y, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), putih);
    m.position.set(x, y, 0);
    m.scale.y = 0.72;
    isi.add(m);
  });
  tempel(isi, (i + 0.5) * langkah, -0.16 - acak(i) * 0.1, 1.5 + acak(i + 30) * 0.5);
  isi.scale.setScalar(0.8 + acak(i + 60) * 0.5);
  awan.add(isi);
  awan.userData.fase = i * 2;
  return awan;
}

// Pohon dan batu kecil di seluruh planet, menghindari area bangunan
function tanamHiasan(planet, jumlahKampanye, langkah) {
  const semak = new THREE.ConeGeometry(0.17, 0.5, 9).translate(0, 0.33, 0);
  const batu = new THREE.DodecahedronGeometry(0.12).translate(0, 0.05, 0);
  const daftar = [[semak, W.daun, 150], [semak, W.daunTerang, 90], [batu, W.batu, 50]];
  const bantu = new THREE.Object3D();
  daftar.forEach(([geometri, warna, jumlah], jenis) => {
    const mesh = new THREE.InstancedMesh(geometri, cat(warna), jumlah);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    let n = 0;
    for (let i = 0; n < jumlah && i < 3000; i++) {
      const b = i + jenis * 4000;
      const bujur = acak(b) * Math.PI * 2;
      const lintang = -0.5 + acak(b + 0.3) * 0.86;
      const slot = Math.round(bujur / langkah);
      const terisi = slot % Math.max(jumlahKampanye, Math.round((Math.PI * 2) / langkah)) < jumlahKampanye;
      if (terisi && Math.abs(bujur - slot * langkah) < 0.17 && lintang > -0.16) continue;
      tempel(bantu, bujur, lintang);
      bantu.scale.setScalar(0.65 + acak(b + 0.6) * 0.9);
      bantu.updateMatrix();
      mesh.setMatrixAt(n++, bantu.matrix);
    }
    mesh.count = n;
    planet.add(mesh);
  });
}

// ==========================================
// BANGUNAN
// ==========================================

function pasang(grup, geometri, warna, [x, y, z], opsi = {}) {
  const mesh = new THREE.Mesh(geometri, cat(warna, opsi.nyala || 0));
  mesh.position.set(x, y, z);
  if (opsi.putar) mesh.rotation.set(...opsi.putar);
  mesh.castShadow = !opsi.nyala;
  mesh.receiveShadow = true;
  grup.add(mesh);
  return mesh;
}

// Balok dengan sudut membulat
function balok(w, h, d, r = 0.04) {
  const s = new THREE.Shape();
  const x = w / 2 - r;
  const y = h / 2 - r;
  s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3 })
    .translate(0, 0, -(d - 2 * r) / 2);
}

// Atap pelana
function atap(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 2 }).translate(0, 0, -d / 2);
}

function alas(warna = W.rumputGelap) {
  const grup = new THREE.Group();
  pasang(grup, new THREE.CylinderGeometry(1.12, 1.25, 0.22, 48), warna, [0, 0.02, 0]);
  return grup;
}

function pohon(grup, x, z, besar, benih) {
  const p = new THREE.Group();
  p.position.set(x, 0.12, z);
  p.scale.setScalar(besar);
  pasang(p, new THREE.CylinderGeometry(0.07, 0.1, 0.4, 10), W.batang, [0, 0.2, 0]);
  pasang(p, new THREE.ConeGeometry(0.42, 0.62, 14), W.daun, [0, 0.62, 0]);
  pasang(p, new THREE.ConeGeometry(0.33, 0.52, 14), '#28805a', [0, 0.95, 0]);
  pasang(p, new THREE.ConeGeometry(0.22, 0.42, 14), W.daunTerang, [0, 1.25, 0]);
  p.userData.gerak = (o, t) => { o.rotation.z = Math.sin(t * 1.4 + benih) * 0.035; };
  grup.add(p);
}

function orang(grup, x, z, warna) {
  pasang(grup, new THREE.CapsuleGeometry(0.055, 0.1, 4, 10), warna, [x, 0.24, z]);
  pasang(grup, new THREE.SphereGeometry(0.055, 14, 10), '#c98a5e', [x, 0.39, z]);
}

// Bangunan tumbuh mengikuti dana. p = bagian dana yang terkumpul (0 sampai 1):
// di bawah 25% baru pondasi, 25% berdinding, 50% beratap, 75% lengkap dengan penghuninya.

// Derek yang berputar pelan selama bangunan belum beratap
function derek(grup, x, z, i) {
  const kaki = [x, 0.12, z];
  pasang(grup, balok(0.2, 0.1, 0.2, 0.02), W.tinta, kaki);
  pasang(grup, balok(0.07, 1.5, 0.07, 0.01), W.kuning, [x, 0.9, z]);
  const lengan = new THREE.Group();
  lengan.position.set(x, 1.62, z);
  pasang(lengan, balok(1.15, 0.06, 0.06, 0.01), W.kuning, [0.32, 0, 0]);
  pasang(lengan, balok(0.16, 0.14, 0.12, 0.02), W.tinta, [-0.24, -0.04, 0]);
  pasang(lengan, new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), W.tinta, [0.72, -0.27, 0]);
  pasang(lengan, balok(0.2, 0.14, 0.16, 0.02), W.atap, [0.72, -0.58, 0]);
  lengan.userData.gerak = (o, t) => { o.rotation.y = 2.6 + Math.sin(t * 0.35 + i) * 0.7; };
  grup.add(lengan);
}

// Rangka bambu di sekeliling bangunan yang belum selesai
function perancah(grup, [x, z], [w, d], h) {
  [-1, 1].forEach((sx) => [-1, 1].forEach((sz) =>
    pasang(grup, new THREE.CylinderGeometry(0.018, 0.018, h, 6), W.batang, [x + (sx * w) / 2, 0.12 + h / 2, z + (sz * d) / 2])));
  [0.4, 0.8].forEach((bagian) => [-1, 1].forEach((sz) =>
    pasang(grup, new THREE.CylinderGeometry(0.014, 0.014, w, 6), W.batang, [x, 0.12 + h * bagian, z + (sz * d) / 2], { putar: [0, 0, Math.PI / 2] })));
}

function pondasi(grup, [x, z], [w, d]) {
  pasang(grup, balok(w, 0.1, d, 0.02), W.batu, [x, 0.17, z]);
}

function tumpukanBahan(grup, x, z) {
  [0, 0.09].forEach((y) => pasang(grup, balok(0.36, 0.08, 0.2, 0.01), W.batang, [x, 0.18 + y, z]));
  pasang(grup, balok(0.18, 0.14, 0.18, 0.01), W.atap, [x + 0.32, 0.2, z + 0.02]);
}

// Lingkungan: bibit yang tumbuh menjadi hutan kecil dengan kolam
function buatHutan(i, p) {
  const g = alas();
  const besar = 0.35 + 0.65 * p;
  pohon(g, 0.12, -0.45, 1.15 * besar, i + 1);
  pohon(g, -0.55, -0.2, 0.95 * besar, i);
  if (p >= 0.25) pohon(g, 0.68, -0.05, 0.75 * besar, i + 2);
  if (p >= 0.5) pohon(g, -0.88, 0.2, 0.55 * besar, i + 3);
  if (p >= 0.75) pohon(g, 0.5, -0.62, 0.85 * besar, i + 4);
  if (p < 0.5) [[-0.75, 0.35], [0.42, 0.2], [0.85, 0.25]].forEach(([x, z], n) => pohon(g, x, z, 0.24, i + n + 5));
  const kolam = 0.2 + 0.22 * p;
  pasang(g, new THREE.CylinderGeometry(kolam, kolam, 0.03, 36), W.air, [-0.1, 0.14, 0.5], { nyala: 0.25 });
  pasang(g, new THREE.DodecahedronGeometry(0.11), W.batu, [0.36, 0.17, 0.62]);
  orang(g, 0.62, 0.5, W.kuning);
  if (p >= 0.75) orang(g, 0.8, 0.42, W.merah);
  return g;
}

// Pendidikan: sekolah dengan tiang bendera merah putih
function buatSekolah(i, p) {
  const g = alas();
  const di = [-0.12, -0.15];
  pondasi(g, di, [1.4, 0.7]);
  if (p >= 0.25) {
    pasang(g, balok(1.3, 0.55, 0.6), W.krem, [-0.12, 0.44, -0.15]);
    pasang(g, balok(0.22, 0.36, 0.05, 0.02), W.biru, [-0.12, 0.35, 0.16]);
    [-0.55, 0.31].forEach((x) => pasang(g, balok(0.24, 0.2, 0.04, 0.015), p >= 0.75 ? W.kuning : W.tinta, [x, 0.47, 0.16], { nyala: p >= 0.75 ? 0.8 : 0 }));
  }
  if (p >= 0.5) pasang(g, atap(1.5, 0.32, 0.76), W.atap, [-0.12, 0.73, -0.15]);
  if (p < 0.5) derek(g, 0.82, -0.35, i);
  if (p < 0.75) {
    perancah(g, di, [1.52, 0.82], 0.95);
    tumpukanBahan(g, -0.5, 0.62);
  }
  pasang(g, new THREE.CylinderGeometry(0.018, 0.018, 1.35, 8), W.putih, [0.8, 0.78, 0.25]);
  const bendera = new THREE.Group();
  bendera.position.set(0.8, 1.3, 0.25);
  pasang(bendera, balok(0.36, 0.13, 0.03, 0.008), W.merah, [0.2, 0.065, 0]);
  pasang(bendera, balok(0.36, 0.13, 0.03, 0.008), W.putih, [0.2, -0.065, 0]);
  bendera.userData.gerak = (o, t) => { o.rotation.y = Math.sin(t * 2.2 + i) * 0.28; };
  g.add(bendera);
  orang(g, 0.12, 0.66, W.kuning);
  if (p >= 0.75) [[-0.4, 0.62, W.merah], [-0.14, 0.72, W.biru], [0.36, 0.56, W.daunTerang]].forEach((o) => orang(g, ...o));
  return g;
}

// Kesehatan: klinik dan ambulans
function buatKlinik(i, p) {
  const g = alas();
  const di = [-0.25, -0.22];
  pondasi(g, di, [1.06, 0.74]);
  if (p >= 0.25) {
    pasang(g, balok(0.95, p >= 0.5 ? 0.9 : 0.5, 0.62), W.putih, [-0.25, p >= 0.5 ? 0.62 : 0.42, -0.22]);
    pasang(g, balok(0.24, 0.34, 0.05, 0.02), W.biru, [-0.25, 0.35, 0.1]);
  }
  if (p >= 0.5) {
    pasang(g, balok(1.06, 0.1, 0.72, 0.03), W.biru, [-0.25, 1.1, -0.22]);
    pasang(g, balok(0.34, 0.1, 0.05, 0.015), W.daunTerang, [-0.25, 0.83, 0.1], { nyala: 0.35 });
    pasang(g, balok(0.1, 0.34, 0.05, 0.015), W.daunTerang, [-0.25, 0.83, 0.1], { nyala: 0.35 });
    [-0.55, 0.05].forEach((x) => pasang(g, balok(0.17, 0.17, 0.04, 0.012), p >= 0.75 ? W.kuning : W.tinta, [x, 0.47, 0.1], { nyala: p >= 0.75 ? 0.8 : 0 }));
  }
  if (p < 0.5) derek(g, 0.62, -0.42, i);
  if (p < 0.75) perancah(g, di, [1.16, 0.84], p >= 0.5 ? 1.2 : 0.95);
  if (p < 0.5) {
    tumpukanBahan(g, 0.4, 0.5);
    orang(g, -0.3, 0.55, W.kuning);
    return g;
  }
  const mobil = new THREE.Group();
  mobil.position.set(0.58, 0.12, 0.45);
  mobil.rotation.y = -0.35;
  pasang(mobil, balok(0.42, 0.32, 0.3), W.putih, [-0.08, 0.25, 0]);
  pasang(mobil, balok(0.22, 0.2, 0.28), W.putih, [0.2, 0.19, 0]);
  pasang(mobil, balok(0.43, 0.05, 0.31, 0.012), W.daunTerang, [-0.08, 0.2, 0]);
  pasang(mobil, balok(0.1, 0.05, 0.1, 0.015), W.merah, [0.03, 0.44, 0], { nyala: 0.6 });
  [[-0.18, 0.15], [0.18, 0.15], [-0.18, -0.15], [0.18, -0.15]].forEach(([x, z]) =>
    pasang(mobil, new THREE.CylinderGeometry(0.075, 0.075, 0.06, 18), W.tinta, [x, 0.08, z], { putar: [Math.PI / 2, 0, 0] }));
  g.add(mobil);
  if (p >= 0.75) [[-0.5, 0.5, W.biru], [-0.25, 0.6, W.merah]].forEach((o) => orang(g, ...o));
  return g;
}

// Kemanusiaan: rumah, sumur, dan paket bantuan
function buatRumah(i, p) {
  const g = alas();
  const di = [-0.35, -0.2];
  pondasi(g, di, [0.9, 0.72]);
  if (p >= 0.25) {
    pasang(g, balok(0.8, 0.6, 0.62), W.krem, [-0.35, 0.46, -0.2]);
    pasang(g, balok(0.2, 0.36, 0.05, 0.02), W.batang, [-0.48, 0.35, 0.12]);
    pasang(g, balok(0.2, 0.2, 0.04, 0.015), p >= 0.5 ? W.kuning : W.tinta, [-0.15, 0.51, 0.12], { nyala: p >= 0.5 ? 0.8 : 0 });
  }
  if (p >= 0.5) pasang(g, atap(1.02, 0.46, 0.8), W.atap, [-0.35, 0.77, -0.2]);
  if (p < 0.5) derek(g, 0.35, -0.6, i);
  if (p < 0.75) perancah(g, di, [1.0, 0.84], 1.0);
  pasang(g, new THREE.CylinderGeometry(0.2, 0.22, 0.24, 24), W.batu, [0.62, 0.24, 0.1]);
  pasang(g, new THREE.CylinderGeometry(0.15, 0.15, 0.02, 24), W.air, [0.62, 0.365, 0.1], { nyala: 0.25 });
  if (p >= 0.5) {
    [-0.18, 0.18].forEach((x) => pasang(g, new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), W.batang, [0.62 + x, 0.56, 0.1]));
    pasang(g, atap(0.52, 0.18, 0.34), W.atap, [0.62, 0.8, 0.1]);
  } else {
    tumpukanBahan(g, -0.62, 0.5);
  }
  pasang(g, balok(0.24, 0.2, 0.24, 0.02), W.kuning, [0.12, 0.23, 0.58], { putar: [0, 0.4, 0] });
  pasang(g, balok(0.18, 0.16, 0.18, 0.02), W.atap, [0.14, 0.4, 0.58], { putar: [0, -0.2, 0] });
  orang(g, -0.18, 0.62, W.biru);
  if (p >= 0.75) [[0.42, 0.6, W.merah], [-0.4, 0.55, W.daunTerang]].forEach((o) => orang(g, ...o));
  return g;
}

function buatKoin() {
  const g = new THREE.Group();
  const emas = new THREE.MeshStandardMaterial({ color: W.kuning, metalness: 0.35, roughness: 0.3, emissive: '#d9a400', emissiveIntensity: 0.35 });
  const badan = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 40), emas);
  const cincin = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.04, 12, 40), emas);
  badan.rotation.x = Math.PI / 2;
  g.add(badan, cincin);
  return g;
}

const BANGUNAN = { Lingkungan: buatHutan, Pendidikan: buatSekolah, Kesehatan: buatKlinik, Kemanusiaan: buatRumah };
