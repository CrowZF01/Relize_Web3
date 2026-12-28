import { ViewTransition } from 'react';
import Link from 'next/link';
import { keluar } from '@/app/aksi';
import { akunSaya } from '@/lib/data';
import { LEWAT_KONTRAK } from '@/lib/konfigurasi';
import { LINK_KODE } from '@/lib/kontrak';
import KotakSaran from './KotakSaran';
import LangitLatar from './LangitLatar';
import LogoSurya from './LogoSurya';
import TombolDompet from './TombolDompet';
import TombolGerak from './TombolGerak';
import Nyala from './Nyala';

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
              <Link href="/#how" className="lebar luas">How it works</Link>
              <Link href="/#proof" className="lebar luas">Proof</Link>
              {LEWAT_KONTRAK && <Link href="/about" className="lebar">Safety</Link>}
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
          <div className="bawah-isi">
            <div className="bawah-ajakan">
              <Nyala tag="p" className="moto" teks="Small steps, big impact." />
              {LEWAT_KONTRAK && <KotakSaran kelas="tombol tombol-garis" />}
            </div>
            <nav aria-label="Explore">
              <h2>Explore</h2>
              <Link href="/#projects">Projects</Link>
              <Link href="/#how">How it works</Link>
              <Link href="/#proof">Check a gift</Link>
              {akun?.peran !== 'donatur' && <Link href="/panel/baru">Start a project</Link>}
            </nav>
            {LEWAT_KONTRAK && (
              <nav aria-label="Look inside">
                <h2>Look inside</h2>
                <Link href="/about">About and safety</Link>
                <Link href="/#trust">Try to cheat</Link>
                <a href={LINK_KODE} target="_blank" rel="noreferrer">Contract on Sepolia</a>
                <a href="https://github.com/CrowZF01/Relize_Web3" target="_blank" rel="noreferrer">Code on GitHub</a>
              </nav>
            )}
          </div>
          <LogoSurya />
          <div className="bawah-akhir">
            <p>&copy; {new Date().getFullYear()} Relize</p>
            <p>Earth images: NASA and <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">Solar System Scope</a> (CC BY 4.0)</p>
            <TombolGerak />
          </div>
        </footer>
      </div>
    </ViewTransition>
  );
}
