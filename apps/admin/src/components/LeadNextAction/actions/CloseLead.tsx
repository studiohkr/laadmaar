'use client'

import React from 'react'
import type { Lead } from '../../../payload-types'
import { ActionCard } from '../ActionCard'
import { StatusTransitionButton } from '../StatusTransitionButton'
import { STATE_CONFIG } from '../state-config'

interface CloseLeadProps {
  lead: Lead
}

export function CloseLead({ lead }: CloseLeadProps) {
  const config = STATE_CONFIG.installed

  return (
    <ActionCard title={config.label} description={config.description}>
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <StatusTransitionButton
          leadId={lead.id}
          targetState="closed_won"
          label="Afgerond"
          variant="primary"
        />
        <StatusTransitionButton
          leadId={lead.id}
          targetState="closed_lost"
          label="Verloren"
          variant="danger"
        />
      </div>
    </ActionCard>
  )
}
