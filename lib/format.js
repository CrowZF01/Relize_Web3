import { alamatIpfs } from './ipfs';
import { LEWAT_KONTRAK, SUPABASE_URL } from './konfigurasi';

// Satu-satunya tempat yang menentukan mata uang di seluruh website
export const uang = (angka) => (LEWAT_KONTRAK
  ? `${Number(Number(angka).toFixed(4))} ETH`
  : `Rp${Number(angka).toLocaleString('en-US', { maximumFractionDigits: 0 })}`);

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Tanggal dalam zona waktu Jakarta, berbentuk 2026-12-31
export const tanggalJakarta = (waktu = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(waktu);

// Contoh hasil: 5 May 2027
export function tanggal(teks) {
  const hanyaTanggal = /^\d{4}-\d{2}-\d{2}$/.test(teks) ? teks : tanggalJakarta(new Date(teks));
  const [tahun, bulan, hari] = hanyaTanggal.split('-').map(Number);
  return `${hari} ${BULAN[bulan - 1]} ${tahun}`;
}

export const persenDana = (k) => Math.min(100, Math.round((k.dana_terkumpul / k.target_dana) * 100));

export const masihDibuka = (k) => k.deadline >= tanggalJakarta();

// Keterangan singkat di kartu: kapan berakhir, atau sudah sampai tahap mana
export function keteranganKartu(k) {
  if (k.rantai?.dibatalkan) return 'Cancelled';
  if (k.rantai?.berhenti && [1, 2].includes(k.rantai.tahap)) return 'Stopped';
  if (k.rantai?.tahap) return `Stage ${k.rantai.tahap} of 3 paid`;
  if (persenDana(k) >= 100) return 'Goal reached';
  return `${masihDibuka(k) ? 'Ends' : 'Ended'} ${tanggal(k.deadline)}`;
}

// Foto contoh ada di folder public, sedangkan foto dari pengelola ada di Supabase Storage.
// Foto proyek baru ada di IPFS, ditulis ipfs:besar:kecil.
// Ada dua ukuran: besar untuk halaman proyek, kecil untuk globe dan kartu.
export function urlFoto(gambar, kecil = false) {
  if (gambar.startsWith('/contoh/')) return kecil ? gambar.replace('/hd/', '/kecil/') : gambar;
  if (gambar.startsWith('ipfs:')) return alamatIpfs(gambar.split(':')[kecil ? 2 : 1]);
  if (!SUPABASE_URL) return '/contoh/tanpa-gambar.svg';
  return `${SUPABASE_URL}/storage/v1/object/public/foto/${gambar.split('/').map(encodeURIComponent).join('/')}`;
}
