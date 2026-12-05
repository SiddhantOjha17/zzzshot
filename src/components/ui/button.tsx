import Link from 'next/link'
import type { ButtonHTMLAttributes, ComponentProps } from 'react'

import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'ghost' | 'dark'
export type ButtonSize = 'sm' | 'md' | 'lg'

type StyleOptions = { variant?: ButtonVariant; size?: ButtonSize; block?: boolean }

const base =
  'inline-flex items-center justify-center gap-2.5 rounded-[2px] font-bold tracking-[0.06em] uppercase no-underline transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-amber text-bg hover:bg-amber-hover hover:text-bg',
  // 1px cream border at 30% alpha (brief section 3).
  ghost:
    'border border-cream/30 font-semibold tracking-[0.08em] text-cream hover:border-cream hover:text-cream on-cream:border-ink/40 on-cream:text-ink on-cream:hover:border-ink on-cream:hover:text-ink',
  dark: 'bg-ink text-cream hover:bg-ink/85 hover:text-cream',
}

// Hit targets are at least 44px (brief section 3).
const sizes: Record<ButtonSize, string> = {
  sm: 'h-12 px-[22px] text-sm',
  md: 'h-[52px] px-7 text-[15px]',
  lg: 'h-[54px] px-7 text-[15px]',
}

/** Class string for anything that must look like a button (links, form submits). */
export function buttonClasses({ variant = 'primary', size = 'md', block }: StyleOptions = {}) {
  return cn(base, variants[variant], sizes[size], block && 'w-full')
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & StyleOptions

export function Button({
  variant,
  size,
  block,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses({ variant, size, block }), className)}
      {...props}
    />
  )
}

type ButtonLinkProps = ComponentProps<typeof Link> & StyleOptions

export function ButtonLink({ variant, size, block, className, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonClasses({ variant, size, block }), className)} {...props} />
}
