'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { WARNA_KATEGORI } from '@/lib/konfigurasi';
import Ikon from './Ikon';
import LangitLatar from './LangitLatar';
import RincianKampanye from './RincianKampanye';

const TOTAL = 1120;          // milidetik, lama seluruh urutan membuka
const BALIK = -1.3;          // menutup = urutan yang sama diputar mundur, sedikit lebih cepat
const HALUS = 'cubic-bezier(.62,0,.3,1)';         // pelan di kedua ujungnya, jadi mulus saat membuka maupun menutup
const kepala = () => document.querySelector('.beranda .atas');
// Fokus dipindahkan dengan kode. Bingkai kuningnya hanya perlu tampak untuk yang memakai keyboard.
function fokuskan(e, bingkai) {
  if (!bingkai) {
    e.dataset.senyap = '';
    e.addEventListener('blur', () => delete e.dataset.senyap, { once: true });
  }
  e.focus({ preventScroll: true });
}
const diDepanGlobe = ({ babak }) => babak.parentElement.getBoundingClientRect().bottom > window.innerHeight * 0.5;
const TIBA = 'cubic-bezier(.16,.9,.25,1)';

// Dibuka dengan foto kecil yang sudah ada, lalu diganti foto HD setelah animasi pembukanya selesai
function FotoTajam({ kampanye: { foto, fotoHd, judul } }) {
  const [src, setSrc] = useState(foto);
  useEffect(() => {
    if (fotoHd === foto) return;
    let aktif = true;
    const tunggu = setTimeout(() => {
      const besar = new Image();
      besar.src = fotoHd;
      besar.decode().then(() => aktif && setSrc(fotoHd), () => {});
    }, 1300);
    return () => { aktif = false; clearTimeout(tunggu); };
  }, [foto, fotoHd]);
  return <img src={src} alt={`Photo of ${judul}`} />;
}

