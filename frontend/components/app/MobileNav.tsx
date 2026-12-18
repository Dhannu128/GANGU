'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { NAV, isActivePath } from './LeftRail'

export default function MobileNav() {
  const pathname = usePathname()

  return (
    <nav className="mobile-tabbar" aria-label="Main">
      {NAV.map((item) => {
        const active = isActivePath(pathname, item.href)
        const Icon = item.icon
        return (
          <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}>
            <Icon aria-hidden strokeWidth={active ? 2.4 : 2} />
            <span>{item.short}</span>
          </Link>
        )
      })}
    </nav>
  )
}
