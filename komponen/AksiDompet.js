'use client';

import { useEffect, useState } from 'react';
import { inti, pakaiDompet, pesanGalat, sambungkan, tandaTangani } from '@/lib/dompet';
import { uang } from '@/lib/format';
import { bolehCair, bolehKeluar, cairBerikut, keadaan } from '@/lib/tahap';
import AkunDipakai from './AkunDipakai';
import KirimBukti from './KirimBukti';
import { pakaiTransaksi } from './pakaiTransaksi';

const KENAPA_BELUM = {
  menggalang: 'It is safe in the box until the project ends.',
  tercapai: 'The goal is reached. You can decide again once the first proof is in.',
  bekerja: 'You can decide once the organiser sends proof, or after 60 days without it.',
  selesai: 'All stages are paid, so there is nothing left to take back.',
};

// Yang bisa dilakukan pemilik dompet pada kampanye ini: mengambil kembali sisa uangnya, atau mengelola kampanyenya.
export default function AksiDompet({ r, saatBerubah }) {
  const { alamat } = pakaiDompet();
  const { langkah, galat, kirim, jalankan } = pakaiTransaksi(r.no);
  const [milik, setMilik] = useState(null);
  const [kembali, setKembali] = useState(0);           // yang baru saja diambil kembali
  const [yakin, setYakin] = useState(false);
  const [gagalSambung, setGagalSambung] = useState(null);
  const k = keadaan(r);
  const menungguBukti = r.tahap > 0 && !r.waktuBukti && !['batal', 'berhenti'].includes(k);
  const penyelenggara = alamat?.toLowerCase() === r.penyelenggara.toLowerCase();

  useEffect(() => setKembali(0), [alamat]);            // kabar itu hanya untuk dompet yang mengambilnya
  useEffect(() => {
    setMilik(null);
    if (!alamat) return undefined;
    let masih = true;
    inti().then((m) => m.milikSaya(r.no, alamat)).then((x) => { if (masih) setMilik(x); }).catch(() => {});
    return () => { masih = false; };
  }, [alamat, r]);

  async function ambil() {
    const jumlah = milik.sisa;
    if (await jalankan('mintaKembali')) { setKembali(jumlah); saatBerubah(); }
  }
  async function kelola(fungsi) {
    if (await jalankan(fungsi)) saatBerubah();
    setYakin(false);
  }

  if (!alamat) {
    return (
      <div className="dompet">
        <button type="button" className="tombol-teks" onClick={() => { setGagalSambung(null); sambungkan().catch((e) => setGagalSambung(pesanGalat(e))); }}>Already gave? Connect your wallet</button>
        <div role="alert">{gagalSambung && <p className="galat">{gagalSambung}</p>}</div>
      </div>
    );
  }
  return (
    <div className="dompet">
      <AkunDipakai />
      {kembali > 0 && <p className="beri-hasil" role="status">{uang(kembali)} is back in your wallet.</p>}
      {milik?.beri > 0 && (
        <section>
          <h3>Your gift</h3>
          <dl className="sebelum">
            <div><dt>You gave</dt><dd>{uang(milik.beri)}</dd></div>
            <div><dt>Still locked for you</dt><dd>{uang(milik.sisa)}</dd></div>
          </dl>
          {bolehKeluar(r) && milik.sisa > 0
            ? <button type="button" className="tombol tombol-garis tombol-penuh" disabled={!!langkah} onClick={ambil}>{langkah ?? `Take back ${uang(milik.sisa)}`}</button>
            : <p className="ket">{KENAPA_BELUM[k]}</p>}
        </section>
      )}
      {penyelenggara && (
        <section>
          <h3>You run this project</h3>
          {bolehCair(r) && <button type="button" className="tombol tombol-penuh" disabled={!!langkah} onClick={() => kelola('cairkan')}>{langkah && !yakin ? langkah : `Take stage ${r.tahap + 1}: ${uang(cairBerikut(r))}`}</button>}
          {k === 'menggalang' && <p className="ket">You can take the first 20% once the goal is reached. That also closes the project for new gifts.</p>}
          {menungguBukti && <KirimBukti no={r.no} tahap={r.tahap} kirim={kirim} tandaTangani={tandaTangani} saatSelesai={saatBerubah} />}
          {k === 'selesai' && !menungguBukti && <p className="ket">All done. Your final report is public.</p>}
          {k === 'ditinjau' && <p className="ket">Donors are looking at your proof. The next stage opens after that.</p>}
          {k === 'berhenti' && <p className="ket">More than half of the gifts were taken back, so this project has stopped. What is still locked belongs to the donors.</p>}
          {r.tahap < 3 && !['batal', 'berhenti'].includes(k) && (yakin ? (
            <div className="yakin">
              <p>Cancel for good? Donors can then take back everything that is still locked. You cannot undo this.</p>
              <button type="button" className="tombol tombol-penuh bahaya" disabled={!!langkah} onClick={() => kelola('batalkan')}>{langkah ?? 'Yes, cancel the project'}</button>
              <button type="button" className="tombol-teks" disabled={!!langkah} onClick={() => setYakin(false)}>Keep it going</button>
            </div>
          ) : <button type="button" className="tombol-teks" disabled={!!langkah} onClick={() => setYakin(true)}>Cancel this project</button>)}
        </section>
      )}
      <div role="alert">{galat && <p className="galat">{galat}</p>}</div>
    </div>
  );
}
