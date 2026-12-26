'use client';

import { useState, useTransition } from 'react';
import { hapusKampanye, simpanKampanye } from '@/app/aksi';
import { persenDana, rupiah, urlFoto } from '@/lib/format';
import { KATEGORI, MIN_NOMINAL } from '@/lib/konfigurasi';
import { unggah } from '@/lib/supabase/peramban';

// Satu formulir untuk membuat dan mengedit. kampanye kosong berarti membuat baru.
export default function FormKampanye({ kampanye: k = null, penyelenggara }) {
  const [error, setError] = useState(null);
  const [memproses, mulai] = useTransition();

  function tampilkanError(pesan) {
    setError(pesan);
    window.scrollTo({ top: 0 });
  }

  function simpan(ev) {
    ev.preventDefault();
    const { foto, ...isian } = Object.fromEntries(new FormData(ev.currentTarget));
    setError(null);
    mulai(async () => {
      if (foto.size || !k) {
        const hasil = await unggah('foto', foto, ['jpg', 'png', 'webp']);
        if (hasil.error) { tampilkanError(hasil.error); return; }
        isian.gambar = hasil.path;
      }
      const hasil = await simpanKampanye(k?.id ?? null, isian);
      if (hasil?.error) tampilkanError(hasil.error);
    });
  }

  function hapus() {
    if (!window.confirm('Hapus kampanye ini? Kampanye yang dihapus tidak bisa dikembalikan.')) return;
    mulai(async () => {
      const hasil = await hapusKampanye(k.id);
      if (hasil?.error) tampilkanError(hasil.error);
    });
  }

  return (
    <form onSubmit={simpan} className="formulir">
      {error && <div className="pesan pesan-error" role="alert">{error}</div>}
      <div className="detail">
        <div>
          <div className="kolom">
            <label htmlFor="judul">Judul kampanye</label>
            <input className="masukan masukan-judul" type="text" name="judul" id="judul" maxLength={255} defaultValue={k?.judul} required />
          </div>
          <div className="kolom">
            <label htmlFor="sub_judul">Ringkasan</label>
            <textarea className="masukan" name="sub_judul" id="sub_judul" maxLength={500} defaultValue={k?.sub_judul} required />
          </div>
          <div className="baris-kolom">
            <div className="kolom">
              <label htmlFor="kategori">Kategori</label>
              <select className="masukan" name="kategori" id="kategori" defaultValue={k?.kategori} required>
                {KATEGORI.map((nama) => <option key={nama}>{nama}</option>)}
              </select>
            </div>
            <div className="kolom">
              <label htmlFor="lokasi">Lokasi</label>
              <input className="masukan" type="text" name="lokasi" id="lokasi" maxLength={100} defaultValue={k?.lokasi} required />
            </div>
          </div>
          <div className="kolom">
            <label htmlFor="foto">{k ? 'Ganti foto' : 'Foto kampanye'}</label>
            {k && <img className="poster" src={urlFoto(k.gambar)} alt="Foto kampanye saat ini" />}
            <input className="masukan" type="file" name="foto" id="foto" accept=".jpg,.jpeg,.png,.webp" required={!k} />
            <small>JPG, PNG, atau WEBP, maksimal 5 MB</small>
          </div>
          <div className="kolom">
            <label htmlFor="deskripsi">Cerita lengkap</label>
            <textarea className="masukan panjang" name="deskripsi" id="deskripsi" maxLength={10000} defaultValue={k?.deskripsi} required />
          </div>
        </div>

        <aside className="panel">
          {k && (
            <>
              <p className="persen">{persenDana(k)}%</p>
              <p className="terkumpul"><strong>{rupiah(k.dana_terkumpul)}</strong> sudah diterima</p>
            </>
          )}
          <div className="kolom">
            <label htmlFor="target_dana">Target dana (Rp)</label>
            <input className="masukan" type="number" name="target_dana" id="target_dana" min={MIN_NOMINAL} step="1" defaultValue={k?.target_dana} required />
          </div>
          <div className="kolom">
            <label htmlFor="deadline">Berakhir pada</label>
            <input className="masukan" type="date" name="deadline" id="deadline" defaultValue={k?.deadline} required />
          </div>
          <dl className="fakta"><div><dt>Pengelola</dt><dd>{penyelenggara}</dd></div></dl>
          <button type="submit" className="tombol" disabled={memproses}>{memproses ? 'Menyimpan...' : k ? 'Simpan perubahan' : 'Publikasikan kampanye'}</button>
          {k && <button type="button" className="tombol tombol-bahaya" disabled={memproses} onClick={hapus}>Hapus kampanye</button>}
        </aside>
      </div>
    </form>
  );
}
