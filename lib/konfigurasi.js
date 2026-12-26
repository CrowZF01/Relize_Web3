// Alamat dan kunci publik Supabase, diisi di .env.local atau di pengaturan Vercel.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_KUNCI = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Selama belum diisi, website berjalan dalam mode contoh: bisa dilihat, tetapi belum bisa login dan berdonasi.
export const MODE_CONTOH = !SUPABASE_URL || !SUPABASE_KUNCI;

export const KATEGORI = ['Pendidikan', 'Kesehatan', 'Lingkungan', 'Kemanusiaan'];
export const METODE = ['Gopay', 'Transfer Bank', 'OVO'];
export const MIN_NOMINAL = 10_000;
export const MAKS_NOMINAL = 1_000_000_000_000;
export const LABEL_STATUS = { BERHASIL: 'Diterima', PENDING: 'Menunggu dicek', DITOLAK: 'Ditolak' };
