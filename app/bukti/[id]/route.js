import { NextResponse } from 'next/server';
import { MODE_CONTOH } from '@/lib/konfigurasi';
import { supabaseServer } from '@/lib/supabase/server';

// Membuka bukti transfer lewat tautan sementara yang berlaku satu menit.
// Database hanya memberi tautan itu kepada pengelola kampanye yang menerima donasinya.
export async function GET(_request, { params }) {
  const tidakAda = new NextResponse('Bukti tidak ditemukan, atau kamu tidak punya akses.', { status: 404 });
  const { id } = await params;
  if (MODE_CONTOH || !/^\d{1,15}$/.test(id)) return tidakAda;

  const supabase = await supabaseServer();
  const { data: bukti } = await supabase.rpc('bukti_donasi', { id_donasi: Number(id) });
  if (!bukti) return tidakAda;
  const { data } = await supabase.storage.from('bukti').createSignedUrl(bukti, 60);
  if (!data) return tidakAda;
  return NextResponse.redirect(data.signedUrl, { headers: { 'Cache-Control': 'private, no-store' } });
}
