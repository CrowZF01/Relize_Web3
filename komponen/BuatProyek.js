'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { inti, pesanGalat, sambungkan, tandaTangani } from '@/lib/dompet';
import { tanggalJakarta } from '@/lib/format';
import { BATAS } from '@/lib/ipfs';
import { KATEGORI, LABEL_KATEGORI, WARNA_KATEGORI } from '@/lib/konfigurasi';
import { FAUCET, linkTransaksi } from '@/lib/kontrak';
import { BATAS_PROYEK, ID_BARU, POLA_EMAIL } from '@/lib/proyek';
import { unggahProyek } from '@/lib/unggah';
import Bulan from './Bulan';
import PilihLokasi from './PilihLokasi';
import PilihMedia, { pakaiMedia } from './PilihMedia';
import Rasi, { SEMUA } from './Rasi';
import Nyala from './Nyala';

const HARI = 86_400_000;
const LANGKAH = [
  ['Sign in your wallet', 'Free. It shows that the wallet is yours.'],
  ['Confirm the project', 'A small network fee, paid in test ETH.'],
  ['We take a look', 'New projects are checked before they appear on the globe.'],
];

// Formulir proyek baru. Ceritanya disimpan di IPFS, dan yang dicatat di kontrak hanya target, tanggal, dan sidik jarinya.
export default function BuatProyek() {
  const [kategori, setKategori] = useState('Lingkungan');
  const [langkah, setLangkah] = useState(null);
  const [galat, setGalat] = useState(null);
  const [jadi, setJadi] = useState(null);              // { no, tx, judul }
  const terunggah = useRef(null);                      // { kunci, sidik }: sudah terunggah, tinggal dicatat di kontrak
  const formulir = useRef(null);
  const [nyala, setNyala] = useState([]);              // isian yang sudah terisi, masing-masing menyalakan satu bintang
  const banyakFoto = useRef(0);
  const hitung = useCallback(() => {
    if (!formulir.current) return;
    const isi = new FormData(formulir.current);
    setNyala(SEMUA.filter((nama) => (nama === 'foto' ? banyakFoto.current : isi.get(nama)?.trim())));
  }, []);
  const media = pakaiMedia(() => { setGalat(null); hitung(); });
  banyakFoto.current = media.foto.length;

  async function terbitkan(ev) {
    ev.preventDefault();
    if (langkah) return;
    setGalat(null);
    const { target_dana: target, deadline, bujur, lintang, ...teks } = Object.fromEntries(new FormData(ev.currentTarget));
    if (!media.foto.length) return setGalat('Add a photo of the place first.');
    if (media.video?.file.size > BATAS.ukuranVideo) return setGalat('The video is too big. Keep it under 40 MB.');
    if (!bujur) return setGalat('Click the place on the globe first.');
    if (!/^\d{1,4}(\.\d{1,6})?$/.test(target) || Number(target) < 0.001) return setGalat('Write the goal as a number, such as 0.05.');
    const isi = { ...Object.fromEntries(Object.entries(teks).map(([k, v]) => [k, v.trim()])), bujur: Number(bujur), lintang: Number(lintang) };
    if (Object.keys(BATAS_PROYEK).some((nama) => !isi[nama])) return setGalat('Some fields are still empty.');
    try {
      setLangkah('Open your wallet…');
      const dompet = await sambungkan();
      const kunci = JSON.stringify([dompet.alamat, isi, media.foto.map((f) => f.url), media.video?.url]);
      if (terunggah.current?.kunci !== kunci) terunggah.current = { kunci, sidik: await unggahProyek({ alamat: dompet.alamat, isi, foto: media.foto.map((f) => f.file), video: media.video?.file, tandaTangani, tulis: setLangkah }) };
      setLangkah('Confirm in your wallet…');
      const batas = Date.parse(`${deadline}T23:59:59+07:00`) / 1000;
      const hasil = await (await inti()).buat({ ...dompet, target, batas, sidik: terunggah.current.sidik, saatDikirim: () => setLangkah('Waiting for Sepolia, about 15 seconds…') });
      setJadi({ ...hasil, judul: isi.judul, lokasi: isi.lokasi, kategori });
      window.scrollTo({ top: 0 });
    } catch (e) {
      setGalat(e.pesan ?? pesanGalat(e));
    }
    setLangkah(null);
    return undefined;
  }

  if (jadi) {
    return (
      <section className="proyek-jadi terbit" role="status" style={{ '--j': WARNA_KATEGORI[jadi.kategori] }}>
        <Bulan mendarat tempat={jadi.lokasi} />
        <Nyala tag="h1" langsung teks="Your project is on the blockchain" />
        <p><strong>{jadi.judul}</strong> is project number {jadi.no} in the contract. The goal, the end date and the story are now fixed. We take a look before it appears on the globe.</p>
        <div className="aksi">
          <Link href={`/kampanye/${ID_BARU + jadi.no}`} className="tombol">See your project</Link>
          <a href={linkTransaksi(jadi.tx)} target="_blank" rel="noreferrer" className="tombol tombol-garis">See it on the blockchain</a>
        </div>
      </section>
    );
  }
  return (
    <>
      <div className="judul-buat">
        <div className="detail-judul">
          <Nyala tag="h1" langsung teks="Start a project" />
          <p>Tell people what you want to do, and how much it takes. Gifts wait in the contract, and you receive them in three stages as you show proof.</p>
        </div>
        <figure className="rasi-proyek" style={{ '--j': WARNA_KATEGORI[kategori] }}>
          <Rasi nyala={nyala} sibuk={!!langkah} />
          <figcaption>{nyala.length === SEMUA.length ? 'All 10 stars are lit. Your project is ready.' : <><strong>{nyala.length} of {SEMUA.length}</strong> stars lit. Every field you fill lights one.</>}</figcaption>
        </figure>
      </div>
      <form ref={formulir} onSubmit={terbitkan} onInput={() => { setGalat(null); hitung(); }} onPointerDown={() => setGalat(null)} className="formulir">
        <fieldset className="detail" disabled={!!langkah}>
          <div>
            <div className="kolom">
              <label htmlFor="judul">Title</label>
              <input className="masukan masukan-judul" name="judul" id="judul" maxLength={BATAS_PROYEK.judul} placeholder="Plant 1,000 mangroves along the bay" required />
            </div>
            <div className="kolom">
              <label htmlFor="sub_judul">Short summary</label>
              <input className="masukan" name="sub_judul" id="sub_judul" maxLength={BATAS_PROYEK.sub_judul} placeholder="One sentence that says what will change." required />
            </div>
            <div className="kolom">
              <label htmlFor="deskripsi">Full story</label>
              <textarea className="masukan panjang" name="deskripsi" id="deskripsi" maxLength={BATAS_PROYEK.deskripsi} minLength={80} placeholder="Who needs this, what you will do, and what the money pays for." required />
            </div>
            <div className="kolom">
              <span className="label">Photos and video</span>
              <PilihMedia media={media} mati={!!langkah} sampul />
              <small>The cover shows on the globe, so a wide photo works best. We remove the location data inside your photos.</small>
            </div>
            <div className="baris-kolom">
              <div className="kolom">
                <label htmlFor="kategori">Category</label>
                <select className="masukan" name="kategori" id="kategori" value={kategori} onChange={(ev) => setKategori(ev.target.value)}>
                  {KATEGORI.map((nama) => <option key={nama} value={nama}>{LABEL_KATEGORI[nama]}</option>)}
                </select>
              </div>
              <div className="kolom">
                <label htmlFor="lokasi">Place name</label>
                <input className="masukan" name="lokasi" id="lokasi" maxLength={BATAS_PROYEK.lokasi} placeholder="City, country" required />
              </div>
            </div>
            <PilihLokasi kategori={kategori} saatPilih={hitung} />
          </div>

          <aside className="panel">
            <div className="kolom">
              <label htmlFor="target_dana">Goal in test ETH</label>
              <input className="masukan" name="target_dana" id="target_dana" inputMode="decimal" autoComplete="off" placeholder="0.05" aria-describedby="saran-tahap" required />
              <small id="saran-tahap">You receive 20%, then 30%, then 50%. Plan each stage so it is useful even if the project stops there.</small>
            </div>
            <div className="kolom">
              <label htmlFor="deadline">End date</label>
              <input className="masukan" type="date" name="deadline" id="deadline" min={tanggalJakarta(new Date(Date.now() + HARI))} max={tanggalJakarta(new Date(Date.now() + 89 * HARI))} suppressHydrationWarning required />
              <small>Up to 89 days from today.</small>
            </div>
            <div className="kolom">
              <label htmlFor="penyelenggara">Organiser</label>
              <input className="masukan" name="penyelenggara" id="penyelenggara" maxLength={BATAS_PROYEK.penyelenggara} placeholder="Your group or your name" required />
            </div>
            <div className="kolom">
              <label htmlFor="kontak">Contact email</label>
              <input className="masukan" type="email" name="kontak" id="kontak" maxLength={BATAS_PROYEK.kontak} pattern={POLA_EMAIL} placeholder="hello@yourproject.org" required />
              <small>Everyone can see it, and it cannot be removed later. Use an address made for this project.</small>
            </div>
            <button type="submit" className="tombol tombol-penuh">{langkah ?? 'Publish project'}</button>
            <div role="alert">{galat && <p className="galat">{galat}</p>}</div>
            <ol className="langkah-buat">
              {LANGKAH.map(([judul, isi]) => <li key={judul}><strong>{judul}</strong>{isi}</li>)}
            </ol>
            <p className="ket">You need a wallet such as <a href="https://metamask.io/download" target="_blank" rel="noreferrer">MetaMask</a> and some <a href={FAUCET} target="_blank" rel="noreferrer">free test ETH</a>. After publishing, nobody can edit the project, not even you.</p>
          </aside>
        </fieldset>
      </form>
    </>
  );
}
