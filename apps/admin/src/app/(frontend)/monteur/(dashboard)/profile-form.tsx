'use client'

import { useState, useActionState, useEffect } from 'react'
import { updateProfile, type ProfileState } from './actions'
import type { Mechanic } from '@/payload-types'

export function ProfileForm({ mechanic }: { mechanic: Mechanic }) {
  const [editing, setEditing] = useState(false)
  const initialState: ProfileState = { success: false, error: null, mechanic }
  const [state, formAction, pending] = useActionState(updateProfile, initialState)

  const current = state.mechanic || mechanic

  useEffect(() => {
    if (state.success) {
      setEditing(false)
    }
  }, [state.success])

  if (!editing) {
    return (
      <div className="profile-card">
        {state.success && <div className="profile-success">Profiel bijgewerkt.</div>}
        <div className="profile-field">
          <span className="profile-label">Bedrijfsnaam</span>
          <span className="profile-value">{current.bedrijfsnaam}</span>
        </div>
        <div className="profile-field">
          <span className="profile-label">Contactpersoon</span>
          <span className="profile-value">{current.contactpersoon}</span>
        </div>
        <div className="profile-field">
          <span className="profile-label">Telefoon</span>
          <span className="profile-value">{current.telefoon || '-'}</span>
        </div>
        <div className="profile-field">
          <span className="profile-label">Adres</span>
          <span className="profile-value">{current.adres}</span>
        </div>
        <div className="profile-field">
          <span className="profile-label">Werkgebied</span>
          <span className="profile-value">{current.straal} km</span>
        </div>
        {current.latitude && current.longitude ? (
          <div className="profile-field">
            <span className="profile-label">Locatie</span>
            <span className="profile-value">Bepaald</span>
          </div>
        ) : (
          <div className="profile-field">
            <span className="profile-label">Locatie</span>
            <span className="profile-value profile-value-muted">Niet bepaald</span>
          </div>
        )}
        <button className="profile-edit-button" onClick={() => setEditing(true)}>
          Bewerken
        </button>
      </div>
    )
  }

  return (
    <form action={formAction} className="profile-card profile-edit-form">
      {state.error && <div className="profile-error">{state.error}</div>}

      <label className="profile-edit-field">
        Bedrijfsnaam
        <input type="text" name="bedrijfsnaam" defaultValue={current.bedrijfsnaam} required />
      </label>
      <label className="profile-edit-field">
        Contactpersoon
        <input type="text" name="contactpersoon" defaultValue={current.contactpersoon} required />
      </label>
      <label className="profile-edit-field">
        Telefoon
        <input type="tel" name="telefoon" defaultValue={current.telefoon || ''} />
      </label>
      <label className="profile-edit-field">
        Adres
        <input type="text" name="adres" defaultValue={current.adres} required />
      </label>
      <label className="profile-edit-field">
        Werkgebied (km)
        <input
          type="number"
          name="straal"
          defaultValue={current.straal}
          min={1}
          max={200}
          required
        />
      </label>

      <div className="profile-edit-actions">
        <button type="submit" className="profile-save-button" disabled={pending}>
          {pending ? 'Opslaan...' : 'Opslaan'}
        </button>
        <button type="button" className="profile-cancel-button" onClick={() => setEditing(false)}>
          Annuleren
        </button>
      </div>
    </form>
  )
}
