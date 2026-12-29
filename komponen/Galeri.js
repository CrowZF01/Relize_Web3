'use client';

import { useEffect, useRef, useState } from 'react';
import Ikon from './Ikon';

// Perbandingan asli foto atau video diteruskan ke CSS, supaya tidak terpotong. Yang terlalu lonjong tetap dibatasi.
function ukur(e) {
  const [l, t] = [e?.naturalWidth || e?.videoWidth, e?.naturalHeight || e?.videoHeight];
  if (l && t) e.closest('li').style.setProperty('--r', Math.min(2.4, Math.max(0.6, l / t)).toFixed(3));
}

// Beberapa foto dan satu video yang bisa dibuka besar. isi: [{ jenis, url, alt }], url kosong berarti masih dimuat.
export default function Galeri({ isi, judul }) {
  const [buka, setBuka] = useState(null);              // nomor yang sedang dibuka besar
  const dialog = useRef(null);
  const n = isi.length;
  const geser = (arah) => setBuka((i) => (i + arah + n) % n);
  useEffect(() => {
    if (buka !== null && !dialog.current.open) dialog.current.showModal();
  }, [buka]);
  const kini = buka === null ? null : isi[buka];
  return (
    <>
      <div className="wadah-galeri"><ul className="galeri">
        {isi.map((x, i) => (
          <li key={x.kunci}>
            <button type="button" disabled={!x.url} onClick={() => setBuka(i)} aria-label={x.jenis === 'video' ? 'Play the video' : `Open photo ${i + 1}`}>
              {x.url && (x.jenis === 'video' ? <><video src={`${x.url}#t=0.1`} muted playsInline preload="metadata" tabIndex="-1" ref={ukur} onLoadedMetadata={(ev) => ukur(ev.target)} /><i className="putar-video" aria-hidden="true" /></> : <img src={x.url} alt={x.alt} loading="lazy" ref={ukur} onLoad={(ev) => ukur(ev.target)} />)}
              {x.gagal && <span>This photo did not load</span>}
            </button>
          </li>
        ))}
      </ul></div>
      <dialog
        className="galeri-besar" ref={dialog} aria-label={judul}
        onClose={() => setBuka(null)}
        onClick={(ev) => { if (ev.target === dialog.current) dialog.current.close(); }}
        onKeyDown={(ev) => { ev.stopPropagation(); if (n > 1 && ev.key === 'ArrowRight') geser(1); if (n > 1 && ev.key === 'ArrowLeft') geser(-1); }}
      >
        {kini && (
          <>
            {kini.jenis === 'video' ? <video key={kini.kunci} src={kini.url} controls autoPlay playsInline /> : <img key={kini.kunci} src={kini.url} alt={kini.alt} />}
            <div className="galeri-kemudi">
              {n > 1 && <button type="button" className="panah" onClick={() => geser(-1)} aria-label="Previous"><Ikon nama="kiri" /></button>}
              <span>{buka + 1} of {n}</span>
              {n > 1 && <button type="button" className="panah" onClick={() => geser(1)} aria-label="Next"><Ikon nama="kanan" /></button>}
              <button type="button" className="tombol tombol-garis" onClick={() => dialog.current.close()}>Close</button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
