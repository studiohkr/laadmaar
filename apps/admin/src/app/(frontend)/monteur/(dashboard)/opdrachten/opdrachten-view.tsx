'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import type { Lead } from '@/payload-types'

const OpdrachtenMap = dynamic(() => import('./opdrachten-map'), { ssr: false })

export function OpdrachtenView({ leads }: { leads: Lead[] }) {
  const [view, setView] = useState<'list' | 'map'>('list')

  return (
    <div className="opdrachten">
      <h1>Opdrachten</h1>

      <div className="opdrachten-toggle">
        <button
          className={`opdrachten-toggle-btn${view === 'list' ? ' active' : ''}`}
          onClick={() => setView('list')}
        >
          Lijst
        </button>
        <button
          className={`opdrachten-toggle-btn${view === 'map' ? ' active' : ''}`}
          onClick={() => setView('map')}
        >
          Kaart
        </button>
      </div>

      {leads.length === 0 ? (
        <div className="opdrachten-empty">Geen opdrachten beschikbaar.</div>
      ) : view === 'list' ? (
        <div className="opdrachten-list">
          {leads.map((lead) => (
            <div key={lead.id} className="opdrachten-card">
              <div className="opdrachten-card-name">{lead.name}</div>
              <div className="opdrachten-card-detail">{lead.address}</div>
              {lead.city && <div className="opdrachten-card-detail">{lead.city}</div>}
            </div>
          ))}
        </div>
      ) : (
        <OpdrachtenMap leads={leads} />
      )}
    </div>
  )
}
