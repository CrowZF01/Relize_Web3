'use client';

import { useEffect, useRef, useState } from 'react';
import { AWAL, GAGAL, LAMA, TAHAP, isiKotak, kabar } from '@/lib/tiga/alurWaktu';
import pakaiTerlihat from './pakaiTerlihat';

const AKHIR = {
  berhasil: { tombol: 'The goal is reached', judul: 'It goes out in three steps', teks: 'First 20%, then 30%, then 50%. Before each next step the organiser has to show proof. Not convinced? Take the rest back.' },
  gagal: { tombol: 'The goal is missed', judul: 'The project does not get it', teks: 'The goal is missed, so the box never opens for the organiser.' },
};

// Perjalanan satu hadiah: dari tangan pemberi, menunggu di rumah kaca yang terkunci, lalu sampai ke proyek atau kembali.
// Panggung 3D-nya ada di lib/tiga/alur.js. Tanpa 3D, ceritanya tetap bisa dibaca di tiga tulisan di bawahnya.
export default function AlurHadiah() {
  const panggung = useRef(null);
  const alur = useRef(null);
  const terlihat = pakaiTerlihat(panggung, 0.2);
  const [akhir, setAkhir] = useState('berhasil');
  const [langkah, setLangkah] = useState(0);        // 0 memberi, 1 menunggu, 2 selesai
  const [ada3d, setAda3d] = useState(null);         // null: belum siap, false: perangkatnya tidak bisa
  const [berita, setBerita] = useState(null);
  const g = useRef({ t: 0, otomatis: true, detik: 0 }).current;

  // Three.js dan panggungnya baru dibuat saat pengunjung hampir sampai ke bagian ini
  useEffect(() => {
    const e = panggung.current;
    const henti = new AbortController();
    const canvas = document.createElement('canvas');
    const ukuran = new ResizeObserver(() => { alur.current?.ukur(); if (g.diam) g.diam(); });
    const dekat = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      dekat.disconnect();
      e.prepend(canvas);
      import('@/lib/tiga/alur')
        .then(({ buatAlur }) => (henti.signal.aborted ? null : buatAlur({ canvas, signal: henti.signal })))
        .then((a) => {
          if (!a) return;
          if (henti.signal.aborted) { a.hentikan(); return; }
          alur.current = a;
          ukuran.observe(canvas);
          setAda3d(true);
        })
        .catch((galat) => {
          if (henti.signal.aborted) return;
          console.warn('Panggung 3D tidak ditampilkan:', galat);
          canvas.remove();
          setAda3d(false);
        });
    }, { rootMargin: '700px 0px' });
    dekat.observe(e);
    const kursor = (ev) => {
      if (ev.pointerType !== 'mouse') return;
      const k = e.getBoundingClientRect();
      alur.current?.kursor((ev.clientX - k.left) / k.width - 0.5, (ev.clientY - k.top) / k.height - 0.5);
    };
    const lepas = () => alur.current?.kursor(0, 0);
    e.addEventListener('pointermove', kursor);
    e.addEventListener('pointerleave', lepas);
    return () => {
      henti.abort();
      dekat.disconnect();
      ukuran.disconnect();
      e.removeEventListener('pointermove', kursor);
      e.removeEventListener('pointerleave', lepas);
      alur.current?.hentikan();
      alur.current = null;
      canvas.remove();
    };
  }, [g]);

  useEffect(() => {
    const e = panggung.current;
    const [angka, tanda] = e.querySelectorAll('.label-alur');
    const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const selesaiDi = akhir === 'berhasil' ? TAHAP[0] - 0.3 : GAGAL.pulang;
    let nomor = 0;
    let lalu = 0;
    let rata = 1 / 60;                                 // lama satu gambar, diratakan supaya geraknya tidak tersendat
    let [banyak, total, mengukur] = [-20, 0, true];   // gambar-gambar pertama selalu lambat, jadi tidak ikut dihitung

    let [langkahKini, beritaKini, angkaKini] = [-1, undefined, ''];     // React dan teksnya hanya disentuh saat isinya berubah
    function gambar(t, langsung, d) {
      const l = t < AWAL.masuk - 0.3 ? 0 : t < selesaiDi ? 1 : 2;
      const b = kabar(t, akhir);
      if (l !== langkahKini) { langkahKini = l; setLangkah(l); }
      if (b !== beritaKini) { beritaKini = b; setBerita(b); }
      if (!alur.current) return;
      alur.current.gambar(t, akhir, g.detik, langsung, d);
      const { rumah, proyek } = alur.current.label();
      angka.style.transform = `translate(${rumah[0].toFixed(1)}px,${rumah[1].toFixed(1)}px) translate(-50%,-100%)`;
      tanda.style.transform = `translate(${proyek[0].toFixed(1)}px,${proyek[1].toFixed(1)}px) translate(-50%,-100%)`;
      const isi = akhir === 'gagal' && t > GAGAL.goyang && t < GAGAL.pulang + 0.6 ? 'Time is up' : `${Math.round(isiKotak(t, akhir))}%`;
      if (isi !== angkaKini) { angkaKini = isi; angka.textContent = isi; }
      angka.classList.toggle('ada', t > AWAL.masuk - 0.4);
    }

    if (tenang) {
      g.diam = () => gambar(akhir === 'berhasil' ? LAMA.berhasil - 1 : LAMA.gagal - 1, true);
      g.diam();
      return () => { g.diam = null; };
    }
    if (!terlihat) return undefined;
    const jalan = (ms) => {
      const d = lalu ? Math.min(0.05, (ms - lalu) / 1000) : 0;
      if (alur.current && mengukur && ++banyak > 0) {
        total += d;
        if (banyak === 50) {
          mengukur = total / 50 > 0.0185 && total / 50 < 0.0499 && alur.current.ringankan();
          [banyak, total] = [-8, 0];
        }
      }
      lalu = ms;
      if (d) rata += (d - rata) * (d > 0.045 ? 1 : 0.12);
      const maju = d ? rata : 0;
      g.t += maju;
      g.detik += maju;
      if (g.t >= LAMA[akhir]) {
        g.t = 0;
        if (g.otomatis) { setAkhir(akhir === 'berhasil' ? 'gagal' : 'berhasil'); return; }
      }
      gambar(g.t, false, maju);
      nomor = requestAnimationFrame(jalan);
    };
    nomor = requestAnimationFrame(jalan);
    return () => cancelAnimationFrame(nomor);
  }, [akhir, terlihat, ada3d, g]);

  function pilih(nama) {
    g.otomatis = false;
    // Perjalanan yang sedang dilihat tidak diulang dari awal kalau hadiahnya masih menuju kotak
    if (g.t > AWAL.masuk) g.t = AWAL.masuk;
    setAkhir(nama);
  }
  // Menekan salah satu tulisan membawa ceritanya ke bagian itu
  const loncat = (t) => { g.otomatis = false; g.t = t; if (!terlihat) setLangkah(0); };

  const { judul, teks } = AKHIR[akhir];
  const pulang = akhir === 'gagal' && langkah === 2;
  const bagian = [
    { kunci: pulang, mulai: 0, judul: pulang ? 'You get it back' : 'You give', isi: pulang ? 'You take back all of it yourself. There is no form, and nobody to ask.' : 'Pick a project and choose an amount. You can follow it from here.' },
    { kunci: 'tunggu', mulai: AWAL.masuk - 0.2, judul: 'It waits in a locked box', isi: 'Not with the organiser, and not with Relize. While the goal is not reached, nobody can open it.' },
    { kunci: akhir, mulai: akhir === 'berhasil' ? TAHAP[0] - 0.4 : GAGAL.goyang, judul, isi: teks },
  ];
  const menyala = pulang ? 0 : langkah;
  return (
    <div className="alur" data-akhir={akhir}>
      <div className="pilih-akhir" role="group" aria-label="What happens if">
        <i aria-hidden="true" />
        {Object.entries(AKHIR).map(([nama, a]) => <button type="button" key={nama} aria-pressed={akhir === nama} onClick={() => pilih(nama)}>{a.tombol}</button>)}
      </div>
      <div className={`alur-panggung${ada3d ? ' siap' : ''}${ada3d === false ? ' tanpa' : ''}`} ref={panggung} aria-hidden="true">
        <b className="label-alur">0%</b>
        <b className={`label-alur kabar${berita ? ' ada' : ''}${berita === 'Proof is sent' ? ' bukti-ada' : ''}`}>{berita}</b>
      </div>
      <div className="alur-tulisan">
        {bagian.map((b, i) => (
          <button type="button" key={i} className={menyala === i ? 'nyala' : undefined} onClick={() => loncat(b.mulai)}>
            <span className="ganti-akhir" key={String(b.kunci)}><strong>{b.judul}</strong><span>{b.isi}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}
