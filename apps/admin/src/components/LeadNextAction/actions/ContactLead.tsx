'use client'

import React from 'react'
import type { Lead } from '../../../payload-types'
import { ActionCard } from '../ActionCard'
import { StatusTransitionButton } from '../StatusTransitionButton'
import { STATE_CONFIG } from '../state-config'

interface ContactLeadProps {
  lead: Lead
}

export function ContactLead({ lead }: ContactLeadProps) {
  const config = STATE_CONFIG.new

  return (
    <ActionCard title={config.label} description={config.description}>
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
            Naam
          </span>
          <span style={{ fontSize: '0.875rem', color: 'var(--theme-text)', fontWeight: 500 }}>
            {lead.name}
          </span>
        </div>

        {lead.phone && (
          <div>
            <span
              style={{
                fontSize: '0.8125rem',
                color: 'var(--theme-elevation-600)',
                display: 'block',
                marginBottom: '0.125rem',
              }}
            >
              Telefoon
            </span>
            <a
              href={`tel:${lead.phone}`}
              style={{
                fontSize: '0.875rem',
                color: 'var(--theme-text)',
                textDecoration: 'underline',
              }}
            >
              {lead.phone}
            </a>
          </div>
        )}

        {lead.email && (
          <div>
            <span
              style={{
                fontSize: '0.8125rem',
                color: 'var(--theme-elevation-600)',
                display: 'block',
                marginBottom: '0.125rem',
              }}
            >
              E-mail
            </span>
            <a
              href={`mailto:${lead.email}`}
              style={{
                fontSize: '0.875rem',
                color: 'var(--theme-text)',
                textDecoration: 'underline',
              }}
            >
              {lead.email}
            </a>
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
            Adres
          </span>
          <span style={{ fontSize: '0.875rem', color: 'var(--theme-text)' }}>
            {lead.address}
            {lead.city ? `, ${lead.city}` : ''}
          </span>
        </div>
      </div>

      <StatusTransitionButton
        leadId={lead.id}
        targetState="contacted"
        label="Markeer als gecontacteerd"
      />
    </ActionCard>
  )
}
