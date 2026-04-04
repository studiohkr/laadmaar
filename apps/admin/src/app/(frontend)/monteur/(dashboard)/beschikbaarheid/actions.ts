'use server'

import { getPayload } from 'payload'
import config from '@/payload.config'
import { getMechanic } from '@/lib/mechanic-auth'

export type AvailabilityEntry = {
  date: string
  type: 'available' | 'unavailable'
}

export async function getAvailability(year: number, month: number): Promise<AvailabilityEntry[]> {
  const mechanic = await getMechanic()
  if (!mechanic) return []

  const payload = await getPayload({ config: await config })

  const startDate = `${year}-${String(month).padStart(2, '0')}-01T00:00:00.000Z`
  const lastDay = new Date(year, month, 0).getDate()
  const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}T23:59:59.999Z`

  const result = await payload.find({
    collection: 'mechanic-availability',
    where: {
      and: [
        { mechanic: { equals: mechanic.id } },
        { date: { greater_than_equal: startDate } },
        { date: { less_than_equal: endDate } },
      ],
    },
    limit: 31,
    overrideAccess: true,
  })

  return result.docs.map((doc) => ({
    date: doc.date,
    type: doc.type,
  }))
}

export async function toggleAvailability(
  date: string,
  type: 'available' | 'unavailable',
): Promise<AvailabilityEntry[]> {
  const mechanic = await getMechanic()
  if (!mechanic) throw new Error('Niet ingelogd.')

  const payload = await getPayload({ config: await config })

  const existing = await payload.find({
    collection: 'mechanic-availability',
    where: {
      and: [{ mechanic: { equals: mechanic.id } }, { date: { equals: date } }],
    },
    limit: 1,
    overrideAccess: true,
  })

  if (existing.docs.length > 0) {
    const entry = existing.docs[0]
    if (entry.type === type) {
      await payload.delete({
        collection: 'mechanic-availability',
        id: entry.id,
        overrideAccess: true,
      })
    } else {
      await payload.update({
        collection: 'mechanic-availability',
        id: entry.id,
        data: { type },
        overrideAccess: true,
      })
    }
  } else {
    await payload.create({
      collection: 'mechanic-availability',
      data: {
        mechanic: mechanic.id,
        date,
        type,
      },
      overrideAccess: true,
    })
  }

  const parsed = new Date(date)
  const year = parsed.getUTCFullYear()
  const month = parsed.getUTCMonth() + 1

  const startDate = `${year}-${String(month).padStart(2, '0')}-01T00:00:00.000Z`
  const lastDay = new Date(year, month, 0).getDate()
  const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}T23:59:59.999Z`

  const result = await payload.find({
    collection: 'mechanic-availability',
    where: {
      and: [
        { mechanic: { equals: mechanic.id } },
        { date: { greater_than_equal: startDate } },
        { date: { less_than_equal: endDate } },
      ],
    },
    limit: 31,
    overrideAccess: true,
  })

  return result.docs.map((doc) => ({
    date: doc.date,
    type: doc.type,
  }))
}
