import Link from 'next/link';
import Bingkai from './Bingkai';

// Halaman sederhana untuk kondisi yang tidak bisa dilanjutkan
export default function Pesan({ judul, isi }) {
  return (
    <Bingkai>
      <main className="isi halaman-pesan">
        <h1>{judul}</h1>
        <p>{isi}</p>
        <Link href="/" className="tombol">Back to the home page</Link>
      </main>
    </Bingkai>
  );
}
