'use client';

import { useCallback, useState } from 'react';
import { inti, pesanGalat, sambungkan } from '@/lib/dompet';

// Mengirim satu transaksi ke kontrak: sambungkan dompet, minta persetujuan, lalu tunggu sampai tercatat.
export function pakaiTransaksi(no) {
  const [langkah, setLangkah] = useState(null);
  const [galat, setGalat] = useState(null);

  const kirim = useCallback(async (fungsi, nominal, tulis = setLangkah, tambahan = []) => {
    try {
      tulis('Open your wallet…');
      const [dompet, { kirim: lewatKontrak }] = await Promise.all([sambungkan(), inti()]);
      tulis('Confirm in your wallet…');
      return await lewatKontrak({ ...dompet, fungsi, no, nominal, tambahan, saatDikirim: () => tulis('Waiting for Sepolia, about 15 seconds…') });
    } catch (e) {
      throw Object.assign(new Error(e.message), { pesan: pesanGalat(e), tanpaDompet: e.kode === 'tanpa-dompet' });
    }
  }, [no]);

  // Untuk tombol biasa: pesan salahnya disimpan di sini
  const jalankan = useCallback(async (fungsi) => {
    setGalat(null);
    try { return await kirim(fungsi); } catch (e) { setGalat(e.pesan); return null; } finally { setLangkah(null); }
  }, [kirim]);

  return { langkah, galat, kirim, jalankan };
}
