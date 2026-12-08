'use client'

import { useEffect } from 'react'

export default function EditorialMotion() {
  useEffect(() => {
    const root = document.getElementById('editorial-home')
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

    return () => {
      observer.disconnect()
    }
  }, [])

  return null
}
