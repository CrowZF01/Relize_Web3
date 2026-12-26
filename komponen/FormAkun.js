'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { daftar, masuk } from '@/app/aksi';

export default function FormAkun({ jenis, lanjut }) {
  const mendaftar = jenis === 'daftar';
  const [hasil, aksi, menunggu] = useActionState(mendaftar ? daftar : masuk, {});
  const ekor = lanjut ? `?lanjut=${encodeURIComponent(lanjut)}` : '';

  if (hasil.berhasil) return <div className="pesan pesan-success" role="status">{hasil.berhasil}</div>;
  return (
    <form action={aksi}>
      {hasil.error && <div className="pesan pesan-error" role="alert">{hasil.error}</div>}
      <input type="hidden" name="lanjut" value={lanjut} />
      {mendaftar && (
        <div className="kolom">
          <label htmlFor="nama">Full name</label>
          <input className="masukan" type="text" name="nama" id="nama" maxLength={100} defaultValue={hasil.nama} required autoComplete="name" />
        </div>
      )}
      <div className="kolom">
        <label htmlFor="email">Email</label>
        <input className="masukan" type="email" name="email" id="email" defaultValue={hasil.email} required autoComplete="email" />
      </div>
      <div className="kolom">
        <label htmlFor="password">Password</label>
        <input className="masukan" type="password" name="password" id="password" minLength={mendaftar ? 8 : undefined} required autoComplete={mendaftar ? 'new-password' : 'current-password'} />
        {mendaftar && <small>At least 8 characters</small>}
      </div>
      <button type="submit" className="tombol tombol-penuh" disabled={menunggu}>{mendaftar ? 'Create account' : 'Sign in'}</button>
      <Link href={`${mendaftar ? '/masuk' : '/daftar'}${ekor}`} className="tombol tombol-garis tombol-penuh">
        {mendaftar ? 'Have an account? Sign in' : 'New here? Create an account'}
      </Link>
    </form>
  );
}
