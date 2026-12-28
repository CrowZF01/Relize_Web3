// Penanda di mode contoh: mana yang benar-benar ada di blockchain, dan mana yang hanya contoh
export default function Tanda({ k }) {
  return k.rantai ? <span className="tanda asli">Live on Sepolia</span> : <span className="tanda">Sample</span>;
}
