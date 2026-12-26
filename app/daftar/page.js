import HalamanAkun from '@/komponen/HalamanAkun';

export const metadata = { title: 'Daftar' };

export default async function Daftar({ searchParams }) {
  return <HalamanAkun jenis="daftar" parameter={await searchParams} />;
}
