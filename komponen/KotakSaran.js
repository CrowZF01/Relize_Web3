'use client';

import { useId, useState } from 'react';
import { BATAS_SARAN } from '@/lib/saran';
import Jendela from './Jendela';

// Tombol yang membuka formulir saran. Yang sudah ditulis tidak hilang kalau jendelanya tertutup atau pengirimannya gagal.
export default function KotakSaran({ kelas = 'tombol' }) {
  const id = useId();
  const [buka, setBuka] = useState(false);
  const [teks, setTeks] = useState('');
  const [kontak, setKontak] = useState('');
  const [keadaan, setKeadaan] = useState('tulis');               // tulis, kirim, terkirim
  const [galat, setGalat] = useState(null);

  async function kirim(ev) {
    ev.preventDefault();
    setGalat(null);
    if (teks.trim().length < BATAS_SARAN.min) { setGalat('Write a few words first.'); return; }
    setKeadaan('kirim');
    try {
      const jawaban = await fetch('/saran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teks, kontak, halaman: window.location.pathname, situs: ev.target.elements.situs.value }),
      });
      if (!jawaban.ok) throw Object.assign(new Error(), { pesan: (await jawaban.json().catch(() => null))?.pesan });
      setTeks('');
      setKeadaan('terkirim');
    } catch (e) {
      setGalat(e.pesan ?? 'We could not reach the site. Your text is still here, so please try again.');
      setKeadaan('tulis');
    }
  }

  function tutup() {
    setBuka(false);
    setGalat(null);
    if (keadaan === 'terkirim') setKeadaan('tulis');
  }

  return (
    <>
      <button type="button" className={kelas} onClick={() => setBuka(true)}>Send a suggestion</button>
      {buka && (
        <Jendela kelas="saran" judul={keadaan === 'terkirim' ? 'Thank you' : 'Send a suggestion'} saatDitutup={tutup}>
          {keadaan === 'terkirim' ? (
            <div role="status">
              <p>Your suggestion is in. {kontak ? 'If we have a question, we will write to you.' : 'We read every one of them.'}</p>
              <button type="button" className="tombol tombol-garis" onClick={() => setKeadaan('tulis')}>Send another one</button>
            </div>
          ) : (
            <form onSubmit={kirim} noValidate>
              <div className="kolom">
                <label htmlFor={`${id}t`}>What would you change?</label>
                <textarea id={`${id}t`} className="masukan" rows="5" maxLength={BATAS_SARAN.teks} value={teks} onChange={(ev) => { setTeks(ev.target.value); setGalat(null); }} aria-describedby={`${id}k`} autoFocus />
                <small id={`${id}k`}>{teks.length} of {BATAS_SARAN.teks}</small>
              </div>
              <div className="kolom">
                <label htmlFor={`${id}e`}>Your email or username (optional)</label>
                <input id={`${id}e`} className="masukan" maxLength={BATAS_SARAN.kontak} value={kontak} onChange={(ev) => setKontak(ev.target.value)} autoComplete="email" />
                <small>Only used to reply to you. Your suggestion is private.</small>
              </div>
              <input name="situs" className="jebakan" tabIndex="-1" autoComplete="off" aria-hidden="true" />
              <div role="alert">{galat && <p className="galat">{galat}</p>}</div>
              <button className="tombol tombol-penuh" disabled={keadaan === 'kirim'}>{keadaan === 'kirim' ? 'Sending…' : 'Send'}</button>
            </form>
          )}
        </Jendela>
      )}
    </>
  );
}
