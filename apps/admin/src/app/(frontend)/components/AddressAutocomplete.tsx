'use client'

import { useState, useRef, useEffect, useCallback } from 'react'

interface AddressResult {
  address: string
  lat: number
  lng: number
}

interface AddressAutocompleteProps {
  name: string
  required?: boolean
  placeholder?: string
  onSelect: (result: AddressResult) => void
}

interface SuggestionDoc {
  id: string
}

export default function AddressAutocomplete({
  name,
  required,
  placeholder,
  onSelect,
}: AddressAutocompleteProps) {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<{ id: string; display: string }[]>([])
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null)

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.length < 3) {
      setSuggestions([])
      setOpen(false)
      return
    }

    try {
      const res = await fetch(
        `https://api.pdok.nl/bzk/locatieserver/search/v3_1/suggest?q=${encodeURIComponent(q)}&rows=5&fq=type:adres`,
      )
      const data = await res.json()
      const docs: SuggestionDoc[] = data.response?.docs ?? []
      const highlighting: Record<string, { suggest?: string[] }> = data.highlighting ?? {}

      const items = docs.map((doc) => {
        const highlightEntry = highlighting[doc.id]
        const rawHtml = highlightEntry?.suggest?.[0] ?? doc.id
        const display = rawHtml.replace(/<[^>]*>/g, '')
        return { id: doc.id, display }
      })

      setSuggestions(items)
      setOpen(items.length > 0)
    } catch {
      setSuggestions([])
      setOpen(false)
    }
  }, [])

  const handleInputChange = (value: string) => {
    setQuery(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => fetchSuggestions(value), 300)
  }

  const handleSelect = async (id: string, display: string) => {
    setQuery(display)
    setOpen(false)
    setSuggestions([])

    try {
      const res = await fetch(
        `https://api.pdok.nl/bzk/locatieserver/search/v3_1/lookup?id=${encodeURIComponent(id)}`,
      )
      const data = await res.json()
      const doc = data.response?.docs?.[0]
      if (doc?.centroide_ll) {
        const match = doc.centroide_ll.match(/POINT\(([\d.]+)\s+([\d.]+)\)/)
        if (match) {
          const lng = parseFloat(match[1])
          const lat = parseFloat(match[2])
          onSelect({ address: display, lat, lng })
        }
      }
    } catch {
      // Coordinates lookup failed silently -- form still works without them
    }
  }

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <input
        type="text"
        name={name}
        required={required}
        placeholder={placeholder}
        value={query}
        onChange={(e) => handleInputChange(e.target.value)}
        autoComplete="off"
      />
      {open && suggestions.length > 0 && (
        <ul
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            margin: '4px 0 0',
            padding: 0,
            listStyle: 'none',
            background: 'rgba(30, 30, 30, 0.95)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '6px',
            zIndex: 1000,
            overflow: 'hidden',
          }}
        >
          {suggestions.map((item) => (
            <li
              key={item.id}
              onClick={() => handleSelect(item.id, item.display)}
              style={{
                padding: '10px 14px',
                cursor: 'pointer',
                color: 'white',
                fontSize: '14px',
                transition: 'background 0.1s',
              }}
              onMouseEnter={(e) => {
                ;(e.target as HTMLElement).style.background = 'rgba(255, 255, 255, 0.1)'
              }}
              onMouseLeave={(e) => {
                ;(e.target as HTMLElement).style.background = 'transparent'
              }}
            >
              {item.display}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
