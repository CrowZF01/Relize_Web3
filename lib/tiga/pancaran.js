import * as THREE from 'three';

// Pancaran: gambar tangan dikecilkan, dikaburkan dua kali, lalu ditambahkan di atas gambar utama
export function buatPancaran(renderer) {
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
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, uniforms: { rapat1: { value: a.texture }, luas: { value: c.texture }, kuat: { value: 1 } },
    vertexShader: kabur.vertexShader,
    fragmentShader: `uniform sampler2D rapat1; uniform sampler2D luas; uniform float kuat; varying vec2 v;
      void main() { vec3 o = (texture2D(rapat1, v).rgb * vec3(0.55, 0.62, 0.78) + texture2D(luas, v).rgb * vec3(0.38, 0.56, 1.0) * 1.15) * kuat;
        o *= 1.0 - 0.9 * smoothstep(0.55, 0.97, texture2D(rapat1, v).a);      // hanya di bagian dalam tangan, supaya lekuknya tidak silau
        float t = max(max(o.r, o.g), max(o.b, 0.0001)); gl_FragColor = vec4(o / t, min(t, 1.0)); }`,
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
      const k = 300 / Math.max(300, h);       // selalu sekitar 300 baris, jadi bebannya sama di layar apa pun
      [lebar, tinggi] = [Math.round(w * k), Math.round(h * k)];
      [asal, a, b, c].forEach((t) => t.setSize(lebar, tinggi));
    },
    ambil(scene, kamera) {
      kamera.layers.set(1);
      renderer.setRenderTarget(asal);
      renderer.clear();
      renderer.render(scene, kamera);
      kamera.layers.set(0);
      langkah(asal, b, 0.7, 0); langkah(b, a, 0, 0.7);
      langkah(a, b, 3.1, 0); langkah(b, c, 0, 3.1);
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
