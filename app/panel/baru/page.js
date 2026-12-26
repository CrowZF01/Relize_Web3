import Link from 'next/link';
import FormKampanye from '@/komponen/FormKampanye';
import { wajibPeran } from '@/lib/data';
import { MODE_CONTOH } from '@/lib/konfigurasi';

export default async function KampanyeBaru() {
  // Di mode contoh formulirnya bisa dilihat dan dicoba, tetapi tidak bisa disimpan
  const akun = MODE_CONTOH ? { nama: 'You' } : await wajibPeran('pengelola', '/panel/baru');
  return (
    <>
      {!MODE_CONTOH && <Link href="/panel" className="kembali">Back to the panel</Link>}
      <h1 className="detail-judul">Start a project</h1>
      <FormKampanye penyelenggara={akun.nama} />
    </>
  );
}
