import { BATAS, cidSah } from './ipfs';
import { KATEGORI } from './konfigurasi';
import { KONTRAK } from './kontrak';

// Proyek yang dibuat lewat formulir. Isinya satu catatan kecil di IPFS, dan sidik jarinya menjadi sidikCerita di kontrak.
// Nomor di alamat halamannya: 1000 + nomor di kontrak, supaya tidak bertabrakan dengan proyek contoh.
export const ID_BARU = 1000;
export const BATAS_PROYEK = { judul: 90, sub_judul: 160, lokasi: 60, penyelenggara: 60, kontak: 100, deskripsi: 5000 };
export const POLA_EMAIL = '[^\\s@<>"?&]+@[^\\s@<>"?&]+\\.[a-zA-Z]{2,}';
export const samaAlamat = (a, b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();

// Yang ditandatangani sebelum mengunggah. Dibuat sama persis di browser dan di server.
export const pesanProyek = (alamat, waktu) => `Relize: start a project\nWallet: ${alamat.toLowerCase()}\nTime: ${waktu}\n\nThis only proves that the wallet is yours. It is free and moves no money.`;

// Siapa pun bisa menulis catatan ke IPFS, jadi isinya diperiksa dulu. Yang tidak wajar ditolak semuanya.
// Alamat dompetnya ikut di dalam catatan, supaya orang lain tidak bisa memakai catatan yang sama untuk dompetnya sendiri.
export function bacaCatatan(isi, pemilik) {
  let c;
  try { c = JSON.parse(new TextDecoder().decode(isi)); } catch { return null; }
  const teks = Object.entries(BATAS_PROYEK).every(([nama, maks]) => typeof c?.[nama] === 'string' && c[nama].trim() && c[nama].length <= maks);
  const tempat = Number.isFinite(c?.bujur) && Math.abs(c.bujur) <= 180 && Number.isFinite(c?.lintang) && Math.abs(c.lintang) <= 90;
  if (!teks || !tempat || c.jenis !== 'proyek' || !samaAlamat(c.kontrak, KONTRAK) || !samaAlamat(c.pemilik, pemilik)) return null;
  if (!KATEGORI.includes(c.kategori) || !cidSah(c.foto) || !cidSah(c.fotoKecil) || !new RegExp(`^${POLA_EMAIL}$`).test(c.kontak)) return null;
  const galeri = c.galeri ?? [];
  if (!Array.isArray(galeri) || galeri.length > BATAS.foto || !galeri.every((x) => ['foto', 'video'].includes(x?.jenis) && cidSah(x.cid))) return null;
  const { judul, sub_judul, kategori, lokasi, bujur, lintang, deskripsi, penyelenggara, kontak } = c;
  return { judul, sub_judul, kategori, lokasi, bujur, lintang, deskripsi, penyelenggara, kontak, gambar: `ipfs:${c.foto}:${c.fotoKecil}`, galeri: galeri.map(({ jenis, cid }) => ({ jenis, cid })) };
}
