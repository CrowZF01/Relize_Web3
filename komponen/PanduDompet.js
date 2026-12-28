'use client';

import { FAUCET } from '@/lib/kontrak';

// Pengganti pesan salah untuk pengunjung yang belum punya dompet: apa yang perlu disiapkan sebelum memberi.
// Di HP, dompetnya berupa aplikasi, jadi halaman ini dibuka lagi dari dalam aplikasinya.
export default function PanduDompet() {
  const hp = matchMedia('(pointer: coarse)').matches;
  const { host, pathname } = window.location;
  return (
    <div className="pandu">
      <h3>Three steps to your first gift</h3>
      <ol>
        <li><strong>Get a wallet</strong>MetaMask is free. It holds your test money, and it is your account here.<a href="https://metamask.io/download" target="_blank" rel="noreferrer">Get MetaMask</a></li>
        <li><strong>Get free test ETH</strong>Copy your address from the wallet and ask the faucet for some. It has no real value.<a href={FAUCET} target="_blank" rel="noreferrer">Open the faucet</a></li>
        {hp
          ? <li><strong>Open this page in MetaMask</strong>Then press Give again.<a href={`https://link.metamask.io/dapp/${host}${pathname}`}>Open in MetaMask</a></li>
          : <li><strong>Come back and press Give</strong>Reload this page once after installing, so it can find your wallet.</li>}
      </ol>
    </div>
  );
}
