import { masihDibuka, tanggal, uang } from '@/lib/format';
import { LEWAT_KONTRAK } from '@/lib/konfigurasi';

function keadaan(k) {
  if (!k) return ['Your gift goes into the contract', 'Not to the organiser, and not to Relize. The rules below are code, so nobody can change them later.'];
  if (k.dana_terkumpul >= k.target_dana) return ['Goal reached', 'The organiser can withdraw now. Extra gifts still count until the end date.'];
  if (!masihDibuka(k)) return ['Goal missed', 'Everyone who gave can take their gift back.'];
  return ['Held by the contract', `${uang(k.dana_terkumpul)} is waiting here until ${tanggal(k.deadline)}. Nobody can touch it yet, not even the organiser.`];
}

// Aturan uangnya. Dengan kontrak: satu tempat, lalu bercabang dua (sama dengan kontrak/Relize.sol).
// Tanpa kontrak: tiga langkah transfer yang dicek pengelola.
export default function JalanDana({ kampanye = null }) {
  if (!LEWAT_KONTRAK) {
    return (
      <ol className="jalan langkah">
        <li><h3>You send it</h3><p>Transfer to the organiser, then upload the proof. Only you and the organiser can see that file.</p></li>
        <li><h3>The organiser checks it</h3><p>The proof is matched with the transfer first. A gift only counts after it is accepted.</p></li>
        <li><h3>Everyone can follow it</h3><p>Accepted gifts appear in the public trail, with your name partly hidden.</p></li>
      </ol>
    );
  }
  const [judul, isi] = keadaan(kampanye);
  const tercapai = kampanye && kampanye.dana_terkumpul >= kampanye.target_dana;
  const gagal = kampanye && !tercapai && !masihDibuka(kampanye);
  return (
    <div className="jalan bercabang">
      <div className="kini menyala"><h3><i className="lampu" />{judul}</h3><p>{isi}</p></div>
      <div className={tercapai ? 'menyala' : undefined}>
        <h3>If the goal is reached</h3>
        <p>The organiser can withdraw. If they do not within 30 days after the end date, you can take your gift back.</p>
      </div>
      <div className={gagal ? 'menyala' : undefined}>
        <h3>If the goal is missed</h3>
        <p>You take back your full gift yourself. No request, no waiting for approval.</p>
      </div>
    </div>
  );
}
