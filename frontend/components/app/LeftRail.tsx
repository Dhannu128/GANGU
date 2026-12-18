'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { useGANGUStore } from '@/lib/store'
import Logo from '@/components/Logo'
import { signOut as firebaseSignOut } from 'firebase/auth'
import { auth as firebaseAuth } from '@/lib/firebase'
import { Mic, Package, ListOrdered, Users, Settings, MapPin, ChevronUp, LogOut } from 'lucide-react'

export const NAV = [
  { href: '/app', label: 'Order', short: 'Order', icon: Mic },
  { href: '/app/orders', label: 'Past orders', short: 'Orders', icon: Package },
  { href: '/app/lists', label: 'Saved lists', short: 'Lists', icon: ListOrdered },
  { href: '/app/family', label: 'Family', short: 'Family', icon: Users },
  { href: '/app/settings', label: 'Settings', short: 'You', icon: Settings },
]

export function isActivePath(pathname: string, href: string) {
  return href === '/app' ? pathname === '/app' : pathname.startsWith(href)
}

export default function LeftRail() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, settings, signOut } = useGANGUStore()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleSignOut = async () => {
    try {
      await firebaseSignOut(firebaseAuth)
    } finally {
      signOut()
      router.push('/')
    }
  }

  const initials = (user?.name || 'U')
    .split(' ')
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <aside className="app-rail" aria-label="GANGU">
      <Link href="/" className="rail-brand">
        <Logo size={36} />
        <span>
          <strong>GANGU</strong>
          <small>grocery help by voice</small>
        </span>
      </Link>

      <nav className="rail-nav" aria-label="Main">
        {NAV.map((item) => {
          const active = isActivePath(pathname, item.href)
          const Icon = item.icon
          return (
            <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}>
              <Icon aria-hidden strokeWidth={active ? 2.4 : 2} />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <Link href="/app/settings" className="rail-address">
        <MapPin aria-hidden />
        <span>
          <small>Delivering to</small>
          <strong>{settings.address || 'Add a delivery address'}</strong>
        </span>
      </Link>

      <div className="rail-user">
        {menuOpen && (
          <div className="rail-menu" role="menu">
            <button role="menuitem" onClick={handleSignOut}>
              <LogOut aria-hidden />
              Sign out
            </button>
          </div>
        )}
        <button
          className="rail-user-button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
        >
          <span className="rail-avatar" aria-hidden>{initials}</span>
          <span className="rail-user-name">
            <strong>{user?.name || 'Guest'}</strong>
            <small>{user?.phone || user?.email || 'Signed in'}</small>
          </span>
          <ChevronUp aria-hidden className={menuOpen ? '' : 'rotate-180'} />
        </button>
      </div>
    </aside>
  )
}
