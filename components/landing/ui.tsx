import { createElement, type HTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

import styles from './ui.module.css'

function classes(...names: Array<string | undefined>) {
  return names.filter(Boolean).join(' ')
}

type ContainerProps = HTMLAttributes<HTMLElement> & { as?: 'div' | 'header' | 'footer' }

export function Container({ as = 'div', className, ...props }: ContainerProps) {
  return createElement(as, { ...props, className: classes(styles.container, className) })
}

export function Section({ className, spacing = 'standard', ...props }: HTMLAttributes<HTMLElement> & { spacing?: 'standard' | 'none' }) {
  return createElement('section', { ...props, 'data-spacing': spacing, className: classes(styles.section, className) })
}

type SectionHeadingProps = {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  titleClassName?: string
  titleId?: string
  descriptionClassName?: string
  tone?: 'default' | 'inverse'
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  titleClassName,
  titleId,
  descriptionClassName,
  tone = 'default',
}: SectionHeadingProps) {
  return (
    <>
      {eyebrow ? <p data-reveal data-reveal-delay="0" className={classes(styles.eyebrow, 'eyebrow', tone === 'inverse' ? styles.inverse : undefined)}>{eyebrow}</p> : null}
      <h2 data-reveal data-reveal-delay={eyebrow ? '80' : '0'} id={titleId} className={classes(styles.headingTitle, 'headingTitle', titleClassName, tone === 'inverse' ? styles.inverse : undefined)}>{title}</h2>
      {description ? <p data-reveal data-reveal-delay={eyebrow ? '160' : '80'} className={classes(styles.description, 'description', descriptionClassName)}>{description}</p> : null}
    </>
  )
}

type CardProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'article' | 'aside'
  variant?: 'surface' | 'dark'
}

export function Card({ as = 'div', variant = 'surface', className, ...props }: CardProps) {
  return createElement(as, {
    ...props,
    className: classes(styles.card, styles[variant], className),
  })
}

type IconProps = {
  icon: LucideIcon
  size?: 'small' | 'standard' | 'featured'
  className?: string
}

export function Icon({ icon: IconComponent, size = 'standard', className }: IconProps) {
  return createElement(IconComponent, {
    'aria-hidden': true,
    focusable: false,
    className: classes(styles.icon, styles[`icon${size[0].toUpperCase()}${size.slice(1)}`], className),
  })
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'light'
}

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  return <button {...props} className={classes(styles.button, styles[variant], className)} />
}
