import { KONTRAK, RPC } from './kontrak';

// Bertanya ke kontrak tanpa mengirim apa pun: "kalau alamat ini memanggil fungsi ini, apa jawabanmu?"
// Tidak butuh dompet dan tidak ada biaya. Hasilnya pesan penolakan dari kontrak, atau null kalau tidak terjawab.
export const FUNGSI = { cairkan: '0x54450711', ubahTarget: '0xccf7ab27' };

export async function tanyaKontrak(fungsi, no, dari) {
  const data = FUNGSI[fungsi] + no.toString(16).padStart(64, '0');
  const jawaban = await fetch(RPC[0], {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ from: dari, to: KONTRAK, data }, 'latest'] }),
    signal: AbortSignal.timeout(6000),
  }).then((r) => r.json());
  if (!jawaban.error) return null;                     // tidak ditolak, jadi bukan jawaban yang kita cari
  // Isi penolakan: 4 byte penanda, letak teks, panjang teks, lalu teksnya
  const isi = [jawaban.error.data, jawaban.error.data?.data].find((x) => typeof x === 'string') ?? null;
  if (isi === null) return null;                       // gangguan jaringan, bukan jawaban kontrak
  if (!isi.startsWith('0x08c379a0')) return '';
  const panjang = Number(`0x${isi.slice(74, 138)}`);
  return isi.slice(138, 138 + panjang * 2).match(/../g).map((x) => String.fromCharCode(Number(`0x${x}`))).join('');
}
