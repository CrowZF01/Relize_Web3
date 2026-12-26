import PilihKampanye from '@/komponen/PilihKampanye';
import { kampanyeSaya, wajibPeran } from '@/lib/data';

export default async function Panel({ searchParams }) {
  const akun = await wajibPeran('pengelola', '/panel');
  const daftar = await kampanyeSaya(akun.id);
  return (
    <>
      {(await searchParams).pesan === 'dihapus' && <div className="pesan pesan-success" role="status">Project deleted.</div>}
      <PilihKampanye daftar={daftar} />
      <div className="pembuka">
        <h1>Hello, {akun.nama}</h1>
        <p>Choose a project above to see its funding and check new gifts, or start a new one.</p>
      </div>
    </>
  );
}
