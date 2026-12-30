import * as THREE from 'three';
import { CAHAYA } from './dasar';

// Pancaran: benda di lapisan 1 dikecilkan, dikaburkan dua kali, lalu ditambahkan di atas gambar utama.
// tembus: untuk kanvas yang latarnya transparan, cahayanya langsung menambah halaman di belakangnya.
export function buatPancaran(renderer, { dekat = [0.55, 0.62, 0.78], jauh = [0.437, 0.644, 1.15], tembus = false, baris = 220 } = {}) {
  const buat = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const asal = new THREE.WebGLRenderTarget(4, 4);
  const [a, b, c] = [buat(), buat(), buat()];
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const kabur = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { gambar: { value: null }, arah: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D gambar; uniform vec2 arah; varying vec2 v;
      void main() { vec4 o = vec4(0.0); float w = 0.0; for (int i = -7; i <= 7; i++) { float x = float(i), k = exp(-x * x / 18.0); o += texture2D(gambar, v + arah * x) * k; w += k; } gl_FragColor = o / w; }`,
  });
  const gabung = new THREE.ShaderMaterial({
    ...CAHAYA, ...(!tembus && { blending: THREE.AdditiveBlending }), depthTest: false, uniforms: { rapat1: { value: a.texture }, luas: { value: c.texture }, kuat: { value: 1 }, w1: { value: new THREE.Vector3(...dekat) }, w2: { value: new THREE.Vector3(...jauh) } },
    vertexShader: kabur.vertexShader,
    fragmentShader: `uniform sampler2D rapat1; uniform sampler2D luas; uniform float kuat; uniform vec3 w1; uniform vec3 w2; varying vec2 v;
      void main() { vec3 o = (texture2D(rapat1, v).rgb * w1 + texture2D(luas, v).rgb * w2) * kuat;
        o *= 1.0 - 0.9 * smoothstep(0.55, 0.97, texture2D(rapat1, v).a);      // hanya di bagian dalam tangan, supaya lekuknya tidak silau
        ${tembus ? 'gl_FragColor = vec4(o, 1.0);' : 'float t = max(max(o.r, o.g), max(o.b, 0.0001)); gl_FragColor = vec4(o / t, min(t, 1.0));'} }`,
  });
  const bidang = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), kabur);
  bidang.frustumCulled = false;
  const panggung = new THREE.Scene().add(bidang);
  let [lebar, tinggi] = [4, 4];
  const langkah = (dari, ke, x, y) => {
    bidang.material = kabur;
    kabur.uniforms.gambar.value = dari.texture;
    kabur.uniforms.arah.value.set(x / lebar, y / tinggi);
    renderer.setRenderTarget(ke);
    renderer.render(panggung, ortho);
  };
  return {
    ukur(w, h) {
      const k = baris / Math.max(baris, h);       // jumlah barisnya tetap, jadi bebannya sama di layar apa pun
      [lebar, tinggi] = [Math.round(w * k), Math.round(h * k)];
      [asal, a, b, c].forEach((t) => t.setSize(lebar, tinggi));
    },
    // Menyiapkan semua shader lebih dulu, supaya gambar pertamanya tidak menahan halaman
    async siapkan(scene, kamera) {
      const tunggu = [renderer.compileAsync(scene, kamera)];
      kamera.layers.set(1);
      renderer.setRenderTarget(asal);
      tunggu.push(renderer.compileAsync(scene, kamera));
      renderer.setRenderTarget(null);
      kamera.layers.set(0);
      await Promise.all(tunggu);
    },
    ambil(scene, kamera) {
      kamera.layers.set(1);
      renderer.setRenderTarget(asal);
      renderer.clear();
      renderer.render(scene, kamera);
      kamera.layers.set(0);
      const [sempit, luas] = [0.7, 3.1].map((x) => (x * baris) / 300);
      langkah(asal, b, sempit, 0); langkah(b, a, 0, sempit);
      langkah(a, b, luas, 0); langkah(b, c, 0, luas);
      renderer.setRenderTarget(null);
    },
    tampil(kuat) {
      gabung.uniforms.kuat.value = kuat;
      bidang.material = gabung;
      renderer.autoClear = false;
      renderer.render(panggung, ortho);
      renderer.autoClear = true;
    },
    buang() { [asal, a, b, c].forEach((t) => t.dispose()); kabur.dispose(); gabung.dispose(); bidang.geometry.dispose(); },
  };
}
