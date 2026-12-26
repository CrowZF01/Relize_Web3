// Ukuran dan alat bantu yang dipakai semua bagian bumi 3D.
import * as THREE from 'three';

export const R = 5;                  // jari-jari bumi
export const RAD = Math.PI / 180;

// Cahaya murni: warnanya menambah, tanpa menggelapkan latar di belakang kanvas
export const CAHAYA = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

// Bujur dan lintang menjadi titik di permukaan bola
export const kePosisi = (bujur, lintang, r = 1, hasil = new THREE.Vector3()) =>
  hasil.set(Math.cos(lintang * RAD) * Math.cos(bujur * RAD), Math.sin(lintang * RAD), -Math.cos(lintang * RAD) * Math.sin(bujur * RAD)).multiplyScalar(r);

export const muatGambar = (alamat, warna) => new THREE.TextureLoader().loadAsync(alamat).then((t) => {
  if (warna) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
});
