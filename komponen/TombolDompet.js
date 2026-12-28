'use client';

import Link from 'next/link';
import { pakaiDompet } from '@/lib/dompet';

// Pengganti tombol masuk: dompetnya sendiri yang menjadi akun. Titik hijau berarti dompetnya tersambung.
export default function TombolDompet() {
  const { alamat } = pakaiDompet();
  return <Link href="/saya" className={alamat ? 'nav-utama tersambung' : 'nav-utama'} aria-label={alamat ? 'My page, wallet connected' : undefined}>My page</Link>;
}
