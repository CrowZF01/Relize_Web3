'use client';

import Link from 'next/link';
import { pakaiDompet } from '@/lib/dompet';

// Pengganti tombol masuk: dompetnya sendiri yang menjadi akun. Titik hijau berarti dompetnya tersambung.
export default function TombolDompet() {
  const { alamat } = pakaiDompet();
  if (!alamat) return <Link href="/saya" className="nav-utama">Connect wallet</Link>;
  return <Link href="/saya" className="nav-utama tersambung" aria-label="My page, wallet connected">My page</Link>;
}
