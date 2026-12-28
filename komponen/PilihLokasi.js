'use client';

import { useEffect, useRef, useState } from 'react';
import pakaiBumi from './pakaiBumi';

const derajat = (n, a, b) => `${Math.abs(n).toFixed(1)}° ${n >= 0 ? a : b}`;
const bulat = (n) => Math.round(n * 1000) / 1000;

// Menunjuk lokasi kampanye langsung di globe. Hasilnya ikut terkirim bersama formulir lewat dua isian tersembunyi.
export default function PilihLokasi({ kategori, awal, saatPilih }) {
  const tempat = useRef(null);
  const [titik, setTitik] = useState(Number.isFinite(awal?.bujur) ? { bujur: awal.bujur, lintang: awal.lintang } : null);
  const bumi = pakaiBumi(tempat, () => ({
    kampanye: titik ? [{ ...titik, kategori, persen: 60 }] : [],
    polos: true,
    letak: (w, h) => { const t = { x: w / 2, y: h / 2, r: Math.min(w, h) * 0.41 }; return [t, t]; },
    saatTunjuk: (p) => setTitik({ bujur: bulat(p.bujur), lintang: bulat(p.lintang) }),
    saatSiap(b) { b.modeTunjuk(true); if (titik) b.pilih(0, 0); },
  }));

  useEffect(() => { if (titik) saatPilih?.(); }, [titik, saatPilih]);
  useEffect(() => {
    if (titik) bumi.current?.pindah({ ...titik, kategori, persen: 60 });
  }, [titik, kategori, bumi]);

  return (
    <div className="kolom">
      <span className="label">Place on the globe</span>
      <div className="pilih-lokasi" ref={tempat} />
      <small>{titik
        ? `${derajat(titik.lintang, 'N', 'S')}, ${derajat(titik.bujur, 'E', 'W')}. Click another place to move it.`
        : 'Drag to turn the globe, then click the place. Your project will shine there.'}</small>
      <input type="hidden" name="bujur" value={titik?.bujur ?? ''} />
      <input type="hidden" name="lintang" value={titik?.lintang ?? ''} />
    </div>
  );
}
