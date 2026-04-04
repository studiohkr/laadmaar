'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'
import type { Lead } from '../../payload-types'
import type { LeadState } from './state-config'
import { ContactLead } from './actions/ContactLead'
import { QualifyLead } from './actions/QualifyLead'
import { MatchMechanic } from './actions/MatchMechanic'
import { ScheduleLead } from './actions/ScheduleLead'
import { ConfirmInstall } from './actions/ConfirmInstall'
import { CloseLead } from './actions/CloseLead'
import { LeadSummary } from './actions/LeadSummary'

const ACTION_COMPONENTS: Record<LeadState, React.ComponentType<{ lead: Lead }>> = {
  new: ContactLead,
  contacted: QualifyLead,
  qualified: MatchMechanic,
  matched: ScheduleLead,
  scheduled: ConfirmInstall,
  installed: CloseLead,
  closed_won: LeadSummary,
  closed_lost: LeadSummary,
}

export default function LeadNextAction() {
  const { id } = useDocumentInfo()
  const [lead, setLead] = useState<Lead | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!id) return

    const fetchLead = async () => {
      try {
        const res = await fetch(`/api/leads/${id}?depth=1`)
        if (!res.ok) throw new Error('Fetch failed')
        const data = await res.json()
        setLead(data)
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    fetchLead()
  }, [id])

  if (loading) {
    return (
      <div style={{ padding: '1.5rem' }}>
        <span style={{ fontSize: '0.875rem', color: 'var(--theme-elevation-600)' }}>Laden...</span>
      </div>
    )
  }

  if (error || !lead) {
    return (
      <div style={{ padding: '1.5rem' }}>
        <span style={{ fontSize: '0.875rem', color: 'var(--theme-error-500)' }}>
          Kon lead niet laden
        </span>
      </div>
    )
  }

  const ActionComponent = ACTION_COMPONENTS[lead.state]

  return (
    <div style={{ padding: '1.5rem' }}>
      <ActionComponent lead={lead} />
    </div>
  )
}
