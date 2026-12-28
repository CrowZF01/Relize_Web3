'use client';

import { useEffect, useState } from 'react';
import { alamatIpfs, ambilIpfs, cidDariSidik, cidSah } from '@/lib/ipfs';
import { pendek } from '@/lib/kontrak';

// Satu foto. Isinya dihitung ulang di browser, dan hanya tampil kalau sama dengan yang dicatat.
function Foto({ berkas, ke }) {
  const [url, setUrl] = useState(null);
  const [gagal, setGagal] = useState(false);
  useEffect(() => {
    let [masih, milik] = [true, null];
    ambilIpfs(berkas.cid, berkas.sidik).then((isi) => {
      if (!masih) return;
      milik = URL.createObjectURL(new Blob([isi], { type: 'image/webp' }));
      setUrl(milik);
    }).catch(() => { if (masih) setGagal(true); });
    return () => { masih = false; if (milik) URL.revokeObjectURL(milik); };
  }, [berkas]);
  if (gagal) return <a className="foto-bukti gagal" href={alamatIpfs(berkas.cid)} target="_blank" rel="noreferrer">Photo {ke} did not load. Open it</a>;
  return <a className="foto-bukti" href={alamatIpfs(berkas.cid)} target="_blank" rel="noreferrer" aria-label={`Open photo ${ke}`}>{url && <img src={url} alt={`Proof, photo ${ke}`} />}</a>;
}

// Bukti satu tahap, ditemukan dari sidik jarinya di kontrak
export default function BuktiTahap({ sidik }) {
  const [isi, setIsi] = useState(null);
  const [keadaan, setKeadaan] = useState('memuat');
  const [coba, setCoba] = useState(0);
  useEffect(() => {
    let masih = true;
    setKeadaan('memuat');
    ambilIpfs(cidDariSidik(sidik), sidik).then((data) => {
      const c = JSON.parse(new TextDecoder().decode(data));
      const berkas = (Array.isArray(c.berkas) ? c.berkas : []).filter((b) => cidSah(b.cid) && ['foto', 'video'].includes(b.jenis)).slice(0, 5);
      if (masih) { setIsi({ cerita: String(c.cerita ?? '').slice(0, 1000), berkas }); setKeadaan('ada'); }
    }).catch((e) => { if (masih) setKeadaan(e.message === 'beda' ? 'beda' : 'gagal'); });
    return () => { masih = false; };
  }, [sidik, coba]);

  if (keadaan === 'memuat') return <p className="sidik">Loading the proof…</p>;
  if (keadaan === 'beda') return <p className="galat">The file does not match the fingerprint in the contract. Do not trust it.</p>;
  if (keadaan === 'gagal') return <p className="sidik">The proof is recorded, but it did not load. <button type="button" className="tombol-teks" onClick={() => setCoba(coba + 1)}>Try again</button></p>;
  const foto = isi.berkas.filter((b) => b.jenis === 'foto');
  const video = isi.berkas.find((b) => b.jenis === 'video');
  return (
    <div className="bukti-tahap">
      <blockquote>{isi.cerita}</blockquote>
      {foto.length > 0 && <div className="foto-foto" data-banyak={foto.length}>{foto.map((b, i) => <Foto key={b.cid} berkas={b} ke={i + 1} />)}</div>}
      {video && <video src={alamatIpfs(video.cid)} controls preload="metadata" playsInline />}
      <p className="cocok">Matches the fingerprint in the contract <code>{pendek(sidik)}</code></p>
    </div>
  );
}
