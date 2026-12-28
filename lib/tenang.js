// Pengunjung yang mematikan animasi, lewat pengaturan perangkatnya atau lewat tombol di footer
export const KUNCI_TENANG = 'relize-tenang';
export const tenang = () => 'tenang' in document.documentElement.dataset || matchMedia('(prefers-reduced-motion: reduce)').matches;
