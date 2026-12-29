// Membaca keadaan satu kampanye di kontrak. Aturannya sama dengan kontrak/RelizeV3.sol.
export const PORSI = [20, 30, 50];
export const SISA = [100, 80, 50, 0];              // persen yang masih terkunci setelah 0, 1, 2, dan 3 tahap cair
const HARI = 86_400_000;
const eth = (wei) => Number(wei) / 1e18;

// Jawaban kontrak menjadi angka biasa: ETH dan milidetik
export function rapikan(no, isi, masaTinjau, bukti = []) {
  const [penyelenggara, batasWaktu, tahap, waktuCair, waktuBukti, dibatalkan, target, terkumpul, masihIkut, saldo, sidikCerita] = isi;
  return {
    no, penyelenggara, tahap: Number(tahap), dibatalkan, sidikCerita, bukti, dibaca: Date.now(),
    batas: Number(batasWaktu) * 1000, waktuCair: Number(waktuCair) * 1000, waktuBukti: Number(waktuBukti) * 1000, masaTinjau: Number(masaTinjau) * 1000,
    target: eth(target), terkumpul: eth(terkumpul), masihIkut: eth(masihIkut), saldo: eth(saldo),
    berhenti: masihIkut * 2n < terkumpul,              // lebih dari separuh hadiahnya sudah diambil kembali
  };
}

export function keadaan(r, kini = Date.now()) {
  if (r.dibatalkan) return 'batal';
  if (r.tahap === 0) {
    if (r.terkumpul >= r.target) return kini >= r.batas + 30 * HARI ? 'hangus' : 'tercapai';
    return kini >= r.batas ? 'gagal' : 'menggalang';
  }
  if (r.tahap === 3) return 'selesai';
  if (r.berhenti) return 'berhenti';
  if (r.waktuBukti) return kini >= r.waktuBukti + r.masaTinjau ? 'siap' : 'ditinjau';
  return kini >= r.waktuCair + 60 * HARI ? 'telat' : 'bekerja';
}

export const bolehMemberi = (r, kini = Date.now()) => r.tahap === 0 && !r.dibatalkan && kini < r.batas;
export const bolehKeluar = (r, kini) => ['batal', 'berhenti', 'gagal', 'hangus', 'ditinjau', 'siap', 'telat'].includes(keadaan(r, kini)) && r.tahap < 3;
export const bolehCair = (r, kini) => ['tercapai', 'siap'].includes(keadaan(r, kini));

// Jumlah yang cair di tahap berikutnya
export const cairBerikut = (r) => (r.tahap === 2 ? r.saldo : (r.masihIkut * PORSI[r.tahap]) / 100);

// Contoh hasil: 42 min, 3 h 5 min, 6 days
export function lama(ms) {
  const menit = Math.max(1, Math.ceil(ms / 60_000));
  if (menit < 60) return `${menit} min`;
  if (menit < 48 * 60) return `${Math.floor(menit / 60)} h${menit % 60 ? ` ${menit % 60} min` : ''}`;
  return `${Math.round(menit / 1440)} days`;
}
