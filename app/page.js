import '@/gaya/beranda.css';
import '@/gaya/bumi.css';
import '@/gaya/rinci.css';
import Bingkai from '@/komponen/Bingkai';
import Bumi from '@/komponen/Bumi';
import DaftarKampanye from '@/komponen/DaftarKampanye';
import JalanDana from '@/komponen/JalanDana';
import Jejak from '@/komponen/Jejak';
import Riwayat from '@/komponen/Riwayat';
import { akunSaya, jejakDonasi, kampanyeDibuka, riwayatSaya } from '@/lib/data';
import { persenDana, urlFoto } from '@/lib/format';
import { LEWAT_KONTRAK, MODE_CONTOH } from '@/lib/konfigurasi';
import { bacaFilter } from '@/lib/saring';

const MAKS_DI_GLOBE = 120;

export default async function Beranda({ searchParams }) {
  const parameter = await searchParams;
  const [akun, semua, jejak] = await Promise.all([akunSaya(), kampanyeDibuka(), jejakDonasi()]);
  const riwayat = parameter.riwayat && akun?.peran === 'donatur' ? await riwayatSaya() : null;

  // Ceritanya tidak ikut dikirim, karena baru diambil saat kampanyenya dibuka
  const ringkas = semua.map(({ deskripsi, ...k }) => ({ ...k, foto: urlFoto(k.gambar), persen: persenDana(k) }));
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

        <section className="isi" id="projects">
          <DaftarKampanye kampanye={ringkas} filterAwal={bacaFilter(parameter)} />
        </section>

        <section className="isi cara" id="how">
          <h2>Where your gift goes</h2>
          <p>{LEWAT_KONTRAK ? 'The rules sit in a smart contract, so they work the same way for every project.' : 'Every gift follows the same three steps.'}</p>
          <JalanDana />
        </section>

        {jejak.length > 0 && (
          <section className="isi">
            <h2>Latest gifts</h2>
            <p className="ket-jejak">{MODE_CONTOH ? 'Sample gifts, to show how the public trail looks.' : 'Gifts that were checked and accepted. Donor names are partly hidden.'}</p>
            <Jejak isi={jejak} denganJudul />
          </section>
        )}
      </main>
      {riwayat && <Riwayat donasi={riwayat} />}
    </Bingkai>
  );
}
