import Link from 'next/link';
import BuatProyek from '@/komponen/BuatProyek';
import FormKampanye from '@/komponen/FormKampanye';
import { wajibPeran } from '@/lib/data';
import { LEWAT_KONTRAK } from '@/lib/konfigurasi';

export const metadata = { title: 'Start a project' };

export default async function KampanyeBaru() {
  if (LEWAT_KONTRAK) return <BuatProyek />;
  const akun = await wajibPeran('pengelola', '/panel/baru');
  return (
    <>
      <Link href="/panel" className="kembali">Back to the panel</Link>
      <h1 className="detail-judul">Start a project</h1>
      <FormKampanye penyelenggara={akun.nama} />
    </>
  );
}
