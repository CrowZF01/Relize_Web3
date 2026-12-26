'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import pakaiPlanet from './pakaiPlanet';

// Kamera hanya mendarat dari luar angkasa sekali per kunjungan, dan tidak saat membuka hasil pencarian
function pertamaKali() {
  if (location.hash || location.search) return false;
  try {
    if (sessionStorage.getItem('sudahMendarat')) return false;
    sessionStorage.setItem('sudahMendarat', '1');
  } catch { /* penyimpanan browser diblokir */ }
  return true;
}

// Layar pembuka: planet kampanye beserta menunya. Tanpa 3D, menunya tetap berfungsi.
export default function Dunia({ kampanye, koin, pesan, children }) {
  const tempat = useRef(null);
  const [aktif, setAktif] = useState(0);
  const [otomatis, setOtomatis] = useState(kampanye.length > 1);

  const planet = pakaiPlanet(tempat, () => ({
    kampanye,
    mendarat: pertamaKali(),
    saatDipilih: (i) => pilih(i),
    saatDigeser: () => setOtomatis(false),
    // Setelah berdonasi: planet berputar ke kampanye yang dibantu, lalu koin jatuh di sana
    saatSiap(p) {
      const tujuan = kampanye.findIndex((k) => k.id === koin);
      if (tujuan < 0) return;
      setOtomatis(false);
      setAktif(tujuan);
      p.putarKe(tujuan);
      p.jatuhkanKoin(tujuan);
    },
  }));

  function pilih(indeks, arah = 0) {
    const tujuan = (indeks + kampanye.length) % kampanye.length;
    setOtomatis(false);
    setAktif(tujuan);
    planet.current?.putarKe(tujuan, arah);
  }

  // Planet berputar sendiri sampai pengunjung mulai memilih
  useEffect(() => {
    if (!otomatis || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const pewaktu = setInterval(() => {
      if (document.hidden) return;
      const tujuan = (aktif + 1) % kampanye.length;
      setAktif(tujuan);
      planet.current?.putarKe(tujuan, 1);
    }, 5500);
    return () => clearInterval(pewaktu);
  }, [otomatis, aktif, kampanye.length, planet]);

  // Header transparan di atas planet, lalu menggelap saat digulir
  useEffect(() => {
    const kepala = document.querySelector('.beranda .atas');
    const atur = () => kepala?.classList.toggle('digulir', window.scrollY > 60);
    window.addEventListener('scroll', atur, { passive: true });
    atur();
    return () => window.removeEventListener('scroll', atur);
  }, []);

  const k = kampanye[aktif];
  return (
    <section className="dunia" aria-label="Kampanye di planet" ref={tempat}>
      {pesan && <div className="pesan-atas"><div className="pesan pesan-success" role="status">{pesan}</div></div>}
      <div className="dunia-judul">{children}</div>
      {k && (
        <div className="dunia-info" onPointerEnter={() => setOtomatis(false)} onFocus={() => setOtomatis(false)}>
          <button type="button" className="panah" onClick={() => pilih(aktif - 1, -1)} aria-label="Kampanye sebelumnya">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <div>
            <h2>{k.judul}</h2>
            <p className="dunia-ket">{k.lokasi}, {k.persen}% dari {k.target}</p>
            <Link className="tombol" href={`/kampanye/${k.id}`}>Lihat kampanye</Link>
          </div>
          <button type="button" className="panah" onClick={() => pilih(aktif + 1, 1)} aria-label="Kampanye berikutnya">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      )}
    </section>
  );
}
