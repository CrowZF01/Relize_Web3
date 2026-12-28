import { BATAS_SARAN } from '@/lib/saran';

const tolak = (pesan, status = 400) => Response.json({ pesan }, { status });

// Paling banyak 5 saran per jam dari satu alamat, dan 40 per hari untuk semuanya, supaya penyimpanannya tidak dipenuhi
const JAM = 3_600_000;
let masuk = [];
function terlaluSering(asal) {
  const kini = Date.now();
  masuk = masuk.filter((m) => kini - m.waktu < 24 * JAM);
  if (masuk.length >= 40 || masuk.filter((m) => m.asal === asal && kini - m.waktu < JAM).length >= 5) return true;
  masuk.push({ asal, waktu: kini });
  return false;
}

const rapikan = (x) => (typeof x === 'string' ? x.trim() : '');

// Saran disimpan sebagai file pribadi di Pinata: hanya pemilik akunnya yang bisa membukanya (Files > Private).
// Awal sarannya menjadi nama file, supaya bisa dibaca langsung dari daftarnya.
export async function POST(permintaan) {
  if (!process.env.PINATA_JWT) return tolak('Suggestions are not set up on this site yet.', 503);
  if (!permintaan.headers.get('content-type')?.startsWith('application/json')) return tolak('That request was not complete.');
  const isi = await permintaan.json().catch(() => null) ?? {};
  if (isi.situs) return Response.json({ ok: true });            // kolom jebakan, hanya diisi oleh bot
  const teks = rapikan(isi.teks);
  const kontak = rapikan(isi.kontak);
  if (teks.length < BATAS_SARAN.min) return tolak('Write a few words first.');
  if (teks.length > BATAS_SARAN.teks || kontak.length > BATAS_SARAN.kontak) return tolak('That is a little too long. Please shorten it.');
  if (terlaluSering(permintaan.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'lokal')) return tolak('We got a lot of suggestions just now. Please try again later.', 429);

  const waktu = new Date().toISOString();
  const catatan = { saran: teks, kontak: kontak || null, halaman: rapikan(isi.halaman).slice(0, 200), waktu };
  const kiriman = new FormData();
  const nama = `saran ${waktu.slice(0, 16).replace('T', ' ')} ${teks.replace(/\s+/g, ' ').slice(0, 80)}`;
  kiriman.append('network', 'private');
  kiriman.append('name', nama);
  kiriman.append('file', new Blob([JSON.stringify(catatan, null, 2)], { type: 'application/json' }), 'saran.json');
  try {
    const jawaban = await fetch('https://uploads.pinata.cloud/v3/files', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.PINATA_JWT}` },
      body: kiriman,
      signal: AbortSignal.timeout(15_000),
    });
    if (!jawaban.ok) throw new Error(`${jawaban.status}`);
    return Response.json({ ok: true });
  } catch (e) {
    console.warn('Pinata:', e.message);
    return tolak('It could not be saved. Your text is still here, so please try again.', 502);
  }
}
