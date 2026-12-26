import Link from 'next/link';
import { rupiah, tanggal } from '@/lib/format';

// Rangkaian donasi yang sudah diterima pengelola. Nama sudah disamarkan oleh database.
export default function Jejak({ isi, denganJudul = false }) {
  return (
    <ol className="jejak">
      {isi.map((j) => (
        <li key={j.id}>
          <strong>{rupiah(j.nominal)}</strong>
          {denganJudul && <Link href={`/kampanye/${j.kampanye_id}`}>{j.judul}</Link>}
          <span>{j.nama}, {tanggal(j.dibuat)}</span>
        </li>
      ))}
    </ol>
  );
}
