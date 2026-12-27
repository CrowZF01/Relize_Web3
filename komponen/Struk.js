import { tanggal, uang } from '@/lib/format';
import { MODE_CONTOH } from '@/lib/konfigurasi';

// Struk satu donasi. Garis di bawahnya digambar dari nomor struk, jadi tiap struk berbeda.
export default function Struk({ donasi, ...lain }) {
  const garis = [...`${donasi.kode}${donasi.judul}`].map((h) => (h.charCodeAt(0) % 4) + 1);
  return (
    <article className="struk" {...lain}>
      <div className="struk-kertas">
        <img src="/logo/relize-gelap.svg" alt="Relize" draggable="false" />
        <p className="struk-nominal">{uang(donasi.nominal)}</p>
        <p className="struk-judul">{donasi.judul}</p>
        <dl>
          <div><dt>From</dt><dd>{donasi.nama}</dd></div>
          <div><dt>Date</dt><dd>{tanggal(donasi.dibuat)}</dd></div>
          <div><dt>Receipt</dt><dd>{donasi.kode}</dd></div>
        </dl>
        <div className="struk-garis" aria-hidden="true">{garis.slice(0, 34).map((l, i) => <i key={i} style={{ flexGrow: l }} />)}</div>
        {MODE_CONTOH && <p className="struk-contoh">Sample, not a real payment</p>}
      </div>
    </article>
  );
}
