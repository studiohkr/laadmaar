'use client'

import React, { useEffect, useState } from 'react'
import type { Lead } from '../../../payload-types'
import { ActionCard } from '../ActionCard'
import { StatusTransitionButton } from '../StatusTransitionButton'
import { STATE_CONFIG } from '../state-config'

interface NearbyMechanic {
  id: number
  bedrijfsnaam: string
  contactpersoon: string
  telefoon: string | null
  email: string
  distance: number
  availableDates: string[]
}

interface MatchMechanicProps {
  lead: Lead
}

export function MatchMechanic({ lead }: MatchMechanicProps) {
  const config = STATE_CONFIG.qualified
  const [mechanics, setMechanics] = useState<NearbyMechanic[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const hasCoordinates = lead.latitude != null && lead.longitude != null

  useEffect(() => {
    if (!hasCoordinates) {
      setLoading(false)
      return
    }

    const fetchMechanics = async () => {
      try {
        const res = await fetch(`/api/leads/${lead.id}/nearby-mechanics`)
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error || 'Kon monteurs niet ophalen')
        }
        const data = await res.json()
        setMechanics(data.mechanics ?? [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Kon monteurs niet ophalen')
      } finally {
        setLoading(false)
      }
    }

    fetchMechanics()
  }, [lead.id, hasCoordinates])

  return (
    <ActionCard title={config.label} description={config.description}>
      {!hasCoordinates && (
        <div
          style={{
            padding: '0.75rem 1rem',
            background: 'var(--theme-elevation-50)',
            border: '1px solid var(--theme-error-500)',
            borderRadius: '0.375rem',
            fontSize: '0.875rem',
            color: 'var(--theme-error-500)',
          }}
        >
          Dit adres is nog niet gegeocodeerd. Controleer het adres.
        </div>
      )}

      {hasCoordinates && loading && (
        <div
          style={{
            padding: '1.5rem 0',
            textAlign: 'center',
            fontSize: '0.875rem',
            color: 'var(--theme-elevation-600)',
          }}
        >
          Monteurs zoeken...
        </div>
      )}

      {hasCoordinates && error && (
        <div
          style={{
            padding: '0.75rem 1rem',
            background: 'var(--theme-elevation-50)',
            border: '1px solid var(--theme-error-500)',
            borderRadius: '0.375rem',
            fontSize: '0.875rem',
            color: 'var(--theme-error-500)',
          }}
        >
          {error}
        </div>
      )}

      {hasCoordinates && !loading && !error && mechanics.length === 0 && (
        <div
          style={{
            padding: '1.5rem 0',
            textAlign: 'center',
            fontSize: '0.875rem',
            color: 'var(--theme-elevation-600)',
          }}
        >
          Geen monteurs gevonden binnen bereik
        </div>
      )}

      {hasCoordinates && !loading && !error && mechanics.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {mechanics.map((mechanic) => (
            <div
              key={mechanic.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.75rem 1rem',
                background: 'var(--theme-elevation-50)',
                border: '1px solid var(--theme-elevation-150)',
                borderRadius: '0.375rem',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}
                >
                  <span
                    style={{
                      fontSize: '0.875rem',
                      fontWeight: 600,
                      color: 'var(--theme-text)',
                    }}
                  >
                    {mechanic.bedrijfsnaam}
                  </span>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--theme-elevation-600)',
                      background: 'var(--theme-elevation-100)',
                      padding: '0.125rem 0.5rem',
                      borderRadius: '1rem',
                    }}
                  >
                    {mechanic.distance} km
                  </span>
                  {mechanic.availableDates.length > 0 && (
                    <span
                      style={{
                        fontSize: '0.75rem',
                        color: 'var(--theme-success-500)',
                        background: 'var(--theme-elevation-100)',
                        padding: '0.125rem 0.5rem',
                        borderRadius: '1rem',
                      }}
                    >
                      {mechanic.availableDates.length}{' '}
                      {mechanic.availableDates.length === 1 ? 'datum' : 'datums'}
                    </span>
                  )}
                </div>
                <span
                  style={{
                    fontSize: '0.8125rem',
                    color: 'var(--theme-elevation-600)',
                    marginTop: '0.125rem',
                    display: 'block',
                  }}
                >
                  {mechanic.contactpersoon}
                </span>
              </div>

              <div style={{ marginLeft: '1rem', flexShrink: 0 }}>
                <StatusTransitionButton
                  leadId={lead.id}
                  targetState="matched"
                  label="Koppel"
                  extraData={{ matchedMechanic: mechanic.id }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </ActionCard>
  )
}
