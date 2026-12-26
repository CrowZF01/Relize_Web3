import Link from 'next/link';
import FormKampanye from '@/komponen/FormKampanye';
import { wajibPeran } from '@/lib/data';

export default async function KampanyeBaru() {
  const akun = await wajibPeran('pengelola', '/panel/baru');
  return (
    <>
      <Link href="/panel" className="kembali">Kembali ke panel</Link>
      <h1 className="detail-judul">Buat kampanye baru</h1>
      <FormKampanye penyelenggara={akun.nama} />
    </>
  );
}
