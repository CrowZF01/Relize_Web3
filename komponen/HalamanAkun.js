import '@/gaya/masuk.css';
import { redirect } from 'next/navigation';
import { akunSaya } from '@/lib/data';
import { MODE_CONTOH } from '@/lib/konfigurasi';
import Bingkai from './Bingkai';
import FormAkun from './FormAkun';
import PlanetHiasan from './PlanetHiasan';

// Tampilan bersama untuk halaman masuk dan daftar
export default async function HalamanAkun({ jenis, parameter }) {
  const akun = await akunSaya();
  if (akun) redirect(akun.peran === 'pengelola' ? '/panel' : '/');
  const lanjut = typeof parameter.lanjut === 'string' ? parameter.lanjut : '';

  return (
    <Bingkai kelas="masuk" masuk>
      <PlanetHiasan />
      <main>
        <div className="sambutan">
          <h1>Satu planet,<br />banyak yang bisa dibantu</h1>
          <p>{jenis === 'masuk' ? 'Masuk untuk berdonasi atau mengelola kampanyemu.' : 'Buat akun untuk mulai berdonasi.'}</p>
        </div>
        <section className="kartu-masuk">
          <h2>{jenis === 'masuk' ? 'Masuk' : 'Daftar'}</h2>
          {MODE_CONTOH && <div className="pesan pesan-success">Mode contoh: Supabase belum terhubung, jadi akun belum bisa dipakai.</div>}
          {parameter.gagal && <div className="pesan pesan-error" role="alert">Tautan konfirmasi tidak berlaku lagi. Coba masuk, atau daftar ulang.</div>}
          <FormAkun jenis={jenis} lanjut={lanjut} />
        </section>
      </main>
    </Bingkai>
  );
}
