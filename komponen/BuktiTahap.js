'use client';

import { useEffect, useState } from 'react';
import { BATAS, alamatIpfs, ambilIpfs, cidDariSidik, cidSah } from '@/lib/ipfs';
import { pendek } from '@/lib/kontrak';
import Galeri from './Galeri';

// Bukti satu tahap, ditemukan dari sidik jarinya di kontrak
export default function BuktiTahap({ sidik }) {
  const [isi, setIsi] = useState(null);
  const [keadaan, setKeadaan] = useState('memuat');
  const [coba, setCoba] = useState(0);
  const [foto, setFoto] = useState({});                // cid -> alamat sementara, atau false kalau gagal

  useEffect(() => {
    let masih = true;
    const milik = [];
    setKeadaan('memuat');
    ambilIpfs(cidDariSidik(sidik), sidik).then((data) => {
      const c = JSON.parse(new TextDecoder().decode(data));
      const berkas = (Array.isArray(c.berkas) ? c.berkas : []).filter((b) => cidSah(b.cid) && ['foto', 'video'].includes(b.jenis)).slice(0, BATAS.foto + 1);
      if (!masih) return;
      setIsi({ cerita: String(c.cerita ?? '').slice(0, 1000), berkas });
      setKeadaan('ada');
      // Isi tiap foto dihitung ulang di browser, dan hanya tampil kalau sama dengan yang dicatat
      berkas.filter((b) => b.jenis === 'foto').forEach((b) => ambilIpfs(b.cid, b.sidik).then((x) => {
        if (!masih) return;
        const url = URL.createObjectURL(new Blob([x], { type: 'image/webp' }));
        milik.push(url);
        setFoto((lama) => ({ ...lama, [b.cid]: url }));
      }).catch(() => { if (masih) setFoto((lama) => ({ ...lama, [b.cid]: false })); }));
    }).catch((e) => { if (masih) setKeadaan(e.message === 'beda' ? 'beda' : 'gagal'); });
    return () => { masih = false; milik.forEach((u) => URL.revokeObjectURL(u)); };
  }, [sidik, coba]);

  if (keadaan === 'memuat') return <p className="sidik">Loading the proof…</p>;
  if (keadaan === 'beda') return <p className="galat">The file does not match the fingerprint in the contract. Do not trust it.</p>;
  if (keadaan === 'gagal') return <p className="sidik">The proof is recorded, but it did not load. <button type="button" className="tombol-teks" onClick={() => setCoba(coba + 1)}>Try again</button></p>;
  return (
    <div className="bukti-tahap">
      <blockquote>{isi.cerita}</blockquote>
      <Galeri judul="Proof" isi={isi.berkas.map((b, i) => (b.jenis === 'video'
        ? { kunci: b.cid, jenis: 'video', url: alamatIpfs(b.cid) }
        : { kunci: b.cid, jenis: 'foto', url: foto[b.cid] || null, gagal: foto[b.cid] === false, alt: `Proof, photo ${i + 1}` }))}
      />
      <p className="cocok">Matches the fingerprint in the contract <code>{pendek(sidik)}</code></p>
    </div>
  );
}
