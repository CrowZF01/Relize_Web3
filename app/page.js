import Link from 'next/link';
import '@/gaya/beranda.css';
import Bingkai from '@/komponen/Bingkai';
import Cari from '@/komponen/Cari';
import Dunia from '@/komponen/Dunia';
import Foto from '@/komponen/Foto';
import Jejak from '@/komponen/Jejak';
import Perjalanan from '@/komponen/Perjalanan';
import Progres from '@/komponen/Progres';
import Riwayat from '@/komponen/Riwayat';
import { akunSaya, jejakDonasi, kampanyeDibuka, riwayatSaya } from '@/lib/data';
import { persenDana, rupiah, tanggal } from '@/lib/format';
import { bacaFilter, saring, tautan } from '@/lib/saring';

export default async function Beranda({ searchParams }) {
  const parameter = await searchParams;
  const [akun, semua, jejak] = await Promise.all([akunSaya(), kampanyeDibuka(), jejakDonasi()]);
  const riwayat = parameter.riwayat && akun?.peran === 'donatur' ? await riwayatSaya() : null;

  const filter = bacaFilter(parameter);
  const daftar = saring(semua, filter, parameter.hal);
  const lokasi = [...new Set(semua.map((k) => k.lokasi))];
  const total = semua.reduce((n, k) => n + k.dana_terkumpul, 0);

  // Planet memuat paling banyak 16 kampanye, dimulai dari yang paling cepat berakhir
  const diPlanet = semua.slice(0, 16).map((k) => ({
    id: k.id, judul: k.judul, lokasi: k.lokasi, kategori: k.kategori, persen: persenDana(k), target: rupiah(k.target_dana),
  }));
  const koin = Number(parameter.koin) || 0;

  return (
    <Bingkai kelas="beranda">
      <main>
        <Dunia
          key={diPlanet.map((k) => k.id).join()}
          kampanye={diPlanet}
          koin={koin}
          pesan={koin && akun ? 'Donasimu terkirim! Pengelola akan mengecek bukti transfermu.' : null}
        >
          <h1>Langkah kecil, <br />dampak besar</h1>
          <p>{rupiah(total)} sudah terkumpul untuk {semua.length} kampanye. Setiap bangunan tumbuh seiring dananya.</p>
        </Dunia>

        <section className="isi" id="kampanye">
          <Cari filter={filter} />
          <div className="kepala-daftar">
            <h2>{daftar.jumlah} kampanye menunggu bantuanmu</h2>
            <div className="urutan" role="group" aria-label="Urutkan">
              {[['deadline', 'Segera berakhir'], ['target', 'Target terkecil']].map(([urut, label]) => (
                <Link key={urut} href={tautan({ ...filter, urut })} scroll={false} aria-current={filter.urut === urut || undefined}>{label}</Link>
              ))}
            </div>
          </div>

          <div className="daftar">
            {daftar.isi.map((k) => (
              <article className="kampanye" key={k.id}>
                <Foto kampanye={k} loading="lazy" />
                <p className="persen">{persenDana(k)}%</p>
                <div className="isi-kartu">
                  <p>{k.kategori} di {k.lokasi}</p>
                  <h3><Link href={`/kampanye/${k.id}`}>{k.judul}</Link></h3>
                  <p className="ringkas">{k.sub_judul}</p>
                  <Progres kampanye={k} />
                  <p className="angka">
                    <span><strong>{rupiah(k.dana_terkumpul)}</strong> dari {rupiah(k.target_dana)}</span>
                    <span>Sampai {tanggal(k.deadline)}</span>
                  </p>
                </div>
              </article>
            ))}
            {daftar.jumlah === 0 && (
              <div className="kosong">
                <p>Tidak ada kampanye yang cocok dengan pencarianmu.</p>
                <Link className="tombol tombol-gelap" href="/" scroll={false}>Tampilkan semua kampanye</Link>
              </div>
            )}
          </div>

          {daftar.jumlahHalaman > 1 && (
            <nav className="halaman" aria-label="Halaman">
              {Array.from({ length: daftar.jumlahHalaman }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={`${tautan(filter, n)}#kampanye`} aria-current={n === daftar.halaman ? 'page' : undefined}>{n}</Link>
              ))}
            </nav>
          )}
        </section>

        {semua.length > 0 && <Perjalanan jumlah={semua.length} lokasi={lokasi} />}

        {jejak.length > 0 && (
          <section className="bagian-jejak">
            <div className="isi">
              <h2>Jejak donasi</h2>
              <p>Donasi terbaru yang sudah dicek dan diterima pengelola. Nama donatur disamarkan.</p>
              <Jejak isi={jejak} denganJudul />
            </div>
          </section>
        )}
      </main>
      {riwayat && <Riwayat donasi={riwayat} />}
    </Bingkai>
  );
}
