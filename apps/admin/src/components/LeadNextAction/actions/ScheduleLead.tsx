'use client'

import React, { useEffect, useState } from 'react'
import type { Lead, Mechanic } from '../../../payload-types'
import { ActionCard } from '../ActionCard'
import { StatusTransitionButton } from '../StatusTransitionButton'
import { STATE_CONFIG } from '../state-config'

interface ScheduleLeadProps {
  lead: Lead
}

function isMechanicPopulated(value: Lead['matchedMechanic']): value is Mechanic {
  return value != null && typeof value === 'object' && 'bedrijfsnaam' in value
}

function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr)
    return date.toLocaleDateString('nl-NL', {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

export function ScheduleLead({ lead }: ScheduleLeadProps) {
  const config = STATE_CONFIG.matched
  const [availableDates, setAvailableDates] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const mechanic = isMechanicPopulated(lead.matchedMechanic) ? lead.matchedMechanic : null
  const mechanicId = mechanic
    ? mechanic.id
    : typeof lead.matchedMechanic === 'number'
      ? lead.matchedMechanic
      : null

  useEffect(() => {
    if (!mechanicId) {
      setLoading(false)
      return
    }

    const fetchAvailability = async () => {
      try {
        const params = new URLSearchParams({
          'where[mechanic][equals]': String(mechanicId),
          'where[type][equals]': 'available',
          sort: 'date',
          limit: '30',
        })
        const res = await fetch(`/api/mechanic-availability?${params.toString()}`)
        if (!res.ok) throw new Error('Kon beschikbaarheid niet ophalen')
        const data = await res.json()
        const dates = (data.docs ?? []).map((doc: { date: string }) => doc.date)
        setAvailableDates(dates)
      } catch {
        // Non-critical fetch -- show empty state
        setAvailableDates([])
      } finally {
        setLoading(false)
      }
    }

    fetchAvailability()
  }, [mechanicId])

  if (!mechanic) {
    return (
      <ActionCard title={config.label} description={config.description}>
        <div
          style={{
            padding: '0.75rem 1rem',
            background: 'var(--theme-elevation-50)',
            border: '1px solid var(--theme-elevation-150)',
            borderRadius: '0.375rem',
            fontSize: '0.875rem',
            color: 'var(--theme-elevation-600)',
          }}
        >
          Monteur data niet beschikbaar
        </div>
      </ActionCard>
    )
  }

  return (
    <ActionCard title={config.label} description={config.description}>
      <div
        style={{
          background: 'var(--theme-elevation-50)',
          border: '1px solid var(--theme-elevation-150)',
          borderRadius: '0.375rem',
          padding: '0.75rem 1rem',
          marginBottom: '1.25rem',
        }}
      >
        <span
          style={{
            display: 'block',
            fontSize: '0.8125rem',
            color: 'var(--theme-elevation-600)',
            marginBottom: '0.25rem',
          }}
        >
          Gekoppelde monteur
        </span>
        <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--theme-text)' }}>
          {mechanic.bedrijfsnaam}
        </span>
        <span
          style={{
            display: 'block',
            fontSize: '0.8125rem',
            color: 'var(--theme-elevation-600)',
            marginTop: '0.125rem',
          }}
        >
          {mechanic.contactpersoon}
          {mechanic.telefoon ? ` -- ${mechanic.telefoon}` : ''}
        </span>
      </div>

      {(lead.availability?.from || lead.availability?.to) && (
        <div
          style={{
            fontSize: '0.8125rem',
            color: 'var(--theme-elevation-600)',
            marginBottom: '1rem',
          }}
        >
          Klant beschikbaar: {lead.availability?.from ? formatDate(lead.availability.from) : '...'}
          {' t/m '}
          {lead.availability?.to ? formatDate(lead.availability.to) : '...'}
        </div>
      )}

      <div style={{ marginBottom: '1.5rem' }}>
        <span
          style={{
            display: 'block',
            fontSize: '0.8125rem',
            fontWeight: 600,
            color: 'var(--theme-text)',
            marginBottom: '0.5rem',
          }}
        >
          Beschikbare datums
        </span>

        {loading && (
          <div
            style={{
              padding: '1rem 0',
              fontSize: '0.875rem',
              color: 'var(--theme-elevation-600)',
            }}
          >
            Datums laden...
          </div>
        )}

        {!loading && availableDates.length === 0 && (
          <div
            style={{
              padding: '0.75rem 1rem',
              background: 'var(--theme-elevation-50)',
              border: '1px solid var(--theme-elevation-150)',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              color: 'var(--theme-elevation-600)',
            }}
          >
            Geen beschikbare datums gevonden
          </div>
        )}

        {!loading && availableDates.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
            {availableDates.map((date) => {
              const isSelected = selectedDate === date
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  style={{
                    padding: '0.375rem 0.75rem',
                    borderRadius: '0.375rem',
                    border: isSelected
                      ? '2px solid var(--theme-success-500)'
                      : '1px solid var(--theme-elevation-150)',
                    background: isSelected
                      ? 'var(--theme-elevation-150)'
                      : 'var(--theme-elevation-50)',
                    color: 'var(--theme-text)',
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                    fontWeight: isSelected ? 600 : 400,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {formatDate(date)}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div
        style={{ opacity: selectedDate ? 1 : 0.5, pointerEvents: selectedDate ? 'auto' : 'none' }}
      >
        <StatusTransitionButton
          leadId={lead.id}
          targetState="scheduled"
          label="Plan in"
          extraData={selectedDate ? { scheduledDate: selectedDate } : undefined}
        />
      </div>
    </ActionCard>
  )
}
