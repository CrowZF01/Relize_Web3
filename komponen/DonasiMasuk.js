'use client';

import { useState, useTransition } from 'react';
import { periksaDonasi } from '@/app/aksi';
import { tanggal, uang } from '@/lib/format';
import { LABEL_METODE, LABEL_STATUS } from '@/lib/konfigurasi';
import Jendela from './Jendela';

export default function DonasiMasuk({ donasi }) {
  const [hasil, setHasil] = useState({});
  const [bukti, setBukti] = useState(null);
  const [memproses, mulai] = useTransition();

  function putuskan(d, diterima) {
    if (!window.confirm(`${diterima ? 'Accept' : 'Reject'} the gift of ${uang(d.nominal)} from ${d.nama}? This cannot be changed later.`)) return;
    mulai(async () => setHasil(await periksaDonasi(d.id, diterima)));
  }

  return (
    <section className="masuk-donasi">
      <h2>Incoming gifts</h2>
      {hasil.error && <div className="pesan pesan-error" role="alert">{hasil.error}</div>}
      {hasil.berhasil && <div className="pesan pesan-success" role="status">{hasil.berhasil}</div>}
      {donasi.length === 0 && <p>No gifts yet.</p>}
      {donasi.map((d) => (
        <div className="donasi-baris" key={d.id}>
          <div>
            <strong>{d.nama}</strong>
            <p>{d.email}</p>
          </div>
          <div>
            <p className="jumlah">{uang(d.nominal)}</p>
            <p>{LABEL_METODE[d.metode]}, {tanggal(d.dibuat)}</p>
          </div>
          <div className="ucapan">
            <span className={`status status-${d.status.toLowerCase()}`}>{LABEL_STATUS[d.status]}</span>
            {d.pesan && <p>&quot;{d.pesan}&quot;</p>}
          </div>
          <div className="donasi-aksi">
            {d.bukti_pdf
              ? <a className="tombol tombol-garis" href={`/bukti/${d.id}`} target="_blank" rel="noreferrer">Open the PDF proof</a>
              : <button type="button" className="tombol tombol-garis" onClick={() => setBukti(d)}>See the proof</button>}
            {d.status === 'PENDING' && (
              <>
                <button type="button" className="tombol" disabled={memproses} onClick={() => putuskan(d, true)}>Accept</button>
                <button type="button" className="tombol tombol-bahaya" disabled={memproses} onClick={() => putuskan(d, false)}>Reject</button>
              </>
            )}
          </div>
        </div>
      ))}
      {bukti && (
        <Jendela kelas="bukti" judul={`Proof of transfer, ${bukti.nama}`} saatDitutup={() => setBukti(null)}>
          <img src={`/bukti/${bukti.id}`} alt={`Proof of transfer from ${bukti.nama}`} />
        </Jendela>
      )}
    </section>
  );
}
