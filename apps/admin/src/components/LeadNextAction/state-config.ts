export type LeadState =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'matched'
  | 'scheduled'
  | 'installed'
  | 'closed_won'
  | 'closed_lost'

export interface StateConfig {
  label: string
  description: string
  nextState: LeadState | null
  actionLabel: string | null
}

export const STATE_CONFIG: Record<LeadState, StateConfig> = {
  new: {
    label: 'Contact opnemen',
    description: 'Neem contact op met de klant via telefoon of e-mail',
    nextState: 'contacted',
    actionLabel: 'Markeer als gecontacteerd',
  },
  contacted: {
    label: 'Kwalificeren',
    description: 'Bevestig dat de klant een serieuze prospect is',
    nextState: 'qualified',
    actionLabel: 'Markeer als gekwalificeerd',
  },
  qualified: {
    label: 'Monteur zoeken',
    description: 'Zoek een beschikbare monteur in de buurt van de klant',
    nextState: 'matched',
    actionLabel: 'Koppel',
  },
  matched: {
    label: 'Installatie inplannen',
    description: 'Plan een installatiedatum in met de gekoppelde monteur',
    nextState: 'scheduled',
    actionLabel: 'Plan in',
  },
  scheduled: {
    label: 'Installatie bevestigen',
    description: 'Bevestig dat de installatie is uitgevoerd',
    nextState: 'installed',
    actionLabel: 'Bevestig installatie',
  },
  installed: {
    label: 'Lead afsluiten',
    description: 'Sluit de lead af als gewonnen of verloren',
    nextState: null,
    actionLabel: null,
  },
  closed_won: {
    label: 'Afgerond',
    description: 'Deze lead is succesvol afgerond',
    nextState: null,
    actionLabel: null,
  },
  closed_lost: {
    label: 'Verloren',
    description: 'Deze lead is verloren',
    nextState: null,
    actionLabel: null,
  },
}
