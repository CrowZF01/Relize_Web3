// Mengunduh foto contoh dari Unsplash (lisensinya gratis dipakai: unsplash.com/license), lalu memasangnya di data/contoh.json.
// Jalankan dari folder proyek: node alat/foto-contoh.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';

// id proyek, nama file, id foto, fotografer
const FOTO = [
  [1, 'mangrove', '1745075203669-d1137d27791e', 'jimmyjimmy60'],
  [2, 'water', '1553775927-a071d5a6a39a', 'ninnojackjr'],
  [3, 'boat', '1774453262743-451850856acf', 'svbvrsv'],
  [4, 'mountain-village', '1511215579272-6192432f83bc', 'custodiancontent'],
  [5, 'classroom', '1635424239131-32dc44986b56', '2ykang'],
  [6, 'forest-regrowth', '1776319190799-06b12a8103cd', 'davidclode'],
  [7, 'river-plastic', '1759868414347-e3b4f79f4bba', 'enginakyurt'],
  [8, 'eye-care', '1632054227742-67e0e23595b0', 'cdc'],
  [9, 'sumba', '1776442564181-fd60b00b9afc', 'wahde_stock'],
  [10, 'laptop', '1617755870291-1f0de453ad30', 'thomascpark'],
  [11, 'shelter', '1619569124496-4f35021bdbf1', 'levimeirclancy'],
  [12, 'solar', '1625192101089-f27c950fdfd3', 'da13'],
  [13, 'cloud-forest', '1674195701925-ff22167e2363', 'davidclode'],
  [14, 'turtle', '1591168445860-27157a786981', 'maps212'],
  [15, 'garden', '1631195414013-85b70ff2c180', 'sradams57'],
  [16, 'reef', '1745917784380-6f423e4bea8e', 'ejmoralesoyola'],
  [17, 'steppe', '1575415868394-e3b78f3e9b3f', 'vincegx'],
  [18, 'river-homes', '1731009915682-5604c9baf7be', 'asadsnapper'],
  [19, 'strings', '1611927264378-faced7a32de9', 'guybas'],
  [20, 'island', '1656071855457-7bdabdd58e7e', 'imcolourblind'],
];
// Foto besar untuk halaman proyek, foto kecil untuk globe dan kartu
const UKURAN = { hd: 'w=1600&h=1067&q=62', kecil: 'w=840&h=560&q=58' };

const folder = 'public/contoh';
for (const jenis of Object.keys(UKURAN)) await mkdir(`${folder}/${jenis}`, { recursive: true });

for (const [id, nama, foto] of FOTO) {
  for (const [jenis, ukuran] of Object.entries(UKURAN)) {
    const jawaban = await fetch(`https://images.unsplash.com/photo-${foto}?${ukuran}&fit=crop&fm=webp`);
    if (!jawaban.ok || jawaban.headers.get('content-type') !== 'image/webp') throw new Error(`Foto ${nama} gagal diunduh (${jawaban.status}). Jalankan lagi perintahnya.`);
    await writeFile(`${folder}/${jenis}/${nama}.webp`, Buffer.from(await jawaban.arrayBuffer()));
  }
  console.log(`${id}/${FOTO.length} ${nama}`);
}

await writeFile(`${folder}/CREDITS.txt`, `Sample photos from Unsplash (unsplash.com/license).\nThey illustrate fictional projects and do not show real Relize projects.\n\n${
  FOTO.map(([, nama, foto, oleh]) => `${nama}.webp - unsplash.com/@${oleh} - photo-${foto}`).join('\n')}\n`);

// Dipasang paling akhir, jadi kalau unduhannya putus di tengah jalan website tetap memakai foto lama
let data = await readFile('data/contoh.json', 'utf8');
for (const [id, nama] of FOTO) data = data.replace(new RegExp(`("id": ${id},[^{}]*"gambar": ")[^"]*`), `$1/${folder.split('/')[1]}/hd/${nama}.webp`);
await writeFile('data/contoh.json', data);
console.log('Selesai. Semua foto terpasang.');
