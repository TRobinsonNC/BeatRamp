import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BeatRamp',
  description: 'Practice at your speed. Download at your tempo.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-dark-base text-white antialiased">
        {children}
      </body>
    </html>
  );
}
