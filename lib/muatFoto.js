// Foto untuk kartu grafis, dibuka di luar jalur utama supaya halamannya tidak tersendat saat digulir.
// balik: barisnya dibalik lebih dulu, karena Three.js menghitung dari bawah.
export async function muatFoto(alamat, balik = false) {
  if (window.createImageBitmap) {
    try {
      const jawaban = await fetch(alamat);
      if (!jawaban.ok) throw new Error(String(jawaban.status));
      const foto = await createImageBitmap(await jawaban.blob(), { imageOrientation: balik ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      return { foto, terbalik: balik };
    } catch { /* browser lama: pakai cara biasa di bawah */ }
  }
  const foto = new Image();
  foto.src = alamat;
  await foto.decode();
  return { foto, terbalik: false };
}
