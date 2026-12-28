import Link from 'next/link';
import { notFound } from 'next/navigation';
import '@/gaya/rinci.css';
import Bingkai from '@/komponen/Bingkai';
import Foto from '@/komponen/Foto';
import Ikon from '@/komponen/Ikon';
import MenungguTinjauan from '@/komponen/MenungguTinjauan';
import RincianKampanye from '@/komponen/RincianKampanye';
import { akunSaya, jejakDonasi, satuKampanye } from '@/lib/data';
import { WARNA_KATEGORI } from '@/lib/konfigurasi';
import { masihDibuka, urlFoto } from '@/lib/format';
import { ID_BARU } from '@/lib/proyek';
import { belumDisetujui } from '@/lib/rantai';

// Proyek yang sudah ada di kontrak, tetapi belum disetujui untuk tampil
const menunggu = async (id) => (/^\d{4,9}$/.test(id) ? belumDisetujui(Number(id) - ID_BARU) : null);

export async function generateMetadata({ params }) {
  const { id } = await params;
  const k = await satuKampanye(id);
  if (k) return { title: k.judul, description: k.sub_judul, openGraph: { title: k.judul, description: k.sub_judul, images: [urlFoto(k.gambar)] } };
  return { title: await menunggu(id) ? 'Waiting for a check' : 'Project not found', robots: { index: false } };
}

export default async function Kampanye({ params }) {
  const { id } = await params;
  const k = await satuKampanye(id);
  if (!k) {
    const r = await menunggu(id);
    if (!r) notFound();
    return <Bingkai><main className="isi bersahaja"><MenungguTinjauan id={Number(id)} r={r} /></main></Bingkai>;
  }
  const [akun, jejak] = await Promise.all([akunSaya(), jejakDonasi(k.id)]);
  const { deskripsi, ...kampanye } = k;

  return (
    <Bingkai warna={WARNA_KATEGORI[k.kategori]}>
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
