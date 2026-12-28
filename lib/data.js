import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import contoh from '@/data/contoh.json';
import { MODE_CONTOH } from './konfigurasi';
import { masihDibuka, tanggalJakarta } from './format';
import { pasangan, proyekBaru } from './rantai';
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

const dariRantai = (k, r) => ({ ...k, target_dana: r.target, dana_terkumpul: r.terkumpul, deadline: tanggalJakarta(new Date(r.batas)), rantai: r });

// Cerita contoh, ditambah keadaan sebenarnya untuk yang sudah ada di kontrak (k.rantai), lalu proyek baru yang sudah disetujui
const contohLengkap = cache(async () => {
  const [ada, baru] = await Promise.all([pasangan(contoh), proyekBaru()]);
  const semua = [...contoh.map((k) => (ada[k.id] ? dariRantai(k, ada[k.id]) : k)), ...baru.map((k) => dariRantai(k, k.rantai))];
  return [...semua.filter((k) => k.rantai), ...semua.filter((k) => !k.rantai)];
});

export async function kampanyeDibuka() {
  // Yang ada di kontrak tetap tampil setelah penggalangannya selesai, karena tahap-tahapnya masih berjalan
  if (MODE_CONTOH) return (await contohLengkap()).filter((k) => k.rantai || masihDibuka(k));
  const supabase = await supabaseServer();
  return hasil(await supabase.from('kampanye').select('*').gte('deadline', tanggalJakarta()).order('deadline').order('id'));
}

export const satuKampanye = cache(async (teksId) => {
  const id = angkaId(teksId);
  if (!id) return null;
  if (MODE_CONTOH) return (await contohLengkap()).find((k) => k.id === id) ?? null;
  const supabase = await supabaseServer();
  return hasil(await supabase.from('kampanye').select('*').eq('id', id).maybeSingle());
});

// Donasi contoh. Dihitung dari nomor kampanye, jadi selalu sama setiap kali dibuka.
function jejakContoh(idKampanye) {
  const hari = [0.1, 1, 3, 6, 11];
  const sumber = idKampanye ? contoh.filter((k) => k.id === idKampanye) : contoh.slice(0, 8);
  return sumber.flatMap((k) => hari.slice(0, idKampanye ? 5 : 1).map((h, i) => {
    const kode = ((k.id * 7919 + i * 104729 + 4096) % 61440 + 4096).toString(16);
    return {
      id: k.id * 10 + i, nominal: [0.05, 0.1, 0.02, 0.25, 0.01][(k.id + i) % 5], kode: `RLZ-${kode.toUpperCase()}`, nama: `0x${kode}…${[...kode].reverse().join('')}`,
      dibuat: new Date(Date.now() - (h + (idKampanye ? 0 : k.id / 4)) * 86_400_000).toISOString(), kampanye_id: k.id, judul: k.judul,
    };
  }));
}

export async function jejakDonasi(idKampanye = null) {
  if (MODE_CONTOH) {
    // Donasi ke kampanye di kontrak dibaca browser dari blockchain (lib/catatan.js)
    if (idKampanye && (await satuKampanye(idKampanye))?.rantai) return null;
    return jejakContoh(idKampanye);
  }
  const supabase = await supabaseServer();
  const jejak = hasil(await supabase.rpc('jejak_donasi', { id_kampanye: idKampanye, jumlah: 8 }));
  return jejak.map((j) => ({ ...j, kode: `No. ${j.id}` }));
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
