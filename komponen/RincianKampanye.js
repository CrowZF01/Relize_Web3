'use client';

import { useState } from 'react';
import Link from 'next/link';
import { masihDibuka, persenDana, tanggal, uang } from '@/lib/format';
import { LABEL_KATEGORI, LEWAT_KONTRAK, WARNA_KATEGORI } from '@/lib/konfigurasi';
import BeriContoh from './BeriContoh';
import JalanDana from './JalanDana';

const TIDAK_ADA = [];

// Isi halaman kampanye. Dipakai halaman /kampanye/3 dan lembar yang terbuka di atas globe.
export default function RincianKampanye({ kampanye, deskripsi, jejak, foto, kembali, peran, pemberian, saatMemberi }) {
  const [lokal, setLokal] = useState(TIDAK_ADA);
  const milikku = pemberian ?? lokal;
  const memberi = saatMemberi ?? ((n) => setLokal([n, ...lokal]));
  const k = { ...kampanye, dana_terkumpul: kampanye.dana_terkumpul + milikku.reduce((a, b) => a + b, 0) };
  const persen = Math.round((k.dana_terkumpul / k.target_dana) * 100);
  const dibuka = masihDibuka(k);

  return (
    <div className="rincian" style={{ '--j': WARNA_KATEGORI[k.kategori] }}>
      <div className="rincian-atas" data-naik="">{kembali}</div>
      <p className="di" data-naik="">{LABEL_KATEGORI[k.kategori]} in {k.lokasi}</p>
      <h1 data-naik="">{k.judul}</h1>
      <div className="dua">
        <div className="sampul">{foto}</div>

        <aside className="panel" data-naik="" aria-label="Funding">
          <p className="persen">{persen}%</p>
          <p className="terkumpul"><strong>{uang(k.dana_terkumpul)}</strong> of {uang(k.target_dana)}</p>
          <div className="batang"><i style={{ width: `${persenDana(k)}%` }} /></div>
          <dl className="fakta">
            <div><dt>Organiser</dt><dd>{k.penyelenggara}</dd></div>
            <div><dt>{dibuka ? 'Ends' : 'Ended'}</dt><dd>{tanggal(k.deadline)}</dd></div>
          </dl>
          {!dibuka ? <p className="info-status">This project has ended.</p>
            : LEWAT_KONTRAK ? <BeriContoh judul={k.judul} saatMemberi={memberi} />
              : peran === 'pengelola' ? <p className="info-status">Sign in with a donor account to give.</p>
                : <Link href={`/kampanye/${k.id}/donasi`} className="tombol tombol-penuh">{peran ? 'Give to this project' : 'Sign in to give'}</Link>}
        </aside>

        <div className="rincian-isi">
          <p className="ringkas" data-naik="">{k.sub_judul}</p>
          <div className="cerita" data-naik="">{deskripsi && <p>{deskripsi}</p>}</div>
          <section data-naik="">
            <h2>Where your gift goes</h2>
            <JalanDana kampanye={k} />
          </section>
          <section data-naik="">
            <h2>Latest gifts</h2>
            {jejak && (
              <ul className="hadiah">
                {milikku.map((n, i) => <li key={`saya-${milikku.length - i}`}><span>You</span><strong>{uang(n)}</strong><span>just now</span></li>)}
                {jejak.map((j) => <li key={j.id}><span>{j.nama}</span><strong>{uang(j.nominal)}</strong><span>{tanggal(j.dibuat)}</span></li>)}
                {jejak.length + milikku.length === 0 && <li className="hadiah-kosong">No gifts yet. Yours would be the first.</li>}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
