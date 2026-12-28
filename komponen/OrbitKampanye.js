'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { keteranganKartu, persenDana, uang } from '@/lib/format';
import { LABEL_KATEGORI, LEWAT_KONTRAK, WARNA_KATEGORI } from '@/lib/konfigurasi';
import Ikon from './Ikon';
import Progres from './Progres';
import Tanda from './Tanda';

const JARAK = 1.05;            // jarak antarkartu, dalam lebar kartu. Sama dengan 105% di gaya/beranda.css
const MULAI = -0.9;            // mulai sedikit di sebelah, supaya kartunya terlihat berputar masuk
const MAKS_BINTANG = 40;
const sisaBagi = (i, n) => ((i % n) + n) % n;
const tenang = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const lekuk = (i) => 50 + Math.sin(i * 1.7) * 21 + Math.sin(i * 0.6) * 13;      // tinggi bintang, dalam persen

// d = jarak kartu dari tengah. 0 di depan, 1 di samping, lebih dari itu menghilang.
function gayaKartu(d) {
  const a = Math.abs(d);
  const terlihat = a <= 1 ? 1 - a * 0.28 : Math.max(0, 0.72 * (1 - (a - 1) / 0.65));
  return { '--d': d.toFixed(4), '--a': a.toFixed(4), opacity: terlihat.toFixed(3), zIndex: 10 - Math.round(a * 3), visibility: terlihat < 0.01 ? 'hidden' : 'visible' };
}

