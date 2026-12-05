import type { ReactNode, SVGProps } from 'react'

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number }

/** 1.8px stroke line icons, decorative by default (label the button, not the icon). */
function Svg({ size = 22, strokeWidth = 1.8, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      aria-hidden="true"
      focusable="false"
      {...props}
    />
  )
}

export const MenuIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 7h18M3 12h18M3 17h12" />
  </Svg>
)
export const UserIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </Svg>
)
export const BagIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 8h14l-1.2 12H6.2L5 8z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </Svg>
)
export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
)
export const ArrowRightIcon = ({ size = 18, strokeWidth = 2.2, ...p }: IconProps) => (
  <Svg size={size} strokeWidth={strokeWidth} {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
)
export const ArrowLeftIcon = ({ size = 16, strokeWidth = 2.2, ...p }: IconProps) => (
  <Svg size={size} strokeWidth={strokeWidth} {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Svg>
)
export const CheckIcon = ({ size = 18, strokeWidth = 2, ...p }: IconProps) => (
  <Svg size={size} strokeWidth={strokeWidth} {...p}>
    <path d="M5 12l4 4 10-10" />
  </Svg>
)
export const InstagramIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </Svg>
)
export const SnowflakeIcon = ({ size = 18, ...p }: IconProps) => (
  <Svg size={size} {...p}>
    <path d="M12 2v20M5 6l14 12M19 6L5 18" />
  </Svg>
)
export const TruckIcon = ({ size = 18, ...p }: IconProps) => (
  <Svg size={size} {...p}>
    <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
    <circle cx="7" cy="18" r="1.6" />
    <circle cx="17" cy="18" r="1.6" />
  </Svg>
)
