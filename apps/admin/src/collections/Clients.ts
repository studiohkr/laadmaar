import type { CollectionConfig } from 'payload'
import { isOperator } from '../access/isOperator'
import { isOperatorOrSelf } from '../access/isOperatorOrSelf'
import { getBirdService } from '../services/bird'

export const Clients: CollectionConfig = {
  slug: 'clients',
  auth: true,
  admin: {
    useAsTitle: 'name',
    group: 'Klanten',
    defaultColumns: ['name', 'email', 'city', 'phone'],
  },
  access: {
    create: () => true,
    read: isOperatorOrSelf,
    update: isOperatorOrSelf,
    delete: isOperator,
    admin: ({ req: { user } }) => user != null && user.collection === 'users',
  },
  endpoints: [
    {
      path: '/:id/send-message',
      method: 'post',
      handler: async (req) => {
        if (!req.user || req.user.collection !== 'users') {
          return Response.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const birdService = getBirdService()
        if (!birdService) {
          return Response.json({ error: 'Bird.com integration not configured' }, { status: 503 })
        }

        const id = req.routeParams?.id as string
        if (!id) {
          return Response.json({ error: 'Client ID required' }, { status: 400 })
        }

        const body = await req.json?.()
        const { channel, message } = body as {
          channel: 'sms' | 'whatsapp' | 'email'
          message: string
        }

        if (!channel || !message) {
          return Response.json({ error: 'channel and message are required' }, { status: 400 })
        }

        const channelIds: Record<string, string | undefined> = {
          sms: process.env.BIRD_SMS_CHANNEL_ID,
          whatsapp: process.env.BIRD_WHATSAPP_CHANNEL_ID,
          email: process.env.BIRD_EMAIL_CHANNEL_ID,
        }
        const channelId = channelIds[channel]
        if (!channelId) {
          return Response.json({ error: `${channel} channel not configured` }, { status: 503 })
        }

        const client = await req.payload.findByID({
          collection: 'clients',
          id,
          overrideAccess: true,
        })

        let identifierValue: string | undefined
        if (channel === 'email') {
          identifierValue = client.email
        } else {
          identifierValue = client.phone ?? undefined
        }
        if (!identifierValue) {
          return Response.json(
            { error: `Client has no ${channel === 'email' ? 'email' : 'phone'} on file` },
            { status: 400 },
          )
        }

        try {
          const result = await birdService.sendMessage(channelId, identifierValue, {
            type: 'text',
            text: message,
          })
          return Response.json({ success: true, messageId: result.id })
        } catch (error) {
          const msg = error instanceof Error ? error.message : 'Unknown error'
          return Response.json({ error: msg }, { status: 500 })
        }
      },
    },
  ],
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
    afterChange: [
      async ({ doc, operation, req }) => {
        const birdService = getBirdService()
        if (!birdService) return doc

        try {
          if (operation === 'create') {
            const contact = await birdService.createContact({
              name: doc.name,
              email: doc.email,
              phone: doc.phone ?? undefined,
              city: doc.city ?? undefined,
              payloadClientId: String(doc.id),
            })
            await req.payload.update({
              collection: 'clients',
              id: doc.id,
              data: { birdContactId: contact.id },
              overrideAccess: true,
            })
          } else if (operation === 'update' && doc.birdContactId) {
            await birdService.updateContact(doc.birdContactId, {
              name: doc.name,
              email: doc.email,
              phone: doc.phone ?? undefined,
              city: doc.city ?? undefined,
            })
          }
        } catch (error) {
          req.payload.logger.error(
            `Bird.com sync failed for client ${doc.id}: ${error instanceof Error ? error.message : 'Unknown error'}`,
          )
        }

        return doc
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        const birdService = getBirdService()
        if (!birdService || !doc.birdContactId) return doc

        try {
          await birdService.deleteContact(doc.birdContactId)
        } catch (error) {
          req.payload.logger.error(
            `Bird.com delete failed for contact ${doc.birdContactId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
          )
        }

        return doc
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
      name: 'phone',
      label: 'Telefoon',
      type: 'text',
    },
    {
      name: 'address',
      label: 'Adres',
      type: 'text',
    },
    {
      name: 'city',
      label: 'Plaats',
      type: 'text',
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
      name: 'birdContactId',
      type: 'text',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: 'Bird.com contact ID',
      },
    },
  ],
}
