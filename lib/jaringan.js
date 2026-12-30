import { defineChain, fallback, http } from 'viem';
import { ID_RANTAI, RPC } from './kontrak';

const sepolia = defineChain({
  id: ID_RANTAI,
  name: 'Sepolia',
  nativeCurrency: { name: 'SepoliaETH', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: RPC } },
  contracts: { multicall3: { address: '0xcA11bde05977b3631167028862bE2a173976CA11' } },
});

// Pertanyaan yang datang bersamaan digabung menjadi satu, karena server gratis menolak kalau ditanya terlalu sering.
// Server yang tidak menjawab dilewati, lalu yang berikutnya dicoba.
export const jaringan = (timeout) => ({
  chain: sepolia,
  batch: { multicall: { batchSize: 8192 } },
  transport: fallback(RPC.map((url) => http(url, { timeout }))),
});
