import { createBrowserClient } from '@supabase/ssr';
import { SUPABASE_KUNCI, SUPABASE_URL } from '../konfigurasi';

// Klien Supabase untuk browser. Hanya dipakai untuk mengunggah file, karena Vercel
// membatasi ukuran kiriman yang lewat servernya.
const supabasePeramban = () => createBrowserClient(SUPABASE_URL, SUPABASE_KUNCI);

const JENIS = {
  jpg: ['image/jpeg', [0xff, 0xd8, 0xff]],
  png: ['image/png', [0x89, 0x50, 0x4e, 0x47]],
  pdf: ['application/pdf', [0x25, 0x50, 0x44, 0x46]],
  webp: ['image/webp', [0x52, 0x49, 0x46, 0x46]],
};

// Foto dari HP bisa sebesar 5 MB. Sebelum dikirim, foto diperkecil dan diubah ke WebP supaya halamannya cepat dibuka.
async function keWebp(file) {
  try {
    const gambar = await createImageBitmap(file);
    const skala = Math.min(1, 1800 / Math.max(gambar.width, gambar.height));
    const kanvas = document.createElement('canvas');
    [kanvas.width, kanvas.height] = [Math.round(gambar.width * skala), Math.round(gambar.height * skala)];
    kanvas.getContext('2d').drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    const hasil = await new Promise((selesai) => { kanvas.toBlob(selesai, 'image/webp', 0.84); });
    // Browser yang belum bisa membuat WebP memberi PNG, jadi file aslinya yang dipakai
    return hasil?.type === 'image/webp' && hasil.size < file.size ? hasil : null;
  } catch {
    return null;
  }
}

// Mengunggah file ke folder milik akun sendiri. Hasilnya { path } atau { error }.
export async function unggah(ember, file, jenisBoleh) {
  if (!file?.size) return { error: 'Choose a file first.' };
  if (file.size > 5 * 1024 * 1024) return { error: 'That file is too large. The limit is 5 MB.' };

  // Jenis file dilihat dari isinya, bukan dari namanya
  const awal = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const jenis = jenisBoleh.find((j) => JENIS[j][1].every((b, i) => awal[i] === b));
  if (!jenis) return { error: `Use a ${jenisBoleh.join(', ').toUpperCase()} file.` };

  const supabase = supabasePeramban();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: 'Your session has ended. Sign in and try again.' };

  // Bukti transfer dibiarkan seperti aslinya, hanya foto kampanye yang diubah
  const webp = ember === 'foto' ? await keWebp(file) : null;
  const akhir = webp ? 'webp' : jenis;
  const path = `${data.claims.sub}/${crypto.randomUUID()}.${akhir}`;
  const { error } = await supabase.storage.from(ember).upload(path, webp ?? file, { contentType: JENIS[akhir][0] });
  if (error) {
    console.error(error);
    return { error: 'The upload failed. Check your connection and try again.' };
  }
  return { path };
}
