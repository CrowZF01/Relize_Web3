import { persenDana } from '@/lib/format';

export default function Progres({ kampanye }) {
  return <div className="progres"><span style={{ width: `${persenDana(kampanye)}%` }} /></div>;
}
