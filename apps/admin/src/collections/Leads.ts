import type { CollectionConfig, Where } from 'payload'
import { isOperator } from '../access/isOperator'
import { haversineDistance } from '../lib/haversine'

export const Leads: CollectionConfig = {
  slug: 'leads',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'city', 'deadline', 'state'],
    group: 'Leads',
    components: {
      beforeListTable: ['src/components/LeadsStatusTabs'],
      views: {
        edit: {
          nextAction: {
            Component: 'src/components/LeadNextAction',
            path: '/next-action',
            tab: {
              label: 'Volgende Actie',
              href: '/next-action',
            },
          },
        },
      },
    },
  },
  endpoints: [
    {
      path: '/:id/nearby-mechanics',
      method: 'get',
      handler: async (req) => {
        // 1. Require authenticated user
        if (!req.user) {
          return Response.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // 2. Get the lead ID from route params
        const id = req.routeParams?.id as string
        if (!id) {
          return Response.json({ error: 'Lead ID required' }, { status: 400 })
        }

        // 3. Fetch the lead
        const lead = await req.payload.findByID({
          collection: 'leads',
          id,
          overrideAccess: true,
        })

        // 4. Check lead has coordinates
        if (!lead.latitude || !lead.longitude) {
          return Response.json({ error: 'Lead has no geocoded address' }, { status: 400 })
        }

        // 5. Fetch all active mechanics with coordinates
        const { docs: mechanics } = await req.payload.find({
          collection: 'mechanics',
          where: {
            status: { equals: 'active' },
            latitude: { exists: true },
            longitude: { exists: true },
          },
          limit: 0,
          overrideAccess: true,
        })

        // 6. Calculate distances and filter by straal
        const nearbyMechanics = mechanics
          .map((mechanic) => {
            const distance = haversineDistance(
              lead.latitude!,
              lead.longitude!,
              mechanic.latitude!,
              mechanic.longitude!,
            )
            return { ...mechanic, distance: Math.round(distance * 10) / 10 }
          })
          .filter((m) => m.distance <= m.straal)
          .sort((a, b) => a.distance - b.distance)

        // 7. For each nearby mechanic, fetch available dates within lead's availability window
        const results = await Promise.all(
          nearbyMechanics.map(async (mechanic) => {
            const where: Where = {
              mechanic: { equals: mechanic.id },
              type: { equals: 'available' },
            }

            // Add date range filter if lead has availability window
            if (lead.availability?.from || lead.availability?.to) {
              const dateFilter: Record<string, string> = {}
              if (lead.availability.from) {
                dateFilter.greater_than_equal = lead.availability.from
              }
              if (lead.availability.to) {
                dateFilter.less_than_equal = lead.availability.to
              }
              where.date = dateFilter
            }

            const { docs: availableDates } = await req.payload.find({
              collection: 'mechanic-availability',
              where,
              sort: 'date',
              limit: 30,
              overrideAccess: true,
            })

            return {
              id: mechanic.id,
              bedrijfsnaam: mechanic.bedrijfsnaam,
              contactpersoon: mechanic.contactpersoon,
              telefoon: mechanic.telefoon,
              email: mechanic.email,
              distance: mechanic.distance,
              availableDates: availableDates.map((d) => d.date),
            }
          }),
        )

        return Response.json({ mechanics: results })
      },
    },
  ],
  access: {
    create: () => true,
    read: ({ req: { user } }) => {
      if (!user) return false
      if ('role' in user && user.role === 'operator') return true
      if ('kvkNummer' in user) return { state: { equals: 'qualified' } }
      return false
    },
    update: isOperator,
    delete: isOperator,
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc }) => {
        if (data?.address && data.address !== originalDoc?.address) {
          try {
            const response = await fetch(
              `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${encodeURIComponent(data.address)}&rows=1`,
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
      name: 'name',
      label: 'Naam',
      type: 'text',
      required: true,
    },
    {
      name: 'email',
      type: 'email',
      label: 'E-mail',
      required: true,
    },
    {
      name: 'phone',
      label: 'Telefoon',
      type: 'text',
    },
    {
      name: 'address',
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
      name: 'city',
      label: 'Plaats',
      type: 'text',
    },
    {
      name: 'availability',
      label: 'Beschikbaarheid',
      type: 'group',
      fields: [
        {
          name: 'from',
          label: 'Beschikbaar vanaf',
          type: 'date',
        },
        {
          name: 'to',
          label: 'Beschikbaar tot',
          type: 'date',
        },
      ],
    },
    {
      name: 'deadline',
      label: 'Deadline',
      type: 'date',
    },
    {
      name: 'state',
      label: 'Status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: [
        { label: 'Nieuw', value: 'new' },
        { label: 'Gecontacteerd', value: 'contacted' },
        { label: 'Gekwalificeerd', value: 'qualified' },
        { label: 'Gekoppeld', value: 'matched' },
        { label: 'Ingepland', value: 'scheduled' },
        { label: 'Geinstalleerd', value: 'installed' },
        { label: 'Afgerond', value: 'closed_won' },
        { label: 'Verloren', value: 'closed_lost' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'matchedMechanic',
      label: 'Gekoppelde monteur',
      type: 'relationship',
      relationTo: 'mechanics',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Automatisch ingesteld bij koppeling',
      },
    },
    {
      name: 'scheduledDate',
      label: 'Geplande datum',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Datum van de geplande installatie',
        date: {
          pickerAppearance: 'dayOnly',
          displayFormat: 'yyyy-MM-dd',
        },
      },
    },
    {
      name: 'notes',
      label: 'Notities',
      type: 'textarea',
    },
  ],
}
