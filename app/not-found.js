import Pesan from '@/komponen/Pesan';

export const metadata = { title: 'Not found' };

export default function TidakDitemukan() {
  return <Pesan judul="Page not found" isi="The address is wrong, the page was removed, or you do not have access to it." />;
}
