'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Bookmark, ArrowRight } from 'lucide-react'
import type { CarSpec } from '@/data/cars'
import { slugifyBrand } from '@/lib/brand-utils'
import { canonicalModelSlug } from '@/lib/vehicle-slug'
import CarImage from './CarImage'

interface CarCardProps {
  car: CarSpec
  index?: number
  view?: 'grid' | 'list'
}

function getCardBadge(car: CarSpec): { label: string; tone: 'dark' | 'light' } | null {
  if (car.segment === 'electric' || car.engineType.toLowerCase().includes('elétrico')) {
    return { label: 'Elétrico', tone: 'dark' }
  }
  return null
}

export default function CarCard({ car, index = 0 }: CarCardProps) {
  const [saved, setSaved] = useState(false)
  const router = useRouter()

  const badge = getCardBadge(car)
  const detailUrl = `/${slugifyBrand(car.brand)}/${canonicalModelSlug(car.model)}`

  const segmentLabel: Record<string, string> = {
    hatch: 'Hatch', sedan: 'Sedan', suv: 'SUV', picape: 'Picape', eletrico: 'Elétrico',
  }
  const segLabel = segmentLabel[car.segment] || car.segment

  return (
    <article
      className="car-card"
      onClick={() => router.push(detailUrl)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          router.push(detailUrl)
        }
      }}
      tabIndex={0}
      role="link"
      aria-label={`${car.brand} ${car.model} ${car.version}, ano-modelo ${car.year}`}
    >
      <div className="car-card-media">
        <CarImage
          id={car.id}
          brand={car.brand}
          model={car.model}
          year={car.year}
          src={car.image}
          strict
          fit="cover"
          className="car-card-image"
        />

        {badge && <span className="car-card-badge">{badge.label}</span>}

        <button
          className="car-card-save"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setSaved(!saved)
          }}
          aria-label={saved ? 'Remover dos salvos' : 'Salvar carro'}
        >
          <Bookmark className={`w-4 h-4 ${saved ? 'fill-[#111110] text-[#111110]' : 'text-[#111110]'}`} strokeWidth={1.5} />
        </button>
      </div>

      <div className="car-card-body">
        <div className="car-card-meta">
          <span>ano-modelo {car.year}</span>
          <span>{segLabel}</span>
        </div>

        <h3 className="car-card-title">{car.model}</h3>
        <p className="car-card-version">{car.version}</p>

        <div className="car-card-specs">
          <span>{car.engineType}</span>
          {car.horsepower > 0 && <span>{car.horsepower} cv</span>}
        </div>

        <p className="car-card-note">Consulte o preço FIPE para esta versão e ano.</p>

        <div className="car-card-foot">
          <span>ver detalhes</span>
          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </div>
      </div>
    </article>
  )
}
