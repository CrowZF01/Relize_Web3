'use client';

import { useEffect, useRef } from 'react';

// Judul yang dinyalakan bintang kecil: bintangnya melintas dari kiri ke kanan, dan tiap kata menyala saat dilewati.
// langsung: mulai begitu halaman terbuka. Tanpa itu, mulai saat judulnya terlihat. Gerakannya CSS saja (app/global.css).
export default function Nyala({ teks, tag: Tag = 'h2', langsung = false, className = '', ...sisa }) {
  const ref = useRef(null);
  useEffect(() => {
    if (langsung) return undefined;
    const pengamat = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      ref.current.dataset.tampak = '';
      pengamat.disconnect();
    }, { rootMargin: '0px 0px -12% 0px' });
    pengamat.observe(ref.current);
    return () => pengamat.disconnect();
  }, [langsung]);

  let huruf = 0;
  const isi = teks.split(' ').flatMap((kata, i) => {
    const gaya = { '--a': huruf, '--p': kata.length };
    huruf += kata.length + 1;
    return [i ? ' ' : '', <span key={i} style={gaya}>{kata}</span>];
  });
  return <Tag ref={ref} className={`nyala ${className}`.trim()} data-langsung={langsung ? '' : undefined} {...sisa}>{isi}</Tag>;
}
