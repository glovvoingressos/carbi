import Link from 'next/link'
import CinematicHero from '@/components/home/editorial/CinematicHero'
import '@/app/cinematic-hero.css'

export const metadata = {
  title: 'Hero cinematográfica | Carbi',
}

export default function HeroCinemaPage() {
  return (
    <div>
      <Link
        href="/"
        style={{
          position: 'fixed',
          zIndex: 10001,
          top: 16,
          left: 16,
          padding: '10px 14px',
          borderRadius: 999,
          background: 'rgba(255,255,255,.9)',
          color: '#111110',
          fontSize: 13,
          textDecoration: 'none',
          backdropFilter: 'blur(12px)',
        }}
      >
        ← Carbi
      </Link>
      <CinematicHero />
    </div>
  )
}
