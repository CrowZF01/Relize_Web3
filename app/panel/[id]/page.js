import Link from 'next/link';
import { notFound } from 'next/navigation';
import DonasiMasuk from '@/komponen/DonasiMasuk';
import PilihKampanye from '@/komponen/PilihKampanye';
import Progres from '@/komponen/Progres';
import { donasiMasuk, kampanyeSaya, satuKampanye, wajibPeran } from '@/lib/data';
import { persenDana, tanggal, uang, urlFoto } from '@/lib/format';
import { LABEL_KATEGORI } from '@/lib/konfigurasi';

const PESAN = { dibuat: 'Your project is live.', diperbarui: 'Your changes are saved.' };

export default async function PanelKampanye({ params, searchParams }) {
  const { id } = await params;
  const akun = await wajibPeran('pengelola', '/panel');
  const k = await satuKampanye(id);
  if (!k || k.pengelola_id !== akun.id) notFound();
  const [daftar, donasi] = await Promise.all([kampanyeSaya(akun.id), donasiMasuk(k.id)]);
  const menunggu = donasi.filter((d) => d.status === 'PENDING').reduce((n, d) => n + d.nominal, 0);
  const pesan = PESAN[(await searchParams).pesan];

  return (
    <>
      {pesan && <div className="pesan pesan-success" role="status">{pesan}</div>}
      <PilihKampanye daftar={daftar} dipilih={k.id} />
      <div className="detail-judul">
        <h1>{k.judul}</h1>
        <p>{k.sub_judul}</p>
      </div>
      <div className="detail">
        <div>
          <img className="poster" src={urlFoto(k.gambar)} alt="Project photo" />
          <p className="cerita">{k.deskripsi}</p>
        </div>
        <aside className="panel" aria-label="Funding">
          <p className="persen">{persenDana(k)}%</p>
          <p className="terkumpul"><strong>{uang(k.dana_terkumpul)}</strong> of {uang(k.target_dana)}</p>
          <Progres kampanye={k} />
          <dl className="fakta">
            <div><dt>Waiting for a check</dt><dd className="pending">{uang(menunggu)}</dd></div>
            <div><dt>Category</dt><dd>{LABEL_KATEGORI[k.kategori]}</dd></div>
            <div><dt>Location</dt><dd>{k.lokasi}</dd></div>
            <div><dt>Ends</dt><dd>{tanggal(k.deadline)}</dd></div>
          </dl>
          <Link href={`/panel/${k.id}/edit`} className="tombol">Edit project</Link>
        </aside>
      </div>
      <DonasiMasuk donasi={donasi} />
    </>
  );
}
