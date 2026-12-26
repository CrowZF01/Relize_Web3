import Link from 'next/link';
import { notFound } from 'next/navigation';
import FormKampanye from '@/komponen/FormKampanye';
import { satuKampanye, wajibPeran } from '@/lib/data';

export default async function EditKampanye({ params }) {
  const akun = await wajibPeran('pengelola', '/panel');
  const k = await satuKampanye((await params).id);
  if (!k || k.pengelola_id !== akun.id) notFound();
  return (
    <>
      <Link href={`/panel/${k.id}`} className="kembali">Kembali ke panel</Link>
      <h1 className="detail-judul">Edit kampanye</h1>
      <FormKampanye kampanye={k} penyelenggara={k.penyelenggara} />
    </>
  );
}
