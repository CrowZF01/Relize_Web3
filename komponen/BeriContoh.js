'use client';

import { useEffect, useRef, useState } from 'react';
import { uang } from '@/lib/format';
import Struk from './Struk';

const PILIHAN = ['0.01', '0.05', '0.1'];
const LANGKAH = [['Confirm in your wallet…', 1100], ['Putting it in the locked box…', 1500]];

// Contoh cara memberi. Belum ada yang dikirim: bagian ini diganti dompet sungguhan setelah kontraknya tersambung.
export default function BeriContoh({ judul, saatMemberi }) {
  const [isian, setIsian] = useState('0.05');
  const [langkah, setLangkah] = useState(-1);
  const [terima, setTerima] = useState(null);          // struk terakhir, tetap ada selama bagiannya menutup
  const [selesai, setSelesai] = useState(false);
  const pewaktu = useRef(null);
  const nominal = Math.min(100, Math.max(0, Number.parseFloat(isian.replace(',', '.')) || 0));
  useEffect(() => () => clearTimeout(pewaktu.current), []);

  function kirim(ev) {
    ev.preventDefault();
    if (langkah >= 0 || nominal < 0.001) return;
    const maju = (i) => {
      setLangkah(i < LANGKAH.length ? i : -1);
      if (i < LANGKAH.length) { pewaktu.current = setTimeout(() => maju(i + 1), LANGKAH[i][1]); return; }
      setTerima({ kode: 'DEMO', judul, nominal, nama: 'You', dibuat: new Date().toISOString() });
      setSelesai(true);
      saatMemberi(nominal);
    };
    maju(0);
  }

  return (
    <form className="beri" onSubmit={kirim}>
      <div className={selesai ? 'buka-tutup' : 'buka-tutup terbuka'}>
        <div>
          <div className="pilihan">
            {PILIHAN.map((n) => <button type="button" key={n} aria-pressed={Number(n) === nominal} onClick={() => setIsian(n)}>{n}</button>)}
          </div>
          <label className="isian"><input inputMode="decimal" value={isian} onChange={(ev) => setIsian(ev.target.value)} autoComplete="off" aria-label="Amount in ETH" />ETH</label>
          <dl className="sebelum">
            <div><dt>If the goal is missed</dt><dd>You get it back</dd></div>
            <div><dt>Fee for Relize</dt><dd>None</dd></div>
          </dl>
          <button type="submit" className="tombol tombol-penuh" disabled={langkah >= 0 || nominal < 0.001}>{langkah >= 0 ? LANGKAH[langkah][0] : `Give ${uang(nominal)}`}</button>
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
      <small>This is a demo. The contract is not connected yet, so nothing is really sent.</small>
    </form>
  );
}
