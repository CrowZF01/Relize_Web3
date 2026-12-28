'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { BATAS } from '@/lib/ipfs';

// Foto dan video yang dipilih, dengan pratinjaunya. Dipakai formulir proyek baru dan formulir bukti.
export function pakaiMedia(saatBerubah) {
  const [foto, setFoto] = useState([]);                // [{ file, url }]
  const [video, setVideo] = useState(null);            // { file, url }
  const semuaUrl = useRef([]);
  const kabari = useRef(saatBerubah);
  kabari.current = saatBerubah;
  useEffect(() => () => semuaUrl.current.forEach((u) => URL.revokeObjectURL(u)), []);
  useEffect(() => { kabari.current?.(); }, [foto, video]);
  const buka = (file) => { const url = URL.createObjectURL(file); semuaUrl.current.push(url); return { file, url }; };

  const tambah = useCallback((berkas) => {
    const semua = [...berkas];
    const gambar = semua.filter((f) => f.type.startsWith('image/')).map(buka);
    const film = semua.find((f) => f.type.startsWith('video/'));
    if (gambar.length) setFoto((lama) => [...lama, ...gambar].slice(0, BATAS.foto));
    if (film) setVideo(buka(film));
  }, []);
  return {
    foto, video, tambah,
    buang: (f) => setFoto((lama) => lama.filter((x) => x !== f)),
    dahulukan: (f) => setFoto((lama) => [f, ...lama.filter((x) => x !== f)]),
    buangVideo: () => setVideo(null),
  };
}

// sampul: foto pertama menjadi foto utama, dan foto lain bisa ditekan untuk menggantikannya
export default function PilihMedia({ media, mati = false, sampul = false }) {
  const { foto, video, tambah, buang, dahulukan, buangVideo } = media;
  const [seret, setSeret] = useState(false);
  const pilih = (ev) => { tambah(ev.target.files); ev.target.value = ''; };
  const besar = video && video.file.size > BATAS.ukuranVideo;
  return (
    <div
      className={`pilih-media${seret ? ' seret' : ''}`}
      onDragOver={(ev) => { ev.preventDefault(); if (!mati) setSeret(true); }}
      onDragLeave={() => setSeret(false)}
      onDrop={(ev) => { ev.preventDefault(); setSeret(false); if (!mati) tambah(ev.dataTransfer.files); }}
    >
      <div className={sampul && foto.length ? 'pilih-foto bersampul' : 'pilih-foto'}>
        {foto.map((f, i) => (
          <div key={f.url} className="satu-foto">
            <img src={f.url} alt={`Chosen, ${i + 1}`} />
            {sampul && (i === 0 ? <b>Cover</b> : <button type="button" className="jadi-sampul" disabled={mati} onClick={() => dahulukan(f)}>Make cover</button>)}
            <button type="button" className="buang-foto" disabled={mati} onClick={() => buang(f)} aria-label={`Remove photo ${i + 1}`}>×</button>
          </div>
        ))}
        {foto.length < BATAS.foto && (
          <label className="tambah-foto">
            <input type="file" accept="image/*" multiple disabled={mati} onChange={pilih} />
            <strong>{foto.length ? 'Add more' : 'Add photos'}</strong>
            <small>{foto.length ? `${foto.length} of ${BATAS.foto}` : `Up to ${BATAS.foto}, or drop them here`}</small>
          </label>
        )}
      </div>
      {video ? (
        <div className="satu-video">
          <video src={video.url} muted playsInline preload="metadata" />
          <p>{video.file.name}<small className={besar ? 'lebih' : undefined}>{(video.file.size / 1e6).toFixed(1)} MB{besar && ', the limit is 40 MB'}</small></p>
          <button type="button" className="tombol-teks" disabled={mati} onClick={buangVideo}>Remove</button>
        </div>
      ) : (
        <label className="pilih-video">
          <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={mati} onChange={pilih} />
          <strong>Add a video</strong><small>One, up to 40 MB</small>
        </label>
      )}
    </div>
  );
}
