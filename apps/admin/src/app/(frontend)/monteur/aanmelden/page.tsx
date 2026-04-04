'use client'

import { useState } from 'react'
import { useActionState } from 'react'
import dynamic from 'next/dynamic'
import { registerMechanic, type SignupState } from './actions'
import AddressAutocomplete from '../../components/AddressAutocomplete'
import './styles.css'

const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => (
    <div style={{ width: '100%', height: '100%', background: 'rgba(255,255,255,0.05)' }} />
  ),
})

const initialState: SignupState = { success: false, error: null }

export default function AanmeldenPage() {
  const [state, formAction, pending] = useActionState(registerMechanic, initialState)
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null)
  const [straal, setStraal] = useState(25)

  if (state.success) {
    return (
      <div className="signup-container">
        <div className="signup-success">
          <h1>Registratie ontvangen!</h1>
          <p>
            Een beheerder zal je account beoordelen. Je ontvangt bericht zodra je account is
            geactiveerd.
          </p>
          <a href="/monteur/inloggen" className="signup-link">
            Ga naar inloggen
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="signup-split">
      <div className="signup-form-panel">
        <div className="signup-form-wrapper">
          <h1>Registreer als monteur</h1>
          <p className="signup-subtitle">Meld je aan als installateur op het Laadmaar platform.</p>

          <p className="signup-login-link">
            Al een account? <a href="/monteur/inloggen">Log hier in</a>
          </p>

          {state.error && <div className="signup-error">{state.error}</div>}

          <form action={formAction} className="signup-form">
            <fieldset className="signup-fieldset">
              <legend>Account</legend>
              <label>
                E-mailadres *
                <input type="email" name="email" required placeholder="info@uwbedrijf.nl" />
              </label>
              <label>
                Wachtwoord *
                <input
                  type="password"
                  name="password"
                  required
                  minLength={6}
                  placeholder="Minimaal 6 tekens"
                />
              </label>
            </fieldset>

            <fieldset className="signup-fieldset">
              <legend>Bedrijfsgegevens</legend>
              <label>
                KVK Nummer *
                <input type="text" name="kvkNummer" required placeholder="12345678" />
              </label>
              <label>
                Bedrijfsnaam *
                <input type="text" name="bedrijfsnaam" required placeholder="Uw bedrijfsnaam" />
              </label>
              <label>
                Contactpersoon *
                <input type="text" name="contactpersoon" required placeholder="Volledige naam" />
              </label>
              <label>
                Telefoon
                <input type="tel" name="telefoon" placeholder="06-12345678" />
              </label>
            </fieldset>

            <fieldset className="signup-fieldset">
              <legend>Werkgebied</legend>
              <label>
                Adres *
                <AddressAutocomplete
                  name="adres"
                  required
                  placeholder="Straat 1, 1234 AB Plaats"
                  onSelect={({ lat, lng }) => setCoordinates({ lat, lng })}
                />
              </label>
              <label>
                Werkstraal
                <div className="straal-options">
                  {[10, 15, 25, 50, 100].map((value) => (
                    <label key={value} className="straal-option">
                      <input
                        type="radio"
                        name="straal"
                        value={value}
                        checked={straal === value}
                        onChange={() => setStraal(value)}
                      />
                      <span>{value} km</span>
                    </label>
                  ))}
                </div>
              </label>
            </fieldset>

            {coordinates && (
              <>
                <input type="hidden" name="latitude" value={coordinates.lat} />
                <input type="hidden" name="longitude" value={coordinates.lng} />
              </>
            )}

            <button type="submit" className="signup-button" disabled={pending}>
              {pending ? 'Bezig met registreren...' : 'Registreren'}
            </button>
          </form>
        </div>
      </div>
      <div className="signup-map-panel">
        <MapView center={coordinates ?? undefined} radius={straal} />
      </div>
    </div>
  )
}
