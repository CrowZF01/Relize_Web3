import './global.css';

export const metadata = {
  title: { default: 'Relize: wujudkan bersama', template: '%s - Relize' },
  description: 'Platform crowdfunding sosial. Setiap kampanye menjadi bangunan di planet yang tumbuh seiring dananya.',
};
export const viewport = { themeColor: '#07332b' };

// Dana dan sisa waktu selalu berubah, jadi halaman dibuat ulang setiap kali dibuka
export const dynamic = 'force-dynamic';

export default function Layout({ children }) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
