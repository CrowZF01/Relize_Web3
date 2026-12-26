import '@/gaya/kartu.css';
import Bingkai from '@/komponen/Bingkai';
import KartuDonasi from '@/komponen/KartuDonasi';
import Pesan from '@/komponen/Pesan';
import { satuDonasiSaya, wajibPeran } from '@/lib/data';
import { tanggal, uang, urlFoto } from '@/lib/format';
import { LABEL_STATUS } from '@/lib/konfigurasi';

export const metadata = { title: 'Gift card' };

export default async function Kartu({ params }) {
  const { id } = await params;
  const akun = await wajibPeran('donatur', `/kartu/${encodeURIComponent(id)}`);
  const d = await satuDonasiSaya(id);
  if (!d) return <Pesan judul="Card not found" isi="This card does not exist, or it belongs to another account." />;

  const penjelasan = {
    PENDING: `${d.kampanye.penyelenggara} is checking your proof of transfer.`,
    BERHASIL: 'Your gift is part of the project now, and it is listed in the public trail.',
    DITOLAK: 'The proof did not match, so this gift is not counted. Contact the organiser if you think that is a mistake.',
  }[d.status];

  return (
    <Bingkai kelas="halaman-kartu">
      <main className="isi kartu-tata">
        <KartuDonasi
          kartu={{
            nomor: d.id, kampanye: d.kampanye.id, status: d.status, label: LABEL_STATUS[d.status], nominal: uang(d.nominal),
            judul: d.kampanye.judul, foto: urlFoto(d.kampanye.gambar), nama: akun.nama, tanggal: tanggal(d.dibuat),
          }}
        >
          <h1>Thank you, {akun.nama.split(' ')[0]}</h1>
          <p className="kartu-ket">{penjelasan}</p>
          {d.pesan && <blockquote>{d.pesan}</blockquote>}
        </KartuDonasi>
      </main>
    </Bingkai>
  );
}
