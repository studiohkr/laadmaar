import type { CollectionConfig } from 'payload'

export const Mechanics: CollectionConfig = {
  slug: 'mechanics',
  auth: true,
  admin: {
    useAsTitle: 'bedrijfsnaam',
    defaultColumns: ['bedrijfsnaam', 'email', 'kvkNummer', 'status'],
    group: 'Monteurs',
  },
  access: {
    // Anyone can create (signup)
    create: () => true,
    // Operators see all; mechanics see only themselves
    read: ({ req: { user } }) => {
      if (!user) return false
      if ('role' in user && user.role === 'operator') return true
      return { id: { equals: user.id } }
    },
    // Operators can update all; mechanics can update themselves (but not status)
    update: ({ req: { user } }) => {
      if (!user) return false
      if ('role' in user && user.role === 'operator') return true
      return { id: { equals: user.id } }
    },
    // Only operators can delete
    delete: ({ req: { user } }) => {
      if (!user) return false
      return 'role' in user && user.role === 'operator'
    },
  },
  hooks: {
    beforeLogin: [
      ({ user }) => {
        if (user.status !== 'active') {
          throw new Error('Account is niet actief. Wacht op goedkeuring van een beheerder.')
        }
      },
    ],
    beforeChange: [
      async ({ data, originalDoc }) => {
        if (data?.adres && data.adres !== originalDoc?.adres) {
          try {
            const response = await fetch(
              `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${encodeURIComponent(data.adres)}&rows=1`,
            )
            const result = await response.json()
            if (result.response?.docs?.[0]) {
              const doc = result.response.docs[0]
              const match = doc.centroide_ll?.match(/POINT\(([^ ]+) ([^ ]+)\)/)
              if (match) {
                data.longitude = parseFloat(match[1])
                data.latitude = parseFloat(match[2])
              }
            }
          } catch {
            // Geocoding failure is non-blocking
          }
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'kvkNummer',
      label: 'KVK Nummer',
      type: 'text',
      required: true,
      unique: true,
      admin: { description: 'Kamer van Koophandel registratienummer' },
    },
    {
      name: 'bedrijfsnaam',
      label: 'Bedrijfsnaam',
      type: 'text',
      required: true,
    },
    {
      name: 'contactpersoon',
      label: 'Contactpersoon',
      type: 'text',
      required: true,
    },
    {
      name: 'telefoon',
      label: 'Telefoon',
      type: 'text',
    },
    {
      name: 'adres',
      label: 'Adres',
      type: 'text',
      required: true,
      admin: { description: 'Volledig adres (straat, huisnummer, postcode, plaats)' },
    },
    {
      name: 'latitude',
      type: 'number',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Automatisch bepaald via adres',
      },
    },
    {
      name: 'longitude',
      type: 'number',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Automatisch bepaald via adres',
      },
    },
    {
      name: 'straal',
      label: 'Werkgebied (straal in km)',
      type: 'number',
      required: true,
      min: 1,
      max: 200,
      defaultValue: 25,
      admin: { description: 'Maximale reisafstand in kilometers' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'In afwachting', value: 'pending' },
        { label: 'Actief', value: 'active' },
        { label: 'Afgewezen', value: 'rejected' },
      ],
      access: {
        update: ({ req: { user } }) => {
          if (!user) return false
          return 'role' in user && user.role === 'operator'
        },
        create: () => false,
      },
      admin: {
        position: 'sidebar',
        description: 'Alleen beheerders kunnen de status wijzigen',
      },
    },
  ],
}
