import * as THREE from 'three';

// Bentuk tangan disimpan ringkas: posisi, arah permukaan, dan gelapnya sela jari
export async function muatTangan(alamat) {
  const [isi] = await fetch(alamat).then((x) => x.json());
  const b = Uint8Array.from(atob(isi), (c) => c.charCodeAt(0)).buffer;
  const [n, f] = new Uint32Array(b, 0, 2);
  const [x, y, z, ukuran] = new Float32Array(b, 8, 4);
  const p = new Int16Array(b, 24, n * 3);
  const a = new Int8Array(b, 24 + n * 6, n * 4);
  const posisi = new Float32Array(n * 3);
  const arah = new Float32Array(n * 3);
  const celah = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    posisi.set([x + p[i * 3] / 32767 * ukuran, y + p[i * 3 + 1] / 32767 * ukuran, z + p[i * 3 + 2] / 32767 * ukuran], i * 3);
    arah.set([a[i * 4] / 127, a[i * 4 + 1] / 127, a[i * 4 + 2] / 127], i * 3);
    celah[i] = Math.max(0, a[i * 4 + 3] / 127);
  }
  return { posisi, arah, celah, sisi: new Uint16Array(b.slice(24 + n * 10, 24 + n * 10 + f * 6)) };
}

// Sepasang telapak terbuka yang terbuat dari cahaya putih, menghadap ke depan di belakang bumi
export function buatTangan({ posisi, arah, celah, sisi }, hp, rapat) {
  const u = { nyala: { value: 0 }, waktu: { value: 0 }, putih: { value: 0 }, rapat };
  const badan = new THREE.BufferGeometry();
  badan.setAttribute('position', new THREE.BufferAttribute(posisi, 3));
  badan.setAttribute('normal', new THREE.BufferAttribute(arah, 3));
  badan.setAttribute('celah', new THREE.BufferAttribute(celah, 1));
  badan.setIndex(new THREE.BufferAttribute(sisi, 1));
  const bahan = new THREE.ShaderMaterial({
    transparent: true, uniforms: u,
    vertexShader: `attribute float celah; varying vec3 vN; varying vec3 vP; varying float vC; varying float vY;
      void main() { vC = celah; vY = position.y; vN = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `uniform float nyala; uniform float waktu; uniform float putih; varying vec3 vN; varying vec3 vP; varying float vC; varying float vY;
      void main() {
        float hadap = abs(dot(normalize(vN), normalize(cameraPosition - vP)));
        // Putih bercahaya tanpa garis. Sisi jari dan selanya sedikit kebiruan supaya tangannya tetap terlihat bulat.
        float bulat = smoothstep(0.05, 0.85, hadap);
        vec3 c = mix(vec3(0.42, 0.60, 1.0), vec3(1.0), bulat * smoothstep(0.15, 0.95, vC));
        c = mix(c, vec3(1.0), putih) * (0.97 + 0.03 * sin(waktu * 1.4));
        gl_FragColor = vec4(c, smoothstep(-8.4, -3.2, vY) * nyala);
        #include <colorspace_fragment>
      }`,
  });

  // Titik cahaya naik pelan dari telapak ke bumi
  const banyak = hp ? 260 : 520;
  const P = new Float32Array(banyak * 3);
  const B = new Float32Array(banyak * 3);
  for (let n = 0; n < banyak;) {
    const i = Math.floor(Math.random() * celah.length);
    if (posisi[i * 3 + 1] < 0.5 || arah[i * 3 + 2] < 0.4) continue;
    P.set([posisi[i * 3], posisi[i * 3 + 1], posisi[i * 3 + 2] + 0.2], n * 3);
    B.set([Math.random(), Math.random(), Math.random()], n * 3);
    n++;
  }
  const debu = new THREE.BufferGeometry();
  debu.setAttribute('position', new THREE.BufferAttribute(P, 3));
  debu.setAttribute('benih', new THREE.BufferAttribute(B, 3));
  const bahanDebu = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: `attribute vec3 benih; uniform float waktu; uniform float rapat; uniform float nyala; varying float k;
      void main() {
        float t = fract(waktu * (0.05 + benih.x * 0.07) + benih.y);
        vec3 p = position + vec3(sin(waktu * 0.6 + benih.z * 30.0) * 0.5 * t, t * (4.0 + benih.z * 4.0), t * 1.5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (1.6 + pow(benih.z, 4.0) * 3.4) * rapat;
        k = nyala * sin(t * 3.1416) * (0.35 + benih.x * 0.65);
      }`,
    fragmentShader: 'varying float k; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(0.92, 0.96, 1.0, 1.0) * smoothstep(0.5, 0.05, r) * k; }',
  });
  const grup = new THREE.Group();
  for (const cermin of [1, -1]) {
    const sisiTangan = new THREE.Group();
    const m = new THREE.Mesh(badan, bahan);
    const d = new THREE.Points(debu, bahanDebu);
    m.layers.enable(1);                       // lapisan 1 ikut dipancarkan
    m.scale.x = d.scale.x = cermin;
    m.frustumCulled = d.frustumCulled = false;
    sisiTangan.add(m, d);
    sisiTangan.rotation.set(-0.16, cermin * -0.10, cermin * -0.225);
    sisiTangan.position.x = cermin * 0.12;
    grup.add(sisiTangan);
  }
  grup.userData.u = u;
  return grup;
}
