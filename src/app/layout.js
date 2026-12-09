import './globals.css';

export const metadata = {
  title: 'Rwad Affiliate',
  description: 'منصة التسويق بالعمولة',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
