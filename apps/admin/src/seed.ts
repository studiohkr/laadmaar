import type { Payload } from 'payload'

export const seed = async (payload: Payload): Promise<void> => {
  payload.logger.info('Seeding database...')

  await payload.create({
    collection: 'users',
    data: {
      email: 'operator@laadmaar.nl',
      password: 'operator123',
      name: 'Platform Operator',
      role: 'operator',
    },
  })

  await payload.create({
    collection: 'users',
    data: {
      email: 'mechanic@laadmaar.nl',
      password: 'mechanic123',
      name: 'Test Monteur',
      role: 'mechanic',
    },
  })

  await payload.create({
    collection: 'users',
    data: {
      email: 'client@laadmaar.nl',
      password: 'client123',
      name: 'Test Klant',
      role: 'client',
    },
  })

  payload.logger.info('Seed complete: created operator, mechanic, and client users')
}
