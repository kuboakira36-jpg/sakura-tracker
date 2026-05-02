import './globals.css';

export const metadata = {
  title: '桜の木 - 対話数集計',
  description: '対話数を入力して桜を咲かせましょう',
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
