import type { Metadata } from 'next'
import { Anton, TASA_Orbiter } from 'next/font/google'
import './globals.css'
import './site-footer.css'
import './editorial-shell.css'
import './magicui.css'
import './editorial-content.css'
import './carbi-loader.css'
import './noise.css'
import ClientShell from '@/components/layout/ClientShell'
import RouteLoader from '@/components/layout/RouteLoader'
import { OrganizationSchema, WebSiteSchema } from '@/components/seo/JSONLD'
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics'
import { cn } from "@/lib/utils";

const fontSans = TASA_Orbiter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const fontHeading = Anton({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-display-anton',
  display: 'swap',
})

// As fotos dos anúncios saem direto do Supabase: abrir o TCP/TLS antes do
// primeiro card evita atraso de conexão no LCP e na grade.
const supabaseOrigin = (() => {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!value) return null
  try {
    return new URL(value).origin
  } catch {
    return null
  }
})()

export const metadata: Metadata = {  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.carbi.com.br'),
  title: {
    default: 'Carbi | anunciar carros grátis e comprar seminovos',
    template: '%s | Carbi',
  },
  description: 'Anuncie no plano gratuito, encontre seminovos à venda e consulte a FIPE quando houver correspondência de versão e ano-modelo.',
  keywords: ['anunciar carros', 'anunciar carro grátis', 'seminovos à venda', 'carros à venda', 'carros usados', 'tabela fipe', 'vender carro', 'comprar carro'],
  authors: [{ name: 'Equipe editorial Carbi' }],
  creator: 'Carbi',
  publisher: 'Carbi',
  icons: {
    icon: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Carbi',
  },
  twitter: {
    card: 'summary_large_image',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR" className={cn(fontHeading.variable, fontSans.variable, "font-sans")}>
      {supabaseOrigin ? <link rel="preconnect" href={supabaseOrigin} crossOrigin="anonymous" /> : null}
      <body className={fontSans.className}>
        <RouteLoader />
        <GoogleAnalytics />
        <WebSiteSchema />
        <OrganizationSchema />
        <ClientShell>{children}</ClientShell>
      </body>
    </html>
  )
}
