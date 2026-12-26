'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { rupiah, tanggal } from '@/lib/format';
import { LABEL_STATUS } from '@/lib/konfigurasi';
import Jendela from './Jendela';

export default function Riwayat({ donasi }) {
  const router = useRouter();
  return (
    <Jendela kelas="riwayat" judul="Riwayat donasi" saatDitutup={() => router.replace('/', { scroll: false })}>
      <ul className="ringkasan">
        {Object.entries(LABEL_STATUS).map(([status, label]) => {
          const isi = donasi.filter((d) => d.status === status);
          return (
            <li key={status}>
              <strong>{rupiah(isi.reduce((n, d) => n + d.nominal, 0))}</strong>
              <span className={`status status-${status.toLowerCase()}`}>{label}</span>
              <span>{isi.length} donasi</span>
            </li>
          );
        })}
      </ul>
      {donasi.length === 0 && <p>Kamu belum pernah berdonasi. Pilih satu kampanye untuk memulai.</p>}
      <ul className="catatan">
        {donasi.map((d) => (
          <li key={d.id}>
            <div className="baris">
              <strong>{rupiah(d.nominal)}</strong>
              <span className={`status status-${d.status.toLowerCase()}`}>{LABEL_STATUS[d.status]}</span>
            </div>
            <Link href={`/kampanye/${d.kampanye.id}`}>{d.kampanye.judul}</Link>
            <p>{d.metode}, {tanggal(d.dibuat)}</p>
            {d.pesan && <p>&quot;{d.pesan}&quot;</p>}
            <Link className="tautan-kartu" href={`/kartu/${d.id}`}>Lihat kartu donasi</Link>
          </li>
        ))}
      </ul>
    </Jendela>
  );
}
