'use client';

import { useEffect, useState } from 'react';

// true selama elemennya ada di layar, supaya animasinya berhenti saat tidak dilihat
export default function pakaiTerlihat(ref, batas = 0.35) {
  const [terlihat, setTerlihat] = useState(false);
  useEffect(() => {
    const pengamat = new IntersectionObserver(([x]) => setTerlihat(x.isIntersecting), { threshold: batas });
    pengamat.observe(ref.current);
    return () => pengamat.disconnect();
  }, [ref, batas]);
  return terlihat;
}
