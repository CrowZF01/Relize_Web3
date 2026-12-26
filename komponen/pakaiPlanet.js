'use client';

import { useEffect, useRef } from 'react';

// Memasang planet 3D ke dalam elemen, dan membersihkannya saat pindah halaman.
// Three.js baru diunduh di sini, sehingga teks halaman tampil lebih dulu.
export default function pakaiPlanet(tempat, buatOpsi) {
  const planet = useRef(null);
  const opsi = useRef(buatOpsi);
  opsi.current = buatOpsi;

  useEffect(() => {
    let batal = false;
    // Kanvas dibuat baru setiap kali, karena kanvas yang sudah dibersihkan tidak bisa dipakai lagi
    const canvas = document.createElement('canvas');
    canvas.id = 'planet';
    canvas.setAttribute('aria-hidden', 'true');
    tempat.current.prepend(canvas);

    import('@/lib/tiga/planet').then(({ buatPlanet }) => {
      if (batal) return;
      const { saatSiap, ...lain } = opsi.current();
      planet.current = buatPlanet({ canvas, diam: matchMedia('(prefers-reduced-motion: reduce)').matches, ...lain });
      canvas.classList.add('planet-siap');
      saatSiap?.(planet.current);
    }).catch((error) => console.warn('Planet 3D tidak ditampilkan:', error));

    return () => {
      batal = true;
      planet.current?.hentikan();
      planet.current = null;
      canvas.remove();
    };
  }, [tempat]);

  return planet;
}
