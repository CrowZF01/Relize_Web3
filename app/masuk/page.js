import HalamanAkun from '@/komponen/HalamanAkun';

export const metadata = { title: 'Masuk' };

export default async function Masuk({ searchParams }) {
  return <HalamanAkun jenis="masuk" parameter={await searchParams} />;
}
