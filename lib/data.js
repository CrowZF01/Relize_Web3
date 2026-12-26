import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import contoh from '@/data/contoh.json';
import { MODE_CONTOH } from './konfigurasi';
import { masihDibuka, tanggalJakarta } from './format';
import { supabaseServer } from './supabase/server';

// Semua pengambilan data ada di file ini. Pembatasan aksesnya dijaga oleh aturan di supabase/1-skema.sql.

function hasil({ data, error }) {
  if (error) throw new Error(`Supabase: ${error.message} (${error.code})`);
  return data;
}

// ID dari alamat halaman. Yang bukan angka wajar dianggap tidak ada.
const angkaId = (id) => (/^\d{1,15}$/.test(String(id)) ? Number(id) : null);

// Akun yang sedang masuk, atau null. cache() membuatnya cukup dicek sekali per halaman.
export const akunSaya = cache(async () => {
  if (MODE_CONTOH) return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return null;
  const profil = hasil(await supabase.from('profil').select('nama, peran').eq('id', data.claims.sub).maybeSingle());
  return profil && { id: data.claims.sub, email: data.claims.email, ...profil };
});

export async function wajibPeran(peran, kembaliKe) {
  const akun = await akunSaya();
  if (!akun) redirect(`/masuk?lanjut=${encodeURIComponent(kembaliKe)}`);
  if (akun.peran !== peran) redirect(akun.peran === 'pengelola' ? '/panel' : '/');
  return akun;
}

export async function kampanyeDibuka() {
  if (MODE_CONTOH) return contoh.filter(masihDibuka);
  const supabase = await supabaseServer();
  return hasil(await supabase.from('kampanye').select('*').gte('deadline', tanggalJakarta()).order('deadline').order('id'));
}

export const satuKampanye = cache(async (teksId) => {
  const id = angkaId(teksId);
  if (!id) return null;
  if (MODE_CONTOH) return contoh.find((k) => k.id === id) ?? null;
  const supabase = await supabaseServer();
  return hasil(await supabase.from('kampanye').select('*').eq('id', id).maybeSingle());
});

export async function jejakDonasi(idKampanye = null) {
  if (MODE_CONTOH) return [];
  const supabase = await supabaseServer();
  return hasil(await supabase.rpc('jejak_donasi', { id_kampanye: idKampanye, jumlah: 8 }));
}

export async function riwayatSaya() {
  const supabase = await supabaseServer();
  return hasil(await supabase.from('donasi').select('*, kampanye (id, judul)').order('dibuat', { ascending: false }));
}

export async function satuDonasiSaya(teksId) {
  const id = angkaId(teksId);
  if (!id) return null;
  const supabase = await supabaseServer();
  return hasil(await supabase.from('donasi').select('*, kampanye (*)').eq('id', id).maybeSingle());
}

export async function kampanyeSaya(idAkun) {
  const supabase = await supabaseServer();
  return hasil(await supabase.from('kampanye').select('id, judul').eq('pengelola_id', idAkun).order('judul'));
}

export async function donasiMasuk(idKampanye) {
  const supabase = await supabaseServer();
  return hasil(await supabase.rpc('donasi_masuk', { id_kampanye: idKampanye }));
}
