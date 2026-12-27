'use client'

import { useEffect } from 'react'

export default function EditorialMotion({ rootId = 'editorial-home' }: { rootId?: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId)
    if (!root) return

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
    const reveals = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))

    if (reduce) {
      reveals.forEach((element) => element.classList.add('is-visible'))
      return
    }

    if (typeof IntersectionObserver === 'undefined') {
      reveals.forEach((element) => element.classList.add('is-visible'))
      return
    }

    root.classList.add('ed-motion-ready')

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    )
    reveals.forEach((element) => observer.observe(element))

    const heroCard = root.querySelector<HTMLElement>('.e-hero-visual')
    let frame = 0

    const onScroll = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        if (!heroCard) return
        const y = window.scrollY
        if (y > 1400) return
        heroCard.style.setProperty('--e-parallax', `${Math.min(y * 0.06, 40)}px`)
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [rootId])

  return null
}
