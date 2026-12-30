'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { inti, pakaiDompet, pesanGalat, sambungkan } from '@/lib/dompet';
import { keteranganKartu, tanggalJakarta, uang } from '@/lib/format';
import { PENYELENGGARA_CONTOH } from '@/lib/kontrak';
import { ID_BARU, samaAlamat } from '@/lib/proyek';
import AkunDipakai from './AkunDipakai';
import Bulan from './Bulan';
import Nyala from './Nyala';

const jumlahkan = (daftar, apa) => daftar.reduce((n, r) => n + r.milik[apa], 0);
const keterangan = (r) => keteranganKartu({ rantai: r, target_dana: r.target, dana_terkumpul: r.terkumpul, deadline: tanggalJakarta(new Date(r.batas)) });

// Satu baris proyek: foto, keadaannya, dan batang dana yang terisi
function Daftar({ isi, kosong }) {
  if (!isi.length) return <p className="ket">{kosong}</p>;
  return (
    <ul className="daftar-saya">
      {isi.map((x, i) => (
        <li key={x.no} style={{ '--j': x.warna, '--n': i }}>
          <Link href={`/kampanye/${x.id}`}>
            <span className="foto-kecil">{x.foto && <img src={x.foto} alt="" loading="lazy" />}</span>
            <span className="tentang"><strong>{x.judul}</strong><small>{x.ket}</small></span>
            <span className="dana"><b>{x.jumlah}</b><span className="batang"><i style={{ width: `${x.persen}%` }} /></span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function HalamanSaya({ dikenal }) {
  const { alamat } = pakaiDompet();
  const [semua, setSemua] = useState(null);
  const [galat, setGalat] = useState(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    setSemua(null);
    if (!alamat || gagal) return undefined;
    let masih = true;
    inti().then((m) => m.semuaUntuk(alamat)).then((x) => { if (masih) setSemua(x); }).catch((e) => { console.warn('Sepolia:', e.shortMessage ?? e.message); if (masih) setGagal(true); });
    return () => { masih = false; };
  }, [alamat, gagal]);

  if (!alamat) {
    return (
      <section className="proyek-jadi">
        <Bulan />
        <Nyala tag="h1" langsung teks="Your wallet is your account" />
        <p>No password and no sign-up. Connect your wallet to see the gifts you gave and the projects you run. Connecting is free and moves no money.</p>
        <div className="aksi">
          <button type="button" className="tombol" onClick={() => { setGalat(null); sambungkan().catch((e) => setGalat(pesanGalat(e))); }}>Connect wallet</button>
          <a href="https://metamask.io/download" target="_blank" rel="noreferrer" className="tombol tombol-garis">Get MetaMask</a>
        </div>
        <div role="alert">{galat && <p className="galat">{galat}</p>}</div>
      </section>
    );
  }

  const cari = (r) => dikenal.find((k) => k.no === r.no);
  const baris = (r, jumlah) => ({ no: r.no, id: cari(r)?.id ?? ID_BARU + r.no, judul: cari(r)?.judul ?? `Project number ${r.no}`, foto: cari(r)?.foto, warna: cari(r)?.warna, persen: Math.min(100, (r.terkumpul / r.target) * 100), ket: cari(r) ? keterangan(r) : 'Waiting for a check', jumlah });
  const kelola = semua?.filter((r) => samaAlamat(r.penyelenggara, alamat)) ?? [];
  const beri = semua?.filter((r) => r.milik.beri > 0) ?? [];
  const tunggu = samaAlamat(alamat, PENYELENGGARA_CONTOH) ? semua?.filter((r) => !cari(r) && !samaAlamat(r.penyelenggara, alamat)) ?? [] : [];
  return (
    <div className="saya">
      <div className="kepala-saya">
        <div className="detail-judul">
          <Nyala tag="h1" langsung teks="Your page" />
          <AkunDipakai awalan="Read live from the contract for" />
        </div>
        {semua && (
          <dl className="ringkasan">
            <div><dt>You gave</dt><dd>{uang(jumlahkan(beri, 'beri'))}</dd></div>
            <div><dt>Still locked for you</dt><dd>{uang(jumlahkan(beri, 'sisa'))}</dd></div>
            <div><dt>Projects you run</dt><dd>{kelola.length}</dd></div>
          </dl>
        )}
      </div>
      <div role="alert">{gagal && <p className="galat">The test network is not answering right now, so we cannot show your gifts. They are safe in the contract.</p>}</div>
      {gagal && <button type="button" className="tombol" onClick={() => setGagal(false)}>Try again</button>}
      {!semua && !gagal && <p className="ket" role="status">Reading the contract…</p>}
      {semua && (
        <>
          <section>
            <h2>Your gifts</h2>
            <Daftar isi={beri.map((r) => ({ ...baris(r, uang(r.milik.beri)), ...(r.milik.sisa > 0 && { ket: `${keterangan(r)}, ${uang(r.milik.sisa)} still locked for you` }) }))} kosong="No gifts from this wallet yet." />
          </section>
          <section>
            <h2>Projects you run</h2>
            <Daftar isi={kelola.map((r) => baris(r, `${uang(r.terkumpul)} of ${uang(r.target)}`))} kosong="You have not started a project yet." />
            <Link href="/panel/baru" className="tombol">Start a project</Link>
          </section>
          {tunggu.length > 0 && (
            <section>
              <h2>Waiting for your check</h2>
              <Daftar isi={tunggu.map((r) => baris(r, `Goal ${uang(r.target)}`))} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
