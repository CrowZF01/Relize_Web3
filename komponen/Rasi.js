// Rasi bintang berbentuk rumah, seperti rumah kecil di logo Relize. Satu bintang untuk tiap isian formulir proyek.
export const BINTANG = { judul: [120, 42], sub_judul: [46, 100], deskripsi: [194, 100], foto: [62, 196], lokasi: [178, 196], bujur: [157, 71], target_dana: [102, 144], deadline: [138, 144], penyelenggara: [102, 196], kontak: [138, 196] };
const GARIS = [['judul', 'sub_judul'], ['judul', 'bujur'], ['bujur', 'deskripsi'], ['sub_judul', 'foto'], ['deskripsi', 'lokasi'], ['foto', 'penyelenggara'], ['lokasi', 'kontak'], ['penyelenggara', 'target_dana'], ['target_dana', 'deadline'], ['deadline', 'kontak']];
export const SEMUA = Object.keys(BINTANG);

export default function Rasi({ nyala, sibuk = false }) {
  const lengkap = nyala.length === SEMUA.length;
  return (
    <svg className={`rasi-rumah${lengkap ? ' lengkap' : ''}${sibuk ? ' sibuk' : ''}`} viewBox="0 0 240 220" aria-hidden="true">
      {GARIS.map(([a, b]) => {
        const [[x1, y1], [x2, y2]] = [BINTANG[a], BINTANG[b]];
        const ada = nyala.includes(a) && nyala.includes(b);
        return <g key={a + b}><line className="samar" {...{ x1, y1, x2, y2 }} /><line className={ada ? 'garis ada' : 'garis'} pathLength="1" {...{ x1, y1, x2, y2 }} /></g>;
      })}
      {SEMUA.map((nama) => (
        <g key={nama} className={nyala.includes(nama) ? 'bintang ada' : 'bintang'} transform={`translate(${BINTANG[nama]})`}>
          <circle className="gema" r="9" />
          <circle className="redup" r="2.400" />
          <path d="M0-10c.8 6.300 3.700 9.200 10 10-6.300.8-9.200 3.700-10 10-.8-6.300-3.700-9.200-10-10 6.300-.8 9.200-3.700 10-10z" />
        </g>
      ))}
      <circle className="matahari" cx="120" cy="13" r="8" />
    </svg>
  );
}
