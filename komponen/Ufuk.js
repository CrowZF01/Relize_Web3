import Rasi, { SEMUA } from './Rasi';

// Bumi malam yang terbit di bagian bawah halaman yang isinya sedikit.
// Dengan mendarat, rasi rumahnya menjadi cahaya yang turun dan menyala di bumi.
export default function Ufuk({ mendarat = false, tempat = '' }) {
  return (
    <div className="ufuk-diam" aria-hidden="true">
      <div className="bola">
        <img src="/bumi/ufuk.webp" alt="" width="2400" height="900" />
        {mendarat && (
          <>
            <div className="rasi-terbang"><Rasi nyala={SEMUA} /></div>
            <div className="turun"><i /></div>
            <div className="titik-baru"><i /><i /><i /><b /><span>{tempat}</span></div>
          </>
        )}
      </div>
    </div>
  );
}
