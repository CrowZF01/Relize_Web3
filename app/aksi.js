'use server';

// Semua perubahan data lewat fungsi di file ini. Fungsi "use server" bisa dipanggil langsung oleh siapa saja,
// jadi setiap isian diperiksa di sini, lalu diperiksa sekali lagi oleh aturan di database.
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { akunSaya } from '@/lib/data';
import { rupiah, tanggalJakarta } from '@/lib/format';
import { KATEGORI, MAKS_NOMINAL, METODE, MIN_NOMINAL, MODE_CONTOH } from '@/lib/konfigurasi';
import { supabaseServer } from '@/lib/supabase/server';

const BELUM_TERHUBUNG = 'Website masih dalam mode contoh. Hubungkan Supabase dulu, caranya ada di README.';
const BELUM_MASUK = 'Sesi login sudah berakhir. Masuk lagi, lalu ulangi.';
const GAGAL = 'Belum berhasil disimpan. Silakan coba beberapa saat lagi.';

const teks = (nilai) => (typeof nilai === 'string' ? nilai.trim() : '');
const idSah = (id) => Number.isSafeInteger(id) && id > 0;
const nominalSah = (n) => Number.isSafeInteger(n) && n >= MIN_NOMINAL && n <= MAKS_NOMINAL;

// Hanya menerima alamat di website ini, supaya tidak bisa dipakai mengarahkan orang ke situs lain
const alamatAman = (alamat) => (/^\/(?![/\\])[\w\-/?=&%#]*$/.test(alamat) ? alamat : '');

// ─── AKUN ───

export async function masuk(_sebelumnya, form) {
  if (MODE_CONTOH) return { error: BELUM_TERHUBUNG };
  const email = teks(form.get('email'));
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password: String(form.get('password') ?? '') });
  if (error) {
    if (error.code === 'email_not_confirmed') return { email, error: 'Email belum dikonfirmasi. Buka tautan yang dikirim ke emailmu.' };
    if (error.code === 'invalid_credentials') return { email, error: 'Email atau password salah.' };
    if (error.status === 429) return { email, error: 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.' };
    console.error(error);
    return { email, error: 'Belum bisa masuk. Silakan coba beberapa saat lagi.' };
  }
  const akun = await akunSaya();
  redirect(alamatAman(teks(form.get('lanjut'))) || (akun?.peran === 'pengelola' ? '/panel' : '/'));
}

export async function daftar(_sebelumnya, form) {
  if (MODE_CONTOH) return { error: BELUM_TERHUBUNG };
  const nama = teks(form.get('nama'));
  const email = teks(form.get('email'));
  const password = String(form.get('password') ?? '');
  const isian = { nama, email };
  if (!nama || nama.length > 100) return { ...isian, error: 'Nama wajib diisi, maksimal 100 karakter.' };
  if (password.length < 8) return { ...isian, error: 'Password minimal 8 karakter.' };

  const h = await headers();
  const asal = h.get('origin') ?? `https://${h.get('host')}`;
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { nama }, emailRedirectTo: `${asal}/konfirmasi` },
  });
  if (error) {
    const pesan = {
      user_already_exists: 'Email ini sudah terdaftar. Silakan masuk.',
      email_address_invalid: 'Alamat email tidak valid.',
      validation_failed: 'Alamat email tidak valid.',
      weak_password: 'Password terlalu mudah ditebak. Pakai yang lebih panjang.',
      // Email bawaan Supabase hanya dikirim ke anggota tim project. Lihat langkah 3 di README.
      email_address_not_authorized: 'Email konfirmasi belum bisa dikirim ke alamat ini. Hubungi pemilik website.',
      over_email_send_rate_limit: 'Batas pengiriman email tercapai. Coba lagi satu jam lagi.',
    }[error.code];
    if (!pesan) console.error(error);
    return { ...isian, error: pesan ?? 'Belum bisa mendaftar. Silakan coba beberapa saat lagi.' };
  }
  // Tanpa sesi berarti Supabase meminta email dikonfirmasi dulu
  if (!data.session) return { berhasil: `Tautan konfirmasi sudah dikirim ke ${email}. Buka tautan itu untuk mulai berdonasi.` };
  redirect(alamatAman(teks(form.get('lanjut'))) || '/');
}

export async function keluar() {
  if (!MODE_CONTOH) {
    const supabase = await supabaseServer();
    await supabase.auth.signOut({ scope: 'local' });
  }
  redirect('/');
}

// ─── DONASI ───

