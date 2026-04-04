'use client'

import { useState } from 'react'
import { useActionState } from 'react'
import { submitLead, type LeadFormState } from './actions'
import AddressAutocomplete from '../components/AddressAutocomplete'
import './styles.css'

const initialState: LeadFormState = { success: false, error: null }

export default function AanvragenPage() {
  const [state, formAction, pending] = useActionState(submitLead, initialState)
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null)

  if (state.success) {
    return (
      <div className="lead-container">
        <div className="lead-success">
          <h1>Aanvraag ontvangen!</h1>
          <p>
            Bedankt voor uw aanvraag. We nemen zo snel mogelijk contact met u op om de mogelijkheden
            voor uw laadstation te bespreken.
          </p>
          <a href="/" className="lead-home-link">
            Terug naar home
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="lead-container">
      <div className="lead-form-wrapper">
        <h1>Laadstation aanvragen</h1>
        <p className="lead-subtitle">
          Vul het formulier in en wij koppelen u aan een gecertificeerde installateur bij u in de
          buurt.
        </p>

        {state.error && <div className="lead-error">{state.error}</div>}

        <form action={formAction} className="lead-form">
          <fieldset className="lead-fieldset">
            <legend>Contactgegevens</legend>
            <label>
              Naam *
              <input type="text" name="name" required placeholder="Uw volledige naam" />
            </label>
            <label>
              E-mailadres *
              <input type="email" name="email" required placeholder="uw@email.nl" />
            </label>
            <label>
              Telefoon
              <input type="tel" name="phone" placeholder="06-12345678" />
            </label>
          </fieldset>

          <fieldset className="lead-fieldset">
            <legend>Locatie</legend>
            <label>
              Adres *
              <AddressAutocomplete
                name="address"
                required
                placeholder="Straat 1, 1234 AB Plaats"
                onSelect={({ lat, lng }) => setCoordinates({ lat, lng })}
              />
            </label>
          </fieldset>

          {coordinates && (
            <>
              <input type="hidden" name="latitude" value={coordinates.lat} />
              <input type="hidden" name="longitude" value={coordinates.lng} />
            </>
          )}

          <fieldset className="lead-fieldset">
            <legend>Planning</legend>
            <div className="lead-date-row">
              <label>
                Beschikbaar vanaf
                <input type="date" name="availabilityFrom" />
              </label>
              <label>
                Beschikbaar tot
                <input type="date" name="availabilityTo" />
              </label>
            </div>
            <label>
              Deadline
              <input type="date" name="deadline" />
            </label>
          </fieldset>

          <button type="submit" className="lead-button" disabled={pending}>
            {pending ? 'Bezig met versturen...' : 'Aanvraag versturen'}
          </button>
        </form>
      </div>
    </div>
  )
}
