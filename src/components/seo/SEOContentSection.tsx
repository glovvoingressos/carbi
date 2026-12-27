'use client'

import { ReactNode } from 'react'
import Link from 'next/link'
import {
  ArrowRight2,
  ArrowRight,
  Box,
  Car,
  Clock,
  Flash,
  Heart,
  Location,
  Message,
  MessageSquare,
  Money,
  SearchNormal,
  ShieldTick,
  Star1,
  TickCircle,
  Verify,
} from 'iconsax-react'

import { IconsaxIcon } from '@/components/ui/iconsax-icon'
import { getCarImageUrl } from '@/lib/car-image-fallback'

interface SEOSectionProps {
  title: string
  subtitle?: string
  badge?: string
  children: ReactNode
  dark?: boolean
  reversed?: boolean
  image?: string
}

export function SEOSection({ title, subtitle, badge, children, reversed, image }: SEOSectionProps) {
  return (
    <section className="ec-section">
      <div className="ec-section-inner">
        <div className={`ec-section-split${reversed ? ' is-reversed' : ''}`}>
          <div className="ec-section-copy">
            {badge ? <span className="ec-section-label">{badge}</span> : null}
            <h2>{title}</h2>
            {subtitle ? <p className="ec-section-sub">{subtitle}</p> : null}
            <div className="ec-section-body">{children}</div>
          </div>
          {image ? (
            <div className="ec-section-media">
              <img src={getCarImageUrl(image) || image} alt={title} width={1080} height={1080} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}

export function FAQSection({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="ec-section">
      <div className="ec-section-inner">
        <span className="ec-section-label">dúvidas frequentes</span>
        <h2>O que perguntam antes de decidir.</h2>
        <div className="ec-faq">
          {items.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export function SEOCallToAction({
  title,
  description,
  buttonText,
  buttonHref,
}: {
  title: string
  description: string
  buttonText: string
  buttonHref: string
}) {
  return (
    <section className="ec-section">
      <div className="ec-section-inner">
        <div className="ec-cta">
          <h2>{title}</h2>
          <p>{description}</p>
          <Link href={buttonHref} className="ec-seo-btn">
            {buttonText}
            <IconsaxIcon icon={ArrowRight} size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}

const ICON_MAP: Record<string, any> = {
  MapPin: Location,
  BadgeCheck: Verify,
  MessageCircle: Message,
  Star: Star1,
  Zap: Flash,
  ShieldCheck: ShieldTick,
  Search: SearchNormal,
  Shield: ShieldTick,
  Clock,
  Heart,
  BadgeDollarSign: Money,
  MessageSquare,
  Car,
  Check: TickCircle,
  ChevronRight: ArrowRight2,
  Box,
}

function IconResolver({ icon, size = 20 }: { icon: any; size?: number }) {
  if (!icon) return null
  if (typeof icon === 'string') {
    const IconComponent = ICON_MAP[icon] || Flash
    return <IconsaxIcon icon={IconComponent} size={size} />
  }
  return <IconsaxIcon icon={icon} size={size} />
}

export function BenefitGrid({ items }: { items: { icon: any; title: string; description: string }[] }) {
  return (
    <section className="ec-section">
      <div className="ec-section-inner">
        <div className="ec-grid ec-grid--3">
          {items.map((item) => (
            <article key={item.title} className="ec-card">
              <div className="ec-card-icon">
                <IconResolver icon={item.icon} />
              </div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
