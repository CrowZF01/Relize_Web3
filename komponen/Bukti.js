'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { cekTransaksi, donasiTerbaru } from '@/lib/catatan';
import { uang } from '@/lib/format';
import { LEWAT_KONTRAK, MODE_CONTOH } from '@/lib/konfigurasi';
import Ikon from './Ikon';
import pakaiTerlihat from './pakaiTerlihat';
import Struk from './Struk';

const JEDA = 4200;
// Transaksi saat kontraknya dibuat: nyata, tetapi bukan donasi
const BUKAN_DONASI = '0xc2b1dc45da0697307b370e95c619cb9ed7949018b019e1da062f04645e9957a9';

// Angka yang menghitung naik saat pertama terlihat
function Angka({ nilai, awalan = '', akhiran = '', desimal = 0 }) {
  const ref = useRef(null);
  const teks = (n) => `${awalan}${n.toLocaleString('en-US', { maximumFractionDigits: desimal, minimumFractionDigits: 0 })}${akhiran}`;
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const e = ref.current;
    let nomor = 0;
    const pengamat = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      pengamat.disconnect();
      const mulai = performance.now();
      const hitung = (ms) => {
        const t = Math.min(1, Math.max(0, (ms - mulai) / 1700));
        const n = nilai * (1 - (1 - t) ** 4);
        e.textContent = teks(desimal ? Number(n.toFixed(desimal)) : Math.round(n));
        if (t < 1) nomor = requestAnimationFrame(hitung);
      };
      nomor = requestAnimationFrame(hitung);
    }, { rootMargin: '0px 0px -10% 0px' });
    pengamat.observe(e);
    return () => { pengamat.disconnect(); cancelAnimationFrame(nomor); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nilai]);
  return <strong ref={ref}>{teks(nilai)}</strong>;
}

const JAWABAN = {
  ada: ['Found', (d) => `${d.nominal ? `${uang(d.nominal)} from ${d.nama}. ` : ''}This gift is on Relize. It went to ${d.judul}.`],
  tidak: ['Not a Relize gift', (_, asli) => (asli ? 'This transaction is real, but it did not go to Relize. Be careful if someone sent it to you as proof.' : 'The code looks right, but no gift on Relize has it. Be careful if someone sent it to you as proof.')],
  rusak: ['We could not read that', (_, asli) => (asli ? 'A transaction number starts with 0x and has 66 characters. Copy it from your wallet and try again.' : 'A receipt code looks like RLZ-1A2B. Check for a missing letter and try again.')],
  // Hanya untuk nomor transaksi sungguhan
  kosong: ['Not found', () => 'There is no such transaction on Sepolia. If it is only a few seconds old, wait a moment and try again.'],
  lain: ['Not a gift', () => 'This transaction did reach the Relize contract, but it is not a gift.'],
  putus: ['We could not check', () => 'The network did not answer. This does not mean the gift is wrong. Please try again.'],
};

