import { createPublicClient, createWalletClient, custom, defineChain, fallback, http, parseAbi, parseEther } from 'viem';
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

// Dicoba dulu tanpa mengirim. Kalau kontraknya akan menolak, pengunjung tahu alasannya sebelum membayar gas.
export async function kirim({ penyedia, alamat, fungsi, no, nominal = '0', saatDikirim }) {
  const { request } = await klien.simulateContract({ address: KONTRAK, abi, functionName: fungsi, args: [BigInt(no)], account: alamat, value: parseEther(nominal) });
  const dompet = createWalletClient({ account: alamat, chain: sepolia, transport: custom(penyedia) });
  const hash = await dompet.writeContract({ ...request, account: alamat, gas: undefined });
  saatDikirim?.(hash);
  const struk = await klien.waitForTransactionReceipt({ hash, timeout: 180_000 });
  if (struk.status !== 'success') throw Object.assign(new Error('reverted'), { reason: 'the project changed just before your transaction arrived' });
  return hash;
}
