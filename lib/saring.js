import { KATEGORI } from './konfigurasi';
import { tanggalJakarta } from './format';

export const PER_HALAMAN = 7; // pas untuk susunan mosaik: 2 + 3 + 2 kartu

const teks = (nilai) => (typeof nilai === 'string' ? nilai.trim() : '');

// Membaca filter dari alamat halaman, contoh: ?kategori=Kesehatan&urut=target
export function bacaFilter(p) {
  return {
    cari: teks(p.cari),
    kategori: KATEGORI.includes(p.kategori) ? p.kategori : '',
    waktu: ['7', '30', 'lebih'].includes(p.waktu) ? p.waktu : '',
    urut: p.urut === 'target' ? 'target' : 'deadline',
  };
}

export function saring(daftar, filter, halamanDiminta) {
  const batas = (hari) => tanggalJakarta(new Date(Date.now() + hari * 86_400_000));
  const kunci = filter.cari.toLowerCase();
  const cocok = daftar.filter((k) =>
    (!filter.kategori || k.kategori === filter.kategori)
    && (filter.waktu !== '7' || k.deadline <= batas(7))
    && (filter.waktu !== '30' || k.deadline <= batas(30))
    && (filter.waktu !== 'lebih' || k.deadline > batas(30))
    && (!kunci || [k.judul, k.kategori, k.deskripsi, k.lokasi, k.penyelenggara].some((t) => t.toLowerCase().includes(kunci))));

  const deadline = (a, b) => a.deadline.localeCompare(b.deadline);
  const target = (a, b) => a.target_dana - b.target_dana;
  const [utama, kedua] = filter.urut === 'target' ? [target, deadline] : [deadline, target];
  cocok.sort((a, b) => utama(a, b) || kedua(a, b) || a.id - b.id);

  const jumlahHalaman = Math.max(1, Math.ceil(cocok.length / PER_HALAMAN));
  const halaman = Math.min(Math.max(1, Number.parseInt(halamanDiminta, 10) || 1), jumlahHalaman);
  return { jumlah: cocok.length, halaman, jumlahHalaman, isi: cocok.slice((halaman - 1) * PER_HALAMAN, halaman * PER_HALAMAN) };
}

// Tautan yang membawa semua filter. Nilai bawaan tidak ditulis supaya alamatnya pendek.
export function tautan(filter, halaman = 1) {
  const p = new URLSearchParams();
  Object.entries(filter).forEach(([k, v]) => { if (v && !(k === 'urut' && v === 'deadline')) p.set(k, v); });
  if (halaman > 1) p.set('hal', halaman);
  const q = p.toString();
  return q ? `/?${q}` : '/';
}
