'use client';

import { useSyncExternalStore } from 'react';
import { ID_RANTAI, PENJELAJAH, RPC } from './kontrak';

// Dompet pengunjung (MetaMask dan sejenisnya). viem baru diunduh saat benar-benar dibutuhkan.
export const inti = () => import('./dompetInti');

let penyedia = null;
let keadaan = { alamat: null };
const KOSONG = { alamat: null };
const pendengar = new Set();
const ubah = (baru) => { keadaan = { ...keadaan, ...baru }; pendengar.forEach((f) => f()); };

// Dompet memperkenalkan dirinya lewat EIP-6963. MetaMask didahulukan kalau ada beberapa.
function cari() {
  if (penyedia) return Promise.resolve(penyedia);
  return new Promise((selesai) => {
    const ada = [];
    const catat = (ev) => ada.push(ev.detail);
    window.addEventListener('eip6963:announceProvider', catat);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    setTimeout(() => {
      window.removeEventListener('eip6963:announceProvider', catat);
      penyedia = (ada.find((x) => x.info?.rdns === 'io.metamask') ?? ada[0])?.provider ?? window.ethereum ?? null;
      penyedia?.on?.('accountsChanged', ([alamat]) => ubah({ alamat: alamat ?? null }));
      selesai(penyedia);
    }, 120);
  });
}

// Yang sudah pernah mengizinkan langsung dikenali lagi, tanpa memunculkan jendela dompet
let sudahDicek = false;
async function kenali() {
  if (sudahDicek) return;
  sudahDicek = true;
  const p = await cari();
  const [alamat] = (await p?.request({ method: 'eth_accounts' }).catch(() => [])) ?? [];
  if (alamat) ubah({ alamat });
}

export function pakaiDompet() {
  return useSyncExternalStore((f) => { pendengar.add(f); kenali(); return () => pendengar.delete(f); }, () => keadaan, () => KOSONG);
}

const galat = (kode) => Object.assign(new Error(kode), { kode });

export async function sambungkan() {
  const p = await cari();
  if (!p) throw galat('tanpa-dompet');
  const [alamat] = await p.request({ method: 'eth_requestAccounts' });
  const rantai = `0x${ID_RANTAI.toString(16)}`;
  if (await p.request({ method: 'eth_chainId' }) !== rantai) {
    try {
      await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: rantai }] });
    } catch (e) {
      if (e.code !== 4902 && e.data?.originalError?.code !== 4902) throw e;
      await p.request({ method: 'wallet_addEthereumChain', params: [{ chainId: rantai, chainName: 'Sepolia', nativeCurrency: { name: 'SepoliaETH', symbol: 'ETH', decimals: 18 }, rpcUrls: RPC, blockExplorerUrls: [PENJELAJAH] }] });
    }
  }
  ubah({ alamat });
  return { penyedia: p, alamat };
}

// Membuka pilihan akun di dompet. Mengganti akun di MetaMask saja belum cukup: akun barunya juga harus diizinkan untuk situs ini.
export async function gantiAkun() {
  const p = await cari();
  if (!p) throw galat('tanpa-dompet');
  await p.request({ method: 'wallet_requestPermissions', params: [{ eth_accounts: {} }] });
  const [alamat] = await p.request({ method: 'eth_accounts' });
  ubah({ alamat: alamat ?? null });
}

// Tanda tangan gratis, hanya untuk membuktikan pemilik dompetnya
export async function tandaTangani(pesan) {
  try {
    const { penyedia: p, alamat } = await sambungkan();
    const hex = `0x${[...new TextEncoder().encode(pesan)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
    return await p.request({ method: 'personal_sign', params: [hex, alamat] });
  } catch (e) {
    throw Object.assign(new Error(e.message), { pesan: pesanGalat(e) });
  }
}

// Pesan yang bisa dipahami orang awam
export function pesanGalat(e) {
  const semua = [];
  for (let x = e; x && semua.length < 8; x = x.cause) semua.push(x);
  const kode = semua.map((x) => x.kode ?? x.code);
  const teks = semua.map((x) => `${x.name} ${x.shortMessage ?? x.message}`).join(' ');
  const alasan = semua.map((x) => x.reason ?? x.data?.args?.[0]).find((x) => typeof x === 'string');
  if (kode.includes('tanpa-dompet')) return 'You need a wallet first.';
  if (kode.includes(4001) || /User rejected|denied/i.test(teks)) return 'You closed the wallet, so nothing was sent.';
  if (kode.includes(-32002)) return 'Your wallet is already waiting for you. Open it to continue.';
  if (/insufficient funds|exceeds the balance/i.test(teks)) return 'There is not enough test ETH in your wallet.';
  if (alasan) return `The contract said no: ${alasan}.`;
  if (/HttpRequest|RpcRequest|LimitExceeded|rate limit|Timeout|fetch|load chunk/i.test(teks)) return 'We could not reach the network, and nothing was sent. Please try again in a moment.';
  return 'Something went wrong, and nothing was sent. Please try again.';
}
