'use client';

import { useEffect } from 'react';

// Memunculkan elemen bertanda data-muncul dengan halus, sekali saja, saat pertama kali terlihat.
// Gerakannya ada di app/global.css. Tanpa JavaScript, semuanya langsung terlihat.
export default function Pengamat() {
  useEffect(() => {
    const pengamat = new IntersectionObserver((daftar) => {
      for (const { isIntersecting, target } of daftar) {
        if (!isIntersecting) continue;
        target.dataset.tampak = '';
        pengamat.unobserve(target);
      }
    }, { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('[data-muncul]:not([data-tampak])').forEach((e) => pengamat.observe(e));
    return () => pengamat.disconnect();
  }, []);
  return null;
}