export async function kirimDonasi(isian) {
  if (MODE_CONTOH) return { error: BELUM_TERHUBUNG };
  const akun = await akunSaya();
  if (!akun) return { error: BELUM_MASUK };

  const kampanye_id = Number(isian?.kampanye);
  const nominal = Number(isian?.nominal);
  const metode = teks(isian?.metode);
  const pesan = teks(isian?.pesan);
  const bukti = teks(isian?.bukti);
  if (!idSah(kampanye_id)) return { error: 'Kampanye tidak ditemukan.' };
  if (!nominalSah(nominal)) return { error: `Donasi minimal ${rupiah(MIN_NOMINAL)} dan harus berupa angka bulat.` };
  if (!METODE.includes(metode)) return { error: 'Metode pembayaran tidak dikenal.' };
  if (pesan.length > 1000) return { error: 'Pesan dukungan maksimal 1.000 karakter.' };
  if (!bukti.startsWith(`${akun.id}/`)) return { error: 'Bukti transfer belum terunggah.' };

  const supabase = await supabaseServer();
  const { error } = await supabase.from('donasi').insert({ kampanye_id, nominal, metode, pesan, bukti });
  if (error) {
    if (error.code === '42501') return { error: 'Kampanye ini sudah berakhir, atau akunmu bukan akun donatur.' };
    console.error(error);
    return { error: GAGAL };
  }
  redirect(`/?koin=${kampanye_id}`);
}

export async function periksaDonasi(id, diterima) {
  if (MODE_CONTOH || !idSah(id)) return { error: GAGAL };
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc('periksa_donasi', { id_donasi: id, diterima: diterima === true });
  if (error) {
    console.error(error);
    return { error: GAGAL };
  }
  revalidatePath('/', 'layout');
  if (!data) return { error: 'Donasi ini tidak valid atau sudah diproses.' };
  return { berhasil: diterima === true ? 'Donasi diterima dan ditambahkan ke dana terkumpul.' : 'Donasi ditolak.' };
}

// ─── KAMPANYE ───

// id kosong berarti membuat kampanye baru
export async function simpanKampanye(id, isian) {
  if (MODE_CONTOH) return { error: BELUM_TERHUBUNG };
  const akun = await akunSaya();
  if (!akun) return { error: BELUM_MASUK };

  const data = {
    judul: teks(isian?.judul),
    sub_judul: teks(isian?.sub_judul),
    kategori: teks(isian?.kategori),
    lokasi: teks(isian?.lokasi),
    deskripsi: teks(isian?.deskripsi),
    target_dana: Number(isian?.target_dana),
    deadline: teks(isian?.deadline),
  };
  const gambar = teks(isian?.gambar);
  if ([data.judul, data.sub_judul, data.lokasi, data.deskripsi, data.deadline].includes('')) return { error: 'Semua kolom wajib diisi.' };
  if (data.judul.length > 255 || data.lokasi.length > 100 || data.sub_judul.length > 500 || data.deskripsi.length > 10_000) {
    return { error: 'Ada isian yang terlalu panjang.' };
  }
  if (!KATEGORI.includes(data.kategori)) return { error: 'Kategori tidak dikenal.' };
  if (!nominalSah(data.target_dana)) return { error: `Target dana minimal ${rupiah(MIN_NOMINAL)} dan maksimal ${rupiah(MAKS_NOMINAL)}.` };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.deadline) || Number.isNaN(Date.parse(data.deadline))) return { error: 'Tanggal berakhir tidak valid.' };
  if (gambar) {
    if (!gambar.startsWith(`${akun.id}/`)) return { error: 'Foto belum terunggah.' };
    data.gambar = gambar;
  } else if (!id) return { error: 'Foto kampanye wajib diisi.' };

  const supabase = await supabaseServer();
  if (!id && data.deadline < tanggalJakarta()) return { error: 'Tanggal berakhir tidak boleh sebelum hari ini.' };
  const kueri = id
    ? supabase.from('kampanye').update(data).eq('id', Number(id)).eq('pengelola_id', akun.id)
    : supabase.from('kampanye').insert(data);
  const { data: tersimpan, error } = await kueri.select('id').maybeSingle();
  if (error?.code === '23514') return { error: 'Tanggal berakhir tidak boleh sebelum hari ini.' };
  if (error || !tersimpan) {
    if (error) console.error(error);
    return { error: error ? GAGAL : 'Kampanye tidak ditemukan atau bukan milik akunmu.' };
  }
  revalidatePath('/', 'layout');
  redirect(`/panel/${tersimpan.id}?pesan=${id ? 'diperbarui' : 'dibuat'}`);
}

export async function hapusKampanye(id) {
  if (MODE_CONTOH || !idSah(id)) return { error: GAGAL };
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from('kampanye').delete().eq('id', id).select('id');
  if (error || !data.length) {
    if (error && error.code !== '23503') console.error(error);
    return { error: 'Kampanye tidak bisa dihapus karena sudah memiliki dana atau catatan donasi.' };
  }
  revalidatePath('/', 'layout');
  redirect('/panel?pesan=dihapus');
}
