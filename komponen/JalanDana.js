import { masihDibuka, tanggal, uang } from '@/lib/format';
import { LEWAT_KONTRAK } from '@/lib/konfigurasi';

function keadaan(k) {
  if (!k) return ['Your gift goes into a locked box', 'Not to the organiser, and not to Relize. The rules below cannot be changed later.'];
  if (k.dana_terkumpul >= k.target_dana) return ['Goal reached', 'The organiser can take out the first 20% now. The rest stays locked until there is proof of the work.'];
  if (!masihDibuka(k)) return ['Goal missed', 'Everyone who gave can take their gift back now.'];
  return ['Waiting in a locked box', `${uang(k.dana_terkumpul)} is in it now. Until the goal is reached, nobody can take it out, not even the organiser. The project ends on ${tanggal(k.deadline)}.`];
}

// Aturan uangnya. Dengan kontrak: satu tempat, lalu bercabang dua (sama dengan kontrak/RelizeV2.sol).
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
        <p>It is paid in three stages: 20%, 30% and 50%. Each next stage needs proof first. If the proof does not convince you, take back what is left.</p>
      </div>
      <div className={gagal ? 'menyala' : undefined}>
        <h3>If the goal is missed</h3>
        <p>You take back all of it yourself. There is no form, and nobody to ask.</p>
      </div>
    </div>
  );
}
