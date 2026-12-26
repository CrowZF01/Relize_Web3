import { NextResponse } from 'next/server';
import { MODE_CONTOH } from '@/lib/konfigurasi';
import { supabaseServer } from '@/lib/supabase/server';

// Tujuan tautan konfirmasi email dari Supabase
export async function GET(request) {
  const kode = request.nextUrl.searchParams.get('code');
  if (!MODE_CONTOH && kode) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(kode);
    if (!error) return NextResponse.redirect(new URL('/', request.url));
  }
  return NextResponse.redirect(new URL('/masuk?gagal=1', request.url));
}
