'use client'

import React, { useState, useCallback } from 'react'
import type { Lead } from '../../../payload-types'
import { ActionCard } from '../ActionCard'
import { StatusTransitionButton } from '../StatusTransitionButton'
import { STATE_CONFIG } from '../state-config'

interface QualifyLeadProps {
  lead: Lead
}

export function QualifyLead({ lead }: QualifyLeadProps) {
  const config = STATE_CONFIG.contacted
  const [notes, setNotes] = useState(lead.notes ?? '')
  const [saving, setSaving] = useState(false)

  const handleBlur = useCallback(async () => {
    if (notes === (lead.notes ?? '')) return
    setSaving(true)
    try {
      await fetch(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      })
    } catch {
      // Silent fail -- notes are not critical
    } finally {
      setSaving(false)
    }
  }, [notes, lead.notes, lead.id])

  const checklistItems = [
    'Klant bevestigt interesse',
    'Adres is correct',
    'Beschikbaarheid besproken',
  ]

  return (
    <ActionCard title={config.label} description={config.description}>
      <div style={{ marginBottom: '1.25rem' }}>
        <label
          style={{
            display: 'block',
            fontSize: '0.8125rem',
            color: 'var(--theme-elevation-600)',
            marginBottom: '0.375rem',
          }}
        >
          Notities
          {saving && <span style={{ marginLeft: '0.5rem', fontStyle: 'italic' }}>Opslaan...</span>}
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={handleBlur}
          rows={4}
          style={{
            width: '100%',
            padding: '0.5rem 0.75rem',
            fontSize: '0.875rem',
            color: 'var(--theme-text)',
            background: 'var(--theme-elevation-50)',
            border: '1px solid var(--theme-elevation-150)',
            borderRadius: '0.375rem',
            resize: 'vertical',
            fontFamily: 'inherit',
            lineHeight: 1.5,
            boxSizing: 'border-box',
          }}
        />
      </div>

      <div
        style={{
          background: 'var(--theme-elevation-50)',
          border: '1px solid var(--theme-elevation-150)',
          borderRadius: '0.375rem',
          padding: '0.75rem 1rem',
          marginBottom: '1.5rem',
        }}
      >
        <span
          style={{
            display: 'block',
            fontSize: '0.8125rem',
            fontWeight: 600,
            color: 'var(--theme-text)',
            marginBottom: '0.5rem',
          }}
        >
          Checklist
        </span>
        <ul style={{ margin: 0, paddingLeft: '1.25rem', listStyle: 'disc' }}>
          {checklistItems.map((item) => (
            <li
              key={item}
              style={{
                fontSize: '0.8125rem',
                color: 'var(--theme-elevation-600)',
                lineHeight: 1.6,
              }}
            >
              {item}
            </li>
          ))}
        </ul>
      </div>

      <StatusTransitionButton
        leadId={lead.id}
        targetState="qualified"
        label="Markeer als gekwalificeerd"
      />
    </ActionCard>
  )
}
