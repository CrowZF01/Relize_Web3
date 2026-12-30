'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { LEWAT_KONTRAK } from '@/lib/konfigurasi';
import { tenang } from '@/lib/tenang';
import Bulan from './Bulan';
import Nyala from './Nyala';

const KALIMAT = LEWAT_KONTRAK
  ? 'You should not have to trust a stranger with your money. So here, nobody holds it. The rules do.'
  : 'You should not have to wonder where your money went. So here, every gift is checked, and everyone can follow it.';
const CERITA = LEWAT_KONTRAK ? [
  ['The problem', 'When you give online, you rarely see where the money waits, or who can reach it.'],
  ['What we did', 'We took ourselves out of the middle. A locked box holds every gift, and it follows the same rules for everyone.'],
  ['What you get', 'Your gift moves forward when there is proof. If the proof does not convince you, the rest comes back to you.'],
] : [
  ['The problem', 'When you give online, you rarely see whether the money arrived.'],
  ['What we did', 'Every transfer is matched with its proof before it counts.'],
  ['What you get', 'A public trail of accepted gifts that anyone can read.'],
];

// Bagian akhir beranda: kalimat yang menyala kata demi kata saat digulir, lalu bumi yang terbit, dilihat dari bulan.
export default function Penutup() {
  const wadah = useRef(null);

  useEffect(() => {
    if (tenang()) return undefined;
    const e = wadah.current;
    const kalimat = e.querySelector('.kalimat');
    const kata = [...kalimat.children];
    const ajakan = e.querySelector('.ajakan');
    let nomor = 0;
    let [kini, bit] = [null, null];             // nilai yang tergambar, mengejar posisi gulir supaya geraknya halus
    const batasi = (x) => Math.min(1, Math.max(0, x));
    let lalu = 0;
    const tertulis = [];                        // yang sudah tertulis di tiap kata, supaya hanya yang berubah yang digambar ulang
    const gambar = (ms) => {
      // Mengikuti waktu, jadi sama halusnya di layar 60 maupun 120 Hz
      const kejar = 1 - Math.exp(-Math.min(0.05, lalu ? (ms - lalu) / 1000 : 1 / 60) * 9);
      lalu = ms;
      const h = window.innerHeight;
      const a = kalimat.getBoundingClientRect();
      const b = ajakan.getBoundingClientRect();
      const tujuKata = batasi((h * 0.88 - a.top) / (a.height + h * 0.34));
      const tujuBit = batasi((h - b.top) / Math.min(b.height, h));
      kini = kini === null ? tujuKata : kini + (tujuKata - kini) * kejar;
      bit = bit === null ? tujuBit : bit + (tujuBit - bit) * kejar;
      kata.forEach((k, i) => {
        const n = kini * (kata.length + 7) - i;
        const [terang, putih] = [(0.16 + 0.84 * batasi(n)).toFixed(3), `${Math.round(batasi((n - 0.6) / 3.5) * 100)}%`];
        if (tertulis[i] === terang + putih) return;
        tertulis[i] = terang + putih;
        k.style.opacity = terang;
        k.style.setProperty('--putih', putih);
      });
      ajakan.style.setProperty('--terbit', (1 - (1 - bit) ** 2).toFixed(4));
      nomor = Math.abs(tujuKata - kini) + Math.abs(tujuBit - bit) > 0.0008 ? requestAnimationFrame(gambar) : 0;
      if (!nomor) lalu = 0;
    };
    const bangun = () => { if (!nomor) nomor = requestAnimationFrame(gambar); };
    // Hanya bekerja selama bagiannya dekat dengan layar
    const pengamat = new IntersectionObserver(([x]) => {
      window.removeEventListener('scroll', bangun);
      if (x.isIntersecting) { window.addEventListener('scroll', bangun, { passive: true }); bangun(); }
    }, { rootMargin: '20% 0px' });
    pengamat.observe(e);
    window.addEventListener('resize', bangun);
    return () => { pengamat.disconnect(); cancelAnimationFrame(nomor); window.removeEventListener('scroll', bangun); window.removeEventListener('resize', bangun); };
  }, []);

  return (
    <div className="penutup" ref={wadah}>
      <section className="isi">
        <h2 className="kalimat" aria-label={KALIMAT}>{KALIMAT.split(' ').flatMap((k, i) => [<span key={i} aria-hidden="true">{k}</span>, ' '])}</h2>
        <dl className="cerita-kita">
          {CERITA.map(([judul, teks], i) => <div key={judul} data-muncul="" style={{ '--i': i }}><dt>{judul}</dt><dd>{teks}</dd></div>)}
        </dl>
        {LEWAT_KONTRAK && <p className="belum" data-muncul=""><strong>Not finished yet.</strong> The contract is live on Sepolia, a test network, so only test money moves here. Projects marked Sample are there to show the idea.</p>}
      </section>
      <section className="ajakan">
        <Bulan />
        <div className="ajakan-isi">
          <Nyala teks="Somewhere on that blue world, someone needs a small step" />
          <div className="ajakan-tombol">
            <a href="#projects" className="tombol">Find a project</a>
            <Link href="/panel/baru" className="tombol tombol-garis">Start your own</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
