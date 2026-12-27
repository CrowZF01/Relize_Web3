'use client';

import { useEffect, useRef, useState } from 'react';
import pakaiTerlihat from './pakaiTerlihat';

const AKHIR = {
  berhasil: { tombol: 'The goal is reached', isi: 100, judul: 'The project gets it', teks: 'The goal is reached, so the box opens for the organiser. If they leave the money there for 30 days after the end date, you can take your gift back.' },
  gagal: { tombol: 'The goal is missed', isi: 62, judul: 'The project does not get it', teks: 'The goal is missed, so the box never opens for the organiser.' },
};
// Detik saat tiap bagian cerita dimulai: berjalan ke kotak, kotak terisi, keputusan, berjalan lagi, selesai
const WAKTU = { jalan: 0.7, isi: 2.0, putus: 4.4, lanjut: 5.0, tiba: 6.5, ulang: 9.6 };
const halus = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10); };
const antara = (t, a, b) => halus((t - a) / (b - a));

// Perjalanan satu hadiah: dari tangan pemberi, menunggu di kotak terkunci, lalu sampai ke proyek atau kembali.
export default function AlurHadiah() {
  const panggung = useRef(null);
  const terlihat = pakaiTerlihat(panggung);
  const [akhir, setAkhir] = useState('berhasil');
  const [langkah, setLangkah] = useState(0);        // 0 memberi, 1 menunggu, 2 selesai
  const g = useRef({ t: 0, otomatis: true, jalur: {} }).current;

  // Jalurnya dihitung dari letak lingkaran di layar, jadi tetap pas saat mendatar maupun menurun
  useEffect(() => {
    const e = panggung.current;
    const ukur = () => {
      const kotak = e.getBoundingClientRect();
      const [a, b, c] = [...e.querySelectorAll('.simpul-bulat')].map((x) => {
        const k = x.getBoundingClientRect();
        return { x: k.left - kotak.left + k.width / 2, y: k.top - kotak.top + k.height / 2, r: k.width / 2 + 10 };
      });
      const datar = Math.abs(b.x - a.x) > Math.abs(b.y - a.y);
      const lurus = (p, q) => (datar
        ? `M${p.x + p.r},${p.y} C${p.x + p.r + (q.x - p.x) * 0.3},${p.y - 34} ${q.x - q.r - (q.x - p.x) * 0.3},${q.y + 34} ${q.x - q.r},${q.y}`
        : `M${p.x},${p.y + p.r} L${q.x},${q.y - q.r}`);
      const s = Math.SQRT1_2;
      const pulang = datar
        ? `M${b.x - b.r * s},${b.y - b.r * s} C${b.x - (b.x - a.x) * 0.3},${b.y - b.r * 2.1} ${a.x + (b.x - a.x) * 0.3},${a.y - a.r * 2.1} ${a.x + a.r * s},${a.y - a.r * s}`
        : `M${b.x - b.r * s},${b.y - b.r * s} C${b.x - b.r * 1.4},${b.y - (b.y - a.y) * 0.3} ${a.x - a.r * 1.4},${a.y + (b.y - a.y) * 0.3} ${a.x - a.r * s},${a.y + a.r * s}`;
      const d = { pergi: lurus(a, b), berhasil: lurus(b, c), gagal: pulang };
      for (const [nama, bentuk] of Object.entries(d)) {
        e.querySelectorAll(`[data-jalur="${nama}"]`).forEach((p) => p.setAttribute('d', bentuk));
        const p = e.querySelector(`.nyala[data-jalur="${nama}"]`);
        g.jalur[nama] = { p, panjang: p.getTotalLength() };
        p.style.strokeDasharray = g.jalur[nama].panjang;
      }
    };
    const pengamat = new ResizeObserver(ukur);
    pengamat.observe(e);
    return () => pengamat.disconnect();
  }, [g]);

  useEffect(() => {
    const e = panggung.current;
    const cahaya = e.querySelector('.cahaya');
    const angka = e.querySelector('.isi-angka');
    const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let nomor = 0;
    let lalu = 0;

    function gambar(t) {
      const pergi = antara(t, WAKTU.jalan, WAKTU.isi);
      const isi = antara(t, WAKTU.isi, WAKTU.putus) * AKHIR[akhir].isi;
      const lanjut = antara(t, WAKTU.lanjut, WAKTU.tiba);
      const reda = 1 - antara(t, WAKTU.ulang - 0.8, WAKTU.ulang);
      for (const [nama, k] of [['pergi', pergi], ['berhasil', akhir === 'berhasil' ? lanjut : 0], ['gagal', akhir === 'gagal' ? lanjut : 0]]) {
        const j = g.jalur[nama];
        if (!j) return;
        j.p.style.strokeDashoffset = j.panjang * (1 - k);
        j.p.style.opacity = k > 0.002 ? reda : 0;
      }
      const bergerak = lanjut > 0 ? [g.jalur[akhir], lanjut] : [g.jalur.pergi, pergi];
      const titik = bergerak[0].p.getPointAtLength(bergerak[0].panjang * bergerak[1]);
      cahaya.style.transform = `translate(${titik.x}px,${titik.y}px)`;
      // Cahayanya meredup saat masuk ke lingkaran, dan menyala lagi saat keluar
      const redup = (k) => Math.min(1, k * 12, (1 - k) * 12);
      cahaya.style.opacity = Math.max(0, redup(lanjut > 0 ? lanjut : pergi));
      e.style.setProperty('--isi', isi.toFixed(2));
      e.style.setProperty('--buka', antara(t, WAKTU.putus, WAKTU.lanjut + 0.2).toFixed(3));
      e.style.setProperty('--tiba', (antara(t, WAKTU.tiba - 0.25, WAKTU.tiba + 0.5) * reda).toFixed(3));
      e.style.setProperty('--memberi', (1 - antara(t, WAKTU.jalan, WAKTU.jalan + 0.7)).toFixed(3));
      e.style.setProperty('--menunggu', (antara(t, WAKTU.isi - 0.2, WAKTU.isi + 0.4) * reda).toFixed(3));
      angka.textContent = `${Math.round(isi)}%`;
      setLangkah(t < WAKTU.isi - 0.2 ? 0 : t < WAKTU.lanjut + 0.7 ? 1 : 2);
    }

    if (tenang) { requestAnimationFrame(() => gambar(WAKTU.tiba + 1)); return undefined; }
    if (!terlihat) return undefined;
    const jalan = (ms) => {
      g.t += lalu ? Math.min(0.05, (ms - lalu) / 1000) : 0;
      lalu = ms;
      if (g.t >= WAKTU.ulang) {
        g.t = 0;
        if (g.otomatis) { setAkhir(akhir === 'berhasil' ? 'gagal' : 'berhasil'); return; }
      }
      gambar(g.t);
      nomor = requestAnimationFrame(jalan);
    };
    nomor = requestAnimationFrame(jalan);
    return () => cancelAnimationFrame(nomor);
  }, [akhir, terlihat, g]);

  function pilih(nama) {
    g.otomatis = false;
    // Perjalanan yang sedang dilihat tidak diulang dari awal kalau hadiahnya masih menuju kotak
    if (g.t > WAKTU.isi) g.t = WAKTU.isi;
    setAkhir(nama);
  }

  const { judul, teks } = AKHIR[akhir];
  const pulang = akhir === 'gagal' && langkah === 2;
  return (
    <div className="alur" data-langkah={langkah} data-akhir={akhir}>
      <div className="pilih-akhir" role="group" aria-label="What happens if">
        <i aria-hidden="true" />
        {Object.entries(AKHIR).map(([nama, a]) => <button type="button" key={nama} aria-pressed={akhir === nama} onClick={() => pilih(nama)}>{a.tombol}</button>)}
      </div>
      <div className="alur-panggung" ref={panggung}>
        <svg className="alur-jalur" aria-hidden="true">
          {['pergi', 'berhasil', 'gagal'].map((nama) => <g key={nama} className={nama === 'pergi' || nama === akhir ? 'dipakai' : undefined}><path className="redup" data-jalur={nama} /><path className="nyala" data-jalur={nama} /></g>)}
          <g className="cahaya"><circle r="16" /><circle r="5.5" /></g>
        </svg>
        <div className="simpul memberi">
          <div className="simpul-bulat"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 27.5c3.5-2.800 7-2.700 10-.7l3 2h6.500c3.400 0 3.400 4.700 0 4.700H21M27.500 33.5l9.5-6c3-1.8 5.5 1.5 3 4L30 39.500c-1.5 1.1-3 1.5-5 1.200L8 38" /><path className="hati" d="M25 19.5c-5-3.200-8-6-8-9.200 0-4.600 6-5.600 8-1.600 2-4 8-3 8 1.600 0 3.200-3 6-8 9.200z" /></svg></div>
          <div className="ganti-akhir" key={pulang}>
            <h3>{pulang ? 'You get it back' : 'You give'}</h3>
            <p>{pulang ? 'You take back all of it yourself. There is no form, and nobody to ask.' : 'Pick a project and choose an amount. That is the only thing you need to do.'}</p>
          </div>
        </div>
        <div className="simpul menunggu">
          <div className="simpul-bulat">
            <svg className="cincin" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" /><circle cx="60" cy="60" r="56" pathLength="100" /></svg>
            <svg viewBox="0 0 48 48" aria-hidden="true"><g className="gembok"><path d="M16 22v-6a8 8 0 0 1 16 0v6" /></g><rect x="11" y="22" width="26" height="19" rx="5" /><path d="M24 29.5v4.5" /></svg>
            <b className="isi-angka">0%</b>
          </div>
          <h3>It waits in a locked box</h3>
          <p>Not with the organiser, and not with Relize. While the goal is not reached, nobody can open it.</p>
        </div>
        <div className="simpul selesai">
          <div className="simpul-bulat"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 42V24M24 29c0-7 5-12 14-12 0 8-5 12-14 12zM24 24c0-6-4-10.5-12-10.5C12 20.5 16.5 24 24 24zM13 42h22" /></svg></div>
          <div className="ganti-akhir" key={akhir}>
            <h3>{judul}</h3>
            <p>{teks}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
