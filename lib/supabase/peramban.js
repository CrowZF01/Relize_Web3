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

// Mengunggah file ke folder milik akun sendiri. Hasilnya { path } atau { error }.
export async function unggah(ember, file, jenisBoleh) {
  if (!file?.size) return { error: 'File belum dipilih.' };
  if (file.size > 5 * 1024 * 1024) return { error: 'Ukuran file terlalu besar. Maksimal 5 MB.' };

  // Jenis file dilihat dari isinya, bukan dari namanya
  const awal = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const jenis = jenisBoleh.find((j) => JENIS[j][1].every((b, i) => awal[i] === b));
  if (!jenis) return { error: `Format file harus ${jenisBoleh.join(', ').toUpperCase()}.` };

  const supabase = supabasePeramban();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { error: 'Sesi login sudah berakhir. Masuk lagi, lalu ulangi.' };

  const path = `${data.claims.sub}/${crypto.randomUUID()}.${jenis}`;
  const { error } = await supabase.storage.from(ember).upload(path, file, { contentType: JENIS[jenis][0] });
  if (error) {
    console.error(error);
    return { error: 'File gagal diunggah. Periksa koneksi internetmu, lalu coba lagi.' };
  }
  return { path };
}
