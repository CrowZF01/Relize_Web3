'use client';

import { useEffect, useRef } from 'react';
import pakaiPlanet from './pakaiPlanet';

const KATEGORI = ['Kemanusiaan', 'Lingkungan', 'Pendidikan', 'Kesehatan', 'Lingkungan', 'Kemanusiaan', 'Pendidikan', 'Lingkungan', 'Kesehatan'];

// Planet di halaman masuk dan daftar: hanya hiasan yang berputar pelan
export default function PlanetHiasan() {
  const tempat = useRef(null);
  const planet = pakaiPlanet(tempat, () => ({
    kampanye: KATEGORI.map((kategori, i) => ({ kategori, persen: 30 + ((i * 37) % 70) })),
    berawan: false,
    saatDipilih() {},
    saatDigeser() {},
  }));

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let ke = 0;
    const pewaktu = setInterval(() => { if (!document.hidden) planet.current?.putarKe(++ke % KATEGORI.length, 1); }, 6000);
    return () => clearInterval(pewaktu);
  }, [planet]);

  return <div ref={tempat} />;
}
