'use client';

import { useEffect, useRef } from 'react';
import { buatAurora } from '@/lib/aurora';
import { tenang } from '@/lib/tenang';

// Langit yang hidup di belakang halaman: aurora dan kabut yang mengalir (lib/aurora.js), dua lapis bintang, bintang berkelip,
// bintang jatuh, dan cahaya kecil yang naik. Bintangnya digambar sekali saja, setelah itu hanya digeser oleh CSS.
const acak = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const persen = (x) => `${(x * 100).toFixed(1)}%`;
const KELIP = Array.from({ length: 12 }, (_, i) => ({
  left: persen(acak(i + 1)), top: persen(acak(i + 41)), width: `${(9 + acak(i + 81) * 13).toFixed(0)}px`,
  animationDelay: `${(-acak(i + 121) * 7).toFixed(1)}s`, animationDuration: `${(3.6 + acak(i + 161) * 4).toFixed(1)}s`,
}));
const CAHAYA = Array.from({ length: 11 }, (_, i) => ({
  left: persen((i + acak(i + 201)) / 11), '--s': (0.5 + acak(i + 241)).toFixed(2), '--g': `${(acak(i + 281) * 90 - 45).toFixed(0)}px`,
  animationDelay: `${(-acak(i + 321) * 26).toFixed(1)}s`, animationDuration: `${(17 + acak(i + 361) * 13).toFixed(1)}s`,
}));

function gambarBintang(kanvas, banyak, besar, benih) {
  const { clientWidth: l, clientHeight: t } = kanvas;
  const skala = Math.min(window.devicePixelRatio || 1, 2);
  [kanvas.width, kanvas.height] = [l * skala, t * skala];
  const x = kanvas.getContext('2d');
  if (!x) return;                              // perangkat tanpa kanvas tetap mendapat kabut dan kelipnya
  x.scale(skala, skala);
  for (let i = 0; i < (banyak * l * t) / 1_000_000; i++) {
    const r = besar * (0.35 + acak(i + benih) ** 3);
    x.globalAlpha = 0.25 + acak(i + benih * 2) * 0.7;
    x.fillStyle = ['#ffffff', '#cfe0ff', '#ffe9c9'][Math.floor(acak(i + benih * 3) * 3)];
    x.beginPath();
    x.arc(acak(i + benih * 5) * l, acak(i + benih * 7) * t, r, 0, 7);
    x.fill();
  }
}

// lengket: untuk bagian bawah beranda, langitnya diam di layar selama bagian itu digulir
export default function LangitLatar({ warna = '#79b1ff', tunda = 0, lengket = false }) {
  const wadah = useRef(null);

  useEffect(() => {
    const e = wadah.current;
    const lapis = [...e.querySelectorAll('.geser')];
    const gambar = () => e.querySelectorAll('.geser canvas').forEach((k, i) => gambarBintang(k, i ? 34 : 190, i ? 1.9 : 1, i ? 900 : 100));
    // Kanvas aurora dibuat baru setiap kali, karena yang sudah dibersihkan tidak bisa dipakai lagi
    let padamkan = null;
    const henti = new AbortController();
    const aurora = Object.assign(document.createElement('canvas'), { className: 'aurora' });
    const mulai = setTimeout(() => {
      gambar();
      e.querySelector('.aura').before(aurora);
      e.dataset.siap = '';
      // Tanpa WebGL, kabut dari gambar tetap tampil
      buatAurora(aurora, warna, { diam: tenang(), signal: henti.signal })
        .then((hasil) => { padamkan = hasil; if (hasil) aurora.dataset.nyala = ''; else aurora.remove(); })
        .catch(() => aurora.remove());
    }, tunda);
    // Animasinya ikut berhenti selama langitnya di luar layar
    const tampak = new IntersectionObserver(([x]) => { e.toggleAttribute('data-jauh', !x.isIntersecting); });
    tampak.observe(e);
    let lebar = window.innerWidth;
    let pewaktu = 0;
    const ukur = () => {
      if (Math.abs(window.innerWidth - lebar) < 2) return;      // di HP, tinggi layar berubah terus saat digulir
      lebar = window.innerWidth;
      clearTimeout(pewaktu);
      pewaktu = setTimeout(gambar, 200);
    };
    window.addEventListener('resize', ukur);

    // Lapisan yang lebih dekat bergeser lebih jauh mengikuti kursor
    let [x, y, tx, ty, nomor] = [0, 0, 0, 0, 0];
    const gerak = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      lapis.forEach((l) => { const d = Number(l.dataset.dekat); l.style.translate = `${(x * d).toFixed(2)}px ${(y * d).toFixed(2)}px`; });
      nomor = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(gerak) : 0;
    };
    const kursor = (ev) => {
      tx = 0.5 - ev.clientX / window.innerWidth;
      ty = 0.5 - ev.clientY / window.innerHeight;
      if (!nomor) nomor = requestAnimationFrame(gerak);
    };
    const bisa = matchMedia('(hover: hover)').matches && !tenang();
    if (bisa) window.addEventListener('pointermove', kursor, { passive: true });
    return () => {
      clearTimeout(mulai);
      henti.abort();
      tampak.disconnect();
      padamkan?.();
      aurora.remove();
      clearTimeout(pewaktu);
      cancelAnimationFrame(nomor);
      window.removeEventListener('resize', ukur);
      window.removeEventListener('pointermove', kursor);
    };
  }, [tunda, warna]);

  return (
    <div className={lengket ? 'langit-latar lengket' : 'langit-latar'} ref={wadah} aria-hidden="true" style={{ '--j': warna }}>
      <div className="geser" data-dekat="14"><div className="kabut" /></div>
      <div className="aura" />
      <div className="geser" data-dekat="26"><canvas className="jauh" /></div>
      <div className="geser" data-dekat="58">
        <canvas className="dekat" />
        {KELIP.map((gaya, i) => <svg key={i} viewBox="0 0 24 24" style={gaya}><path d="M12 0c1 7.600 4.400 11 12 12-7.600 1-11 4.400-12 12-1-7.600-4.400-11-12-12 7.600-1 11-4.400 12-12z" /></svg>)}
      </div>
      {CAHAYA.map((gaya, i) => <i key={i} className="naik-pelan" style={gaya} />)}
      <b className="jatuh" /><b className="jatuh dua" />
    </div>
  );
}
