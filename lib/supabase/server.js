import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { SUPABASE_KUNCI, SUPABASE_URL } from '../konfigurasi';

// Klien Supabase untuk dipakai di server, memakai sesi login pengunjung yang sedang membuka halaman.
export async function supabaseServer() {
  const toples = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KUNCI, {
    cookies: {
      getAll: () => toples.getAll(),
      setAll(daftar) {
        try {
          daftar.forEach(({ name, value, options }) => toples.set(name, value, options));
        } catch {
          // Halaman biasa tidak boleh menulis cookie. Sesi diperbarui oleh proxy.js.
        }
      },
    },
  });
}
