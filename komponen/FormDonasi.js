'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { kirimDonasi } from '@/app/aksi';
import { rupiah } from '@/lib/format';
import { METODE, MIN_NOMINAL } from '@/lib/konfigurasi';
import { unggah } from '@/lib/supabase/peramban';

export default function FormDonasi({ kampanye }) {
  const [nominal, setNominal] = useState('');
  const [error, setError] = useState(null);
  const [mengirim, mulai] = useTransition();
  // Bukti yang sudah terunggah diingat, supaya mencoba lagi tidak mengunggah file yang sama dua kali
  const terunggah = useRef({ file: null, path: null });

  function kirim(ev) {
    ev.preventDefault();
    const form = new FormData(ev.currentTarget);
    const file = form.get('bukti');
    setError(null);
    mulai(async () => {
      if (terunggah.current.file !== file.name + file.size + file.lastModified) {
        const hasil = await unggah('bukti', file, ['jpg', 'png', 'pdf']);
        if (hasil.error) { setError(hasil.error); return; }
        terunggah.current = { file: file.name + file.size + file.lastModified, path: hasil.path };
      }
      const hasil = await kirimDonasi({
        kampanye, nominal: Number(nominal), metode: form.get('metode'), pesan: form.get('pesan'), bukti: terunggah.current.path,
      });
      if (hasil?.error) setError(hasil.error);
    });
  }

  return (
    <form onSubmit={kirim}>
      {error && <div className="pesan pesan-error" role="alert">{error}</div>}
      <div className="kolom">
        <label htmlFor="nominal">Nominal donasi (Rp)</label>
        <input className="masukan nominal" type="number" id="nominal" min={MIN_NOMINAL} step="1" value={nominal} onChange={(ev) => setNominal(ev.target.value)} placeholder="50000" required />
        <div className="pilihan-cepat">
          {[25_000, 50_000, 100_000, 250_000].map((n) => (
            <button type="button" key={n} onClick={() => setNominal(String(n))}>{rupiah(n)}</button>
          ))}
        </div>
        <small>Minimal {rupiah(MIN_NOMINAL)}</small>
      </div>

      <div className="kolom">
        <span className="label" id="label-metode">Metode pembayaran</span>
        <fieldset className="metode" aria-labelledby="label-metode">
          {METODE.map((m, i) => (
            <label key={m}><input type="radio" name="metode" value={m} defaultChecked={i === 0} /><span>{m}</span></label>
          ))}
        </fieldset>
      </div>

      <div className="kolom">
        <label htmlFor="bukti">Bukti transfer</label>
        <input className="masukan" type="file" name="bukti" id="bukti" accept=".jpg,.jpeg,.png,.pdf" required />
        <small>JPG, PNG, atau PDF, maksimal 5 MB. Hanya kamu dan pengelola kampanye yang bisa melihatnya.</small>
      </div>

      <div className="kolom">
        <label htmlFor="pesan">Pesan dukungan (boleh kosong)</label>
        <textarea className="masukan" name="pesan" id="pesan" maxLength={1000} />
      </div>

      <div className="aksi">
        <button type="submit" className="tombol" disabled={mengirim}>{mengirim ? 'Mengirim...' : 'Kirim donasi'}</button>
        <Link href={`/kampanye/${kampanye}`} className="tombol tombol-garis">Batal</Link>
      </div>
    </form>
  );
}
