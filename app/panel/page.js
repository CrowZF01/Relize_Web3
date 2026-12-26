import PilihKampanye from '@/komponen/PilihKampanye';
import { kampanyeSaya, wajibPeran } from '@/lib/data';

export default async function Panel({ searchParams }) {
  const akun = await wajibPeran('pengelola', '/panel');
  const daftar = await kampanyeSaya(akun.id);
  return (
    <>
      {(await searchParams).pesan === 'dihapus' && <div className="pesan pesan-success" role="status">Kampanye sudah dihapus.</div>}
      <PilihKampanye daftar={daftar} />
      <div className="pembuka">
        <h1>Halo, {akun.nama}</h1>
        <p>Pilih kampanye di atas untuk melihat dana dan mengecek donasi yang masuk, atau mulai penggalangan dana baru.</p>
      </div>
    </>
  );
}
