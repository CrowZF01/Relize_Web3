'use client';

export default function Galat({ reset }) {
  return (
    <main className="isi halaman-pesan">
      <h1>This page could not be shown</h1>
      <p>
        Try again in a moment. If you just sent something from your wallet, it is safe: gifts live in the contract, not on this page.
      </p>
      <button type="button" className="tombol" onClick={() => reset()}>Try again</button>
    </main>
  );
}
