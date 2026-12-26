// Memecah teks menjadi beberapa baris yang muat di lebar tertentu
function pecahBaris(g, teks, lebar) {
  const baris = [''];
  teks.split(/\s+/).forEach((kata) => {
    const calon = `${baris[baris.length - 1]} ${kata}`.trim();
    if (g.measureText(calon).width <= lebar || !baris[baris.length - 1]) baris[baris.length - 1] = calon;
    else baris.push(kata);
  });
  return baris.slice(0, 3);
}

// Foto yang gagal dimuat menghasilkan null, sehingga kartunya tetap jadi
function muat(alamat) {
  return new Promise((selesai) => {
    const gambar = new Image();
    gambar.crossOrigin = 'anonymous'; // foto dari Supabase berasal dari alamat lain
    gambar.onload = () => selesai(gambar);
    gambar.onerror = () => selesai(null);
    gambar.src = alamat;
  });
}

// Menggambar kartu donasi berukuran 1080 x 1440 dan mengembalikannya sebagai file PNG
export async function gambarKartu(data) {
  const [w, h, tepi] = [1080, 1440, 84];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  await Promise.all(['700 96px Unbounded', '600 48px Unbounded', '600 34px "Plus Jakarta Sans"'].map((f) => document.fonts.load(f)));

  // Foto kampanye memenuhi kartu, lalu digelapkan dari bawah
  const [foto, logo] = await Promise.all([muat(data.foto), muat('/logo/relize.svg')]);
  g.fillStyle = '#07332b';
  g.fillRect(0, 0, w, h);
  if (foto) {
    const skala = Math.max(w / foto.naturalWidth, h / foto.naturalHeight);
    const [fw, fh] = [foto.naturalWidth * skala, foto.naturalHeight * skala];
    g.drawImage(foto, (w - fw) / 2, (h - fh) / 2, fw, fh);
  }
  const gelap = g.createLinearGradient(0, 0, 0, h);
  [[0, 0.72], [0.28, 0.12], [0.55, 0.74], [1, 0.98]].forEach(([p, a]) => gelap.addColorStop(p, `rgba(3,35,29,${a})`));
  g.fillStyle = gelap;
  g.fillRect(0, 0, w, h);

  g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffffff';
  if (logo) g.drawImage(logo, tepi, 84, 270, 270 * logo.naturalHeight / logo.naturalWidth);
  g.font = '600 34px "Plus Jakarta Sans"';
  g.textAlign = 'right';
  g.fillText(data.label, w - tepi, 136);
  g.fillText(data.tanggal, w - tepi, h - 92);
  g.textAlign = 'left';
  g.fillText(data.nama, tepi, h - 92, w * 0.55);

  g.font = '600 48px Unbounded';
  const baris = pecahBaris(g, data.judul, w - 2 * tepi);
  let y = h - 190 - (baris.length - 1) * 62;
  const atas = y;
  baris.forEach((b) => { g.fillText(b, tepi, y); y += 62; });

  g.fillStyle = '#f6d73a';
  let ukuran = 112;
  do { g.font = `700 ${ukuran}px Unbounded`; ukuran -= 4; } while (g.measureText(data.nominal).width > w - 2 * tepi);
  g.fillText(data.nominal, tepi, atas - 84);
  return new Promise((selesai) => { c.toBlob(selesai, 'image/png'); });
}
