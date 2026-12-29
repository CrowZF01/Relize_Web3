import '@/gaya/rinci.css';
import '@/gaya/tentang.css';
import Link from 'next/link';
import Bingkai from '@/komponen/Bingkai';
import KotakSaran from '@/komponen/KotakSaran';
import Pengamat from '@/komponen/Pengamat';
import { LINK_KODE } from '@/lib/kontrak';
import Nyala from '@/komponen/Nyala';

const DESKRIPSI = 'Who can touch the money, what happens when something goes wrong, and what Relize cannot promise.';
export const metadata = { title: 'About and safety', description: DESKRIPSI, openGraph: { title: 'About Relize, and how safe it is', description: DESKRIPSI } };

// Bagian yang masih bisa diambil donatur, sama dengan SISA di lib/tahap.js
const SISA = [
  ['Before any stage is paid', 100],
  ['After stage 1', 80],
  ['After stage 2', 50],
  ['After stage 3', 0],
];

const SIAPA = ['You, the donor', 'The organiser', 'Relize'];
const BISA = [
  ['Take money from the box', [false, 'One stage at a time, after the goal is reached and proof is shown', false]],
  ['Take a gift back', ['Your own gift, the part still in the box', false, false]],
  ['Cancel a project', [false, 'Then every donor can take back what is left', false]],
  ['Change the goal or the end date', [false, false, false]],
  ['Pause the contract or change its rules', [false, false, false]],
  ['Choose which projects this website shows', [false, false, 'We read each story before it appears']],
];

const KALAU = [
  ['The project misses its goal', 'Nothing was paid, so all of your gift is still in the box. After the end date, open the project and press Take back.'],
  ['The proof does not convince me', 'Take back the part that is still locked. It stays open from the moment the proof arrives until the organiser takes the next stage, which can happen one hour later at the earliest on this test version.'],
  ['Many donors take their gift back', 'If more than half of the money leaves, the project stops. The organiser cannot take out another stage, and everyone who stayed can take back what is still locked for them, at any time.'],
  ['The organiser disappears', 'Without proof, no further stage opens. If there is still no proof 60 days after a stage was paid, every donor can take back the rest. If the goal was reached but stage 1 was never taken, that opens 30 days after the end date.'],
  ['Someone changes a photo or the story later', 'The contract keeps a fingerprint of every story and every proof. Your browser compares the files with it each time you open them, and warns you when they do not match.'],
  ['This website goes offline', <>Your gift does not live here. It is in the contract, and you can still call <code>mintaKembali</code> (take back) yourself from the <a href={LINK_KODE} target="_blank" rel="noreferrer">contract page on Blockscout</a>.</>],
];

const BATAS = [
  ['Honest photos', 'The contract knows a file was not changed. It does not know whether the photo tells the truth. That part is up to you.'],
  ['Money already paid out', 'You can only take back what is still in the box. A stage that was paid is gone, so an organiser who cheats can leave with the first 20%.'],
  ['A project that always finishes', 'When donors leave, less money is left for the work. Someone who gave more than half can even stop a project alone. Nobody gains from that, and everyone gets back their locked part.'],
  ['Who the organiser is', 'We read each story before it appears, but we do not check identity papers. Look at the contact on the project page and ask them something.'],
  ['A contract without mistakes', 'We tested it ourselves. No outside company has audited it. This is one reason it only runs on a test network.'],
  ['Privacy on the blockchain', 'Your wallet address and the size of your gift are public, and they stay public.'],
];

export default function Tentang() {
  return (
    <Bingkai kelas="tentang">
      <main className="isi">
        <section className="tentang-awal">
          <div>
            <Nyala tag="h1" langsung teks="We built a box that we cannot open" />
            <p>Relize is crowdfunding where the money waits in a contract instead of with us. It goes out in three stages, and the organiser has to show proof before each new one.</p>
            <p>Right now it runs on Sepolia, a test network. The coins here are free and worth nothing, so you can try everything without risk.</p>
          </div>
          <figure className="sisa-hadiah">
            <figcaption>How much of your gift is still in the box</figcaption>
            <ol>
              {SISA.map(([kapan, persen], i) => (
                <li key={kapan} style={{ '--p': `${persen}%`, '--n': i }}><span>{kapan}</span><b>{persen}%</b><i /></li>
              ))}
            </ol>
          </figure>
        </section>

        <section data-muncul="">
          <Nyala teks="Who can do what" />
          <table className="kuasa">
            <thead><tr><td />{SIAPA.map((s) => <th key={s} scope="col">{s}</th>)}</tr></thead>
            <tbody>
              {BISA.map(([apa, isi]) => (
                <tr key={apa}>
                  <th scope="row">{apa}</th>
                  {isi.map((x, i) => <td key={SIAPA[i]} data-siapa={SIAPA[i]} className={x ? 'boleh' : undefined}>{x ? <><strong>Yes</strong><small>{x}</small></> : 'No'}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="ket">You do not have to believe this table. The <a href={LINK_KODE} target="_blank" rel="noreferrer">contract code is public</a>, and you can <Link href="/#trust">try to cheat it</Link> yourself.</p>
        </section>

        <section data-muncul="">
          <Nyala teks="What if…" />
          <div className="kalau">
            {KALAU.map(([tanya, jawab], i) => <details key={tanya} open={i === 0}><summary>{tanya}</summary><p>{jawab}</p></details>)}
          </div>
        </section>

        <section data-muncul="">
          <Nyala teks="What we cannot promise" />
          <dl className="batasnya">
            {BATAS.map(([apa, teks]) => <div key={apa}><dt>{apa}</dt><dd>{teks}</dd></div>)}
          </dl>
        </section>

        <section className="jaga" data-muncul="">
          <Nyala teks="Keep your wallet safe" />
          <ul>
            <li>Never give anyone your 12 secret words. Relize never asks for them, and no real project does.</li>
            <li>Read the amount and the network in your wallet before you confirm. It should say Sepolia.</li>
            <li>Use a separate wallet for testing, without real money in it.</li>
          </ul>
        </section>

        <section className="pembuat" data-muncul="">
          <div>
            <Nyala teks="Who makes this" />
            <p>Relize is made by Felix Benedictus Setiawan, an Informatics student in Yogyakarta, Indonesia. It is his first project on a blockchain, built to learn and to show how giving could work.</p>
            <p>The projects marked Sample are made up. The rest are real entries in the contract, paid with test coins. All of the code is <a href="https://github.com/CrowZF01/Relize_Web3" target="_blank" rel="noreferrer">on GitHub</a>.</p>
          </div>
          <div className="kotak-saran">
            <Nyala teks="Something missing?" />
            <p>An idea, a word that is hard to understand, or something that does not work. Every suggestion helps.</p>
            <KotakSaran />
          </div>
        </section>
        <Pengamat />
      </main>
    </Bingkai>
  );
}