// Kampanye yang berputar seperti di orbit. Bisa digeser, diklik panahnya, atau dipilih lewat bintangnya.
export default function OrbitKampanye({ kampanye }) {
  const n = kampanye.length;
  const melingkar = n > 3;      // sedikit kampanye tidak perlu berputar tanpa ujung
  const panggung = useRef(null);
  const rasi = useRef(null);
  const awal = n === 3 ? 1 : 0; // tiga kampanye langsung tampil semuanya
  const [tengah, setTengah] = useState(awal);
  const g = useRef({ pos: awal + MULAI, tuju: awal, tarik: null, jalan: 0, lalu: 0, baruDitarik: false }).current;

  const batasi = useCallback((x) => (melingkar ? x : Math.min(n - 1, Math.max(0, x))), [melingkar, n]);

  const gambar = useCallback(() => {
    for (const e of panggung.current.children) {
      for (const [k, v] of Object.entries(gayaKartu(Number(e.dataset.slot) - g.pos))) {
        if (k.startsWith('--')) e.style.setProperty(k, v); else e.style[k] = v;
      }
    }
    // Bintang yang sedang di depan membesar, tetangganya sedikit
    const bintang = rasi.current?.querySelectorAll('button') ?? [];
    const di = (sisaBagi(g.pos, n) / n) * bintang.length;
    bintang.forEach((b, i) => {
      const jauh = Math.abs(i - di);
      const dekat = Math.max(0, 1 - Math.min(jauh, melingkar ? bintang.length - jauh : jauh) / 1.15);
      b.style.setProperty('--dekat', (dekat * dekat * (3 - 2 * dekat)).toFixed(3));
    });
  }, [g, n, melingkar]);

  const putar = useCallback(() => {
    if (g.jalan) return;
    g.lalu = 0;
    const langkah = (ms) => {
      if (!panggung.current) { g.jalan = 0; return; }
      const dt = g.lalu ? Math.min(0.05, (ms - g.lalu) / 1000) : 0.016;
      g.lalu = ms;
      g.pos += (g.tuju - g.pos) * (tenang() ? 1 : 1 - Math.exp(-dt * (g.tarik ? 22 : 6.5)));
      const selesai = !g.tarik && Math.abs(g.tuju - g.pos) < 0.0008;
      if (selesai) g.pos = g.tuju;
      setTengah(Math.round(g.pos));
      gambar();
      g.jalan = selesai ? 0 : requestAnimationFrame(langkah);
    };
    g.jalan = requestAnimationFrame(langkah);
  }, [g, gambar]);

  const geser = (selisih) => { g.tuju = batasi(Math.round(g.tuju) + selisih); putar(); };
  // Menuju kampanye tertentu lewat jalan terpendek
  const menuju = (i) => {
    let selisih = i - sisaBagi(Math.round(g.tuju), n);
    if (melingkar && Math.abs(selisih) > n / 2) selisih -= Math.sign(selisih) * n;
    geser(selisih);
  };

  useLayoutEffect(gambar, [gambar, tengah]);
  // Kampanye yang sedang dibuka langsung dibawa ke tengah. Saat itu daftarnya tertutup, jadi perpindahannya tidak terlihat.
  useEffect(() => {
    const bawa = ({ detail }) => {
      const i = kampanye.findIndex((k) => k.id === detail);
      if (i < 0) return;
      let selisih = i - sisaBagi(Math.round(g.tuju), n);
      if (melingkar && Math.abs(selisih) > n / 2) selisih -= Math.sign(selisih) * n;
      g.tuju = g.pos = Math.round(g.tuju) + selisih;
      setTengah(g.pos);
      gambar();
    };
    document.addEventListener('kampanye-dibuka', bawa);
    return () => document.removeEventListener('kampanye-dibuka', bawa);
  }, [g, n, melingkar, kampanye, gambar]);
  // Kartu datang berputar saat pertama tampil dan saat hasil pencarian berganti
  useEffect(() => {
    putar();
    return () => { cancelAnimationFrame(g.jalan); g.jalan = 0; };
  }, [g, putar]);

  // ─── DIGESER DENGAN MOUSE, JARI, ATAU TOUCHPAD ───
  useEffect(() => {
    const e = panggung.current;
    const henti = new AbortController();
    const { signal } = henti;
    const lebar = () => e.firstElementChild.offsetWidth * JARAK;
    const lepas = () => {
      if (!g.tarik) return;
      const { cepat, pindah } = g.tarik;
      g.tarik = null;
      if (!pindah) return;
      g.tuju = batasi(Math.round(g.pos + Math.max(-1.4, Math.min(1.4, cepat * 0.16))));
      e.classList.remove('ditarik');
      setTimeout(() => { g.baruDitarik = false; }, 0);
      putar();
    };
    e.addEventListener('pointerdown', (ev) => {
      if (ev.button) return;
      g.tarik = { x: ev.clientX, mula: g.pos, xLalu: ev.clientX, waktu: ev.timeStamp, cepat: 0, pindah: false };
    }, { signal });
    window.addEventListener('pointermove', (ev) => {
      const t = g.tarik;
      if (!t) return;
      if (!t.pindah) {
        if (Math.abs(ev.clientX - t.x) < 7) return;
        t.pindah = true;
        t.x = ev.clientX;
        t.mula = g.pos;
        g.baruDitarik = true;
        e.classList.add('ditarik');
      }
      const dt = Math.max(1, ev.timeStamp - t.waktu) / 1000;
      t.cepat += ((t.xLalu - ev.clientX) / lebar() / dt - t.cepat) * 0.35;
      t.xLalu = ev.clientX;
      t.waktu = ev.timeStamp;
      g.tuju = t.mula + (t.x - ev.clientX) / lebar();
      if (!melingkar) g.tuju = Math.min(n - 0.7, Math.max(-0.3, g.tuju));
      putar();
    }, { signal });
    for (const nama of ['pointerup', 'pointercancel']) window.addEventListener(nama, lepas, { signal });
    // Melepas tarikan di atas kartu tidak boleh terhitung sebagai klik
    window.addEventListener('click', (ev) => { if (g.baruDitarik) { ev.preventDefault(); ev.stopPropagation(); } }, { capture: true, signal });
    let tunda = 0;
    e.addEventListener('wheel', (ev) => {
      if (Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;
      ev.preventDefault();
      g.tuju = batasi(g.tuju + ev.deltaX / lebar());
      putar();
      clearTimeout(tunda);
      tunda = setTimeout(() => { g.tuju = batasi(Math.round(g.tuju)); putar(); }, 110);
    }, { passive: false, signal });
    return () => { henti.abort(); clearTimeout(tunda); };
  }, [g, n, melingkar, batasi, putar]);

  // Bintangnya juga bisa disusuri seperti penggeser
  const banyak = Math.min(n, MAKS_BINTANG);
  const keBintang = (i) => menuju(Math.round((i / banyak) * n));
  function susuri(ev) {
    if (!ev.buttons) return;
    const k = rasi.current.getBoundingClientRect();
    keBintang(Math.min(banyak - 1, Math.max(0, Math.floor(((ev.clientX - k.left) / k.width) * banyak))));
  }

  const sekarang = sisaBagi(tengah, n);
  const slot = [-2, -1, 0, 1, 2].map((s) => tengah + s).filter((s) => melingkar || (s >= 0 && s < n));

  return (
    <div className="orbit" role="group" aria-roledescription="carousel" aria-label="Projects">
      <div className="orbit-panggung" ref={panggung}>
        {slot.map((s) => {
          const k = kampanye[sisaBagi(s, n)];
          return (
            <article className="kampanye" key={s} data-slot={s} data-kampanye={k.id} inert={Math.abs(s - tengah) > 1} style={{ '--j': WARNA_KATEGORI[k.kategori], ...gayaKartu(s - tengah) }}>
              <img src={k.foto} alt="" draggable="false" />
              <p className="persen">{persenDana(k)}%</p>
              <div className="isi-kartu">
                <p>{LABEL_KATEGORI[k.kategori]} in {k.lokasi}{' '}{LEWAT_KONTRAK && <Tanda k={k} />}</p>
                <h3><Link href={`/kampanye/${k.id}`} prefetch={false} draggable="false">{k.judul}</Link></h3>
                <Progres kampanye={k} />
                <p className="angka">
                  <span><strong>{uang(k.dana_terkumpul)}</strong> of {uang(k.target_dana)}</span>
                  <span>{keteranganKartu(k)}</span>
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {n > 1 && (
        <div className="orbit-kemudi">
          <button type="button" className="panah" onClick={() => geser(-1)} disabled={!melingkar && tengah <= 0} aria-label="Previous project"><Ikon nama="kiri" /></button>
          <div className="rasi" ref={rasi} onPointerMove={susuri}>
            <svg viewBox={`0 0 ${banyak} 100`} preserveAspectRatio="none" aria-hidden="true">
              <polyline points={Array.from({ length: banyak }, (_, i) => `${i + 0.5},${lekuk(i).toFixed(1)}`).join(' ')} />
            </svg>
            {Array.from({ length: banyak }, (_, i) => (
              <button type="button" key={i} style={{ '--y': `${lekuk(i).toFixed(1)}%` }} onClick={() => keBintang(i)} aria-label={`Go to ${kampanye[Math.round((i / banyak) * n)].judul}`}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c1 7.600 4.400 11 12 12-7.600 1-11 4.400-12 12-1-7.600-4.400-11-12-12 7.600-1 11-4.400 12-12z" /></svg>
              </button>
            ))}
          </div>
          <button type="button" className="panah" onClick={() => geser(1)} disabled={!melingkar && tengah >= n - 1} aria-label="Next project"><Ikon nama="kanan" /></button>
          <p aria-live="polite">{sekarang + 1} of {n}</p>
        </div>
      )}
    </div>
  );
}
