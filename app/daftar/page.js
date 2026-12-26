import HalamanAkun from '@/komponen/HalamanAkun';

export const metadata = { title: 'Create an account' };

export default async function Daftar({ searchParams }) {
  return <HalamanAkun jenis="daftar" parameter={await searchParams} />;
}
