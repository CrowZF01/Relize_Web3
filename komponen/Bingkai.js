import { ViewTransition } from 'react';
import Link from 'next/link';
import { keluar } from '@/app/aksi';
import { akunSaya } from '@/lib/data';
import { LEWAT_KONTRAK } from '@/lib/konfigurasi';
import { KONTRAK, LINK_KODE, pendek } from '@/lib/kontrak';
import LangitLatar from './LangitLatar';
import TombolDompet from './TombolDompet';

// Header dan footer yang sama di semua halaman. kelas menentukan file CSS mana yang berlaku.
// warna memberi langitnya cahaya senada kategori proyek. Beranda punya langitnya sendiri.
// Saat pindah halaman, header tetap di tempat sementara isinya memudar bergantian.
export default async function Bingkai({ kelas = '', masuk = false, warna, children }) {
  const akun = await akunSaya();
  const langit = kelas !== 'beranda' && kelas !== 'masuk';
  return (
    <ViewTransition enter="halaman" exit="halaman" default="none">
      <div className={`bingkai ${kelas}${langit ? ' berlangit' : ''}`}>
        {langit && <LangitLatar warna={warna} />}
        <ViewTransition name="kepala" share="kepala" default="none">
          <header className="atas">
            <Link className="logo" href="/"><img src="/logo/relize.svg" alt="Relize home" /></Link>
            {LEWAT_KONTRAK && <span className="uji">Testnet</span>}
            {akun && <p className="datang">{akun.nama}</p>}
            <nav>
              <Link href="/#projects" className="lebar">Projects</Link>
              <Link href="/#how" className="lebar">How it works</Link>
              <Link href="/#proof" className="lebar">Proof</Link>
              {akun?.peran !== 'donatur' && <Link href="/panel/baru" className="lebar">Start a project</Link>}
              {akun?.peran === 'donatur' && <Link href="/?riwayat=1" scroll={false}>History</Link>}
              {akun?.peran === 'pengelola' && <Link href="/panel">Panel</Link>}
              {akun && <form action={keluar}><button>Sign out</button></form>}
              {LEWAT_KONTRAK ? <TombolDompet /> : !akun && !masuk && <Link href="/masuk" className="nav-utama">Sign in</Link>}
            </nav>
          </header>
        </ViewTransition>
        {children}
        <footer className="bawah">
          <p>Small steps, big impact.</p>
          <p>&copy; {new Date().getFullYear()} Relize. Earth imagery: NASA and <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">Solar System Scope</a> (CC BY 4.0).</p>
          {LEWAT_KONTRAK && <p>Contract on Sepolia: <a href={LINK_KODE} target="_blank" rel="noreferrer">{pendek(KONTRAK)}</a></p>}
          <div className="logo-besar"><img src="/logo/relize.svg" alt="" loading="lazy" /></div>
        </footer>
      </div>
    </ViewTransition>
  );
}
