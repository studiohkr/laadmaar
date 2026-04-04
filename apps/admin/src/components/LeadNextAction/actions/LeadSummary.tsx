'use client'

import React from 'react'
import type { Lead, Mechanic } from '../../../payload-types'
import { ActionCard } from '../ActionCard'
import { StatusTransitionButton } from '../StatusTransitionButton'
import { STATE_CONFIG } from '../state-config'

interface LeadSummaryProps {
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

export function LeadSummary({ lead }: LeadSummaryProps) {
  const isWon = lead.state === 'closed_won'
  const config = isWon ? STATE_CONFIG.closed_won : STATE_CONFIG.closed_lost
  const mechanic = isMechanicPopulated(lead.matchedMechanic) ? lead.matchedMechanic : null

  return (
    <ActionCard title={config.label} description={config.description}>
      {isWon && (
        <div
          style={{
            padding: '0.75rem 1rem',
            background: 'var(--theme-elevation-50)',
            border: '1px solid var(--theme-success-500)',
            borderRadius: '0.375rem',
            fontSize: '0.875rem',
            color: 'var(--theme-success-500)',
            fontWeight: 500,
            marginBottom: '1.25rem',
          }}
        >
          Deze lead is succesvol afgerond
        </div>
      )}

      <div
        style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}
      >
        <div>
          <span
            style={{
              fontSize: '0.8125rem',
              color: 'var(--theme-elevation-600)',
              display: 'block',
              marginBottom: '0.125rem',
            }}
          >
            Klant
          </span>
          <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--theme-text)' }}>
            {lead.name}
          </span>
        </div>

        {mechanic && (
          <div>
            <span
              style={{
                fontSize: '0.8125rem',
                color: 'var(--theme-elevation-600)',
                display: 'block',
                marginBottom: '0.125rem',
              }}
            >
              Monteur
            </span>
            <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--theme-text)' }}>
              {mechanic.bedrijfsnaam}
            </span>
          </div>
        )}

        {lead.scheduledDate && (
          <div>
            <span
              style={{
                fontSize: '0.8125rem',
                color: 'var(--theme-elevation-600)',
                display: 'block',
                marginBottom: '0.125rem',
              }}
            >
              Installatiedatum
            </span>
            <span style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--theme-text)' }}>
              {formatDate(lead.scheduledDate)}
            </span>
          </div>
        )}

        <div>
          <span
            style={{
              fontSize: '0.8125rem',
              color: 'var(--theme-elevation-600)',
              display: 'block',
              marginBottom: '0.125rem',
            }}
          >
            Eindstatus
          </span>
          <span
            style={{
              fontSize: '0.875rem',
              fontWeight: 500,
              color: isWon ? 'var(--theme-success-500)' : 'var(--theme-error-500)',
            }}
          >
            {config.label}
          </span>
        </div>
      </div>

      {!isWon && (
        <StatusTransitionButton
          leadId={lead.id}
          targetState="new"
          label="Heropenen"
          variant="secondary"
        />
      )}
    </ActionCard>
  )
}
