import '@/gaya/rinci.css';
import '@/gaya/panel.css';
import { redirect } from 'next/navigation';
import Bingkai from '@/komponen/Bingkai';
import HalamanSaya from '@/komponen/HalamanSaya';
import { kampanyeDibuka } from '@/lib/data';
import { urlFoto } from '@/lib/format';
import { LEWAT_KONTRAK, WARNA_KATEGORI } from '@/lib/konfigurasi';

export const metadata = { title: 'My page' };
export const dynamic = 'force-dynamic';

// Donasi dan proyek milik satu dompet, dibaca langsung dari kontrak
export default async function Saya() {
  if (!LEWAT_KONTRAK) redirect('/masuk');
  const dikenal = (await kampanyeDibuka()).filter((k) => k.rantai).map((k) => ({ no: k.rantai.no, id: k.id, judul: k.judul, foto: urlFoto(k.gambar, true), warna: WARNA_KATEGORI[k.kategori] }));
  return <Bingkai kelas="panel-pengelola"><main className="isi bersahaja"><HalamanSaya dikenal={dikenal} /></main></Bingkai>;
}
