'use client'

import { usePathname } from 'next/navigation'

export function SidebarNav() {
  const pathname = usePathname()

  const items = [
    { href: '/monteur', label: 'Profiel', exact: true },
    { href: '/monteur/opdrachten', label: 'Opdrachten' },
    { href: '/monteur/beschikbaarheid', label: 'Beschikbaarheid' },
  ]

  return (
    <nav className="sidebar-nav">
      {items.map(({ href, label, exact }) => {
        const isActive = exact ? pathname === href : pathname.startsWith(href)
        return (
          <a key={href} href={href} className={`sidebar-nav-item${isActive ? ' active' : ''}`}>
            {label}
          </a>
        )
      })}
      <span className="sidebar-nav-item disabled">Instellingen</span>
    </nav>
  )
}
