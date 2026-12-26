import Pesan from '@/komponen/Pesan';

export const metadata = { title: 'Tidak ditemukan' };

export default function TidakDitemukan() {
  return <Pesan judul="Halaman tidak ditemukan" isi="Alamatnya salah, isinya sudah dihapus, atau kamu tidak punya akses ke sana." />;
}
