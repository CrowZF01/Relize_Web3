import { KONTRAK, RPC } from './kontrak';

// Bertanya ke kontrak tanpa mengirim apa pun: "kalau alamat ini memanggil fungsi ini, apa jawabanmu?"
// Tidak butuh dompet dan tidak ada biaya. Hasilnya pesan penolakan dari kontrak, atau null kalau tidak terjawab.
export const FUNGSI = { cairkan: '0x54450711', ubahTarget: '0xccf7ab27' };

export async function tanyaKontrak(fungsi, no, dari) {
  const data = FUNGSI[fungsi] + no.toString(16).padStart(64, '0');
  let isi = null;
  for (const url of RPC) {
    const jawaban = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ from: dari, to: KONTRAK, data }, 'latest'] }),
      signal: AbortSignal.timeout(6000),
    }).then((r) => r.json()).catch(() => null);
    if (jawaban && 'result' in jawaban) return null;   // tidak ditolak, jadi bukan jawaban yang kita cari
    isi = [jawaban?.error?.data, jawaban?.error?.data?.data].find((x) => typeof x === 'string') ?? null;
    if (isi !== null) break;                           // selain itu gangguan jaringan: coba server berikutnya
  }
  if (isi === null) return null;
  // Isi penolakan: 4 byte penanda, letak teks, panjang teks, lalu teksnya
  if (!isi.startsWith('0x08c379a0')) return '';
  const panjang = Number(`0x${isi.slice(74, 138)}`);
  return isi.slice(138, 138 + panjang * 2).match(/../g).map((x) => String.fromCharCode(Number(`0x${x}`))).join('');
}
