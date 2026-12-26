import Link from 'next/link';
import { notFound } from 'next/navigation';
import '@/gaya/donasi.css';
import Bingkai from '@/komponen/Bingkai';
import FormDonasi from '@/komponen/FormDonasi';
import Foto from '@/komponen/Foto';
import Pesan from '@/komponen/Pesan';
import Progres from '@/komponen/Progres';
import { satuKampanye, wajibPeran } from '@/lib/data';
import { masihDibuka, uang } from '@/lib/format';

export const metadata = { title: 'Give' };

export default async function Donasi({ params }) {
  const k = await satuKampanye((await params).id);
  if (!k) notFound();
  const akun = await wajibPeran('donatur', `/kampanye/${k.id}/donasi`);
  if (!masihDibuka(k)) {
    return <Pesan judul="This project has ended" isi="It is past its end date, so it does not take new gifts." />;
  }

  return (
    <Bingkai kelas="halaman-donasi">
      <main className="isi">
        <Link href={`/kampanye/${k.id}`} className="kembali">Back to the project</Link>
        <div className="donasi">
          <aside className="tujuan">
            <Foto kampanye={k} />
            <h2>{k.judul}</h2>
            <Progres kampanye={k} />
            <p><strong>{uang(k.dana_terkumpul)}</strong> of {uang(k.target_dana)}</p>
          </aside>
          <div>
            <h1>Send your gift</h1>
            <p className="donatur">From <strong>{akun.nama}</strong> ({akun.email})</p>
            <FormDonasi kampanye={k.id} />
          </div>
        </div>
      </main>
    </Bingkai>
  );
}
