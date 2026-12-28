// Bukti disimpan di IPFS. Alamat file di IPFS dibuat dari isinya, jadi sidik jari 32 byte di kontrak
// cukup untuk menemukan buktinya lagi, dan isinya tidak bisa diganti diam-diam.
const UMUM = 'https://gateway.pinata.cloud';
export const GERBANG = process.env.NEXT_PUBLIC_GERBANG_IPFS?.replace(/\/+$/, '') || UMUM;
export const BATAS = { foto: 8, ukuranFoto: 3_000_000, ukuranVideo: 40_000_000, cerita: 600 };

const ABJAD = 'abcdefghijklmnopqrstuvwxyz234567';
export const alamatIpfs = (cid) => `${GERBANG}/ipfs/${cid}`;
export const cidSah = (cid) => typeof cid === 'string' && /^baf[a-z2-7]{50,60}$/.test(cid);

// Mengambil satu file kecil. Kalau gateway sendiri tidak menjawab, dicoba lewat gateway umum.
// Isinya dihitung ulang, jadi gateway mana pun tidak bisa memberi file yang berbeda.
export async function ambilIpfs(cid, sidik, tunggu = 20_000) {
  let galat;
  for (const gerbang of new Set([GERBANG, UMUM])) {
    try {
      const jawaban = await fetch(`${gerbang}/ipfs/${cid}`, { signal: AbortSignal.timeout(tunggu) });
      if (!jawaban.ok) throw new Error(jawaban.status);
      const isi = await jawaban.arrayBuffer();
      if (await sidik256(isi) !== sidik) throw new Error('beda');
      return isi;
    } catch (e) { galat = e; }
  }
  throw galat;
}

export async function sidik256(isi) {
  const hasil = await crypto.subtle.digest('SHA-256', isi);
  return `0x${[...new Uint8Array(hasil)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

// Sidik jari sha-256 menjadi alamat IPFS (CIDv1, untuk satu file kecil yang utuh)
export function cidDariSidik(sidik) {
  const byte = [0x01, 0x55, 0x12, 0x20, ...sidik.slice(2).match(/../g).map((x) => Number.parseInt(x, 16))];
  let [teks, sisa, bit] = ['b', 0, 0];
  for (const b of byte) {
    sisa = (sisa << 8) | b;
    bit += 8;
    while (bit >= 5) { bit -= 5; teks += ABJAD[(sisa >> bit) & 31]; }
    sisa &= (1 << bit) - 1;
  }
  return bit ? teks + ABJAD[(sisa << (5 - bit)) & 31] : teks;
}

// Yang ditandatangani penyelenggara sebelum mengunggah. Dibuat sama persis di browser dan di server.
export const pesanUnggah = (no, tahap, waktu) => `Relize: upload proof\nProject: ${no}\nStage: ${tahap}\nTime: ${waktu}\n\nThis only proves that you run the project. It is free and moves no money.`;
