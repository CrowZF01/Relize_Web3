'use client';

export default function Galat({ reset }) {
  return (
    <main className="isi halaman-pesan">
      <h1>Terjadi kesalahan</h1>
      <p>
        Halaman ini belum bisa ditampilkan. Coba beberapa saat lagi. Kalau website ini baru dipasang, pastikan
        file supabase/1-skema.sql sudah dijalankan dan kunci Supabase sudah benar.
      </p>
      <button type="button" className="tombol" onClick={() => reset()}>Coba lagi</button>
    </main>
  );
}
