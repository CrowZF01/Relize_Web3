import '@/gaya/rinci.css';
import '@/gaya/panel.css';
import Bingkai from '@/komponen/Bingkai';

export const metadata = { title: 'Panel pengelola' };

export default function LayoutPanel({ children }) {
  return <Bingkai kelas="panel-pengelola"><main className="isi">{children}</main></Bingkai>;
}
