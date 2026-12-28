'use client';

import { useRef, useState } from 'react';
import { BATAS } from '@/lib/ipfs';
import { unggahBukti } from '@/lib/unggah';
import PilihMedia, { pakaiMedia } from './PilihMedia';

// Formulir bukti untuk penyelenggara: beberapa foto, satu video, dan cerita singkat tentang apa yang sudah dikerjakan
export default function KirimBukti({ no, tahap, kirim, tandaTangani, saatSelesai }) {
  const sidik = useRef(null);                          // sudah terunggah, tinggal dicatat di kontrak
  const [galat, setGalat] = useState(null);
  const berubah = () => { sidik.current = null; setGalat(null); };
  const media = pakaiMedia(berubah);
  const [cerita, setCerita] = useState('');
  const [langkah, setLangkah] = useState(null);

  async function saatKirim(ev) {
    ev.preventDefault();
    if (langkah) return;
    setGalat(null);
    try {
      sidik.current ??= await unggahBukti({ no, tahap, foto: media.foto.map((f) => f.file), video: media.video?.file, cerita: cerita.trim(), tandaTangani, tulis: setLangkah });
      await kirim('kirimBukti', '0', setLangkah, [sidik.current]);
      saatSelesai();
    } catch (e) {
      setGalat(e.pesan ?? 'Something went wrong. Please try again.');
    }
    setLangkah(null);
  }

  // Alasan kenapa tombolnya belum bisa ditekan
  const kurangHuruf = 20 - cerita.trim().length;
  const kurang = !media.foto.length && !media.video ? 'Add at least one photo or a video first.'
    : media.video?.file.size > BATAS.ukuranVideo ? 'The video is too big. Keep it under 40 MB.'
    : kurangHuruf > 0 ? `Write a little more, ${kurangHuruf} ${kurangHuruf === 1 ? 'letter' : 'letters'} to go.` : null;
  return (
    <form className="kirim-bukti" onSubmit={saatKirim}>
      <h3>{tahap < 3 ? `Show what stage ${tahap} paid for` : 'Show the finished project'}</h3>
      <PilihMedia media={media} mati={!!langkah} />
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
