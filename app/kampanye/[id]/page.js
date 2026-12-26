import Link from 'next/link';
import { notFound } from 'next/navigation';
import '@/gaya/rinci.css';
import Bingkai from '@/komponen/Bingkai';
import Foto from '@/komponen/Foto';
import Ikon from '@/komponen/Ikon';
import RincianKampanye from '@/komponen/RincianKampanye';
import { akunSaya, jejakDonasi, satuKampanye } from '@/lib/data';
import { masihDibuka } from '@/lib/format';

export async function generateMetadata({ params }) {
  const k = await satuKampanye((await params).id);
  return k ? { title: k.judul, description: k.sub_judul } : { title: 'Project not found' };
}

export default async function Kampanye({ params }) {
  const k = await satuKampanye((await params).id);
  if (!k) notFound();
  const [akun, jejak] = await Promise.all([akunSaya(), jejakDonasi(k.id)]);
  const { deskripsi, ...kampanye } = k;

  return (
    <Bingkai>
      <main className="isi">
        <RincianKampanye
          kampanye={kampanye}
          deskripsi={deskripsi}
          jejak={jejak}
          peran={akun?.peran}
          foto={<Foto kampanye={k} bingkai="sampul-foto" alt={`Photo of ${k.judul}`} />}
          kembali={<Link href={masihDibuka(k) ? `/?di=${k.id}` : '/#projects'} scroll={!masihDibuka(k)} className="tombol tombol-garis tombol-kembali"><Ikon nama="kiri" />{masihDibuka(k) ? 'See it on the globe' : 'All projects'}</Link>}
        />
      </main>
    </Bingkai>
  );
}
