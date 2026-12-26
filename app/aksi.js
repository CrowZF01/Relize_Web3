'use server';

// Semua perubahan data lewat fungsi di file ini. Fungsi "use server" bisa dipanggil langsung oleh siapa saja,
// jadi setiap isian diperiksa di sini, lalu diperiksa sekali lagi oleh aturan di database.
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { akunSaya } from '@/lib/data';
import { tanggalJakarta, uang } from '@/lib/format';
import { KATEGORI, MAKS_NOMINAL, METODE, MIN_NOMINAL, MODE_CONTOH } from '@/lib/konfigurasi';
import { supabaseServer } from '@/lib/supabase/server';

const BELUM_TERHUBUNG = 'This site is still in demo mode. Connect Supabase first, the steps are in the README.';
const BELUM_MASUK = 'Your session has ended. Sign in and try again.';
const GAGAL = 'That could not be saved. Please try again in a moment.';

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
    if (error.code === 'email_not_confirmed') return { email, error: 'Your email is not confirmed yet. Open the link we sent you.' };
    if (error.code === 'invalid_credentials') return { email, error: 'Wrong email or password.' };
    if (error.status === 429) return { email, error: 'Too many attempts. Wait a few minutes and try again.' };
    console.error(error);
    return { email, error: 'Sign in did not work. Please try again in a moment.' };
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
  if (!nama || nama.length > 100) return { ...isian, error: 'Enter your name, up to 100 characters.' };
  if (password.length < 8) return { ...isian, error: 'Use at least 8 characters for the password.' };

  const h = await headers();
  const asal = h.get('origin') ?? `https://${h.get('host')}`;
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { nama }, emailRedirectTo: `${asal}/konfirmasi` },
  });
  if (error) {
    const pesan = {
      user_already_exists: 'This email already has an account. Sign in instead.',
      email_address_invalid: 'That email address is not valid.',
      validation_failed: 'That email address is not valid.',
      weak_password: 'That password is too easy to guess. Use a longer one.',
      // Email bawaan Supabase hanya dikirim ke anggota tim project. Lihat langkah 3 di README.
      email_address_not_authorized: 'We cannot send a confirmation to this address yet. Contact the site owner.',
      over_email_send_rate_limit: 'The email limit is reached. Try again in an hour.',
    }[error.code];
    if (!pesan) console.error(error);
    return { ...isian, error: pesan ?? 'Your account could not be created. Please try again in a moment.' };
  }
  // Tanpa sesi berarti Supabase meminta email dikonfirmasi dulu
  if (!data.session) return { berhasil: `We sent a link to ${email}. Open it to start giving.` };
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
  if (!idSah(kampanye_id)) return { error: 'Project not found.' };
  if (!nominalSah(nominal)) return { error: `Give at least ${uang(MIN_NOMINAL)}, in whole numbers.` };
  if (!METODE.includes(metode)) return { error: 'Unknown payment method.' };
  if (pesan.length > 1000) return { error: 'Keep the message under 1,000 characters.' };
  if (!bukti.startsWith(`${akun.id}/`)) return { error: 'The proof of transfer is not uploaded yet.' };

  const supabase = await supabaseServer();
  const { error } = await supabase.from('donasi').insert({ kampanye_id, nominal, metode, pesan, bukti });
  if (error) {
    if (error.code === '42501') return { error: 'This project has ended, or your account is not a donor account.' };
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
  if (!data) return { error: 'This gift is not valid, or it was already handled.' };
  return { berhasil: diterima === true ? 'Gift accepted and added to the total.' : 'Gift rejected.' };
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
    bujur: isian?.bujur === '' ? NaN : Number(isian?.bujur),
    lintang: isian?.lintang === '' ? NaN : Number(isian?.lintang),
    target_dana: Number(isian?.target_dana),
    deadline: teks(isian?.deadline),
  };
  const gambar = teks(isian?.gambar);
  if ([data.judul, data.sub_judul, data.lokasi, data.deskripsi, data.deadline].includes('')) return { error: 'Fill in every field.' };
  if (data.judul.length > 255 || data.lokasi.length > 100 || data.sub_judul.length > 500 || data.deskripsi.length > 10_000) {
    return { error: 'One of the fields is too long.' };
  }
  if (!KATEGORI.includes(data.kategori)) return { error: 'Unknown category.' };
  if (!(Math.abs(data.bujur) <= 180 && Math.abs(data.lintang) <= 85)) return { error: 'Point to the place on the globe.' };
  if (!nominalSah(data.target_dana)) return { error: `Set a goal between ${uang(MIN_NOMINAL)} and ${uang(MAKS_NOMINAL)}.` };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.deadline) || Number.isNaN(Date.parse(data.deadline))) return { error: 'The end date is not valid.' };
  if (gambar) {
    if (!gambar.startsWith(`${akun.id}/`)) return { error: 'The photo is not uploaded yet.' };
    data.gambar = gambar;
  } else if (!id) return { error: 'Add a photo of the project.' };

  const supabase = await supabaseServer();
  if (!id && data.deadline < tanggalJakarta()) return { error: 'The end date cannot be in the past.' };
  const kueri = id
    ? supabase.from('kampanye').update(data).eq('id', Number(id)).eq('pengelola_id', akun.id)
    : supabase.from('kampanye').insert(data);
  const { data: tersimpan, error } = await kueri.select('id').maybeSingle();
  if (error?.code === '23514') return { error: 'The end date cannot be in the past.' };
  if (error || !tersimpan) {
    if (error) console.error(error);
    return { error: error ? GAGAL : 'Project not found, or it belongs to another account.' };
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
    return { error: 'This project already has gifts, so it cannot be deleted.' };
  }
  revalidatePath('/', 'layout');
  redirect('/panel?pesan=dihapus');
}
