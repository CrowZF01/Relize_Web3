import { BATAS, cidDariSidik, pesanUnggah, sidik256 } from './ipfs';
import { KONTRAK } from './kontrak';
import { pesanProyek } from './proyek';

const galat = (pesan) => Object.assign(new Error(pesan), { pesan });

// Foto dikecilkan dan disimpan ulang sebagai WebP. Lokasi GPS dan data lain di dalam fotonya ikut hilang.
async function rapikanFoto(file, maks = 1600) {
  const gambar = await createImageBitmap(file).catch(() => { throw galat(`We could not open ${file.name}. Use a JPG, PNG or WebP photo.`); });
  const k = Math.min(1, maks / Math.max(gambar.width, gambar.height));
  const kanvas = Object.assign(document.createElement('canvas'), { width: Math.round(gambar.width * k), height: Math.round(gambar.height * k) });
  kanvas.getContext('2d').drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
  const isi = await new Promise((selesai) => { kanvas.toBlob(selesai, 'image/webp', 0.84); });
  // Safari tidak bisa membuat WebP dan memberi PNG, jadi memakai JPEG
  return isi.type === 'image/webp' ? isi : new Promise((selesai) => { kanvas.toBlob(selesai, 'image/jpeg', 0.86); });
}

async function kirimBerkas(alamat, isi, nama) {
  const formulir = new FormData();
  formulir.append('network', 'public');
  formulir.append('file', new File([isi], nama, { type: isi.type }));
  const jawaban = await fetch(alamat, { method: 'POST', body: formulir }).catch(() => null);
  const cid = jawaban?.ok ? (await jawaban.json()).data?.cid : null;
  if (!cid) throw galat('The upload stopped halfway. Check your connection and try again.');
  return cid;
}

const mintaIzin = async (isi) => {
  const izin = await fetch('/unggah', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) }).then((r) => r.json()).catch(() => ({}));
  if (!izin.alamat) throw galat(izin.pesan ?? 'The upload could not start. Please try again.');
  return izin.alamat;
};

// Catatan kecil yang merangkum semuanya. Sidik jari catatan inilah yang masuk ke kontrak.
async function kirimCatatan(alamat, isi, nama) {
  const catatan = new Blob([JSON.stringify({ relize: 1, kontrak: KONTRAK, ...isi })], { type: 'application/json' });
  const sidik = await sidik256(await catatan.arrayBuffer());
  if (await kirimBerkas(alamat, catatan, nama) !== cidDariSidik(sidik)) throw galat('The upload does not match its fingerprint, so we stopped. Nothing was recorded.');
  return sidik;
}

// Mengunggah semua bukti, lalu mengembalikan sidik jari yang akan dicatat di kontrak
export async function unggahBukti({ no, tahap, foto, video, cerita, tandaTangani, tulis }) {
  if (video && video.size > BATAS.ukuranVideo) throw galat('The video is too big. Keep it under 40 MB.');
  tulis('Preparing your photos…');
  const berkas = await Promise.all(foto.map(async (f) => ({ jenis: 'foto', isi: await rapikanFoto(f) })));
  if (video) berkas.push({ jenis: 'video', isi: video });

  tulis('Sign in your wallet, it is free…');
  const waktu = Date.now();
  const tanda = await tandaTangani(pesanUnggah(no, tahap, waktu));
  tulis('Uploading…');
  const izin = await mintaIzin({ no, tahap, waktu, tanda, berkas: berkas.map((b) => b.jenis) });

  const daftar = [];
  for (const [i, { jenis, isi }] of berkas.entries()) {
    tulis(`Uploading ${i + 1} of ${berkas.length}…`);
    const sidik = await sidik256(await isi.arrayBuffer());
    daftar.push({ jenis, tipe: isi.type, cid: await kirimBerkas(izin[i], isi, `${jenis}-${i + 1}`), sidik });
  }
  return kirimCatatan(izin.at(-1), { kampanye: no, tahap, cerita, berkas: daftar }, `bukti-${no}-${tahap}.json`);
}

// Mengunggah cerita, foto, video, dan kontak satu proyek baru, lalu mengembalikan sidik jarinya. Foto pertama jadi foto utama.
export async function unggahProyek({ alamat, isi, foto: [utama, ...lain], video, tandaTangani, tulis }) {
  tulis('Preparing your photos…');
  const [besar, kecil, ...berikut] = await Promise.all([rapikanFoto(utama), rapikanFoto(utama, 840), ...lain.map((f) => rapikanFoto(f))]);
  const berkas = [...berikut.map((x) => ({ jenis: 'foto', isi: x })), ...(video ? [{ jenis: 'video', isi: video }] : [])];
  tulis('Sign in your wallet, it is free…');
  const waktu = Date.now();
  const tanda = await tandaTangani(pesanProyek(alamat, waktu));
  tulis('Uploading…');
  const izin = await mintaIzin({ jenis: 'proyek', alamat, waktu, tanda, berkas: berkas.map((b) => b.jenis) });
  const [cid, cidKecil] = await Promise.all([kirimBerkas(izin[0], besar, 'foto'), kirimBerkas(izin[1], kecil, 'foto-kecil')]);
  const galeri = [];
  for (const [i, { jenis, isi: x }] of berkas.entries()) {
    tulis(`Uploading ${i + 2} of ${berkas.length + 1}…`);
    galeri.push({ jenis, cid: await kirimBerkas(izin[i + 2], x, `${jenis}-${i + 2}`) });
  }
  return kirimCatatan(izin.at(-1), { jenis: 'proyek', pemilik: alamat, ...isi, foto: cid, fotoKecil: cidKecil, ...(galeri.length && { galeri }) }, 'proyek.json');
}
