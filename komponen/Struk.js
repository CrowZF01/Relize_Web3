import { tanggal, uang } from '@/lib/format';
import { linkTransaksi } from '@/lib/kontrak';
import { MODE_CONTOH } from '@/lib/konfigurasi';

// Siluet rumah, sama dengan rumah kecil di logo. Bentuk yang sama dipakai untuk memotong isinya di gaya/rinci.css.
const RUMAH = 'M125 15Q138 5 151 15L255 82Q269 91 269 107V424Q269 445 248 445H28Q7 445 7 424V107Q7 91 21 82Z';

// Rasi bintang yang digambar dari nomor struknya, jadi tiap donasi punya rasi sendiri
function rasi(nomor) {
  let benih = 2166136261;
  const acak = () => { benih = Math.imul(benih ^ (benih >>> 15), 2246822519) >>> 0; return benih / 4294967296; };
  for (const h of nomor) benih = Math.imul(benih ^ h.charCodeAt(0), 16777619) >>> 0;
  const bintang = Array.from({ length: 7 }, (_, i) => [Math.round(20 + i * 33 + acak() * 18), Math.round(10 + acak() * 58), 4 + acak() * 4]);
  const cabang = 1 + Math.floor(acak() * 4);           // satu bintang lagi yang bercabang dari rasinya
  const [x, y] = bintang[cabang];
  bintang.push([Math.round(x + 10 + acak() * 14), y > 39 ? Math.round(acak() * 14 + 4) : Math.round(acak() * 14 + 60), 4]);
  return { bintang, garis: [...bintang.slice(1, 7).map((b, i) => [bintang[i], b]), [bintang[cabang], bintang[7]]] };
}

// Struk satu donasi: rumah kecil di atas bumi malam, dengan rasi bintangnya sendiri
export default function Struk({ donasi, style, ...lain }) {
  const { bintang, garis } = rasi(donasi.tx ?? `${donasi.kode}${donasi.judul}`);
  return (
    <article className="struk" style={{ ...style, ...(donasi.warna && { '--j': donasi.warna }) }} {...lain}>
      <div className="struk-isi">
        <i className="struk-surya" aria-hidden="true" />
        <img src="/logo/relize.svg" alt="Relize" draggable="false" />
        <p className="struk-nominal">{uang(donasi.nominal)}</p>
        <p className="struk-judul">{donasi.judul}</p>
        <svg className="struk-rasi" viewBox="0 0 256 78" aria-hidden="true">
          {garis.map(([[x1, y1], [x2, y2]], i) => <line key={i} pathLength="1" style={{ '--n': i }} {...{ x1, y1, x2, y2 }} />)}
          {bintang.map(([x, y, r], i) => <path key={i} style={{ '--n': i }} transform={`translate(${x} ${y}) scale(${(r / 12).toFixed(2)})`} d="M0-12c1 7.600 4.400 11 12 12-7.600 1-11 4.400-12 12-1-7.600-4.400-11-12-12 7.600-1 11-4.400 12-12z" />)}
        </svg>
        <dl>
          <div><dt>From</dt><dd>{donasi.nama}</dd></div>
          <div><dt>Date</dt><dd>{tanggal(donasi.dibuat)}</dd></div>
          <div><dt>Receipt</dt><dd>{donasi.kode}</dd></div>
        </dl>
        {donasi.tx ? <p className="struk-contoh"><a href={linkTransaksi(donasi.tx)} target="_blank" rel="noreferrer">See it on the blockchain</a></p> : MODE_CONTOH && <p className="struk-contoh">Sample, not a real payment</p>}
        <i className="struk-kilau" aria-hidden="true" />
      </div>
      <svg className="struk-tepi" viewBox="0 0 276 452" aria-hidden="true"><path pathLength="1" d={RUMAH} /></svg>
    </article>
  );
}
