'use client'

import { useActionState } from 'react'
import { loginMechanic, type LoginState } from './actions'
import './styles.css'

const initialState: LoginState = { error: null }

export default function InloggenPage() {
  const [state, formAction, pending] = useActionState(loginMechanic, initialState)

  return (
    <div className="login-container">
      <div className="login-form-wrapper">
        <h1>Inloggen</h1>
        <p className="login-subtitle">Log in op je monteur account.</p>

        {state.error && <div className="login-error">{state.error}</div>}

        <form action={formAction} className="login-form">
          <fieldset className="login-fieldset">
            <legend>Account</legend>
            <label>
              E-mailadres
              <input type="email" name="email" required placeholder="info@uwbedrijf.nl" />
            </label>
            <label>
              Wachtwoord
              <input
                type="password"
                name="password"
                required
                minLength={6}
                placeholder="Je wachtwoord"
              />
            </label>
          </fieldset>

          <button type="submit" className="login-button" disabled={pending}>
            {pending ? 'Bezig met inloggen...' : 'Inloggen'}
          </button>
        </form>

        <p className="login-register-link">
          Nog geen account? <a href="/monteur/aanmelden">Registreren</a>
        </p>
      </div>
    </div>
  )
}
