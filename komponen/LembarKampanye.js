'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Ikon from './Ikon';
import RincianKampanye from './RincianKampanye';

const TOTAL = 1120;          // milidetik, lama seluruh urutan membuka
const BALIK = -1.5;          // menutup = urutan yang sama diputar mundur, sedikit lebih cepat
const HALUS = 'cubic-bezier(.4,0,.12,1)';
const kepala = () => document.querySelector('.beranda .atas');
const diDepanGlobe = ({ babak }) => babak.parentElement.getBoundingClientRect().bottom > window.innerHeight * 0.5;
const TIBA = 'cubic-bezier(.16,.9,.25,1)';

// Halaman kampanye yang terbuka di atas globe.
// Urutannya: tulisan globe hilang -> foto membesar dan latar menutup -> isi halaman naik.
// Setiap langkah menunggu langkah sebelumnya, supaya dua tulisan tidak pernah terlihat bertumpuk.
export default function LembarKampanye({ kampanye, buka, globe, saatMulai, saatTertutup, saatKembali, ...lain }) {
  const elemen = useRef(null);
  const gerak = useRef(null);
  const [rinci, setRinci] = useState(null);
  const [asal] = useState(() => (diDepanGlobe(globe()) ? 'Back to the globe' : 'Back to the list'));

  // Cerita dan daftar donasi diambil saat halamannya dibuka
  useEffect(() => {
    const henti = new AbortController();
    fetch(`/kampanye/${kampanye.id}/data`, { signal: henti.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(setRinci)
      .catch(() => { if (!henti.signal.aborted) setRinci({ deskripsi: 'The story could not be loaded. Reload the page to try again.', jejak: [] }); });
    return () => henti.abort();
  }, [kampanye.id]);

  function susunGerak() {
    const e = elemen.current;
    const { foto, babak, titik } = globe();
    const semua = [];
    const tambah = (target, langkah, delay, duration, easing = 'ease-in-out') => {
      if (target) semua.push(target.animate(langkah, { delay, duration, easing, fill: 'both', endDelay: TOTAL - delay - duration }));
    };
    const bingkai = foto.querySelector('.bingkai-foto');
    const tampak = foto.classList.contains('ada');
    const mula = bingkai.getBoundingClientRect();
    const sampul = e.querySelector('.sampul-foto');
    const tuju = sampul.getBoundingClientRect();
    const layar = babak.parentElement.getBoundingClientRect();
    const diGlobe = diDepanGlobe(globe());
    const kartu = document.querySelector(`.kampanye[data-kampanye="${kampanye.id}"]:not([inert])`)?.getBoundingClientRect();
    const dariKartu = !diGlobe && kartu?.bottom > 60 && kartu.top < window.innerHeight;

    if (diGlobe) {
      tambah(babak, [{ opacity: 1 }, { opacity: 0 }], 0, 210);
      tambah(foto.querySelector('.tali'), [{ opacity: 1 }, { opacity: 0 }], 0, 180);
      tambah(bingkai, [{ visibility: 'hidden' }, { visibility: 'hidden' }], 0, TOTAL);
    }
    tambah(e.querySelector('.latar'), [{ opacity: 0 }, { opacity: 1 }], 120, 400);

    // Foto berangkat dari bingkainya di globe. Kalau fotonya belum muncul, ia lahir dari titik cahaya kampanyenya.
    let awal = { transform: 'scale(.96)', opacity: 0 };
    let k = 1;
    if (dariKartu) {
      // Di kartu, fotonya terpotong mengikuti bentuk kartu. Potongannya membuka selama foto berpindah.
      k = Math.max(kartu.width / tuju.width, kartu.height / tuju.height);
      const [w, h] = [tuju.width * k, tuju.height * k];
      const [x, y] = [(w - kartu.width) / 2, (h - kartu.height) / 2];
      const pindah = `translate(${kartu.left - x - tuju.left}px,${kartu.top - y - tuju.top}px) scale(${k})`;
      const potong = `inset(${y / k}px ${x / k}px round ${22 / k}px)`;
      tambah(sampul, [
        { transform: pindah, clipPath: potong, opacity: 0 },
        { opacity: 1, offset: 0.14 },
        { transform: 'none', clipPath: 'inset(-90px round 110px)', opacity: 1 },
      ], 0, 760, HALUS);
    } else if (diGlobe && tampak) {
      k = mula.width / tuju.width;
      awal = { transform: `translate(${mula.left - tuju.left}px,${mula.top - tuju.top}px) scale(${k})`, opacity: 1 };
    } else if (diGlobe && titik?.depan) {
      k = 0.05;
      awal = { transform: `translate(${layar.left + titik.x - tuju.left - (tuju.width * k) / 2}px,${layar.top + titik.y - tuju.top - (tuju.height * k) / 2}px) scale(${k})`, opacity: 0 };
    }
    if (!dariKartu) tambah(sampul, [{ ...awal, borderRadius: `${16 / k}px` }, ...(awal.opacity ? [] : [{ opacity: 1, offset: 0.3 }]), { transform: 'none', opacity: 1, borderRadius: '20px' }], 60, 720, HALUS);
    e.querySelectorAll('[data-naik]').forEach((x, i) => {
      tambah(x, [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], 400 + Math.min(i, 6) * 42, 460, TIBA);
    });
    return semua;
  }

  // Halaman di belakangnya dikunci tanpa mengubah lebarnya, supaya kanvas globe tidak ikut berubah ukuran
  useLayoutEffect(() => {
    const akar = document.documentElement;
    const belakang = document.querySelectorAll('.beranda > main, .beranda > .bawah');
    const fokus = document.activeElement;
    const judul = document.title;
    document.title = `${kampanye.judul} - Relize`;
    // Tautan bagian di header (misalnya How it works) baru bisa digulir setelah kuncinya dibuka
    let bagian = '';
    const catat = (ev) => { bagian = ev.target.closest('.atas a[href*="#"]')?.hash.slice(1) ?? ''; };
    document.addEventListener('click', catat);
    akar.style.paddingRight = `${window.innerWidth - akar.clientWidth}px`;
    akar.style.overflow = 'hidden';
    belakang.forEach((x) => { x.inert = true; });
    elemen.current.querySelector('.tombol-kembali').focus({ preventScroll: true });
    return () => {
      akar.style.paddingRight = '';
      akar.style.overflow = '';
      belakang.forEach((x) => { x.inert = false; });
      kepala().classList.remove('di-lembar');
      document.title = judul;
      fokus?.focus?.({ preventScroll: true });
      document.removeEventListener('click', catat);
      if (bagian) setTimeout(() => document.getElementById(bagian)?.scrollIntoView(), 60);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const akhir = useRef(null);
  akhir.current = saatTertutup;
  useLayoutEffect(() => {
    if (!buka) kepala().classList.remove('di-lembar');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (!buka) akhir.current();
      return;
    }
    let semua = gerak.current;
    if (!semua) {
      semua = gerak.current = susunGerak();
      if (buka) saatMulai();
      semua[0].onfinish = () => {
        const terbuka = semua[0].playbackRate > 0;
        if (!terbuka) akhir.current();
        semua.forEach((a) => a.cancel());
        gerak.current = null;
      };
      if (!buka) semua.forEach((a) => { a.currentTime = TOTAL; });
    }
    // Ditekan lagi di tengah jalan: berbalik arah dari posisi terakhirnya, bukan melompat
    semua.forEach((a) => { a.playbackRate = buka ? 1 : BALIK; a.play(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buka]);

  useEffect(() => {
    const tekan = (ev) => { if (ev.key === 'Escape' && buka) saatKembali(); };
    window.addEventListener('keydown', tekan);
    return () => window.removeEventListener('keydown', tekan);
  }, [buka, saatKembali]);

  return createPortal(
    <div className="lembar" ref={elemen} onScroll={() => kepala().classList.toggle('di-lembar', buka && elemen.current.scrollTop > 20)} role="dialog" aria-modal="true" aria-label={kampanye.judul}>
      <div className="latar" />
      <div className="lembar-isi">
        <RincianKampanye
          kampanye={kampanye}
          deskripsi={rinci?.deskripsi}
          jejak={rinci?.jejak}
          foto={<div className="sampul-foto"><img src={kampanye.foto} alt={`Photo of ${kampanye.judul}`} /></div>}
          kembali={<button type="button" className="tombol tombol-garis tombol-kembali" onClick={saatKembali}><Ikon nama="kiri" />{asal}</button>}
          {...lain}
        />
      </div>
    </div>,
    document.querySelector('.beranda'),
  );
}
