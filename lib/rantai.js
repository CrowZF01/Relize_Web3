import 'server-only';
import { unstable_cache as simpanSementara } from 'next/cache';
import { createPublicClient, fallback, http, keccak256, parseAbi, recoverMessageAddress, stringToBytes } from 'viem';
import disetujui from '@/data/disetujui.json';
import { ambilIpfs, cidDariSidik } from './ipfs';
import { ABI, KONTRAK, PENYELENGGARA_CONTOH, RPC } from './kontrak';
import { bacaCatatan, ID_BARU } from './proyek';
import { rapikan } from './tahap';

const abi = parseAbi(ABI);
const klien = createPublicClient({ transport: fallback(RPC.map((url) => http(url, { batch: true, timeout: 4000, retryCount: 0 }))) });
const baca = (functionName, args = []) => klien.readContract({ address: KONTRAK, abi, functionName, args });

// Hasil bacaan dipakai ulang beberapa detik. Kalau jaringannya sedang putus, yang terakhir berhasil tetap dipakai.
function ingat(ambil, umur) {
  let [isi, waktu, sedang] = [null, 0, null];
  return () => {
    if (isi && Date.now() - waktu < umur) return Promise.resolve(isi);
    sedang ??= ambil()
      .then((baru) => { isi = baru; waktu = Date.now(); return baru; })
      .catch((e) => { console.warn('Sepolia:', e.shortMessage ?? e.message); return isi ?? []; })
      .finally(() => { sedang = null; });
    return sedang;
  };
}

// Sidik jari judul dan cerita, sama dengan sidikCerita yang dicatat saat kampanye dibuat
export const sidikCerita = (k) => keccak256(stringToBytes(`${k.judul}\n${k.deskripsi}`));

async function bacaSemua() {
  const [jumlah, masaTinjau] = await Promise.all([baca('jumlahKampanye'), baca('masaTinjau')]);
  return Promise.all(Array.from({ length: Number(jumlah) }, async (_, no) => {
    const isi = await baca('kampanye', [BigInt(no)]);
    const bukti = await Promise.all(Array.from({ length: Number(isi[2]) }, (__, t) => baca('bukti', [BigInt(no), BigInt(t + 1)])));
    return rapikan(no, isi, masaTinjau, bukti);
  }));
}

// Disimpan juga di server, jadi halaman tidak perlu menunggu jaringan setiap kali.
// Kalau situsnya lama tidak dibuka, simpanannya bisa berumur berjam-jam. Yang seperti itu dibaca ulang dulu.
const simpanan = simpanSementara(bacaSemua, ['kampanye', KONTRAK], { revalidate: 10 });
const semuaKampanye = ingat(async () => {
  const isi = await simpanan();
  return isi.length && Date.now() - isi[0].dibaca > 60_000 ? bacaSemua().catch(() => isi) : isi;
}, 6000);

const resmi = (r) => r.penyelenggara === PENYELENGGARA_CONTOH;

// Proyek buatan pengunjung baru tampil setelah nomornya ditulis di data/disetujui.json
const boleh = (r) => disetujui.includes(r.no);

// Catatan di IPFS tidak pernah berubah, jadi cukup dibaca sekali
const catatan = new Map();
async function lengkapi(r) {
  if (!catatan.has(r.no)) {
    try {
      catatan.set(r.no, bacaCatatan(await ambilIpfs(cidDariSidik(r.sidikCerita), r.sidikCerita, 6000), r.penyelenggara));
    } catch (e) { console.warn(`IPFS, proyek ${r.no}:`, e.message); }
  }
  const isi = catatan.get(r.no);
  return isi ? [{ id: ID_BARU + r.no, ...isi, rantai: r }] : [];
}
export const proyekBaru = async () => (await Promise.all((await semuaKampanye()).filter(boleh).map(lengkapi))).flat();

// Satu proyek di kontrak yang belum disetujui, tanpa ceritanya
export async function belumDisetujui(no) {
  const ada = (await semuaKampanye()).find((r) => r.no === no);
  if (ada) return boleh(ada) ? null : ada;
  // Yang baru saja dibuat belum ada di simpanan, jadi ditanyakan langsung. Nomor yang tidak ada ditolak kontraknya.
  try { return rapikan(no, ...await Promise.all([baca('kampanye', [BigInt(no)]), baca('masaTinjau')])); } catch { return null; }
}

// Keadaan terbaru satu kampanye resmi, langsung dari jaringan
export async function bacaResmi(no) {
  if (no < 0 || !(await semuaKampanye()).some((r) => r.no === no && (resmi(r) || boleh(r)))) return null;
  const [isi, masaTinjau] = await Promise.all([baca('kampanye', [BigInt(no)]), baca('masaTinjau')]);
  return rapikan(no, isi, masaTinjau);
}

// Dompet yang isinya kosong tidak bisa membuat proyek, jadi juga tidak perlu mengunggah
export const punyaSaldo = async (address) => await klien.getBalance({ address }) >= 300_000_000_000_000n;

// Berlaku untuk dompet biasa maupun smart account
export async function tandaTanganSah(address, message, signature) {
  const penanda = await recoverMessageAddress({ message, signature }).catch(() => null);
  return penanda === address || klien.verifyMessage({ address, message, signature }).catch(() => false);
}

// Kampanye di kontrak yang ceritanya kita kenal: { nomor cerita: keadaan di kontrak }
export async function pasangan(cerita) {
  const ada = (await semuaKampanye()).filter(resmi);
  return Object.fromEntries(cerita.flatMap((k) => {
    const r = ada.find((x) => x.sidikCerita === sidikCerita(k));
    return r ? [[k.id, r]] : [];
  }));
}