// Foto kartu di daftar menjadi foto halaman kampanye, dan sebaliknya. Kartu aslinya disembunyikan selama terbang,
// digantikan fotonya sendiri dan salinan tulisannya, yang di awal persis menutupi kartu itu.
function terbangDariKartu({ e, tambah, sampul, tuju, kartu, elemenKartu }) {
  const LAMA = 740;
  const gambar = elemenKartu.querySelector('img');
  const [nw, nh] = [gambar.naturalWidth || 3, gambar.naturalHeight || 2];
  const s1 = Math.max(tuju.width / nw, tuju.height / nh);
  const s2 = Math.max(kartu.width / nw, kartu.height / nh) * (Number(getComputedStyle(gambar).scale) || 1);
  const [w, h] = [nw * s1, nh * s1];
  const k = s2 / s1;
  const tengah = (r) => [r.left + r.width / 2, r.top + r.height / 2];
  const letak = (r, s) => `translate(${tengah(r)[0] - (w * s) / 2}px,${tengah(r)[1] - (h * s) / 2}px) scale(${s})`;
  const potong = (r, s, sudut) => `inset(${(h - r.height / s) / 2}px ${(w - r.width / s) / 2}px round ${sudut / s}px)`;

  const wadah = document.createElement('div');
  wadah.className = 'terbang';
  wadah.setAttribute('aria-hidden', 'true');
  const foto = new Image();
  foto.src = gambar.currentSrc || gambar.src;
  foto.style.cssText = `width:${w}px;height:${h}px`;
  const tulisan = elemenKartu.cloneNode(true);
  tulisan.querySelector('img').remove();
  tulisan.inert = true;
  tulisan.style.cssText = `--j:${elemenKartu.style.getPropertyValue('--j')};left:${kartu.left}px;top:${kartu.top}px;width:${kartu.width}px;height:${kartu.height}px`;
  wadah.append(foto, tulisan);
  e.append(wadah);

  // Kartu yang sedang miring di samping dilebur sebentar, karena salinannya tegak
  const miring = Math.abs(Number(elemenKartu.style.getPropertyValue('--d'))) > 0.02;
  if (miring) {
    tambah(wadah, [{ opacity: 0 }, { opacity: 1 }], 0, 150);
    tambah(elemenKartu, [{ opacity: getComputedStyle(elemenKartu).opacity }, { opacity: 0 }], 60, 150);
  } else tambah(elemenKartu, [{ visibility: 'hidden' }, { visibility: 'hidden' }], 0, TOTAL);

  tambah(foto, [{ transform: letak(kartu, k), clipPath: potong(kartu, k, 22) }, { transform: letak(tuju, 1), clipPath: potong(tuju, 1, 20) }], 0, LAMA, HALUS);
  const [dx, dy] = tengah(tuju).map((x, i) => x - tengah(kartu)[i]);
  tambah(tulisan, [{ transform: 'none' }, { transform: `translate(${dx}px,${dy}px)` }], 0, LAMA, HALUS);
  tambah(tulisan, [{ opacity: 1 }, { opacity: 0 }], 0, 330);

  // Foto yang sebenarnya menggantikan saat letaknya sudah sama, lalu cahaya bingkainya menyala
  tambah(sampul, [{ visibility: 'hidden' }, { visibility: 'hidden', offset: 0.999 }, { visibility: 'visible' }], 0, LAMA);
  tambah(sampul, [{ boxShadow: '0 0 0 0 transparent, 0 0 0 0 transparent' }, {}], LAMA, TOTAL - LAMA, 'ease-out');
  tambah(foto, [{ visibility: 'visible' }, { visibility: 'hidden' }], LAMA + 20, 1);
  return wadah;
}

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
    semua.sementara = null;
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
    const elemenKartu = document.querySelector(`.kampanye[data-kampanye="${kampanye.id}"]:not([inert])`);
    const kartu = elemenKartu?.getBoundingClientRect();
    const dariKartu = !diGlobe && kartu?.bottom > 60 && kartu.top < window.innerHeight;

    if (diGlobe) {
      tambah(babak, [{ opacity: 1 }, { opacity: 0 }], 0, 210);
      tambah(foto.querySelector('.tali'), [{ opacity: 1 }, { opacity: 0 }], 0, 180);
      tambah(bingkai, [{ visibility: 'hidden' }, { visibility: 'hidden' }], 0, TOTAL);
    }
    tambah(e.querySelector('.latar'), [{ opacity: 0 }, { opacity: 1 }], 100, 380);

    // Foto berangkat dari bingkainya di globe. Kalau fotonya belum muncul, ia lahir dari titik cahaya kampanyenya.
    let awal = { transform: 'scale(.96)', opacity: 0 };
    let k = 1;
    if (dariKartu) {
      semua.sementara = terbangDariKartu({ e, tambah, sampul, tuju, kartu, elemenKartu });
    } else if (diGlobe && tampak) {
      k = mula.width / tuju.width;
      awal = { transform: `translate(${mula.left - tuju.left}px,${mula.top - tuju.top}px) scale(${k})`, opacity: 1 };
    } else if (diGlobe && titik?.depan) {
      k = 0.05;
      awal = { transform: `translate(${layar.left + titik.x - tuju.left - (tuju.width * k) / 2}px,${layar.top + titik.y - tuju.top - (tuju.height * k) / 2}px) scale(${k})`, opacity: 0 };
    }
    if (!dariKartu) tambah(sampul, [{ ...awal, borderRadius: `${16 / k}px` }, ...(awal.opacity ? [] : [{ opacity: 1, offset: 0.3 }]), { transform: 'none', opacity: 1, borderRadius: '20px' }], 60, 720, HALUS);
    e.querySelectorAll('[data-naik]').forEach((x, i) => {
      tambah(x, [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], 480 + Math.min(i, 6) * 34, 430, TIBA);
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
    const tombol = elemen.current.querySelector('.tombol-kembali');
    fokuskan(tombol, fokus?.matches(':focus-visible'));
    return () => {
      // Menunggu animasinya dilepas dulu, karena kartu yang masih tersembunyi tidak bisa menerima fokus
      const bingkai = tombol.matches(':focus-visible') && !('senyap' in tombol.dataset);
      queueMicrotask(() => { if (!tombol.isConnected && fokus?.isConnected && fokus !== document.body) fokuskan(fokus, bingkai); });
      akar.style.paddingRight = '';
      akar.style.overflow = '';
      belakang.forEach((x) => { x.inert = false; });
      kepala().classList.remove('di-lembar');
      document.title = judul;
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
        // Lembarnya harus sudah hilang sebelum animasinya dilepas. Kalau tidak, ia tampak penuh lagi selama satu frame.
        if (!terbuka) flushSync(() => akhir.current());
        semua.forEach((a) => a.cancel());
        semua.sementara?.remove();
        gerak.current = null;
        // Selagi tertutup lembar, kartunya diputar ke tengah, supaya nanti fotonya pulang ke kartu yang tegak
        if (terbuka) document.dispatchEvent(new CustomEvent('kampanye-dibuka', { detail: kampanye.id }));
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
      <div className="latar"><LangitLatar tunda={900} warna={WARNA_KATEGORI[kampanye.kategori]} /></div>
      <div className="lembar-isi">
        <RincianKampanye
          kampanye={kampanye}
          deskripsi={rinci?.deskripsi}
          jejak={rinci?.jejak}
          rantai={rinci?.rantai ?? kampanye.rantai}
          foto={<div className="sampul-foto"><FotoTajam kampanye={kampanye} /></div>}
          kembali={<button type="button" className="tombol tombol-garis tombol-kembali" onClick={saatKembali}><Ikon nama="kiri" />{asal}</button>}
          {...lain}
        />
      </div>
    </div>,
    document.querySelector('.beranda'),
  );
}
