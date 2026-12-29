'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { donasiTerbaru } from '@/lib/catatan';
import { inti } from '@/lib/dompet';
import { masihDibuka, persenDana, tanggal, uang } from '@/lib/format';
import { LABEL_KATEGORI, LEWAT_KONTRAK, WARNA_KATEGORI } from '@/lib/konfigurasi';
import { KONTRAK, LINK_KODE, linkAlamat, linkTransaksi } from '@/lib/kontrak';
import { alamatIpfs, cidDariSidik } from '@/lib/ipfs';
import { bolehMemberi, keadaan } from '@/lib/tahap';
import AksiDompet from './AksiDompet';
import BeriContoh from './BeriContoh';
import BeriDompet from './BeriDompet';
import Galeri from './Galeri';
import JalanDana from './JalanDana';
import PerjalananDana from './PerjalananDana';
import Tanda from './Tanda';

const TIDAK_ADA = [];
const TUTUP = { batal: 'This project was cancelled.', berhenti: 'This project has stopped.', gagal: 'This project missed its goal.', hangus: 'This project never started.', selesai: 'This project is fully paid.' };

// Isi halaman kampanye. Dipakai halaman /kampanye/3 dan lembar yang terbuka di atas globe.
export default function RincianKampanye({ kampanye, deskripsi, jejak: jejakServer, foto, kembali, peran, pemberian, saatMemberi, rantai = kampanye.rantai }) {
  const [lokal, setLokal] = useState(TIDAK_ADA);
  const milikku = pemberian ?? lokal;
  const memberi = saatMemberi ?? ((n) => setLokal([n, ...lokal]));
  // Kampanye di kontrak dibaca ulang dari Sepolia setelah pengunjung mengirim sesuatu
  const [segar, setSegar] = useState(null);
  const r = segar ?? rantai;
  const bacaUlang = useCallback(() => inti().then((m) => m.bacaKampanye(kampanye.rantai.no)).then(setSegar).catch(() => {}), [kampanye.rantai]);
  // Jawaban yang dibawa server bisa tertinggal, jadi angkanya dipastikan lagi begitu halamannya tenang
  useEffect(() => {
    if (!kampanye.rantai) return undefined;
    const pewaktu = setTimeout(bacaUlang, 1500);
    return () => clearTimeout(pewaktu);
  }, [kampanye.rantai, bacaUlang]);
  const k = r ? { ...kampanye, target_dana: r.target, dana_terkumpul: r.terkumpul } : { ...kampanye, dana_terkumpul: kampanye.dana_terkumpul + milikku.reduce((a, b) => a + b, 0) };
  // Donasi ke kampanye di kontrak dibaca langsung dari blockchain
  const nomor = kampanye.rantai?.no;
  const [asli, setAsli] = useState(null);
  useEffect(() => {
    if (nomor === undefined) return undefined;
    let masih = true;
    donasiTerbaru().then((d) => { if (masih) setAsli(d.filter((x) => x.no === nomor).slice(0, 8)); }).catch(() => { if (masih) setAsli('gagal'); });
    return () => { masih = false; };
  }, [nomor]);
  const jejak = nomor === undefined ? jejakServer : asli;
  const persen = Math.round((k.dana_terkumpul / k.target_dana) * 100);
  const dibuka = r ? bolehMemberi(r, r.dibaca) : masihDibuka(k);

  return (
    <div className="rincian" style={{ '--j': WARNA_KATEGORI[k.kategori] }}>
      <div className="rincian-atas" data-naik="">{kembali}</div>
      <p className="di" data-naik="">{LABEL_KATEGORI[k.kategori]} in {k.lokasi}{' '}{LEWAT_KONTRAK && <Tanda k={k} />}</p>
      <h1 data-naik="">{k.judul}</h1>
      <div className="dua">
        <div className="sampul">{foto}</div>

        <aside className="panel" data-naik="" aria-label="Funding">
          <p className="persen">{persen}%</p>
          <p className="terkumpul"><strong>{uang(k.dana_terkumpul)}</strong> of {uang(k.target_dana)}</p>
          <div className="batang"><i style={{ width: `${persenDana(k)}%` }} /></div>
          <dl className="fakta">
            <div><dt>Organiser</dt><dd>{k.penyelenggara}</dd></div>
            {(k.kontak || r) && <div><dt>Contact</dt><dd>{k.kontak ? <a href={`mailto:${k.kontak}`}>{k.kontak}</a> : 'Demo project, no real team'}</dd></div>}
            {(dibuka || !masihDibuka(k)) && <div><dt>{dibuka ? 'Ends' : 'Ended'}</dt><dd>{tanggal(k.deadline)}</dd></div>}
            {k.kontak && <div><dt>Story</dt><dd><a href={alamatIpfs(cidDariSidik(r.sidikCerita))} target="_blank" rel="noreferrer">Locked since day one</a></dd></div>}
            {r && <div><dt>Rules</dt><dd><a href={LINK_KODE} target="_blank" rel="noreferrer">Read the contract</a></dd></div>}
          </dl>
          {!dibuka ? <p className="info-status">{r ? TUTUP[keadaan(r, r.dibaca)] ?? 'The goal is reached. This project is closed for new gifts.' : 'This project has ended.'}</p>
            : r ? <BeriDompet judul={k.judul} no={r.no} saatMemberi={memberi} saatBerubah={bacaUlang} />
            : LEWAT_KONTRAK ? <BeriContoh judul={k.judul} saatMemberi={memberi} />
              : peran === 'pengelola' ? <p className="info-status">Sign in with a donor account to give.</p>
                : <Link href={`/kampanye/${k.id}/donasi`} className="tombol tombol-penuh">{peran ? 'Give to this project' : 'Sign in to give'}</Link>}
          {r && <AksiDompet r={r} saatBerubah={bacaUlang} />}
        </aside>

        <div className="rincian-isi">
          <p className="ringkas" data-naik="">{k.sub_judul}</p>
          <div className="cerita" data-naik="">{deskripsi && <p>{deskripsi}</p>}</div>
          {k.galeri?.length > 0 && <div data-naik=""><Galeri judul={`Photos of ${k.judul}`} isi={k.galeri.map((x, i) => ({ kunci: x.cid, jenis: x.jenis, url: alamatIpfs(x.cid), alt: `${k.judul}, photo ${i + 2}` }))} /></div>}
          <section data-naik="">
            <h2>Where your gift goes</h2>
            {r ? <PerjalananDana r={r} /> : <JalanDana kampanye={k} />}
          </section>
          <section data-naik="">
            <h2>Latest gifts</h2>
            {jejak === 'gagal' && milikku.length === 0 && <p className="ket">The list could not be loaded right now. <a href={`${linkAlamat(KONTRAK)}?tab=logs`} target="_blank" rel="noreferrer">See the gifts on Blockscout</a></p>}
            {Array.isArray(jejak) && (
              <ul className="hadiah">
                {milikku.map((n, i) => <li key={`saya-${milikku.length - i}`}><span>You</span><strong>{uang(n)}</strong><span>just now</span></li>)}
                {jejak.map((j) => <li key={j.id}><span>{j.nama}</span><strong>{uang(j.nominal)}</strong><span>{j.tx ? <a href={linkTransaksi(j.tx)} target="_blank" rel="noreferrer">{tanggal(j.dibuat)}</a> : tanggal(j.dibuat)}</span></li>)}
                {jejak.length + milikku.length === 0 && <li className="hadiah-kosong">No gifts yet. Yours would be the first.</li>}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
