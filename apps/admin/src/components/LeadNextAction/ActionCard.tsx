'use client'

import React from 'react'

interface ActionCardProps {
  title: string
  description: string
  children: React.ReactNode
}

export function ActionCard({ title, description, children }: ActionCardProps) {
  return (
    <div
      style={{
        background: 'var(--theme-elevation-100)',
        border: '1px solid var(--theme-elevation-150)',
        borderRadius: '0.5rem',
        padding: '1.5rem',
        maxWidth: '48rem',
      }}
    >
      <h3
        style={{
          margin: '0 0 0.25rem 0',
          fontSize: '1.125rem',
          fontWeight: 600,
          color: 'var(--theme-text)',
        }}
      >
        {title}
      </h3>
      <p
        style={{
          margin: '0 0 1.5rem 0',
          fontSize: '0.875rem',
          color: 'var(--theme-elevation-600)',
        }}
      >
        {description}
      </p>
      {children}
    </div>
  )
}
