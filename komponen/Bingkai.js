import Link from 'next/link';
import { keluar } from '@/app/aksi';
import { akunSaya } from '@/lib/data';

// Header dan footer yang sama di semua halaman. kelas menentukan file CSS mana yang berlaku.
export default async function Bingkai({ kelas = '', masuk = false, children }) {
  const akun = await akunSaya();
  return (
    <div className={`bingkai ${kelas}`}>
      <header className="atas">
        <Link className="logo" href="/"><img src="/logo/relize.svg" alt="Relize, ke beranda" /></Link>
        {akun && <p className="datang">{akun.nama}</p>}
        <nav>
          <Link href="/">Beranda</Link>
          {akun?.peran === 'donatur' && <Link href="/?riwayat=1" scroll={false}>Riwayat</Link>}
          {akun?.peran === 'pengelola' && <Link href="/panel">Panel</Link>}
          {akun && <form action={keluar}><button>Keluar</button></form>}
          {!akun && !masuk && <Link href="/masuk" className="nav-utama">Masuk</Link>}
        </nav>
      </header>
      {children}
      <footer className="bawah">
        <p>Setiap rupiah yang kamu berikan berarti bagi mereka.</p>
        <p>&copy; {new Date().getFullYear()} Relize</p>
        <div className="logo-besar"><img src="/logo/relize.svg" alt="" loading="lazy" /></div>
      </footer>
    </div>
  );
}