// Bukti: angka seluruh Relize, struk donasi terbaru, dan alat untuk mengecek satu struk.
// Selama belum ada donasi sungguhan ke kampanye di kontrak, yang tampil struk dan angka contoh.
export default function Bukti({ contoh, angka: angkaContoh, angkaAsli, kampanye }) {
  const [diRantai, setDiRantai] = useState([]);
  const asli = diRantai.length > 0;
  const donasi = asli ? diRantai : contoh;
  const angka = asli ? angkaAsli : angkaContoh;
  const tumpukan = useRef(null);
  const terlihat = pakaiTerlihat(tumpukan);
  const [{ depan, gerak }, setSusunan] = useState({ depan: 0, gerak: null });     // gerak: struk mana yang diselipkan, dan ke arah mana
  const terakhir = useRef(0);
  const [diam, setDiam] = useState(false);          // berhenti berganti saat ditunjuk atau dipilih
  const [isian, setIsian] = useState('');
  const [hasil, setHasil] = useState(null);
  const [mencari, setMencari] = useState(false);
  const n = donasi.length;

  const dariNo = (no) => kampanye.find((k) => k.no === no);
  useEffect(() => {
    if (!kampanye.length) return;
    donasiTerbaru().then((semua) => {
      const milik = semua.flatMap((d) => { const k = dariNo(d.no); return k ? [{ ...d, kampanye_id: k.id, judul: k.judul, warna: k.warna }] : []; }).slice(0, 8);
      if (!milik.length) return;
      setSusunan({ depan: 0, gerak: null });
      setDiRantai(milik);
    }).catch(() => {});                                  // tidak terbaca: yang tampil tetap contoh, dan diberi tanda contoh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!terlihat || diam || n < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const pewaktu = setInterval(() => { if (!document.hidden) pindah(1); }, JEDA);
    return () => clearInterval(pewaktu);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terlihat, diam, n]);

  // Struk yang sedang diselipkan ditunggu sebentar, supaya tidak ada yang melompat
  function pindah(langkah) {
    if (performance.now() - terakhir.current < 700) return;
    terakhir.current = performance.now();
    setSusunan(({ depan: d }) => (langkah > 0
      ? { depan: (d + 1) % n, gerak: [d, 'masuk'] }
      : { depan: (d - 1 + n) % n, gerak: [(d - 1 + n) % n, 'keluar'] }));
  }

  // Donasi sungguhan dicek ke blockchain lewat nomor transaksinya
  async function cekAsli(teks) {
    const hash = teks.trim();
    setIsian(teks);
    setMencari(true);
    const i = donasi.findIndex((d) => d.tx === hash);
    const h = await cekTransaksi(hash);
    setMencari(false);
    if (h.jenis === 'ada' && i >= 0) { if (i !== depan) setSusunan({ depan: i, gerak: [i, 'keluar'] }); setDiam(true); }
    setHasil({ kode: hash, jenis: h.jenis, donasi: h.jenis === 'ada' ? { ...h, judul: dariNo(h.no)?.judul ?? `project number ${h.no}` } : null });
  }

  function cek(teks) {
    if (asli) { cekAsli(teks); return; }
    const kode = teks.trim().toUpperCase();
    setIsian(teks);
    const i = donasi.findIndex((d) => d.kode === kode);
    if (i >= 0 && i !== depan) setSusunan({ depan: i, gerak: [i, 'keluar'] });
    if (i >= 0) setDiam(true);
    setHasil({ kode, jenis: i >= 0 ? 'ada' : /^RLZ-[0-9A-F]{4}$/.test(kode) ? 'tidak' : 'rusak', donasi: donasi[i] });
  }

  // Kemiringan kertas mengikuti kursor
  function miring(ev) {
    if (ev.pointerType !== 'mouse') return;
    const k = tumpukan.current.getBoundingClientRect();
    tumpukan.current.style.setProperty('--mx', ((ev.clientX - k.left) / k.width - 0.5).toFixed(3));
    tumpukan.current.style.setProperty('--my', ((ev.clientY - k.top) / k.height - 0.5).toFixed(3));
  }
  const tegak = () => { tumpukan.current.style.setProperty('--mx', 0); tumpukan.current.style.setProperty('--my', 0); };

  return (
    <div className="bukti">
      <div className="bukti-kiri">
        <h2 data-muncul="">Every gift leaves a receipt</h2>
        <p className="pengantar" data-muncul="" style={{ '--i': 1 }}>Who gave, how much, and where it went. Anyone can look, without an account. The stars on each one are drawn from its number, so no two look the same.</p>
        <dl className="angka-besar">
          {angka.map(({ label, lebar, ...a }, i) => <div key={i} className={lebar ? 'lebar' : undefined} data-muncul="" style={{ '--i': i + 1 }}><dt>{label}</dt><dd><Angka {...a} /></dd></div>)}
        </dl>
        {MODE_CONTOH && <p className="ket-contoh">{asli ? 'Read live from the contract on Sepolia. This is test money.' : 'These numbers and receipts are samples.'}</p>}

        {LEWAT_KONTRAK && (
          <form className="cek" data-muncul="" onSubmit={(ev) => { ev.preventDefault(); if (isian.trim()) cek(isian); }}>
            <label htmlFor="kode-struk">Got a receipt? Check it here.</label>
            <div className="cek-isian">
              <input id="kode-struk" value={isian} onChange={(ev) => setIsian(ev.target.value)} placeholder={asli ? '0x… transaction number' : 'RLZ-1A2B'} autoComplete="off" spellCheck="false" />
              <button className="tombol" disabled={mencari}>{mencari ? 'Checking…' : 'Check'}</button>
            </div>
            <p className="cek-contoh">Try{' '}
              <button type="button" onClick={() => cek(donasi[(depan + 1) % n][asli ? 'tx' : 'kode'])}>a real one</button>,{' '}
              <button type="button" onClick={() => cek(asli ? BUKAN_DONASI : 'RLZ-0000')}>{asli ? 'one that is not a gift' : 'a fake one'}</button> or{' '}
              <button type="button" onClick={() => cek('hello')}>a typo</button>.
            </p>
            <div className={hasil ? 'buka-tutup terbuka' : 'buka-tutup'} role="status">
              <div>
                {hasil && (
                  <div className={`cek-hasil ${hasil.jenis}`} key={hasil.kode}>
                    <h3>{JAWABAN[hasil.jenis][0]}</h3>
                    <p>{JAWABAN[hasil.jenis][1](hasil.donasi, asli)}</p>
                    {hasil.donasi && <p className="batas">What this does not show: whether the organiser did the work. Look at the proof on the project page for that.</p>}
                  </div>
                )}
              </div>
            </div>
          </form>
        )}
      </div>

      <div className="tumpukan" ref={tumpukan} data-muncul="" onPointerEnter={() => setDiam(true)} onPointerLeave={() => { setDiam(false); tegak(); }} onPointerMove={miring}>
        <div className="tumpukan-isi">
          {donasi.map((d, i) => {
            const urutan = (i - depan + n) % n;            // 0 paling depan
            return <Struk key={d.id} donasi={d} aria-hidden={urutan > 0} data-gerak={gerak?.[0] === i ? gerak[1] : undefined} style={{ '--u': Math.min(urutan, 3), zIndex: n - urutan }} />;
          })}
        </div>
        <div className="tumpukan-bawah">
          <button type="button" className="panah" onClick={() => { pindah(-1); setDiam(true); }} aria-label="Previous receipt"><Ikon nama="kiri" /></button>
          <Link href={`/kampanye/${donasi[depan].kampanye_id}`} prefetch={false}>See the project</Link>
          <button type="button" className="panah" onClick={() => { pindah(1); setDiam(true); }} aria-label="Next receipt"><Ikon nama="kanan" /></button>
        </div>
      </div>
    </div>
  );
}
