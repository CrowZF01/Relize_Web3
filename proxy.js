import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { MODE_CONTOH, SUPABASE_KUNCI, SUPABASE_URL } from './lib/konfigurasi';

// Dijalankan sebelum setiap halaman dibuka, untuk memperpanjang sesi login yang hampir habis.
export async function proxy(request) {
  let jawaban = NextResponse.next({ request });
  if (MODE_CONTOH) return jawaban;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KUNCI, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(daftar, header) {
        daftar.forEach(({ name, value }) => request.cookies.set(name, value));
        jawaban = NextResponse.next({ request });
        daftar.forEach(({ name, value, options }) => jawaban.cookies.set(name, value, options));
        Object.entries(header ?? {}).forEach(([nama, nilai]) => jawaban.headers.set(nama, nilai));
      },
    },
  });
  await supabase.auth.getClaims();
  return jawaban;
}

export const config = {
  // File statis tidak perlu dicek
  matcher: ['/((?!_next/static|_next/image|bumi/|contoh/|logo/|.*\\.(?:svg|png|jpg|json|ico|woff2)$).*)'],
};
