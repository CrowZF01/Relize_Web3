'use client';

import { useState, useTransition } from 'react';
import { hapusKampanye, simpanKampanye } from '@/app/aksi';
import { persenDana, uang, urlFoto } from '@/lib/format';
import { KATEGORI, LABEL_KATEGORI, LEWAT_KONTRAK, MIN_NOMINAL, MODE_CONTOH } from '@/lib/konfigurasi';
import { unggah } from '@/lib/supabase/peramban';
import PilihLokasi from './PilihLokasi';

// Satu formulir untuk membuat dan mengedit. kampanye kosong berarti membuat baru.
export default function FormKampanye({ kampanye: k = null, penyelenggara }) {
  const [error, setError] = useState(null);
  const [memproses, mulai] = useTransition();
  const [kategori, setKategori] = useState(k?.kategori ?? 'Lingkungan');

  function tampilkanError(pesan) {
    setError(pesan);
    window.scrollTo({ top: 0 });
  }

  function simpan(ev) {
    ev.preventDefault();
    if (MODE_CONTOH) { tampilkanError('This is a demo, so the project is not saved. Connect Supabase to publish for real.'); return; }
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
    if (!window.confirm('Delete this project? This cannot be undone.')) return;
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
            <label htmlFor="judul">Title</label>
            <input className="masukan masukan-judul" type="text" name="judul" id="judul" maxLength={255} defaultValue={k?.judul} required />
          </div>
          <div className="kolom">
            <label htmlFor="sub_judul">Short summary</label>
            <textarea className="masukan" name="sub_judul" id="sub_judul" maxLength={500} defaultValue={k?.sub_judul} required />
          </div>
          <div className="baris-kolom">
            <div className="kolom">
              <label htmlFor="kategori">Category</label>
              <select className="masukan" name="kategori" id="kategori" value={kategori} onChange={(ev) => setKategori(ev.target.value)} required>
                {KATEGORI.map((nama) => <option key={nama} value={nama}>{LABEL_KATEGORI[nama]}</option>)}
              </select>
            </div>
            <div className="kolom">
              <label htmlFor="lokasi">Place name</label>
              <input className="masukan" type="text" name="lokasi" id="lokasi" maxLength={100} placeholder="City, country" defaultValue={k?.lokasi} required />
            </div>
          </div>
          <PilihLokasi kategori={kategori} awal={k} />
          <div className="kolom">
            <label htmlFor="foto">{k ? 'Change the photo' : 'Photo'}</label>
            {k && <img className="poster" src={urlFoto(k.gambar)} alt="Current photo" />}
            <input className="masukan" type="file" name="foto" id="foto" accept=".jpg,.jpeg,.png,.webp" required={!k} />
            <small>JPG, PNG or WEBP, up to 5 MB</small>
          </div>
          <div className="kolom">
            <label htmlFor="deskripsi">Full story</label>
            <textarea className="masukan panjang" name="deskripsi" id="deskripsi" maxLength={10000} defaultValue={k?.deskripsi} required />
          </div>
        </div>

        <aside className="panel">
          {k && (
            <>
              <p className="persen">{persenDana(k)}%</p>
              <p className="terkumpul"><strong>{uang(k.dana_terkumpul)}</strong> received</p>
            </>
          )}
          <div className="kolom">
            <label htmlFor="target_dana">{LEWAT_KONTRAK ? 'Goal (ETH)' : 'Goal (Rp)'}</label>
            <input className="masukan" type="number" name="target_dana" id="target_dana" min={LEWAT_KONTRAK ? 0.01 : MIN_NOMINAL} step={LEWAT_KONTRAK ? 'any' : 1} defaultValue={k?.target_dana} required />
          </div>
          <div className="kolom">
            <label htmlFor="deadline">End date</label>
            <input className="masukan" type="date" name="deadline" id="deadline" defaultValue={k?.deadline} required />
          </div>
          <dl className="fakta"><div><dt>Organiser</dt><dd>{penyelenggara}</dd></div></dl>
          <button type="submit" className="tombol" disabled={memproses}>{memproses ? 'Saving…' : k ? 'Save changes' : 'Publish project'}</button>
          {k && <button type="button" className="tombol tombol-bahaya" disabled={memproses} onClick={hapus}>Delete project</button>}
        </aside>
      </div>
    </form>
  );
}
