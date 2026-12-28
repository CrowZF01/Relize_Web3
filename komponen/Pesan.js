import Link from 'next/link';
import Bingkai from './Bingkai';
import Nyala from './Nyala';

// Halaman sederhana untuk kondisi yang tidak bisa dilanjutkan
export default function Pesan({ judul, isi }) {
  return (
    <Bingkai>
      <main className="isi halaman-pesan">
        <Nyala tag="h1" langsung teks={judul} />
        <p>{isi}</p>
        <Link href="/" className="tombol">Back to the home page</Link>
      </main>
    </Bingkai>
  );
}
