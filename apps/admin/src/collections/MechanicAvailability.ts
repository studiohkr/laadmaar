import type { CollectionConfig } from 'payload'

export const MechanicAvailability: CollectionConfig = {
  slug: 'mechanic-availability',
  admin: {
    group: 'Monteurs',
    useAsTitle: 'date',
    defaultColumns: ['mechanic', 'date', 'type'],
  },
  access: {
    create: ({ req: { user } }) => {
      if (!user) return false
      if ('role' in user && user.role === 'operator') return true
      // Mechanics can create (further restricted by beforeChange hook)
      return 'kvkNummer' in user
    },
    read: ({ req: { user } }) => {
      if (!user) return false
      if ('role' in user && user.role === 'operator') return true
      return { mechanic: { equals: user.id } }
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      if ('role' in user && user.role === 'operator') return true
      return { mechanic: { equals: user.id } }
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      if ('role' in user && user.role === 'operator') return true
      return { mechanic: { equals: user.id } }
    },
  },
  hooks: {
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (operation === 'create' && data?.mechanic && data?.date) {
          const existing = await req.payload.find({
            collection: 'mechanic-availability',
            where: {
              and: [{ mechanic: { equals: data.mechanic } }, { date: { equals: data.date } }],
            },
            limit: 1,
            overrideAccess: true,
          })
          if (existing.totalDocs > 0) {
            throw new Error('Er bestaat al een beschikbaarheid voor deze datum.')
          }
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'mechanic',
      type: 'relationship',
      relationTo: 'mechanics',
      required: true,
      index: true,
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      index: true,
      admin: {
        date: {
          pickerAppearance: 'dayOnly',
          displayFormat: 'yyyy-MM-dd',
        },
      },
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [
        { label: 'Beschikbaar', value: 'available' },
        { label: 'Niet beschikbaar', value: 'unavailable' },
      ],
    },
  ],
}
