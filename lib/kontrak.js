// Semua yang perlu diketahui website tentang kontrak/RelizeV3.sol di Sepolia
export const KONTRAK = '0xc6B61B8229AC13DD19cC7fD7b33Ac5beC884Cbbc';
export const ID_RANTAI = 11155111;
export const PENJELAJAH = 'https://eth-sepolia.blockscout.com';
// Server untuk membaca Sepolia, dicoba dari yang pertama
export const RPC = ['https://sepolia.drpc.org', 'https://rpc.sepolia.ethpandaops.io', 'https://sepolia.gateway.tenderly.co', 'https://ethereum-sepolia-rpc.publicnode.com'];
export const FAUCET = 'https://cloud.google.com/application/web3/faucet/ethereum/sepolia';

// Siapa pun boleh membuat kampanye di kontrak. Cerita di data/contoh.json hanya dipasangkan ke kampanye buatan akun ini,
// supaya orang lain tidak bisa memakai cerita yang sama untuk mengumpulkan uang ke dompetnya sendiri.
export const PENYELENGGARA_CONTOH = '0x75a10569E6796a8aCf5aA618f43333fB4f8Fc96A';

export const ABI = [
  'function kampanye(uint256) view returns (address penyelenggara, uint64 batasWaktu, uint8 tahap, uint64 waktuCair, uint64 waktuBukti, bool dibatalkan, uint256 target, uint256 terkumpul, uint256 masihIkut, uint256 saldo, bytes32 sidikCerita)',
  'function jumlahKampanye() view returns (uint256)',
  'function masaTinjau() view returns (uint256)',
  'function bukti(uint256, uint256) view returns (bytes32)',
  'function sumbangan(uint256, address) view returns (uint256)',
  'function sisaHak(uint256 id, address penyumbang) view returns (uint256)',
  'function buatKampanye(uint256 target, uint256 batasWaktu, bytes32 sidikCerita) returns (uint256 id)',
  'function donasi(uint256 id) payable',
  'function cairkan(uint256 id)',
  'function batalkan(uint256 id)',
  'function mintaKembali(uint256 id)',
  'function kirimBukti(uint256 id, bytes32 sidik)',
  'event KampanyeDibuat(uint256 indexed id, address indexed penyelenggara, uint256 target, uint256 batasWaktu)',
  'event DonasiMasuk(uint256 indexed id, address indexed penyumbang, uint256 jumlah)',
  'event DanaCair(uint256 indexed id, uint256 tahap, uint256 jumlah)',
  'event BuktiDikirim(uint256 indexed id, uint256 tahap, bytes32 sidik)',
  'event KampanyeDibatalkan(uint256 indexed id, uint256 tahap)',
  'event DanaKembali(uint256 indexed id, address indexed penyumbang, uint256 jumlah)',
  'error Error(string)',
];

export const pendek = (alamat) => `${alamat.slice(0, 6)}…${alamat.slice(-4)}`;
export const linkTransaksi = (hash) => `${PENJELAJAH}/tx/${hash}`;
export const linkAlamat = (alamat) => `${PENJELAJAH}/address/${alamat}`;
export const LINK_KODE = `${linkAlamat(KONTRAK)}?tab=contract`;
