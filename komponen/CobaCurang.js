'use client';

import { useRef, useState } from 'react';
import { uang } from '@/lib/format';
import { tanyaKontrak } from '@/lib/tanya';

const PERCOBAAN = [
  { judul: 'Take the money from someone else\u2019s project', jawab: 'Only the person who started the project can open its box.', kode: 'require(msg.sender == k.penyelenggara);', tanya: ['cairkan', 'orang-asing'] },
  { judul: 'Withdraw before the goal is reached', jawab: 'The box stays shut until the goal is reached, even for the organiser.', kode: 'require(k.terkumpul >= k.target);', tanya: ['cairkan', 'penyelenggara'] },
  { judul: 'Take the next stage without any proof', jawab: 'After each stage the organiser has to send proof, and donors get time to look at it first.', kode: 'require(k.waktuBukti > 0);' },
  { judul: 'Quietly make the goal smaller', jawab: 'The goal is fixed on the day the project starts. There is no button to change it, not for the organiser and not for us.', kode: null, tanya: ['ubahTarget', 'penyelenggara'] },
];
const ORANG_ASING = '0x000000000000000000000000000000000000dEaD';

// Empat cara curang yang bisa dicoba pengunjung. Jawabannya sama dengan aturan di kontrak/RelizeV2.sol.
// terkunci: semua uang yang sekarang ada di kontrak. sasaran: satu kampanye sungguhan yang targetnya belum tercapai. Kalau ada, kontraknya benar-benar ditanya.
export default function CobaCurang({ sasaran = null, terkunci = 0 }) {
  const papan = useRef(null);
  const [pilihan, setPilihan] = useState(null);
  const [dicoba, setDicoba] = useState([]);
  const [asli, setAsli] = useState({});             // jawaban kontrak untuk tiap percobaan
  const [ke, setKe] = useState(0);                // naik setiap percobaan, supaya jawabannya muncul lagi

  function coba(i, ev) {
    const e = papan.current;
    const [fungsi, sebagai] = PERCOBAAN[i].tanya ?? [];
    if (sasaran && fungsi) {
      tanyaKontrak(fungsi, sasaran.no, sebagai === 'penyelenggara' ? sasaran.penyelenggara : ORANG_ASING)
        .then((jawaban) => { if (jawaban !== null) setAsli((a) => ({ ...a, [i]: jawaban || 'There is no such button.' })); })
        .catch(() => {});                                // tidak terjawab: penjelasannya tetap ada
    }
    const catat = () => { setPilihan(i); setKe((n) => n + 1); setDicoba((d) => (d.includes(i) ? d : [...d, i])); };
    e.querySelectorAll('.percik, .perisai, .gelombang, .brankas-isi').forEach((x) => x.getAnimations().forEach((a) => a.cancel()));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { catat(); return; }

    // Percikan melesat dari tombol ke perisai, lalu terpental
    const kotak = e.getBoundingClientRect();
    const t = ev.currentTarget.getBoundingClientRect();
    const b = e.querySelector('.perisai').getBoundingClientRect();
    const bertumpuk = b.top > t.bottom;           // di layar sempit, brankasnya ada di bawah tombol
    const dari = bertumpuk ? [t.left + t.width / 2, t.bottom] : [t.right - 28, t.top + t.height / 2];
    const pusat = [b.left + b.width / 2, b.top + b.height / 2];
    const sudut = Math.atan2(dari[1] - pusat[1], dari[0] - pusat[0]);
    const r = b.width / 2;
    const kena = [pusat[0] + Math.cos(sudut) * r, pusat[1] + Math.sin(sudut) * r];
    const pental = [kena[0] + Math.cos(sudut + 0.75) * 96, kena[1] + Math.sin(sudut + 0.75) * 96];
    const di = ([x, y], s) => `translate(${x - kotak.left}px,${y - kotak.top}px) scale(${s})`;
    e.querySelector('.percik').animate([
      { transform: di(dari, 0.4), opacity: 0, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { opacity: 1, offset: 0.12, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: di(kena, 1), opacity: 1, offset: 0.5, easing: 'cubic-bezier(.1,.7,.3,1)' },
      { transform: di(pental, 0.2), opacity: 0 },
    ], { duration: 940 });
    e.style.setProperty('--kena', `${(sudut * 180) / Math.PI}deg`);
    e.querySelector('.perisai').animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: 1100, delay: 455, easing: 'ease-out' });
    e.querySelector('.gelombang').animate([{ transform: 'scale(1)', opacity: 0.8 }, { transform: 'scale(1.32)', opacity: 0 }], { duration: 900, delay: 455, easing: 'cubic-bezier(.1,.7,.3,1)' });
    const dorong = (n) => ({ transform: `translate(${(-Math.cos(sudut) * n).toFixed(1)}px,${(-Math.sin(sudut) * n).toFixed(1)}px)` });
    e.querySelector('.brankas-isi').animate([dorong(0), { ...dorong(7), offset: 0.18 }, { ...dorong(-3), offset: 0.45 }, dorong(0)], { duration: 620, delay: 455, easing: 'ease-out' });
    clearTimeout(e.pewaktu);
    e.pewaktu = setTimeout(catat, 470);
  }

  const p = PERCOBAAN[pilihan];
  return (
    <div className="curang" ref={papan}>
      <ul className="curang-daftar">
        {PERCOBAAN.map(({ judul }, i) => (
          <li key={judul}><button type="button" aria-pressed={pilihan === i} className={dicoba.includes(i) ? 'gagal' : undefined} onClick={(ev) => coba(i, ev)}><span>{judul}</span><b>{dicoba.includes(i) ? 'Blocked' : 'Try it'}</b></button></li>
        ))}
      </ul>
      <div className="brankas">
        <div className="brankas-pintu">
          <i className="gelombang" /><i className="perisai" />
          <div className="brankas-isi">
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 22v-6a8 8 0 0 1 16 0v6" /><rect x="11" y="22" width="26" height="19" rx="5" /><path d="M24 29.5v4.5" /></svg>
            <strong>{terkunci > 0 ? uang(terkunci) : 'Locked'}</strong>
            <span>{terkunci > 0 ? 'still locked' : 'and it stays shut'}</span>
          </div>
        </div>
        <div className="brankas-jawab" role="status">
          {p ? (
            <div key={ke} className="datang-halus">
              <h3>{dicoba.length === PERCOBAAN.length ? 'Blocked. That was all four.' : 'Blocked'}</h3>
              <p>{p.jawab}</p>
              {asli[pilihan] && <p className="jawaban-asli">We just asked the contract on Sepolia. It said: <q>{asli[pilihan]}</q></p>}
              {p.kode && <details><summary>See the rule in the contract</summary><code>{p.kode}</code></details>}
            </div>
          ) : <p className="menunggu-coba">Pick a trick and see what the box does.</p>}
        </div>
      </div>
      <i className="percik" aria-hidden="true" />
    </div>
  );
}
