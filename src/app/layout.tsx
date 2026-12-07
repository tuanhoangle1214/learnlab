import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { Toaster } from '@/hooks/use-toast';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  variable: '--font-inter',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: 'LearnLab - Học tập Toán - Vật lý thông minh',
    template: '%s | LearnLab',
  },
  description: 'Nền tảng học tập Toán - Vật lý thông minh với AI Tutor, trực quan hóa, bản đồ tri thức và luyện tập thích ứng.',
  keywords: ['toán học', 'vật lý', 'học tập', 'AI', 'education', 'edtech', 'study'],
  authors: [{ name: 'LearnLab Team' }],
  creator: 'LearnLab',
  publisher: 'LearnLab',
  robots: 'index, follow',
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: 'https://learnlab.app',
    siteName: 'LearnLab',
    title: 'LearnLab - Học tập Toán - Vật lý thông minh',
    description: 'Nền tảng học tập Toán - Vật lý thông minh với AI Tutor, trực quan hóa, bản đồ tri thức và luyện tập thích ứng.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'LearnLab',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LearnLab - Học tập Toán - Vật lý thông minh',
    description: 'Nền tảng học tập Toán - Vật lý thông minh với AI Tutor, trực quan hóa, bản đồ tri thức và luyện tập thích ứng.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon-16x16.png',
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className={`${inter.variable} antialiased`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 min-h-screen">
        <AuthProvider>
          {children}
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}