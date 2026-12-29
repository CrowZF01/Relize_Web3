'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { tanggal, uang } from '@/lib/format';
import { PORSI, SISA, keadaan, lama } from '@/lib/tahap';
import { tenang } from '@/lib/tenang';
import BuktiTahap from './BuktiTahap';

const KERJA = ['To start the work', 'To keep going', 'To finish it'];

function cerita(r, k, sisaWaktu) {
  const terkunci = uang(r.saldo);
  return {
    menggalang: ['Waiting in a locked box', `${terkunci} is in it now. Until the goal is reached, nobody can take it out, not even the organiser.`],
    tercapai: ['Goal reached', 'The organiser can take out the first 20%. The other 80% stays locked until there is proof of the work.'],
    gagal: ['Goal missed', 'Everyone who gave can take all of it back now.'],
    hangus: ['The work never started', 'Nobody took out the first stage for 30 days. Everyone who gave can take all of it back now.'],
    bekerja: [`Stage ${r.tahap} is paid, the work is on`, `The organiser has to show photos or a video next. ${terkunci} stays locked until then.`],
    telat: ['No proof for 60 days', `Everyone who gave can take back their part of the ${terkunci} that is still locked.`],
    ditinjau: ['Proof is in. Does it convince you?', `If not, take back what is still locked for you.${sisaWaktu ? ` The next stage can open in ${sisaWaktu}.` : ''}`],
    siap: ['The next stage can open', 'The time to look is over. Until the organiser takes the next stage, you can still take back what is locked.'],
    berhenti: ['This project has stopped', `More than half of the gifts were taken back, so the organiser cannot take out any more. ${r.saldo > 0 ? `Everyone else can take back their part of the ${terkunci} that is still locked.` : 'Everything that was still locked has been taken back.'}`],
    selesai: ['All three stages are paid', 'The money went out step by step, and nothing is left in the box.'],
    batal: ['The project was cancelled', r.saldo > 0 ? `Everyone who gave can take back their part of the ${terkunci} that is still locked.` : 'Everything that was still locked has been taken back.'],
  }[k];
}

// Perjalanan uang satu kampanye di kontrak: keadaannya sekarang, lalu ketiga tahapnya
export default function PerjalananDana({ r }) {
  const [kini, setKini] = useState(null);              // baru diisi di browser, supaya sama dengan yang dibuat server
  useEffect(() => {
    setKini(Date.now());
    const pewaktu = setInterval(() => setKini(Date.now()), 20_000);
    return () => clearInterval(pewaktu);
  }, []);
  // Tahapnya muncul satu per satu saat bagian ini pertama kali terlihat
  const daftar = useRef(null);
  const [gerak, setGerak] = useState('');
  useLayoutEffect(() => {
    if (tenang()) return undefined;
    setGerak('tunggu');
    const pengamat = new IntersectionObserver(([x]) => { if (x.isIntersecting) { setGerak('jalan-mulai'); pengamat.disconnect(); } }, { rootMargin: '0px 0px -18% 0px' });
    pengamat.observe(daftar.current);
    return () => pengamat.disconnect();
  }, []);
  const k = keadaan(r, kini ?? r.dibaca);
  const [judul, isi] = cerita(r, k, kini && k === 'ditinjau' && lama(r.waktuBukti + r.masaTinjau - kini));
  const dasar = r.tahap ? r.masihIkut : r.terkumpul;
  const tutup = k === 'batal' || k === 'berhenti';     // tahap berikutnya tidak akan pernah cair

  return (
    <div className="jalan perjalanan">
      <div className="kini menyala" aria-live="polite"><h3><i className="lampu" />{judul}</h3><p>{isi}</p></div>
      <ol ref={daftar} className={gerak}>
        {PORSI.map((porsi, i) => {
          const cair = r.tahap > i;
          const bukti = r.bukti[i] && !/^0x0+$/.test(r.bukti[i]) ? r.bukti[i] : null;
          const giliran = !tutup && r.tahap === i;
          return (
            <li key={porsi} style={{ '--n': i }} className={cair ? 'cair' : giliran ? 'giliran' : undefined}>
              <b>{porsi}%</b>
              <div>
                <h3>{KERJA[i]}</h3>
                <p>{cair ? 'Paid to the organiser.' : tutup ? 'Never paid.' : i === 0 ? 'Opens when the goal is reached.' : `Opens after proof of stage ${i}, and time for donors to look at it.`}{!cair && dasar > 0 && !tutup && ` About ${uang((dasar * porsi) / 100)}.`}</p>
                {bukti && <p className="sidik">{i < 2 ? 'Proof' : 'Final report'} sent{r.tahap === i + 1 && r.waktuBukti ? ` on ${tanggal(new Date(r.waktuBukti).toISOString())}` : ''}</p>}
                {bukti && <BuktiTahap sidik={bukti} />}
                {cair && !bukti && r.tahap === i + 1 && !tutup && <p className="sidik">{i < 2 ? 'Waiting for proof.' : 'Waiting for the final report.'}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      {r.tahap < 3 && !tutup && r.tahap > 0 && <p className="ket">Donors can take back up to {SISA[r.tahap]}% of what they gave when the proof does not convince them. If more than half of the gifts leave, the project stops.</p>}
    </div>
  );
}
