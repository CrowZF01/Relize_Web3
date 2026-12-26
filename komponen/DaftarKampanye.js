'use client';

import { useEffect, useState } from 'react';
import { KATEGORI, LABEL_KATEGORI } from '@/lib/konfigurasi';
import { bacaFilter, saring, tautan } from '@/lib/saring';
import OrbitKampanye from './OrbitKampanye';

const URUTAN = [['deadline', 'Ending soon'], ['target', 'Smallest goal']];

// Semua kampanye sudah ada di sini sejak awal. Mencari dan mengurutkan tidak memuat ulang halaman.
export default function DaftarKampanye({ kampanye, filterAwal }) {
  const [filter, setFilter] = useState(filterAwal);
  const [dipakai, setDipakai] = useState(filterAwal);      // filter yang sedang tergambar
  const [putaran, setPutaran] = useState(0);               // bertambah setiap kali isi daftarnya berganti
  const berganti = filter !== dipakai;

  // Kartu lama memudar dulu, baru hasil yang baru berputar masuk
  useEffect(() => {
    if (!berganti) return undefined;
    const pewaktu = setTimeout(() => {
      setDipakai(filter);
      setPutaran((n) => n + 1);
      window.history.replaceState(null, '', tautan(filter));
    }, filter.cari !== dipakai.cari ? 260 : 170);
    return () => clearTimeout(pewaktu);
  }, [filter, dipakai, berganti]);

  const ubah = (isi) => setFilter((f) => ({ ...f, ...isi }));
  const hasil = saring(kampanye, dipakai);

  return (
    <>
      <div className="kepala-daftar">
        <h2 aria-live="polite">{hasil.length} {hasil.length === 1 ? 'project is' : 'projects are'} open for gifts</h2>
        <div className="urutan" role="group" aria-label="Sort by">
          {URUTAN.map(([urut, label]) => (
            <button type="button" key={urut} aria-pressed={filter.urut === urut} onClick={() => ubah({ urut })}>{label}</button>
          ))}
        </div>
      </div>

      <form className="cari" role="search" onSubmit={(ev) => ev.preventDefault()}>
        <input className="masukan" type="search" value={filter.cari} onChange={(ev) => ubah({ cari: ev.target.value })} placeholder="Search by title, place or organiser" aria-label="Search projects" />
        <select className="masukan" value={filter.kategori} onChange={(ev) => ubah({ kategori: ev.target.value })} aria-label="Category">
          <option value="">All categories</option>
          {KATEGORI.map((k) => <option key={k} value={k}>{LABEL_KATEGORI[k]}</option>)}
        </select>
        <select className="masukan" value={filter.waktu} onChange={(ev) => ubah({ waktu: ev.target.value })} aria-label="Time left">
          <option value="">Any end date</option>
          <option value="7">Ends within 7 days</option>
          <option value="30">Ends within 30 days</option>
          <option value="lebih">More than 30 days left</option>
        </select>
      </form>

      <div className={berganti ? 'daftar memudar' : 'daftar'}>
        {hasil.length > 0 && <OrbitKampanye key={putaran} kampanye={hasil} />}
        {hasil.length === 0 && (
          <div className="kosong">
            <p>No project matches your search.</p>
            <button type="button" className="tombol" onClick={() => setFilter(bacaFilter({}))}>Show all projects</button>
          </div>
        )}
      </div>
    </>
  );
}
