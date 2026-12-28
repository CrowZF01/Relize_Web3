'use client';

import { useEffect, useState } from 'react';
import { KUNCI_TENANG } from '@/lib/tenang';

// Mematikan semua animasi, untuk perangkat yang berat atau mata yang mudah lelah. Pilihannya diingat di perangkat ini.
export default function TombolGerak() {
  const [mati, setMati] = useState(false);
  useEffect(() => { setMati('tenang' in document.documentElement.dataset); }, []);
  function ganti() {
    try { if (mati) localStorage.removeItem(KUNCI_TENANG); else localStorage.setItem(KUNCI_TENANG, '1'); } catch { /* penyimpanan dimatikan */ }
    window.location.reload();
  }
  return <button type="button" className="tombol-teks" onClick={ganti}>{mati ? 'Turn animations on' : 'Turn animations off'}</button>;
}
