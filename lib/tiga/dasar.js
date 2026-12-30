// Ukuran dan alat bantu yang dipakai semua bagian bumi 3D.
import * as THREE from 'three';
import { muatFoto } from '../muatFoto';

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

// Sama, tapi fotonya dibuka di luar jalur utama. Dipakai untuk foto yang datang saat halaman sedang digulir.
export const muatRingan = async (alamat, warna) => {
  const { foto, terbalik } = await muatFoto(alamat, true);
  const t = new THREE.Texture(foto);
  if (warna) t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = !terbalik;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};
