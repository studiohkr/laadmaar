'use client'

import React, { useState } from 'react'

interface StatusTransitionButtonProps {
  leadId: number
  targetState: string
  label: string
  extraData?: Record<string, unknown>
  variant?: 'primary' | 'secondary' | 'danger'
}

export function StatusTransitionButton({
  leadId,
  targetState,
  label,
  extraData,
  variant = 'primary',
}: StatusTransitionButtonProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleClick = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: targetState, ...extraData }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.message || 'Er ging iets mis')
      }
      window.location.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Er ging iets mis')
      setLoading(false)
    }
  }

  const bgColor =
    variant === 'danger'
      ? 'var(--theme-error-500)'
      : variant === 'secondary'
        ? 'var(--theme-elevation-150)'
        : 'var(--theme-success-500)'

  const textColor = variant === 'secondary' ? 'var(--theme-text)' : '#fff'

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        style={{
          padding: '0.5rem 1.25rem',
          borderRadius: '0.375rem',
          border: 'none',
          cursor: loading ? 'wait' : 'pointer',
          fontSize: '0.875rem',
          fontWeight: 600,
          background: bgColor,
          color: textColor,
          opacity: loading ? 0.7 : 1,
          transition: 'opacity 0.15s ease',
        }}
      >
        {loading ? 'Bezig...' : label}
      </button>
      {error && (
        <p
          style={{
            marginTop: '0.5rem',
            fontSize: '0.8125rem',
            color: 'var(--theme-error-500)',
          }}
        >
          {error}
        </p>
      )}
    </div>
  )
}
