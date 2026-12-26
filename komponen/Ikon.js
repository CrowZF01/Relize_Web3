const BENTUK = { kiri: 'M15 5l-7 7 7 7', kanan: 'M9 5l7 7-7 7', tambah: 'M12 5v14M5 12h14', kurang: 'M5 12h14' };

export default function Ikon({ nama }) {
  return <svg className="ikon" viewBox="0 0 24 24" aria-hidden="true"><path d={BENTUK[nama]} /></svg>;
}
