'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { pakaiDompet, pesanGalat, sambungkan } from '@/lib/dompet';
import { tanggalJakarta, urlFoto } from '@/lib/format';
import { ambilIpfs, cidDariSidik } from '@/lib/ipfs';
import { PENYELENGGARA_CONTOH } from '@/lib/kontrak';
import { bacaCatatan, samaAlamat } from '@/lib/proyek';
import Bulan from './Bulan';
import RincianKampanye from './RincianKampanye';
import Nyala from './Nyala';

// Proyek yang belum disetujui. Ceritanya hanya ditampilkan ke pembuatnya dan ke pengelola Relize,
// supaya orang iseng tidak bisa memakai website ini untuk menampilkan apa saja.
export default function MenungguTinjauan({ id, r }) {
  const { alamat } = pakaiDompet();
  const pengelola = samaAlamat(alamat, PENYELENGGARA_CONTOH);
  const berhak = pengelola || samaAlamat(alamat, r.penyelenggara);
  const [isi, setIsi] = useState(null);                // null: sedang diambil, false: tidak terbaca
  const [galat, setGalat] = useState(null);

  useEffect(() => {
    if (!berhak) return undefined;
    let masih = true;
    ambilIpfs(cidDariSidik(r.sidikCerita), r.sidikCerita).then((x) => bacaCatatan(x, r.penyelenggara) ?? false, () => false).then((x) => { if (masih) setIsi(x); });
    return () => { masih = false; };
  }, [berhak, r]);

  if (berhak && isi) {
    const { deskripsi, ...k } = isi;
    const kampanye = { ...k, id, target_dana: r.target, dana_terkumpul: r.terkumpul, deadline: tanggalJakarta(new Date(r.batas)), rantai: r };
    return (
      <>
        <p className="pesan pratinjau" role="status"><strong>Waiting for a check.</strong> {pengelola ? <>Only you and the organiser see this story. To publish it, add <code>{r.no}</code> to <code>data/disetujui.json</code>.</> : 'Only you can see this page for now. It appears on the globe once we have looked at it.'}</p>
        <RincianKampanye kampanye={kampanye} deskripsi={deskripsi} foto={<div className="sampul-foto"><img src={urlFoto(k.gambar)} alt={`Photo of ${k.judul}`} /></div>} kembali={<Link href="/saya" className="tombol tombol-garis tombol-kembali">Your page</Link>} />
      </>
    );
  }
  return (
    <section className="proyek-jadi">
      <Bulan />
      <Nyala tag="h1" langsung teks="This project is waiting for a check" />
      <p>{!berhak ? 'We look at every new project before we show it here. Please come back later.' : isi === null ? 'Loading your story…' : 'We could not read the story behind this project. It may have been made outside Relize.'}</p>
      <div className="aksi">
        <Link href="/#projects" className="tombol">See other projects</Link>
        {!alamat && <button type="button" className="tombol tombol-garis" onClick={() => { setGalat(null); sambungkan().catch((e) => setGalat(pesanGalat(e))); }}>It is mine, connect my wallet</button>}
      </div>
      <div role="alert">{galat && <p className="galat">{galat}</p>}</div>
    </section>
  );
}
