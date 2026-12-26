import '@/gaya/masuk.css';
import { redirect } from 'next/navigation';
import { akunSaya } from '@/lib/data';
import { MODE_CONTOH } from '@/lib/konfigurasi';
import Bingkai from './Bingkai';
import FormAkun from './FormAkun';

// Tampilan bersama untuk halaman masuk dan daftar
export default async function HalamanAkun({ jenis, parameter }) {
  const akun = await akunSaya();
  if (akun) redirect(akun.peran === 'pengelola' ? '/panel' : '/');
  const lanjut = typeof parameter.lanjut === 'string' ? parameter.lanjut : '';

  return (
    <Bingkai kelas="masuk" masuk>
      <main>
        <div className="sambutan">
          <h1>One planet, many ways to help</h1>
          <p>{jenis === 'masuk' ? 'Sign in to give, or to look after your project.' : 'Create an account to start giving.'}</p>
        </div>
        <section className="kartu-masuk">
          <h2>{jenis === 'masuk' ? 'Sign in' : 'Create an account'}</h2>
          {MODE_CONTOH && <div className="pesan pesan-success">Demo mode: Supabase is not connected, so accounts do not work yet.</div>}
          {parameter.gagal && <div className="pesan pesan-error" role="alert">That confirmation link no longer works. Try signing in, or create the account again.</div>}
          <FormAkun jenis={jenis} lanjut={lanjut} />
        </section>
      </main>
    </Bingkai>
  );
}
