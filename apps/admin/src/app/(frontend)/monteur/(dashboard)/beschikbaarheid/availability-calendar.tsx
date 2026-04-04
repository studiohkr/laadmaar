'use client'

import { useCallback, useEffect, useState } from 'react'
import { getAvailability, toggleAvailability } from './actions'
import type { AvailabilityEntry } from './actions'

const MONTH_NAMES = [
  'januari',
  'februari',
  'maart',
  'april',
  'mei',
  'juni',
  'juli',
  'augustus',
  'september',
  'oktober',
  'november',
  'december',
]

const DAY_HEADERS = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo']

function toDateKey(date: string): string {
  const d = new Date(date)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

function makeDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T12:00:00.000Z`
}

function getTodayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function AvailabilityCalendar() {
  const now = new Date()
  const [currentYear, setCurrentYear] = useState(now.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(now.getMonth() + 1)
  const [entries, setEntries] = useState<Map<string, 'available' | 'unavailable'>>(new Map())
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState<string | null>(null)

  const loadMonth = useCallback(async (year: number, month: number) => {
    setLoading(true)
    try {
      const data = await getAvailability(year, month)
      const map = new Map<string, 'available' | 'unavailable'>()
      for (const entry of data) {
        map.set(toDateKey(entry.date), entry.type)
      }
      setEntries(map)
    } catch {
      // Silent fail -- keep previous state
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadMonth(currentYear, currentMonth)
  }, [currentYear, currentMonth, loadMonth])

  function goToPrevMonth() {
    if (currentMonth === 1) {
      setCurrentYear((y) => y - 1)
      setCurrentMonth(12)
    } else {
      setCurrentMonth((m) => m - 1)
    }
  }

  function goToNextMonth() {
    if (currentMonth === 12) {
      setCurrentYear((y) => y + 1)
      setCurrentMonth(1)
    } else {
      setCurrentMonth((m) => m + 1)
    }
  }

  async function handleCellClick(day: number) {
    if (loading || toggling) return

    const dateStr = makeDateStr(currentYear, currentMonth, day)
    const dateKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    const current = entries.get(dateKey)

    let targetType: 'available' | 'unavailable'

    if (!current) {
      // unset -> available
      targetType = 'available'
    } else if (current === 'available') {
      // available -> unavailable
      targetType = 'unavailable'
    } else {
      // unavailable -> unset (same type = delete)
      targetType = 'unavailable'
    }

    // Optimistic update
    const prevEntries = new Map(entries)
    const optimistic = new Map(entries)
    if (!current) {
      optimistic.set(dateKey, 'available')
    } else if (current === 'available') {
      optimistic.set(dateKey, 'unavailable')
    } else {
      optimistic.delete(dateKey)
    }
    setEntries(optimistic)
    setToggling(dateKey)

    try {
      const data = await toggleAvailability(dateStr, targetType)
      const map = new Map<string, 'available' | 'unavailable'>()
      for (const entry of data) {
        map.set(toDateKey(entry.date), entry.type)
      }
      setEntries(map)
    } catch {
      // Revert on error
      setEntries(prevEntries)
    } finally {
      setToggling(null)
    }
  }

  // Build calendar grid
  const firstDay = new Date(currentYear, currentMonth - 1, 1).getDay()
  const startOffset = (firstDay + 6) % 7
  const daysInMonth = new Date(currentYear, currentMonth, 0).getDate()
  const totalCells = startOffset + daysInMonth
  const rows = Math.ceil(totalCells / 7)
  const gridCells = rows * 7

  const todayKey = getTodayKey()

  return (
    <div className="calendar">
      <div className="calendar-header">
        <button
          type="button"
          className="calendar-nav-btn"
          onClick={goToPrevMonth}
          aria-label="Vorige maand"
        >
          &#8249;
        </button>
        <span className="calendar-month">
          {MONTH_NAMES[currentMonth - 1]} {currentYear}
        </span>
        <button
          type="button"
          className="calendar-nav-btn"
          onClick={goToNextMonth}
          aria-label="Volgende maand"
        >
          &#8250;
        </button>
      </div>

      <div className="calendar-grid" role="grid" aria-label="Beschikbaarheidskalender">
        {DAY_HEADERS.map((day) => (
          <div key={day} className="calendar-day-header" role="columnheader">
            {day}
          </div>
        ))}

        {Array.from({ length: gridCells }, (_, i) => {
          const dayNum = i - startOffset + 1
          const isValidDay = dayNum >= 1 && dayNum <= daysInMonth

          if (!isValidDay) {
            return <div key={`empty-${i}`} className="calendar-cell empty" />
          }

          const dateKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
          const status = entries.get(dateKey)
          const isToday = dateKey === todayKey
          const isToggling = toggling === dateKey

          const classNames = [
            'calendar-cell',
            status || '',
            isToday ? 'today' : '',
            isToggling ? 'toggling' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <button
              key={dateKey}
              type="button"
              className={classNames}
              onClick={() => handleCellClick(dayNum)}
              disabled={loading || toggling !== null}
              aria-label={`${dayNum} ${MONTH_NAMES[currentMonth - 1]}${status ? `, ${status === 'available' ? 'beschikbaar' : 'niet beschikbaar'}` : ''}`}
              role="gridcell"
            >
              {dayNum}
            </button>
          )
        })}
      </div>

      {loading && <div className="calendar-loading">Laden...</div>}

      <div className="calendar-legend">
        <div className="legend-item">
          <span className="legend-swatch legend-swatch-available" />
          <span>Beschikbaar</span>
        </div>
        <div className="legend-item">
          <span className="legend-swatch legend-swatch-unavailable" />
          <span>Niet beschikbaar</span>
        </div>
        <div className="legend-item">
          <span className="legend-swatch legend-swatch-unset" />
          <span>Niet ingesteld</span>
        </div>
      </div>
    </div>
  )
}
