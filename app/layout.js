import { KUNCI_TENANG } from '@/lib/tenang';
import './global.css';

// Alamat situsnya, untuk gambar pratinjau saat tautannya dibagikan. Vercel mengisinya sendiri.
const alamat = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000';

export const metadata = {
  metadataBase: new URL(alamat),
  openGraph: { siteName: 'Relize', type: 'website', locale: 'en_US' },
  twitter: { card: 'summary_large_image' },
  title: { default: 'Relize: small steps, big impact', template: '%s - Relize' },
  description: 'Crowdfunding on a living globe. Every project is a light at its real place on Earth.',
};
export const viewport = { themeColor: '#050a1e' };

// Dana dan sisa waktu selalu berubah, jadi halaman dibuat ulang setiap kali dibuka
export const dynamic = 'force-dynamic';

export default function Layout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("${KUNCI_TENANG}"))document.documentElement.dataset.tenang=""}catch{}` }} /></head>
      <body>{children}</body>
    </html>
  );
}
