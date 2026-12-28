import { kampanyeDibuka } from '@/lib/data';

export const dynamic = 'force-dynamic';
const alamat = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000';

// Hanya proyek yang benar-benar ada di kontrak
export default async function sitemap() {
  const proyek = (await kampanyeDibuka()).filter((k) => k.rantai);
  return [{ url: `${alamat}/` }, { url: `${alamat}/about` }, ...proyek.map((k) => ({ url: `${alamat}/kampanye/${k.id}` }))];
}
