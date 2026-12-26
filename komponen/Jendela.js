'use client';

import { useEffect, useRef } from 'react';

// Jendela di atas halaman. Menutup lewat tombol, tombol Esc, atau klik di luarnya.
export default function Jendela({ kelas, judul, saatDitutup, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d.open) d.showModal();
  }, []);

  function klik(ev) {
    if (ev.target !== dialog.current) return;
    const k = dialog.current.getBoundingClientRect();
    if (ev.clientX < k.left || ev.clientX > k.right || ev.clientY < k.top || ev.clientY > k.bottom) dialog.current.close();
  }

  return (
    <dialog className={kelas} ref={dialog} aria-label={judul} onClose={saatDitutup} onClick={klik}>
      <div className={`${kelas}-atas`}>
        <h2>{judul}</h2>
        <button type="button" className="tombol tombol-garis" onClick={() => dialog.current.close()}>Close</button>
      </div>
      {children}
    </dialog>
  );
}
