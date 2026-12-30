'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { keteranganKartu, persenDana, uang } from '@/lib/format';
import { LABEL_KATEGORI, LEWAT_KONTRAK, WARNA_KATEGORI } from '@/lib/konfigurasi';
import { tenang } from '@/lib/tenang';
import Ikon from './Ikon';
import LembarKampanye from './LembarKampanye';
import Nyala from './Nyala';
import Tanda from './Tanda';
import pakaiBumi from './pakaiBumi';

// Kapan tiap bagian muncul dan hilang, dihitung dari jauhnya halaman digulir (0 sampai 1)
const BABAK = { judul: [-1, -0.5, 0.06, 0.24], jelajah: [-1, -0.5, 0.04, 0.18], globe: [0.66, 0.84, 2, 3] };
const halus = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const layarKecil = () => window.innerWidth <= 820;

// Adegan pembuka hanya diputar sekali per kunjungan
const ingat = {
  sudah: () => { try { return !!sessionStorage.getItem('sudahDibuka'); } catch { return false; } },
  simpan: () => { try { sessionStorage.setItem('sudahDibuka', '1'); } catch { /* penyimpanan browser diblokir */ } },
};

// Layar pembuka: bumi di atas sepasang tangan, lalu globe berisi semua kampanye.
export default function Bumi({ kampanye, fokus, pesan, peran }) {
  const indeksFokus = kampanye.findIndex((k) => k.id === fokus);
  const cerita = useRef(null);
  const layar = useRef(null);
  const babak = { judul: useRef(null), jelajah: useRef(null), globe: useRef(null) };
  const foto = useRef(null);
  const [aktif, setAktif] = useState(Math.max(0, indeksFokus));     // yang dituju globe
  const [tampil, setTampil] = useState(Math.max(0, indeksFokus));   // yang tertulis di kartu
  const [terbuka, setTerbuka] = useState(false);
  const [dekat, setDekat] = useState(false);
  const [gagal, setGagal] = useState(false);                       // perangkat tanpa 3D memakai gambar diam
  const [pemberian, setPemberian] = useState({});                   // donasi percobaan di mode contoh
  const otomatis = useRef(kampanye.length > 1 && indeksFokus < 0);
  const catatan = useRef({ dahulu: '', globe: false, titik: null, aktif });
  catatan.current.aktif = aktif;

  // Ukurannya diingat, karena posisi() dipanggil setiap kali halaman digulir
  const ukuran = useRef(null);
  const ukur = () => {
    const c = cerita.current;
    const mula = c.offsetTop;
    ukuran.current = { mula, jarak: Math.max(1, c.offsetHeight - window.innerHeight), lebar: foto.current.querySelector('.bingkai-foto').offsetWidth, tali: foto.current.querySelector('.tali').offsetHeight };
  };
  const ukurKini = () => { if (!ukuran.current) ukur(); return ukuran.current; };
  const posisi = () => {
    if (!cerita.current) return 0;
    const { mula, jarak } = ukurKini();
    return Math.min(1, Math.max(0, (window.scrollY - mula) / jarak));
  };
  const keGlobe = (behavior) => { ukur(); window.scrollTo({ top: ukuran.current.mula + ukuran.current.jarak, behavior: tenang() ? 'instant' : behavior }); };

  // Dipanggil setiap gambar, jadi mengubah gayanya langsung tanpa lewat React
  function aturBabak(p, d) {
    const kunci = p.toFixed(3) + d.toFixed(2);
    if (kunci === catatan.current.dahulu) return;
    catatan.current.dahulu = kunci;
    for (const [nama, [a, b, c, e]] of Object.entries(BABAK)) {
      const masuk = halus(p, a, b);
      const keluar = halus(p, c, e);
      const k = masuk * (1 - keluar);
      const gaya = babak[nama].current.style;
      if (nama === 'globe') layar.current.style.setProperty('--globe', k.toFixed(2));
      gaya.opacity = k.toFixed(3);
      gaya.visibility = k < 0.01 ? 'hidden' : 'visible';
      gaya.transform = `translateY(${((1 - masuk) * 34 - keluar * 46).toFixed(1)}px)`;
    }
    layar.current.style.setProperty('--dekat', Math.min(1, d * 1.5).toFixed(2));
  }

  const bumi = pakaiBumi(layar, () => ({
    kampanye,
    denganPembuka: indeksFokus < 0 && window.scrollY < 40 && !ingat.sudah(),
    // Tempat bumi di layar: di tangan (selalu di bawah teks, berapa pun ukuran layarnya), lalu sebagai globe
    letak(w, h) {
      const hp = w <= 820;
      const teks = babak.judul.current.offsetTop + babak.judul.current.offsetHeight + (hp ? 22 : 30);
      const r = Math.max(70, Math.min(h * 0.245, w * 0.33, (h * 0.8 - teks) / 2));
      return [
        { x: w / 2, y: teks + r, r },
        hp ? { x: w / 2, y: h * 0.3, r: Math.min(w * 0.36, h * 0.18) } : { x: w * 0.69, y: h * 0.44, r: Math.min(h * 0.29, w * 0.215) },
      ];
    },
    saatPembuka(detik) { if (detik > 3.35) { setTerbuka(true); ingat.simpan(); } },
    ukuranFoto: ukurKini,
    saatFoto(ada, i) {
      const k = kampanye[i];
      const gambar = foto.current.querySelector('img');
      if (ada && gambar.getAttribute('src') !== k.foto) gambar.src = k.foto;
      if (ada) foto.current.style.setProperty('--j', WARNA_KATEGORI[k.kategori]);
      foto.current.classList.toggle('ada', ada);
    },
    saatPilih: (i) => pilih(i, 1),
    saatGeser: () => { otomatis.current = false; },
    saatGambar({ p, dekat: d, titik }) {
      aturBabak(p, d);
      catatan.current.titik = titik;
      if (d > 0.3) {
        const gaya = foto.current.style;
        gaya.transform = `translate(${titik.x.toFixed(1)}px,${titik.y.toFixed(1)}px)`;
        // Foto tidak boleh menyentuh menu di atasnya, sependek apa pun layarnya
        const muat = `${Math.round(Math.max(150, (titik.y - ukurKini().tali - (layarKecil() ? 74 : 100)) * 1.5))}px`;
        if (d > 0.97 && gaya.getPropertyValue('--muat') !== muat) gaya.setProperty('--muat', muat);
      }
      if (p > 0.55 !== catatan.current.globe) {
        catatan.current.globe = p > 0.55;
        if (!catatan.current.globe) setDekat(false);
      }
    },
    saatSiap(b) {
      setTerbuka((sudah) => sudah || tenang() || ingat.sudah() || indeksFokus >= 0);
      if (indeksFokus >= 0) keGlobe('instant');
      b.gulir(posisi(), true);
      b.pilih(catatan.current.aktif, indeksFokus >= 0 ? 1 : 0);
      setDekat(indeksFokus >= 0);
    },
    saatGagal() { setGagal(true); setTerbuka(true); },
  }));

  const keProyek = useCallback((i, z) => {
    const tujuan = (i + kampanye.length) % kampanye.length;
    setAktif(tujuan);
    bumi.current?.pilih(tujuan, z);
    if (bumi.current) setDekat(bumi.current.z > 0.5);
  }, [bumi, kampanye.length]);

  function pilih(i, z) {
    otomatis.current = false;
    keProyek(i, z);
  }
  function perbesar(selisih) {
    otomatis.current = false;
    if (!bumi.current) return;
    bumi.current.dekat(bumi.current.z + selisih);
    setDekat(bumi.current.z > 0.5);
  }

  // Tulisan di kartu memudar dulu, baru berganti
  useEffect(() => {
    if (aktif === tampil) return undefined;
    const pewaktu = setTimeout(() => setTampil(aktif), tenang() ? 0 : 170);
    return () => clearTimeout(pewaktu);
  }, [aktif, tampil]);

  // Datang dari halaman kampanye: langsung di globe, sebelum layarnya digambar
  useLayoutEffect(() => {
    if (indeksFokus >= 0) keGlobe('instant');
    aturBabak(posisi(), 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indeksFokus]);

  useEffect(() => {
    const kepala = document.querySelector('.beranda .atas');
    const gulir = () => {
      if (!cerita.current) return;      // halamannya sudah dilepas
      const p = posisi();
      if (bumi.current) bumi.current.gulir(p); else aturBabak(p, 0);
      const { mula, jarak } = ukurKini();
      kepala.classList.toggle('digulir', window.scrollY > mula + jarak + 24);
    };
    const lewati = () => bumi.current?.lewati();
    const henti = new AbortController();
    const pilihan = { passive: true, signal: henti.signal };
    window.addEventListener('scroll', gulir, pilihan);
    window.addEventListener('resize', () => { ukuran.current = null; }, pilihan);
    const pengukur = new ResizeObserver(() => { ukuran.current = null; });
    [cerita.current, foto.current.querySelector('.bingkai-foto'), foto.current.querySelector('.tali')].forEach((x) => pengukur.observe(x));
    for (const n of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(n, lewati, pilihan);
    gulir();
    if (ingat.sudah() || indeksFokus >= 0) setTerbuka(true);
    const cadangan = setTimeout(() => setTerbuka(true), 9000);       // kalau jaringan lambat, teksnya tidak ikut menunggu
    return () => { henti.abort(); pengukur.disconnect(); clearTimeout(cadangan); };
    // Cukup dipasang sekali: semua yang dibacanya berupa ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── HALAMAN KAMPANYE DI ATAS GLOBE ───
  // Alamatnya /kampanye/3, jadi bisa dibagikan, dan tombol kembali di browser tetap bekerja.
  const nomor = Number(/^\/kampanye\/(\d+)$/.exec(usePathname())?.[1] ?? 0);
  const indeksLembar = kampanye.findIndex((k) => k.id === nomor);
  const [lembar, setLembar] = useState(null);                      // tetap ada selama animasi menutup
  const lembarBuka = indeksLembar >= 0;
  if (lembarBuka && lembar !== indeksLembar) setLembar(indeksLembar);

  useEffect(() => {
    if (!lembarBuka) return;
    otomatis.current = false;
    setTerbuka(true);
    if (indeksLembar !== aktif) keProyek(indeksLembar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lembarBuka, indeksLembar]);

  function bukaLembar(id) {
    // Tanpa ini, menutup lembar akan menggulir halaman ke bagian yang tertulis di alamat, misalnya /#projects
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search);
    window.history.pushState({ lembar: true }, '', `/kampanye/${id}`);
  }
  const tutup = useCallback(() => {
    if (window.history.state?.lembar) window.history.back();
    else window.history.replaceState(null, '', '/');
  }, []);

  // Tautan kampanye mana pun di beranda (kartu, jejak donasi) dibuka sebagai lembar, jadi berandanya tidak dimuat ulang
  useEffect(() => {
    const klik = (ev) => {
      if (ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      const id = Number(/^\/kampanye\/(\d+)$/.exec(ev.target.closest?.('.beranda > main a')?.pathname)?.[1]);
      if (!kampanye.some((k) => k.id === id)) return;
      ev.preventDefault();
      bukaLembar(id);
    };
    document.addEventListener('click', klik, true);
    return () => document.removeEventListener('click', klik, true);
  }, [kampanye]);

  // Globe berputar sendiri sampai pengunjung mulai memilih
  useEffect(() => {
    if (tenang()) return undefined;
    const pewaktu = setInterval(() => {
      if (otomatis.current && catatan.current.globe && !document.hidden) keProyek(aktif + 1);
    }, 6000);
    return () => clearInterval(pewaktu);
  }, [aktif, keProyek]);

  useEffect(() => {
    if (lembarBuka) return undefined;
    const tekan = (ev) => {
      if (!catatan.current.globe || ev.target.closest('input, select, textarea, dialog') || posisi() < 0.6 || window.scrollY > cerita.current.offsetHeight) return;
      if (ev.key === 'ArrowLeft') pilih(aktif - 1);
      if (ev.key === 'ArrowRight') pilih(aktif + 1);
    };
    window.addEventListener('keydown', tekan);
    return () => window.removeEventListener('keydown', tekan);
  });

  const denganPemberian = (k) => (pemberian[k.id] ? { ...k, dana_terkumpul: k.dana_terkumpul + pemberian[k.id].reduce((n, x) => n + x, 0) } : k);
  const k = kampanye[tampil] && denganPemberian(kampanye[tampil]);
  const persen = kampanye[aktif] ? persenDana(denganPemberian(kampanye[aktif])) : 0;

  function memberi(i, n) {
    const p = kampanye[i];
    const semua = [n, ...(pemberian[p.id] ?? [])];
    setPemberian({ ...pemberian, [p.id]: semua });
    bumi.current?.ubahPersen(i, persenDana({ ...p, dana_terkumpul: p.dana_terkumpul + semua.reduce((a, b) => a + b, 0) }));
  }

  return (
    <section className="cerita-bumi" ref={cerita} aria-label="Projects on the globe">
      <div className={`layar${terbuka ? ' buka' : ''}${gagal ? ' tanpa-3d' : ''}`} ref={layar}>
        <i className="titik-awal" aria-hidden="true" />
        {pesan && <div className="pesan-atas"><div className="pesan pesan-success" role="status">{pesan}</div></div>}

        <div className="babak judul-utama" ref={babak.judul}>
          <Nyala tag="h1" langsung teks="Small steps, big impact" />
          <p>{LEWAT_KONTRAK ? 'Fund projects anywhere on Earth. The money goes out step by step, with proof. Not convinced? Take the rest back.' : 'Fund real projects anywhere on Earth, and follow every gift to where it lands.'}</p>
        </div>
        <div className="babak jelajah" ref={babak.jelajah}>
          <button type="button" className="tombol" onClick={() => keGlobe('smooth')}>Explore projects</button>
        </div>

        <figure className="foto-globe" ref={foto} aria-hidden="true"><i className="tali" /><div className="bingkai-foto"><img alt="" /></div></figure>

        <div className="babak globe" ref={babak.globe} style={{ visibility: 'hidden' }}>
          <div className="globe-atas">
            <p className="banyak">{kampanye.length} projects around the world</p>
            <a href="#projects">See the full list</a>
          </div>
          {k && (
            <section className={aktif === tampil ? 'kartu-globe' : 'kartu-globe berganti'} style={{ '--j': WARNA_KATEGORI[kampanye[aktif].kategori] }} aria-live="polite">
              <p className="di"><span className="ganti-isi">{LABEL_KATEGORI[k.kategori]} in {k.lokasi}{' '}{LEWAT_KONTRAK && <Tanda k={k} />}</span></p>
              <h2 className="ganti-isi">{k.judul}</h2>
              <div className="batang"><i style={{ width: `${persen}%` }} /></div>
              <p className="angka ganti-isi">
                <span><strong>{uang(k.dana_terkumpul)}</strong> of {uang(k.target_dana)}</span>
                <span>{keteranganKartu(k)}</span>
              </p>
              <div className="aksi">
                <button type="button" className="tombol" onClick={() => bukaLembar(k.id)}>View project</button>
                <button type="button" className="tombol tombol-garis" onClick={() => pilih(aktif, dekat ? 0 : 1)}>{dekat ? 'Back to orbit' : 'See it up close'}</button>
              </div>
              <div className="pindah">
                <button type="button" className="panah" onClick={() => pilih(aktif - 1)} aria-label="Previous project"><Ikon nama="kiri" /></button>
                <button type="button" className="panah" onClick={() => pilih(aktif + 1)} aria-label="Next project"><Ikon nama="kanan" /></button>
              </div>
            </section>
          )}
          <ul className="legenda" aria-label="What the lights mean">
            {Object.entries(LABEL_KATEGORI).map(([nama, label]) => <li key={nama} style={{ '--j': WARNA_KATEGORI[nama] }}>{label}</li>)}
            <li className="tinggi"><i /><i /><i />Taller means closer to the goal</li>
          </ul>
          <div className="zoom">
            <button type="button" onClick={() => perbesar(0.25)} aria-label="Zoom in"><Ikon nama="tambah" /></button>
            <button type="button" onClick={() => perbesar(-0.25)} aria-label="Zoom out"><Ikon nama="kurang" /></button>
          </div>
        </div>
      </div>

      {lembar !== null && (
        <LembarKampanye
          key={lembar}
          kampanye={kampanye[lembar]}
          buka={lembarBuka}
          peran={peran}
          pemberian={pemberian[kampanye[lembar].id] ?? []}
          saatMemberi={(n) => memberi(lembar, n)}
          saatKembali={tutup}
          saatMulai={() => bumi.current?.jeda(true)}
          saatTertutup={() => { setLembar(null); bumi.current?.jeda(false); }}
          globe={() => ({ foto: foto.current, babak: babak.globe.current, titik: catatan.current.titik })}
        />
      )}
    </section>
  );
}
