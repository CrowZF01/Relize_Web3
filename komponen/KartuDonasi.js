'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { gambarKartu } from '@/lib/gambarKartu';

// Kartu donasi yang miring mengikuti kursor, dan bisa diunduh sebagai gambar PNG
export default function KartuDonasi({ kartu, children }) {
  const elemen = useRef(null);
  const [gagal, setGagal] = useState(false);

  function miring(ev) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const k = ev.currentTarget.getBoundingClientRect();
    const x = (ev.clientX - k.left) / k.width;
    const y = (ev.clientY - k.top) / k.height;
    const gaya = elemen.current.style;
    gaya.setProperty('--putar-y', `${(x - 0.5) * 26}deg`);
    gaya.setProperty('--putar-x', `${(0.5 - y) * 20}deg`);
    gaya.setProperty('--x', `${x * 100}%`);
    gaya.setProperty('--y', `${y * 100}%`);
  }

  const tegak = () => ['--putar-x', '--putar-y', '--x', '--y'].forEach((n) => elemen.current.style.removeProperty(n));

  async function unduh() {
    setGagal(false);
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(await gambarKartu(kartu));
      a.download = `relize-gift-${kartu.nomor}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (error) {
      console.error(error);
      setGagal(true);
    }
  }

  return (
    <>
      <div className="panggung-kartu" onPointerMove={miring} onPointerLeave={tegak}>
        <article className="kartu" ref={elemen} data-status={kartu.status}>
          <img src={kartu.foto} alt="" />
          <div className="kartu-atas">
            <img className="kartu-logo" src="/logo/relize.svg" alt="Relize" />
            <span className={`status status-${kartu.status.toLowerCase()}`}>{kartu.label}</span>
          </div>
          <div className="kartu-isi">
            <p className="kartu-nominal">{kartu.nominal}</p>
            <h2>{kartu.judul}</h2>
            <p className="kartu-baris"><span>{kartu.nama}</span><span>{kartu.tanggal}</span></p>
          </div>
          <span className="kilau" aria-hidden="true" />
        </article>
      </div>
      <div>
        {children}
        <div className="kartu-aksi">
          <button type="button" className="tombol" onClick={unduh}>Download card</button>
          <Link className="tombol tombol-garis" href={`/kampanye/${kartu.kampanye}`}>View project</Link>
        </div>
        {gagal && <p role="alert">The card could not be downloaded. Reload the page and try again.</p>}
      </div>
    </>
  );
}
