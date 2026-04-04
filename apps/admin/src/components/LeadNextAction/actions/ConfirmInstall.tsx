'use client'

import React from 'react'
import type { Lead, Mechanic } from '../../../payload-types'
import { ActionCard } from '../ActionCard'
import { StatusTransitionButton } from '../StatusTransitionButton'
import { STATE_CONFIG } from '../state-config'

interface ConfirmInstallProps {
  lead: Lead
}

function isMechanicPopulated(value: Lead['matchedMechanic']): value is Mechanic {
  return value != null && typeof value === 'object' && 'bedrijfsnaam' in value
}

function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr)
    return date.toLocaleDateString('nl-NL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

export function ConfirmInstall({ lead }: ConfirmInstallProps) {
  const config = STATE_CONFIG.scheduled
  const mechanic = isMechanicPopulated(lead.matchedMechanic) ? lead.matchedMechanic : null

  return (
    <ActionCard title={config.label} description={config.description}>
      <div
        style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}
      >
        {lead.scheduledDate && (
          <div
            style={{
              background: 'var(--theme-elevation-50)',
              border: '1px solid var(--theme-elevation-150)',
              borderRadius: '0.375rem',
              padding: '0.75rem 1rem',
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
              Geplande datum
            </span>
            <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--theme-text)' }}>
              {formatDate(lead.scheduledDate)}
            </span>
          </div>
        )}

        {mechanic && (
          <div
            style={{
              background: 'var(--theme-elevation-50)',
              border: '1px solid var(--theme-elevation-150)',
              borderRadius: '0.375rem',
              padding: '0.75rem 1rem',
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
              Monteur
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
        )}

        <div
          style={{
            background: 'var(--theme-elevation-50)',
            border: '1px solid var(--theme-elevation-150)',
            borderRadius: '0.375rem',
            padding: '0.75rem 1rem',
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
            Klant
          </span>
          <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--theme-text)' }}>
            {lead.name}
          </span>
          {lead.phone && (
            <span
              style={{
                display: 'block',
                fontSize: '0.8125rem',
                color: 'var(--theme-elevation-600)',
                marginTop: '0.125rem',
              }}
            >
              {lead.phone}
            </span>
          )}
          <span
            style={{
              display: 'block',
              fontSize: '0.8125rem',
              color: 'var(--theme-elevation-600)',
              marginTop: '0.125rem',
            }}
          >
            {lead.address}
          </span>
        </div>
      </div>

      <StatusTransitionButton
        leadId={lead.id}
        targetState="installed"
        label="Bevestig installatie"
      />
    </ActionCard>
  )
}
