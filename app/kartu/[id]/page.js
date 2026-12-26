import '@/gaya/kartu.css';
import Bingkai from '@/komponen/Bingkai';
import KartuDonasi from '@/komponen/KartuDonasi';
import Pesan from '@/komponen/Pesan';
import { satuDonasiSaya, wajibPeran } from '@/lib/data';
import { rupiah, tanggal, urlFoto } from '@/lib/format';
import { LABEL_STATUS } from '@/lib/konfigurasi';

export const metadata = { title: 'Kartu donasi' };

export default async function Kartu({ params }) {
  const { id } = await params;
  const akun = await wajibPeran('donatur', `/kartu/${encodeURIComponent(id)}`);
  const d = await satuDonasiSaya(id);
  if (!d) return <Pesan judul="Kartu tidak ditemukan" isi="Kartu donasi ini tidak ada atau bukan milik akunmu." />;

  const penjelasan = {
    PENDING: `${d.kampanye.penyelenggara} sedang mencocokkan bukti transfermu.`,
    BERHASIL: 'Donasimu sudah masuk ke dana kampanye dan tercatat di jejak publik.',
    DITOLAK: 'Bukti transfer tidak cocok, jadi donasi ini tidak dihitung. Hubungi pengelola jika menurutmu ini keliru.',
  }[d.status];

  return (
    <Bingkai kelas="halaman-kartu">
      <main className="isi kartu-tata">
        <KartuDonasi
          kartu={{
            nomor: d.id, kampanye: d.kampanye.id, status: d.status, label: LABEL_STATUS[d.status], nominal: rupiah(d.nominal),
            judul: d.kampanye.judul, foto: urlFoto(d.kampanye.gambar), nama: akun.nama, tanggal: tanggal(d.dibuat),
          }}
        >
          <h1>Terima kasih, {akun.nama.split(' ')[0]}</h1>
          <p className="kartu-ket">{penjelasan}</p>
          {d.pesan && <blockquote>{d.pesan}</blockquote>}
        </KartuDonasi>
      </main>
    </Bingkai>
  );
}
