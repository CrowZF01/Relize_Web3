'use client';

import { useState } from 'react';
import { gantiAkun, pakaiDompet, pesanGalat } from '@/lib/dompet';
import { linkAlamat, pendek } from '@/lib/kontrak';

// Akun yang sedang tersambung, supaya jelas siapa "kamu" di halaman ini
export default function AkunDipakai({ awalan = 'Connected as' }) {
  const { alamat } = pakaiDompet();
  const [galat, setGalat] = useState(null);
  if (!alamat) return null;
  return (
    <>
      <p className="akun-dipakai">
        <span>{awalan} <a href={linkAlamat(alamat)} target="_blank" rel="noreferrer">{pendek(alamat)}</a></span>
        <button type="button" className="tombol-teks" onClick={() => { setGalat(null); gantiAkun().catch((e) => setGalat(pesanGalat(e))); }}>Use another account</button>
      </p>
      <div role="alert">{galat && <p className="galat">{galat}</p>}</div>
    </>
  );
}
