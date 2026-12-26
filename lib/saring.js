import { KATEGORI, LABEL_KATEGORI } from './konfigurasi';
import { tanggalJakarta } from './format';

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

export function saring(daftar, filter) {
  const batas = (hari) => tanggalJakarta(new Date(Date.now() + hari * 86_400_000));
  const kunci = filter.cari.trim().toLowerCase();
  const cocok = daftar.filter((k) =>
    (!filter.kategori || k.kategori === filter.kategori)
    && (filter.waktu !== '7' || k.deadline <= batas(7))
    && (filter.waktu !== '30' || k.deadline <= batas(30))
    && (filter.waktu !== 'lebih' || k.deadline > batas(30))
    && (!kunci || [k.judul, k.sub_judul, LABEL_KATEGORI[k.kategori], k.lokasi, k.penyelenggara].some((t) => t.toLowerCase().includes(kunci))));

  const deadline = (a, b) => a.deadline.localeCompare(b.deadline);
  const target = (a, b) => a.target_dana - b.target_dana;
  const [utama, kedua] = filter.urut === 'target' ? [target, deadline] : [deadline, target];
  return cocok.sort((a, b) => utama(a, b) || kedua(a, b) || a.id - b.id);
}

// Alamat yang membawa semua filter, supaya hasil pencarian bisa dibagikan. Nilai bawaan tidak ditulis.
export function tautan(filter) {
  const p = new URLSearchParams();
  Object.entries(filter).forEach(([k, v]) => { if (v && !(k === 'urut' && v === 'deadline')) p.set(k, v); });
  const q = p.toString();
  return q ? `/?${q}` : '/';
}
