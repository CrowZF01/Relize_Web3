// Jadwal cerita satu hadiah, dalam detik. Dipakai bersama oleh panggung 3D dan tulisannya.
export const AWAL = { ulur: 0, lempar: 1.3, masuk: 3, putus: 5.7 };
export const TAHAP = [6.5, 9.9, 13.3];               // kapan tiap tahap mulai cair
export const PORSI_HATI = [20, 30, 50];
export const GAGAL = { goyang: 5.7, pulang: 7, sampai: 9.2 };
export const LAMA = { berhasil: 19.5, gagal: 12.6 };
export const ISI = { berhasil: 100, gagal: 62 };

const jepit = (x) => Math.min(1, Math.max(0, x));
export const halus = (x) => { const t = jepit(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const antara = (t, a, b) => halus((t - a) / (b - a));
export const lurus = (t, a, b) => jepit((t - a) / (b - a));
// Membesar sedikit melewati ukurannya, lalu kembali
export const pegas = (t, a, b) => { const x = lurus(t, a, b) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };

// Berapa persen hati yang ada di dalam kotak
export function isiKotak(t, akhir) {
  const masuk = antara(t, AWAL.masuk - 0.1, AWAL.putus - 0.2) * ISI[akhir];
  if (akhir === 'gagal') return masuk * (1 - antara(t, GAGAL.pulang, GAGAL.sampai));
  return masuk - TAHAP.reduce((n, mulai, i) => n + PORSI_HATI[i] * antara(t, mulai, mulai + 1.4), 0);
}

// Label kecil di atas proyek
export function kabar(t, akhir) {
  if (akhir === 'gagal') return t > GAGAL.goyang ? 'Never paid' : null;
  for (let i = 2; i >= 0; i--) {
    if (t >= TAHAP[i] + 1.7) return i < 2 ? 'Proof is sent' : 'Finished';
    if (t >= TAHAP[i]) return `${PORSI_HATI[i]}% ${['to start', 'to keep going', 'to finish'][i]}`;
  }
  return null;
}
