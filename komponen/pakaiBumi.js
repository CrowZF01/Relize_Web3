'use client';

import { useLayoutEffect, useRef } from 'react';

// Memasang bumi 3D ke dalam elemen, dan membersihkannya saat pindah halaman.
// Three.js baru diunduh di sini, sehingga teks halaman tampil lebih dulu.
export default function pakaiBumi(tempat, buatOpsi) {
  const bumi = useRef(null);
  const opsi = useRef(buatOpsi);
  opsi.current = buatOpsi;

  // useLayoutEffect: globe berhenti tepat saat halamannya dilepas, bukan beberapa saat setelahnya
  useLayoutEffect(() => {
    const henti = new AbortController();
    const { signal } = henti;
    // Kanvas dibuat baru setiap kali, karena kanvas yang sudah dibersihkan tidak bisa dipakai lagi
    const canvas = document.createElement('canvas');
    canvas.className = 'kanvas';
    tempat.current.prepend(canvas);
    const { saatSiap, saatGagal, ...lain } = opsi.current();

    import('@/lib/tiga/bumi')
      .then(({ buatBumi }) => (signal.aborted ? null : buatBumi({
        canvas, signal, diam: matchMedia('(prefers-reduced-motion: reduce)').matches, ...lain,
      })))
      .then((b) => {
        if (!b) return;
        bumi.current = b;
        canvas.classList.add('siap');
        saatSiap?.(b);
      })
      .catch((error) => {
        if (signal.aborted) return;
        console.warn('Bumi 3D tidak ditampilkan:', error);
        saatGagal?.();
      });

    return () => {
      henti.abort();
      bumi.current?.hentikan();
      bumi.current = null;
      canvas.remove();
    };
  }, [tempat]);

  return bumi;
}
