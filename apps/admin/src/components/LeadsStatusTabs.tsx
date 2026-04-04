'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

const tabs = [
  { label: 'Alle', value: '' },
  { label: 'Nieuw', value: 'new' },
  { label: 'Gecontacteerd', value: 'contacted' },
  { label: 'Gekwalificeerd', value: 'qualified' },
  { label: 'Gekoppeld', value: 'matched' },
  { label: 'Ingepland', value: 'scheduled' },
  { label: 'Geinstalleerd', value: 'installed' },
  { label: 'Afgerond', value: 'closed_won' },
  { label: 'Verloren', value: 'closed_lost' },
]

export default function LeadsStatusTabs() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const [counts, setCounts] = useState<Record<string, number>>({})

  const activeValue = searchParams.get('where[state][equals]') ?? ''

  useEffect(() => {
    const fetchCounts = async () => {
      const statusTabs = tabs.filter((t) => t.value !== '')
      const results = await Promise.all(
        statusTabs.map(async (tab) => {
          const res = await fetch(`/api/leads?where[state][equals]=${tab.value}&limit=0&depth=0`)
          const data = await res.json()
          return [tab.value, data.totalDocs ?? 0] as const
        }),
      )
      const newCounts: Record<string, number> = {}
      let total = 0
      for (const [value, count] of results) {
        newCounts[value] = count
        total += count
      }
      newCounts[''] = total
      setCounts(newCounts)
    }
    fetchCounts()
  }, [searchParams])

  const handleClick = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())

    if (value) {
      params.set('where[state][equals]', value)
    } else {
      params.delete('where[state][equals]')
    }

    params.set('page', '1')

    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div
      style={{
        display: 'flex',
        gap: '0.25rem',
        padding: '0.5rem 0',
        flexWrap: 'wrap',
      }}
    >
      {tabs.map((tab) => {
        const isActive = activeValue === tab.value
        const count = counts[tab.value]
        return (
          <button
            key={tab.value}
            onClick={() => handleClick(tab.value)}
            type="button"
            style={{
              padding: '0.35rem 0.75rem',
              borderRadius: '0.375rem',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.8125rem',
              fontWeight: isActive ? 600 : 400,
              background: isActive ? 'var(--theme-elevation-150)' : 'var(--theme-elevation-100)',
              color: 'var(--theme-text)',
              transition: 'background 0.15s ease',
            }}
          >
            {tab.label}
            {count !== undefined ? ` (${count})` : ''}
          </button>
        )
      })}
    </div>
  )
}
