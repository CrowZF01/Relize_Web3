'use client';

import Form from 'next/form';
import { KATEGORI } from '@/lib/konfigurasi';

export default function Cari({ filter }) {
  const kirim = (ev) => ev.currentTarget.form.requestSubmit();
  // key: isian ikut berubah saat filternya diganti lewat tautan
  return (
    <Form action="/" scroll={false} key={JSON.stringify(filter)}>
      {filter.urut === 'target' && <input type="hidden" name="urut" value="target" />}
      <div className="cari">
        <input className="masukan" type="search" name="cari" defaultValue={filter.cari} placeholder="Cari judul, lokasi, atau pengelola" aria-label="Cari kampanye" />
        <select className="masukan" name="kategori" defaultValue={filter.kategori} onChange={kirim} aria-label="Kategori">
          <option value="">Semua kategori</option>
          {KATEGORI.map((k) => <option key={k}>{k}</option>)}
        </select>
        <select className="masukan" name="waktu" defaultValue={filter.waktu} onChange={kirim} aria-label="Sisa waktu">
          <option value="">Semua waktu</option>
          <option value="7">Berakhir dalam 7 hari</option>
          <option value="30">Berakhir dalam 30 hari</option>
          <option value="lebih">Lebih dari 30 hari</option>
        </select>
        <button type="submit" className="tombol tombol-gelap">Cari</button>
      </div>
    </Form>
  );
}
