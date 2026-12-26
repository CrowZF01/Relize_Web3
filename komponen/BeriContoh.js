'use client';

import { useEffect, useRef, useState } from 'react';
import { uang } from '@/lib/format';

const PILIHAN = ['0.01', '0.05', '0.1'];
const LANGKAH = [['Confirm in your wallet…', 1100], ['Sending to the contract…', 1500]];

// Contoh cara memberi. Belum ada yang dikirim: bagian ini diganti dompet sungguhan setelah kontraknya tersambung.
export default function BeriContoh({ saatMemberi }) {
  const [isian, setIsian] = useState('0.05');
  const [langkah, setLangkah] = useState(-1);
  const [terima, setTerima] = useState(null);
  const pewaktu = useRef(null);
  const nominal = Math.min(100, Math.max(0, Number.parseFloat(isian.replace(',', '.')) || 0));
  useEffect(() => () => clearTimeout(pewaktu.current), []);

  function kirim(ev) {
    ev.preventDefault();
    if (langkah >= 0 || nominal < 0.001) return;
    setTerima(null);
    const maju = (i) => {
      setLangkah(i < LANGKAH.length ? i : -1);
      if (i < LANGKAH.length) { pewaktu.current = setTimeout(() => maju(i + 1), LANGKAH[i][1]); return; }
      setTerima(nominal);
      saatMemberi(nominal);
    };
    maju(0);
  }

  return (
    <form className="beri" onSubmit={kirim}>
      <div className="pilihan">
        {PILIHAN.map((n) => <button type="button" key={n} aria-pressed={Number(n) === nominal} onClick={() => setIsian(n)}>{n}</button>)}
      </div>
      <label className="isian"><input inputMode="decimal" value={isian} onChange={(ev) => setIsian(ev.target.value)} autoComplete="off" aria-label="Amount in ETH" />ETH</label>
      <button type="submit" className="tombol tombol-penuh" disabled={langkah >= 0 || nominal < 0.001}>{langkah >= 0 ? LANGKAH[langkah][0] : `Give ${uang(nominal)}`}</button>
      <p className="beri-hasil" role="status">{terima && `Thank you. Your ${uang(terima)} was added to this demo.`}</p>
      <small>This is a demo. The contract is not connected yet, so nothing is really sent.</small>
    </form>
  );
}
