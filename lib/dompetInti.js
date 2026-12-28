import { createPublicClient, createWalletClient, custom, defineChain, fallback, http, parseAbi, parseEther, parseEventLogs } from 'viem';
import { ABI, ID_RANTAI, KONTRAK, RPC } from './kontrak';
import { rapikan } from './tahap';

const abi = parseAbi(ABI);
const sepolia = defineChain({ id: ID_RANTAI, name: 'Sepolia', nativeCurrency: { name: 'SepoliaETH', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: RPC } } });
const klien = createPublicClient({ chain: sepolia, pollingInterval: 3000, transport: fallback(RPC.map((url) => http(url, { batch: true, timeout: 8000 }))) });
const baca = (functionName, args = []) => klien.readContract({ address: KONTRAK, abi, functionName, args: args.map((x) => (typeof x === 'number' ? BigInt(x) : x)) });

export async function bacaKampanye(no) {
  const [isi, masaTinjau] = await Promise.all([baca('kampanye', [no]), baca('masaTinjau')]);
  const bukti = await Promise.all(Array.from({ length: Number(isi[2]) }, (_, t) => baca('bukti', [no, t + 1])));
  return rapikan(no, isi, masaTinjau, bukti);
}

// Berapa yang pernah diberikan alamat ini, dan berapa yang masih terkunci untuknya (dalam ETH)
export async function milikSaya(no, alamat) {
  const [beri, sisa] = await Promise.all([baca('sumbangan', [no, alamat]), baca('sisaHak', [no, alamat])]);
  return { beri: Number(beri) / 1e18, sisa: Number(sisa) / 1e18 };
}

// Semua proyek di kontrak, dilihat dari satu dompet
export async function semuaUntuk(alamat) {
  const [jumlah, masaTinjau] = await Promise.all([baca('jumlahKampanye'), baca('masaTinjau')]);
  return Promise.all(Array.from({ length: Number(jumlah) }, async (_, no) => {
    const [isi, milik] = await Promise.all([baca('kampanye', [no]), milikSaya(no, alamat)]);
    return { ...rapikan(no, isi, masaTinjau), milik };
  }));
}

// Dicoba dulu tanpa mengirim. Kalau kontraknya akan menolak, pengunjung tahu alasannya sebelum membayar gas.
async function transaksi({ penyedia, alamat, fungsi, args, value, saatDikirim }) {
  const { request } = await klien.simulateContract({ address: KONTRAK, abi, functionName: fungsi, args, account: alamat, value });
  const dompet = createWalletClient({ account: alamat, chain: sepolia, transport: custom(penyedia) });
  const hash = await dompet.writeContract({ ...request, account: alamat, gas: undefined });
  saatDikirim?.(hash);
  const struk = await klien.waitForTransactionReceipt({ hash, timeout: 180_000 });
  if (struk.status !== 'success') throw Object.assign(new Error('reverted'), { reason: 'the project changed just before your transaction arrived' });
  return struk;
}

export async function kirim({ no, nominal = '0', tambahan = [], ...lain }) {
  return (await transaksi({ ...lain, args: [BigInt(no), ...tambahan], value: parseEther(nominal) })).transactionHash;
}

// Mencatat proyek baru. Nomornya dibaca dari pengumuman kontrak di dalam struk.
export async function buat({ target, batas, sidik, ...lain }) {
  const struk = await transaksi({ ...lain, fungsi: 'buatKampanye', args: [parseEther(target), BigInt(batas), sidik] });
  const [ada] = parseEventLogs({ abi, eventName: 'KampanyeDibuat', logs: struk.logs.filter((l) => l.address.toLowerCase() === KONTRAK.toLowerCase()) });
  return { no: Number(ada.args.id), tx: struk.transactionHash };
}
