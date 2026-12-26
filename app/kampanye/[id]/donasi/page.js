import Link from 'next/link';
import { notFound } from 'next/navigation';
import '@/gaya/donasi.css';
import Bingkai from '@/komponen/Bingkai';
import FormDonasi from '@/komponen/FormDonasi';
import Foto from '@/komponen/Foto';
import Pesan from '@/komponen/Pesan';
import Progres from '@/komponen/Progres';
import { satuKampanye, wajibPeran } from '@/lib/data';
import { masihDibuka, rupiah } from '@/lib/format';

export const metadata = { title: 'Donasi' };

export default async function Donasi({ params }) {
  const k = await satuKampanye((await params).id);
  if (!k) notFound();
  const akun = await wajibPeran('donatur', `/kampanye/${k.id}/donasi`);
  if (!masihDibuka(k)) {
    return <Pesan judul="Penggalangan dana sudah berakhir" isi="Kampanye ini sudah melewati batas waktunya, jadi tidak menerima donasi lagi." />;
  }

  return (
    <Bingkai kelas="halaman-donasi">
      <main className="isi">
        <Link href={`/kampanye/${k.id}`} className="kembali">Kembali ke kampanye</Link>
        <div className="donasi">
          <aside className="tujuan">
            <Foto kampanye={k} />
            <h2>{k.judul}</h2>
            <Progres kampanye={k} />
            <p><strong>{rupiah(k.dana_terkumpul)}</strong> dari {rupiah(k.target_dana)}</p>
          </aside>
          <div>
            <h1>Kirim donasi</h1>
            <p className="donatur">Atas nama <strong>{akun.nama}</strong> ({akun.email})</p>
            <FormDonasi kampanye={k.id} />
          </div>
        </div>
      </main>
    </Bingkai>
  );
}
