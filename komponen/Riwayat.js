'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { tanggal, uang } from '@/lib/format';
import { LABEL_METODE, LABEL_STATUS } from '@/lib/konfigurasi';
import Jendela from './Jendela';

export default function Riwayat({ donasi }) {
  const router = useRouter();
  return (
    <Jendela kelas="riwayat" judul="Your gifts" saatDitutup={() => router.replace('/', { scroll: false })}>
      <ul className="ringkasan">
        {Object.entries(LABEL_STATUS).map(([status, label]) => {
          const isi = donasi.filter((d) => d.status === status);
          return (
            <li key={status}>
              <strong>{uang(isi.reduce((n, d) => n + d.nominal, 0))}</strong>
              <span className={`status status-${status.toLowerCase()}`}>{label}</span>
              <span>{isi.length} {isi.length === 1 ? 'gift' : 'gifts'}</span>
            </li>
          );
        })}
      </ul>
      {donasi.length === 0 && <p>You have not given yet. Choose a project to start.</p>}
      <ul className="catatan">
        {donasi.map((d) => (
          <li key={d.id}>
            <div className="baris">
              <strong>{uang(d.nominal)}</strong>
              <span className={`status status-${d.status.toLowerCase()}`}>{LABEL_STATUS[d.status]}</span>
            </div>
            <Link href={`/kampanye/${d.kampanye.id}`}>{d.kampanye.judul}</Link>
            <p>{LABEL_METODE[d.metode]}, {tanggal(d.dibuat)}</p>
            {d.pesan && <p>&quot;{d.pesan}&quot;</p>}
            <Link className="tautan-kartu" href={`/kartu/${d.id}`}>See the gift card</Link>
          </li>
        ))}
      </ul>
    </Jendela>
  );
}
