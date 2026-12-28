import '@/gaya/beranda.css';
import '@/gaya/bumi.css';
import '@/gaya/rinci.css';
import '@/gaya/cerita.css';
import Link from 'next/link';
import AlurHadiah from '@/komponen/AlurHadiah';
import Bingkai from '@/komponen/Bingkai';
import Bukti from '@/komponen/Bukti';
import Bumi from '@/komponen/Bumi';
import CobaCurang from '@/komponen/CobaCurang';
import DaftarKampanye from '@/komponen/DaftarKampanye';
import LangitLatar from '@/komponen/LangitLatar';
import JalanDana from '@/komponen/JalanDana';
import Pengamat from '@/komponen/Pengamat';
import Penutup from '@/komponen/Penutup';
import Riwayat from '@/komponen/Riwayat';
import { akunSaya, jejakDonasi, kampanyeDibuka, riwayatSaya } from '@/lib/data';
import { persenDana, urlFoto } from '@/lib/format';
import { LEWAT_KONTRAK, WARNA_KATEGORI } from '@/lib/konfigurasi';
import { keadaan } from '@/lib/tahap';
import { bacaFilter } from '@/lib/saring';
import Nyala from '@/komponen/Nyala';

const MAKS_DI_GLOBE = 120;

// Angka untuk bagian bukti, dihitung dari kampanye yang sedang dibuka
function angkaBukti(semua, asli = false) {
  const total = semua.reduce((n, k) => n + Number(k.dana_terkumpul), 0);
  const tercapai = semua.filter((k) => k.dana_terkumpul >= k.target_dana).length;
  return [
    LEWAT_KONTRAK ? { label: 'given so far', nilai: total, desimal: 4, akhiran: ' ETH' } : { label: 'given so far', nilai: total, awalan: 'Rp', lebar: true },
    { label: asli ? 'projects on the blockchain' : 'projects open now', nilai: semua.length },
    ...(LEWAT_KONTRAK
      ? [{ label: 'taken by Relize as a fee', nilai: 0, akhiran: '%' }, { label: 'people at Relize who can touch the money', nilai: 0 }]
      : [{ label: tercapai === 1 ? 'project reached its goal' : 'projects reached their goal', nilai: tercapai }]),
  ];
}

export default async function Beranda({ searchParams }) {
  const parameter = await searchParams;
  const [akun, semua, jejak] = await Promise.all([akunSaya(), kampanyeDibuka(), jejakDonasi()]);
  const diRantai = semua.filter((k) => k.rantai);
  const riwayat = parameter.riwayat && akun?.peran === 'donatur' ? await riwayatSaya() : null;

  // Ceritanya tidak ikut dikirim, karena baru diambil saat kampanyenya dibuka
  const ringkas = semua.map(({ deskripsi, ...k }) => ({ ...k, foto: urlFoto(k.gambar, true), fotoHd: urlFoto(k.gambar), persen: persenDana(k) }));
  const diGlobe = ringkas.slice(0, MAKS_DI_GLOBE);
  const koin = Number(parameter.koin) || 0;

  return (
    <Bingkai kelas="beranda">
      <main>
        <Bumi
          key={diGlobe.map((k) => k.id).join()}
          kampanye={diGlobe}
          fokus={koin || Number(parameter.di) || 0}
          peran={akun?.peran}
          pesan={koin && akun ? 'Your gift is sent. The organiser will check your proof of transfer.' : null}
        />

        <div className="bawah-bumi">
          <div className="langit-beranda"><LangitLatar lengket /></div>
          <section className="isi" id="projects">
            <DaftarKampanye kampanye={ringkas} filterAwal={bacaFilter(parameter)} />
          </section>

          <section className="isi cara" id="how">
            <Nyala teks="Where your gift goes" />
            <p className="pengantar" data-muncul="" style={{ '--i': 1 }}>{LEWAT_KONTRAK ? 'Follow one gift from start to finish. There are only two ways it can end.' : 'Every gift follows the same three steps.'}</p>
            {LEWAT_KONTRAK ? <AlurHadiah /> : <JalanDana />}
          </section>

          {jejak.length > 0 && (
            <section className="isi" id="proof">
              <Bukti contoh={jejak.map((j) => ({ ...j, warna: WARNA_KATEGORI[semua.find((k) => k.id === j.kampanye_id)?.kategori] }))} angka={angkaBukti(semua)} angkaAsli={angkaBukti(diRantai, true)} kampanye={diRantai.map((k) => ({ id: k.id, no: k.rantai.no, judul: k.judul, warna: WARNA_KATEGORI[k.kategori] }))} />
            </section>
          )}

          {LEWAT_KONTRAK && (
            <section className="isi" id="trust">
              <Nyala teks="Go on, try to cheat" />
              <p className="pengantar" data-muncul="" style={{ '--i': 1 }}>A locked box is only worth something if it stays shut. Here are four tricks, played against the rules of our contract.</p>
              <CobaCurang sasaran={semua.find((k) => k.rantai && keadaan(k.rantai) === 'menggalang')?.rantai} terkunci={semua.reduce((n, k) => n + (k.rantai?.saldo ?? 0), 0)} />
              <p className="jujur" data-muncul=""><strong>What the box cannot do:</strong> it cannot tell whether a photo is honest. That is why you get time to look at the proof, and why half of the money waits until the last stage. <Link href="/about">Read what else it cannot do</Link></p>
            </section>
          )}

          <Penutup />
        </div>
        <Pengamat />
      </main>
      {riwayat && <Riwayat donasi={riwayat} />}
    </Bingkai>
  );
}
