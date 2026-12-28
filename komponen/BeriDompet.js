'use client';

import { FAUCET, pendek } from '@/lib/kontrak';
import Beri from './Beri';
import { pakaiTransaksi } from './pakaiTransaksi';

// Memberi sungguhan lewat dompet, ke kontrak di Sepolia
export default function BeriDompet({ judul, no, saatMemberi, saatBerubah }) {
  const { kirim } = pakaiTransaksi(no);
  async function lewatDompet(nominal, tulis) {
    const tx = await kirim('donasi', nominal, tulis);
    saatBerubah();
    return { tx, kode: pendek(tx) };
  }
  return (
    <Beri
      judul={judul}
      pilihan={['0.001', '0.005', '0.01']}
      awal="0.001"
      kirim={lewatDompet}
      saatMemberi={saatMemberi}
      sebelum={[['If the goal is missed', 'You get it back'], ['If it is reached', 'Paid in 3 stages'], ['Fee for Relize', 'None']]}
    >
      This uses test money on Sepolia, so it costs you nothing real. You need a wallet such as <a href="https://metamask.io/download" target="_blank" rel="noreferrer">MetaMask</a> and some <a href={FAUCET} target="_blank" rel="noreferrer">free test ETH</a>.
    </Beri>
  );
}
