import { jejakDonasi, satuKampanye } from '@/lib/data';

// Cerita dan donasi terbaru satu kampanye, untuk lembar yang terbuka di atas globe
export async function GET(_, { params }) {
  const k = await satuKampanye((await params).id);
  if (!k) return Response.json({ error: 'Project not found' }, { status: 404 });
  return Response.json({ deskripsi: k.deskripsi, rantai: k.rantai, jejak: await jejakDonasi(k.id) });
}
