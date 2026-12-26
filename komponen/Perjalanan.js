'use client';

import { useEffect, useRef } from 'react';

const BABAK = (jumlah, lokasi) => [
  ['Kamu mengirimnya', 'Pilih kampanye, transfer, lalu unggah buktinya. Mulai dari Rp10.000.'],
  ['Pengelola mengeceknya', 'Bukti transfer dicocokkan dulu. Dana baru dihitung setelah diterima.'],
  ['Semua orang bisa melihatnya', 'Donasi yang diterima masuk ke jejak publik, dan namamu disamarkan.'],
  ['Cahayanya menyala di sana', `${jumlah} kampanye di ${lokasi} lokasi sedang menunggu cahaya berikutnya.`],
];

// Cerita partikel yang berubah bentuk saat digulir. Tanpa 3D, menjadi daftar biasa.
export default function Perjalanan({ jumlah, lokasi }) {
  const bagian = useRef(null);
  const panggung = useRef(null);
  const daftarLokasi = lokasi.join('|');

  useEffect(() => {
    const henti = new AbortController();
    const canvas = document.createElement('canvas');
    canvas.id = 'partikel';
    canvas.setAttribute('aria-hidden', 'true');
    panggung.current.prepend(canvas);
    import('@/lib/tiga/perjalanan')
      .then(({ mulaiPerjalanan }) => mulaiPerjalanan({
        bagian: bagian.current, canvas, lokasi: daftarLokasi.split('|'), signal: henti.signal,
      }))
      .catch((error) => { if (!henti.signal.aborted) console.warn('Animasi perjalanan tidak ditampilkan:', error); });
    return () => {
      henti.abort();
      canvas.remove();
    };
  }, [daftarLokasi]);

  return (
    <section className="perjalanan" ref={bagian}>
      <div className="panggung" ref={panggung}>
        <div className="cerita-donasi">
          <h2>Perjalanan satu donasi</h2>
          <ol>
            {BABAK(jumlah, lokasi.length).map(([judul, isi], i) => (
              <li key={judul} className={i === 0 ? 'babak babak-aktif' : 'babak'}>
                <h3>{judul}</h3>
                <p>{isi}</p>
                {i === 3 && <a className="tombol" href="#kampanye">Pilih kampanye</a>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
