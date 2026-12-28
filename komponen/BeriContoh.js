'use client';

import Beri from './Beri';

const tunggu = (ms) => new Promise((selesai) => { setTimeout(selesai, ms); });

// Untuk kampanye contoh yang tidak ada di kontrak. Tidak ada yang benar-benar dikirim.
export default function BeriContoh({ judul, saatMemberi }) {
  async function kirim(_, tulis) {
    tulis('Confirm in your wallet…');
    await tunggu(1100);
    tulis('Putting it in the locked box…');
    await tunggu(1500);
    return { kode: 'SAMPLE' };
  }
  return (
    <Beri judul={judul} pilihan={['0.01', '0.05', '0.1']} awal="0.05" kirim={kirim} saatMemberi={saatMemberi} sebelum={[['If the goal is missed', 'You get it back'], ['Fee for Relize', 'None']]}>
      This is a sample project. You can try the button, but nothing is really sent.
    </Beri>
  );
}
