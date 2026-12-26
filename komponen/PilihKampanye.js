'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function PilihKampanye({ daftar, dipilih = '' }) {
  const router = useRouter();
  return (
    <div className="pemilih">
      <div className="kolom">
        <label htmlFor="pilih-kampanye">Your projects</label>
        <select className="masukan" id="pilih-kampanye" value={dipilih} onChange={(ev) => router.push(`/panel${ev.target.value && `/${ev.target.value}`}`)}>
          <option value="">Choose a project</option>
          {daftar.map((k) => <option key={k.id} value={k.id}>{k.judul}</option>)}
        </select>
      </div>
      <Link href="/panel/baru" className="tombol">Start a project</Link>
    </div>
  );
}
