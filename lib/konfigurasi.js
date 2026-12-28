// Alamat dan kunci publik Supabase, diisi di .env.local atau di pengaturan Vercel.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_KUNCI = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Selama belum diisi, website berjalan dalam mode contoh: bisa dilihat, tetapi belum bisa login dan berdonasi.
export const MODE_CONTOH = !SUPABASE_URL || !SUPABASE_KUNCI;

// true: angka dalam ETH, dan halaman menjelaskan aturan kontrak (kontrak/RelizeV2.sol).
// false: angka dalam rupiah, dan donasi lewat transfer yang dicek pengelola.
// Di mode contoh, kampanye yang sudah ada di Sepolia (lib/kontrak.js) memakai uang testnet. Sisanya hanya contoh.
export const LEWAT_KONTRAK = MODE_CONTOH;

// Kategori disimpan dalam bahasa Indonesia di database, dan ditampilkan dalam bahasa Inggris
export const LABEL_KATEGORI = { Pendidikan: 'Education', Kesehatan: 'Health', Lingkungan: 'Environment', Kemanusiaan: 'Humanitarian' };
export const WARNA_KATEGORI = { Pendidikan: '#79b1ff', Kesehatan: '#ff86a0', Lingkungan: '#58e0a0', Kemanusiaan: '#ffc061' };
export const KATEGORI = Object.keys(LABEL_KATEGORI);

export const METODE = ['Gopay', 'Transfer Bank', 'OVO'];
export const LABEL_METODE = { Gopay: 'GoPay', 'Transfer Bank': 'Bank transfer', OVO: 'OVO' };
export const MIN_NOMINAL = 10_000;
export const MAKS_NOMINAL = 1_000_000_000_000;
export const LABEL_STATUS = { BERHASIL: 'Accepted', PENDING: 'Waiting for a check', DITOLAK: 'Rejected' };
