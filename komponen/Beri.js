'use client';

import { useState } from 'react';
import { uang } from '@/lib/format';
import PanduDompet from './PanduDompet';
import Struk from './Struk';

// Formulir memberi: pilih jumlah, kirim, lalu struknya keluar.
// kirim(nominal, tulis) mengerjakan pengirimannya, dan tulis('...') mengganti tulisan di tombol.
export default function Beri({ judul, pilihan, awal, sebelum, kirim, saatMemberi, children }) {
  const [isian, setIsian] = useState(awal);
  const [langkah, setLangkah] = useState(null);
  const [galat, setGalat] = useState(null);
  const [pandu, setPandu] = useState(false);           // pengunjung belum punya dompet
  const [terima, setTerima] = useState(null);          // struk terakhir, tetap ada selama bagiannya menutup
  const [selesai, setSelesai] = useState(false);
  const teks = isian.trim().replace(',', '.');
  const nominal = /^\d{0,4}(\.\d{0,18})?$/.test(teks) ? Number(teks) || 0 : 0;
  const cukup = nominal >= 0.0001;

  async function saatKirim(ev) {
    ev.preventDefault();
    if (langkah || !cukup) return;
    setGalat(null);
    try {
      const donasi = await kirim(teks, setLangkah);
      setTerima({ judul, nominal, nama: 'You', dibuat: new Date().toISOString(), ...donasi });
      setSelesai(true);
      saatMemberi(nominal);
    } catch (e) {
      setPandu(!!e.tanpaDompet);
      if (!e.tanpaDompet) setGalat(e.pesan ?? 'Something went wrong. Please try again.');
    }
    setLangkah(null);
  }

  return (
    <form className="beri" onSubmit={saatKirim}>
      <div className={selesai ? 'buka-tutup' : 'buka-tutup terbuka'}>
        <div>
          <div className="pilihan">
            {pilihan.map((n) => <button type="button" key={n} aria-pressed={Number(n) === nominal} onClick={() => setIsian(n)}>{n}</button>)}
          </div>
          <label className="isian"><input inputMode="decimal" value={isian} onChange={(ev) => setIsian(ev.target.value)} autoComplete="off" aria-label="Amount in ETH" />ETH</label>
          <dl className="sebelum">
            {sebelum.map(([nama, isi]) => <div key={nama}><dt>{nama}</dt><dd>{isi}</dd></div>)}
          </dl>
          <button type="submit" className="tombol tombol-penuh" disabled={!!langkah || !cukup}>{langkah ?? (cukup ? `Give ${uang(nominal)}` : 'Give')}</button>
          <div role="alert">{galat && <p className="galat">{galat}</p>}</div>
          <div className={pandu ? 'buka-tutup terbuka' : 'buka-tutup'} role="status"><div>{pandu && <PanduDompet />}</div></div>
        </div>
      </div>
      <div className={selesai ? 'buka-tutup terbuka' : 'buka-tutup'} role="status">
        <div>
          {terima && (
            <div className="cetak" key={terima.dibuat}>
              <p className="beri-hasil">Thank you. Here is your receipt.</p>
              <Struk donasi={terima} />
              <button type="button" className="tombol tombol-garis tombol-penuh" onClick={() => setSelesai(false)}>Give again</button>
            </div>
          )}
        </div>
      </div>
      <small>{children}</small>
    </form>
  );
}
