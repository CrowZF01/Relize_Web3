import Link from 'next/link';
import { notFound } from 'next/navigation';
import '@/gaya/rinci.css';
import Bingkai from '@/komponen/Bingkai';
import Foto from '@/komponen/Foto';
import Jejak from '@/komponen/Jejak';
import Progres from '@/komponen/Progres';
import { akunSaya, jejakDonasi, satuKampanye } from '@/lib/data';
import { masihDibuka, persenDana, rupiah, tanggal } from '@/lib/format';

export async function generateMetadata({ params }) {
  const k = await satuKampanye((await params).id);
  return k ? { title: k.judul, description: k.sub_judul } : { title: 'Kampanye tidak ditemukan' };
}

export default async function Kampanye({ params }) {
  const k = await satuKampanye((await params).id);
  if (!k) notFound();
  const [akun, jejak] = await Promise.all([akunSaya(), jejakDonasi(k.id)]);

  return (
    <Bingkai kelas="rinci">
      <div className="sampul">
        <Foto kampanye={k} alt={`Foto kampanye ${k.judul}`} />
        <div className="sampul-isi">
          <Link href="/#kampanye" className="kembali">Kembali ke daftar kampanye</Link>
          <h1>{k.judul}</h1>
          <p>{k.sub_judul}</p>
        </div>
      </div>
      <main className="isi">
        <div className="detail detail-bersampul">
          <div><p className="cerita">{k.deskripsi}</p></div>

          <aside className="panel" aria-label="Status dana">
            <p className="persen">{persenDana(k)}%</p>
            <p className="terkumpul"><strong>{rupiah(k.dana_terkumpul)}</strong> dari {rupiah(k.target_dana)}</p>
            <Progres kampanye={k} />
            <dl className="fakta">
              <div><dt>Pengelola</dt><dd>{k.penyelenggara}</dd></div>
              <div><dt>Lokasi</dt><dd>{k.lokasi}</dd></div>
              <div><dt>Kategori</dt><dd>{k.kategori}</dd></div>
              <div><dt>Berakhir</dt><dd>{tanggal(k.deadline)}</dd></div>
            </dl>
            {!masihDibuka(k) ? <p className="info-status">Penggalangan dana ini sudah berakhir.</p>
              : akun?.peran === 'pengelola' ? <p className="info-status">Masuk dengan akun donatur untuk berdonasi.</p>
                : <Link href={`/kampanye/${k.id}/donasi`} className="tombol tombol-penuh">{akun ? 'Donasi sekarang' : 'Masuk untuk berdonasi'}</Link>}
          </aside>
        </div>

        {jejak.length > 0 && (
          <section className="detail-jejak">
            <h2>Jejak donasi kampanye ini</h2>
            <Jejak isi={jejak} />
          </section>
        )}
      </main>
    </Bingkai>
  );
}
