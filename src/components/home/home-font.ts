import { Anton, TASA_Orbiter } from 'next/font/google'

export const antonFont = Anton({
  subsets: ['latin'],
  weight: '400',
  variable: '--hh-anton-font',
  display: 'swap',
})

export const heroFont = TASA_Orbiter({
  subsets: ['latin'],
  variable: '--hh-font',
  display: 'swap',
})
