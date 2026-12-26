import './global.css';

export const metadata = {
  title: { default: 'Relize: small steps, big impact', template: '%s - Relize' },
  description: 'Crowdfunding on a living globe. Every project is a light at its real place on Earth.',
};
export const viewport = { themeColor: '#050a1e' };

// Dana dan sisa waktu selalu berubah, jadi halaman dibuat ulang setiap kali dibuka
export const dynamic = 'force-dynamic';

export default function Layout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
