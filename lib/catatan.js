import { KONTRAK, PENJELAJAH, pendek } from './kontrak';

// Membaca catatan donasi dari Blockscout. Dijalankan di browser pengunjung, karena Blockscout menolak permintaan
// dari server, dan jaringan gratis hanya menyimpan catatan beberapa hari terakhir.
const DONASI_MASUK = '0xc6fd23dfea48b0ed1a52897695a1017e64bdef10e568187c28a0d74d5cb4eba7';
const ambil = (alamat) => fetch(`${PENJELAJAH}/api/v2${alamat}`, { signal: AbortSignal.timeout(8000) });
const sama = (a, b) => a?.toLowerCase() === b.toLowerCase();

function donasi(x) {
  if (x.topics[0] !== DONASI_MASUK) return [];
  return [{
    id: `${x.transaction_hash}-${x.index}`, tx: x.transaction_hash, kode: pendek(x.transaction_hash), dibuat: x.block_timestamp,
    no: Number(x.topics[1]), nama: pendek(`0x${x.topics[2].slice(-40)}`), nominal: Number(BigInt(x.data)) / 1e18,
  }];
}

// Donasi terbaru ke semua kampanye. Hasilnya dipakai bersama selama 10 detik.
let simpanan = { waktu: 0, isi: null };
export function donasiTerbaru() {
  if (Date.now() - simpanan.waktu > 10_000) {
    const isi = ambil(`/addresses/${KONTRAK}/logs`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then((j) => j.items.flatMap(donasi));
    simpanan = { waktu: Date.now(), isi };
    isi.catch(() => { simpanan = { waktu: 0, isi: null }; });
  }
  return simpanan.isi;
}

// Mengecek satu nomor transaksi: donasi ke Relize, hal lain di kontrak ini, bukan ke sini, atau tidak ada.
// Yang dibaca catatan kontraknya, bukan tujuan transaksinya, karena dompet bisa mengirim lewat perantara (MetaMask Smart Account).
export async function cekTransaksi(hash) {
  if (!/^0x[0-9a-fA-F]{64}$/.test(hash)) return { jenis: 'rusak' };
  try {
    const [catatan, transaksi] = await Promise.all([ambil(`/transactions/${hash}/logs`), ambil(`/transactions/${hash}`)]);
    if (transaksi.status === 404) return { jenis: 'kosong' };
    if (!catatan.ok || !transaksi.ok) return { jenis: 'putus' };
    const milik = (await catatan.json()).items.filter((x) => sama(x.address.hash, KONTRAK));
    const [ada] = milik.flatMap(donasi);
    if (ada) return { jenis: 'ada', ...ada };
    const t = await transaksi.json();
    return { jenis: milik.length || sama(t.to?.hash, KONTRAK) || sama(t.created_contract?.hash, KONTRAK) ? 'lain' : 'tidak' };
  } catch {
    return { jenis: 'putus' };
  }
}
