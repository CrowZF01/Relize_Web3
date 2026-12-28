'use client';

import { useEffect, useRef, useState } from 'react';
import { BATAS } from '@/lib/ipfs';
import { unggahBukti } from '@/lib/unggah';

// Formulir bukti untuk penyelenggara: foto atau video, dan cerita singkat tentang apa yang sudah dikerjakan
export default function KirimBukti({ no, tahap, kirim, tandaTangani, saatSelesai }) {
  const [foto, setFoto] = useState([]);                // [{ file, url }]
  const [video, setVideo] = useState(null);
  const [cerita, setCerita] = useState('');
  const [langkah, setLangkah] = useState(null);
  const [galat, setGalat] = useState(null);
  const sidik = useRef(null);                          // sudah terunggah, tinggal dicatat di kontrak
  const semuaUrl = useRef([]);
  useEffect(() => () => semuaUrl.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const berubah = () => { sidik.current = null; setGalat(null); };
  function pilihFoto(ev) {
    const baru = [...ev.target.files].map((file) => ({ file, url: URL.createObjectURL(file) }));
    ev.target.value = '';
    semuaUrl.current.push(...baru.map((f) => f.url));
    setFoto((lama) => [...lama, ...baru].slice(0, BATAS.foto));
    berubah();
  }

  async function saatKirim(ev) {
    ev.preventDefault();
    if (langkah) return;
    setGalat(null);
    try {
      sidik.current ??= await unggahBukti({ no, tahap, foto: foto.map((f) => f.file), video, cerita: cerita.trim(), tandaTangani, tulis: setLangkah });
      await kirim('kirimBukti', '0', setLangkah, [sidik.current]);
      saatSelesai();
    } catch (e) {
      setGalat(e.pesan ?? 'Something went wrong. Please try again.');
    }
    setLangkah(null);
  }

  // Alasan kenapa tombolnya belum bisa ditekan
  const kurangHuruf = 20 - cerita.trim().length;
  const kurang = !foto.length && !video ? 'Add at least one photo or a video first.'
    : kurangHuruf > 0 ? `Write a little more, ${kurangHuruf} ${kurangHuruf === 1 ? 'letter' : 'letters'} to go.` : null;
  return (
    <form className="kirim-bukti" onSubmit={saatKirim}>
      <h3>{tahap < 3 ? `Show what stage ${tahap} paid for` : 'Show the finished project'}</h3>
      <div className="pilih-foto">
        {foto.map((f, i) => (
          <button type="button" key={f.url} disabled={!!langkah} onClick={() => { setFoto(foto.filter((x) => x !== f)); berubah(); }} aria-label={`Remove photo ${i + 1}`}><img src={f.url} alt="" /><span aria-hidden="true">×</span></button>
        ))}
        {foto.length < BATAS.foto && <label className="tambah-foto"><input type="file" accept="image/*" multiple disabled={!!langkah} onChange={pilihFoto} />{foto.length ? 'Add more' : 'Add photos'}</label>}
      </div>
      {video
        ? <p className="nama-video"><span>{video.name}</span><button type="button" className="tombol-teks" disabled={!!langkah} onClick={() => { setVideo(null); berubah(); }}>Remove</button></p>
        : <label className="tombol-teks pilih-video"><input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={!!langkah} onChange={(ev) => { setVideo(ev.target.files[0] ?? null); berubah(); }} />Add a video, up to 40 MB</label>}
      <label className="cerita-bukti">What did you do with the money?
        <textarea rows="4" maxLength={BATAS.cerita} value={cerita} disabled={!!langkah} onChange={(ev) => { setCerita(ev.target.value); berubah(); }} placeholder="We bought 400 seedlings and planted the first row." />
      </label>
      <p className="ket">Anyone can see this, and you cannot change it later. Leave out ID cards, home addresses, and people who did not agree to be shown.</p>
      <button type="submit" className="tombol tombol-penuh" disabled={!!langkah || !!kurang}>{langkah ?? (tahap < 3 ? 'Send proof' : 'Send the final report')}</button>
      {kurang && <p className="ket" aria-live="polite">{kurang}</p>}
      <div role="alert">{galat && <p className="galat">{galat}</p>}</div>
    </form>
  );
}
