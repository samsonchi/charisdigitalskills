export const metadata = {
  title: 'Charis Digital Skills Academy',
  description: 'Charis Digital Skills Academy website and enrollment backend.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}