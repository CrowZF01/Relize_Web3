import 'server-only';
import { createPublicClient, fallback, http, keccak256, parseAbi, stringToBytes } from 'viem';
import { ABI, KONTRAK, PENYELENGGARA_CONTOH, RPC } from './kontrak';
import { rapikan } from './tahap';

const abi = parseAbi(ABI);
const klien = createPublicClient({ transport: fallback(RPC.map((url) => http(url, { batch: true, timeout: 6000, retryCount: 1 }))) });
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

const semuaKampanye = ingat(async () => {
  const [jumlah, masaTinjau] = await Promise.all([baca('jumlahKampanye'), baca('masaTinjau')]);
  return Promise.all(Array.from({ length: Number(jumlah) }, async (_, no) => {
    const isi = await baca('kampanye', [BigInt(no)]);
    const bukti = await Promise.all(Array.from({ length: Number(isi[2]) }, (__, t) => baca('bukti', [BigInt(no), BigInt(t + 1)])));
    return rapikan(no, isi, masaTinjau, bukti);
  }));
}, 6000);

// Kampanye di kontrak yang ceritanya kita kenal: { nomor cerita: keadaan di kontrak }
export async function pasangan(cerita) {
  const resmi = (await semuaKampanye()).filter((r) => r.penyelenggara === PENYELENGGARA_CONTOH);
  return Object.fromEntries(cerita.flatMap((k) => {
    const r = resmi.find((x) => x.sidikCerita === sidikCerita(k));
    return r ? [[k.id, r]] : [];
  }));
}
