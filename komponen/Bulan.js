'use client';

import { useEffect, useRef } from 'react';
import { buatBumiKecil } from '@/lib/bumiKecil';
import { tenang } from '@/lib/tenang';
import Rasi, { SEMUA } from './Rasi';

// Bulan yang melengkung, dengan seorang astronot dari cahaya di puncaknya yang menatap bumi, dan dua galaksi. Auroranya dari LangitLatar.
// Dengan mendarat, rasi rumahnya menjadi cahaya yang terbang dari astronotnya ke bumi dan menyala di sana.
export default function Bulan({ mendarat = false, tempat = '' }) {
  const bumi = useRef(null);

  // Buminya baru dibuat saat bagian ini hampir terlihat
  useEffect(() => {
    const e = bumi.current;
    const henti = new AbortController();
    const canvas = document.createElement('canvas');
    let hentikan = null;
    const dekat = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      dekat.disconnect();
      e.prepend(canvas);
      buatBumiKecil(canvas, { diam: tenang(), signal: henti.signal })
        .then((h) => { hentikan = h; if (h) canvas.dataset.siap = ''; else canvas.remove(); })
        .catch(() => canvas.remove());
    }, { rootMargin: '1100px 0px' });
    dekat.observe(e);
    return () => { henti.abort(); dekat.disconnect(); hentikan?.(); canvas.remove(); };
  }, []);

  return (
    <div className="bulan" aria-hidden="true">
      <i className="galaksi satu"><img src="/bumi/galaksi-1.webp" alt="" loading="lazy" /></i>
      <i className="galaksi dua"><img src="/bumi/galaksi-2.webp" alt="" loading="lazy" /></i>
      <div className="bumi-jauh" ref={bumi}>
        {mendarat && <div className="titik-baru"><i /><i /><i /><b /><span>{tempat}</span></div>}
      </div>
      <div className="tanah">
        <img src="/bumi/bulan-bola.webp" srcSet="/bumi/bulan-bola-s.webp 1200w, /bumi/bulan-bola.webp 2400w" sizes="max(118vw, 900px)" alt="" width="2400" height="1200" loading="lazy" />
        <img className="astronot" src="/bumi/astronot.webp" alt="" width="544" height="800" loading="lazy" />
      </div>
      {mendarat && <><div className="rasi-terbang"><Rasi nyala={SEMUA} /></div><div className="terbang-ke-bumi"><i /></div></>}
    </div>
  );
}
