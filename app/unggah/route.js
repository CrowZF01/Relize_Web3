import { BATAS, pesanUnggah } from '@/lib/ipfs';
import { pesanProyek } from '@/lib/proyek';
import { bacaResmi, punyaSaldo, tandaTanganSah } from '@/lib/rantai';

const PINATA = 'https://uploads.pinata.cloud/v3/files/sign';
const ATURAN = {
  foto: [BATAS.ukuranFoto, ['image/webp', 'image/jpeg']],
  video: [BATAS.ukuranVideo, ['video/mp4', 'video/webm', 'video/quicktime']],
  catatan: [200_000, ['application/json']],
};
const tolak = (pesan, status = 400) => Response.json({ pesan }, { status });

// Satu alamat unggah untuk tiap file, masing-masing dengan batas ukuran dan jenisnya sendiri
async function buatAlamat(awalan, jenisFile) {
  try {
    const alamat = await Promise.all(jenisFile.map(async (jenis, i) => {
      const [ukuran, tipe] = ATURAN[jenis];
      const jawaban = await fetch(PINATA, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.PINATA_JWT}` },
        body: JSON.stringify({ network: 'public', date: Math.floor(Date.now() / 1000), expires: 900, max_file_size: ukuran, allow_mime_types: tipe, filename: `relize-${awalan}-${i}-${jenis}` }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!jawaban.ok) throw new Error(`${jawaban.status}`);
      return (await jawaban.json()).data;
    }));
    return Response.json({ alamat });
  } catch (e) {
    console.warn('Pinata:', e.message);
    return tolak('The storage did not answer. Please try again.', 502);
  }
}

// Paling banyak 6 kali per jam untuk tiap dompet, supaya penyimpanannya tidak dihabiskan satu orang
const riwayat = new Map();
function terlaluSering(alamat) {
  const kini = Date.now();
  const lama = (riwayat.get(alamat) ?? []).filter((t) => kini - t < 3_600_000);
  if (riwayat.size > 5000) riwayat.clear();
  riwayat.set(alamat, [...lama, kini]);
  return lama.length >= 6;
}

const TERLALU_BANYAK = `Add up to ${BATAS.foto} photos and one video.`;
const jumlahWajar = (berkas, maksFoto) => {
  const foto = berkas.filter((b) => b === 'foto').length;
  const video = berkas.filter((b) => b === 'video').length;
  return foto + video === berkas.length && foto <= maksFoto && video <= 1;
};

async function untukProyek({ alamat, waktu, tanda, berkas = [] }) {
  if (typeof alamat !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(alamat)) return tolak('That request was not complete.');
  if (!Array.isArray(berkas) || !jumlahWajar(berkas, BATAS.foto - 1)) return tolak(TERLALU_BANYAK);
  if (!(await tandaTanganSah(alamat, pesanProyek(alamat, waktu), tanda))) return tolak('The signature does not match this wallet. Please try again.', 403);
  if (!(await punyaSaldo(alamat).catch(() => true))) return tolak('Your wallet needs a little test ETH first, to record the project.', 402);
  if (terlaluSering(alamat.toLowerCase())) return tolak('That is a lot of tries. Please wait an hour.', 429);
  return buatAlamat(`proyek-${alamat.slice(2, 10)}`, ['foto', 'foto', ...berkas, 'catatan']);     // foto utama, versi kecilnya, lalu yang lain
}

// Bukti hanya boleh dikirim penyelenggara proyeknya, dan hanya saat tahapnya memang menunggu bukti
async function untukBukti({ no, tahap, waktu, tanda, berkas }) {
  if (![no, tahap].every(Number.isSafeInteger) || !Array.isArray(berkas)) return tolak('That request was not complete.');
  if (!berkas.length || !jumlahWajar(berkas, BATAS.foto)) return tolak(TERLALU_BANYAK);

  const r = await bacaResmi(no);
  if (!r) return tolak('This project does not take proof on this site.', 404);
  if (r.tahap !== tahap || tahap < 1 || r.waktuBukti) return tolak('This stage is not waiting for proof.', 409);
  if (!(await tandaTanganSah(r.penyelenggara, pesanUnggah(no, tahap, waktu), tanda))) return tolak('Only the organiser of this project can send proof.', 403);
  return buatAlamat(`${no}-${tahap}`, [...berkas, 'catatan']);
}

// Memberi alamat unggah sekali pakai, setelah pemilik dompetnya terbukti lewat tanda tangan.
// Filenya dikirim browser langsung ke Pinata, jadi kunci Pinata tidak pernah keluar dari server.
export async function POST(permintaan) {
  if (!process.env.PINATA_JWT) return tolak('Uploads are not set up on this site yet.', 503);
  const isi = await permintaan.json().catch(() => null) ?? {};
  if (!Number.isSafeInteger(isi.waktu) || typeof isi.tanda !== 'string' || !/^0x[0-9a-f]+$/i.test(isi.tanda)) return tolak('That request was not complete.');
  if (Math.abs(Date.now() - isi.waktu) > 10 * 60_000) return tolak('That took too long. Please try again.');
  return isi.jenis === 'proyek' ? untukProyek(isi) : untukBukti(isi);
}
