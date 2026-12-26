'use client';

export default function Galat({ reset }) {
  return (
    <main className="isi halaman-pesan">
      <h1>This page could not be shown</h1>
      <p>
        Try again in a moment. If this site was just installed, check that supabase/1-skema.sql has been run
        and that the Supabase keys are correct.
      </p>
      <button type="button" className="tombol" onClick={() => reset()}>Try again</button>
    </main>
  );
}
