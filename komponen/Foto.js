import { ViewTransition } from 'react';
import { urlFoto } from '@/lib/format';

// Foto dengan id yang sama akan bergerak halus dari kartu di beranda ke sampul halaman kampanye
export default function Foto({ kampanye, alt = '', bingkai = '', ...lain }) {
  const gambar = <img src={urlFoto(kampanye.gambar)} alt={alt} {...lain} />;
  return (
    <ViewTransition name={`foto-${kampanye.id}`} share="foto" default="none">
      {bingkai ? <div className={bingkai}>{gambar}</div> : gambar}
    </ViewTransition>
  );
}
