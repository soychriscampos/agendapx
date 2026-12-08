'use client'

import { useLayoutEffect } from 'react'
import styles from '@/app/landing.module.css'

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

/** Progressive enhancement for explicitly marked landing content. */
export default function ScrollReveal() {
  useLayoutEffect(() => {
    const root = document.getElementById('hellopx-landing')
    if (!root || !('IntersectionObserver' in window) || window.matchMedia(reducedMotionQuery).matches) return

    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal-stagger]'))
      .flatMap((group) => Array.from(group.children)
        .filter((child): child is HTMLElement => child instanceof HTMLElement && child.hasAttribute('data-reveal-item'))
        .map((target, index) => {
          target.style.setProperty('--reveal-delay', `${index * 80}ms`)
          return target
        }))

    root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((target) => {
      if (target.dataset.revealDelay) target.style.setProperty('--reveal-delay', `${target.dataset.revealDelay}ms`)
      targets.push(target)
    })

    const uniqueTargets = [...new Set(targets)]
    if (uniqueTargets.length === 0) return

    uniqueTargets.forEach((target) => target.classList.add('reveal'))
    root.classList.add(styles.motionReady)

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('visible')
        observer.unobserve(entry.target)
      })
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })

    uniqueTargets.forEach((target) => observer.observe(target))

    return () => {
      observer.disconnect()
      root.classList.remove(styles.motionReady)
    }
  }, [])

  return null
}
