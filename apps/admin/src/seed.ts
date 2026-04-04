import type { Payload } from 'payload'

export const seed = async (payload: Payload): Promise<void> => {
  payload.logger.info('Seeding database...')

  await payload.create({
    collection: 'users',
    data: {
      email: 'operator@laadmaar.nl',
      password: 'operator123',
      name: 'Platform Operator',
    },
  })

  await payload.create({
    collection: 'clients',
    data: {
      email: 'client@laadmaar.nl',
      password: 'client123',
      name: 'Test Klant',
      phone: '06-87654321',
      address: 'Herengracht 200, 1016 BS Amsterdam',
      city: 'Amsterdam',
    },
  })

  await payload.create({
    collection: 'mechanics',
    data: {
      email: 'monteur@laadmaar.nl',
      password: 'monteur123',
      kvkNummer: '12345678',
      bedrijfsnaam: 'Test Elektra BV',
      contactpersoon: 'Jan de Monteur',
      adres: 'Damrak 1, 1012 LG Amsterdam',
      straal: 30,
      status: 'active',
    },
  })

  await payload.create({
    collection: 'leads',
    data: {
      name: 'Pieter van den Berg',
      email: 'pieter@example.nl',
      phone: '06-12345678',
      address: 'Keizersgracht 100, 1015 AA Amsterdam',
      city: 'Amsterdam',
      availability: {
        from: '2026-04-14',
        to: '2026-04-25',
      },
      deadline: '2026-05-01',
      state: 'new',
    },
  })

  await payload.create({
    collection: 'leads',
    data: {
      name: 'Maria Jansen',
      email: 'maria.jansen@example.nl',
      phone: '06-98765432',
      address: 'Oudegracht 50, 3511 AP Utrecht',
      city: 'Utrecht',
      availability: {
        from: '2026-04-07',
        to: '2026-04-18',
      },
      deadline: '2026-04-20',
      state: 'contacted',
    },
  })

  await payload.create({
    collection: 'leads',
    data: {
      name: 'Jan de Vries',
      email: 'jan.devries@example.nl',
      phone: '06-11223344',
      address: 'Grote Markt 12, 9711 LV Groningen',
      city: 'Groningen',
      state: 'qualified',
    },
  })

  await payload.create({
    collection: 'leads',
    data: {
      name: 'Sophie Bakker',
      email: 'sophie.bakker@example.nl',
      address: 'Markt 1, 5611 EB Eindhoven',
      city: 'Eindhoven',
      availability: {
        from: '2026-05-01',
        to: '2026-05-15',
      },
      deadline: '2026-05-30',
      state: 'new',
    },
  })

  await payload.create({
    collection: 'leads',
    data: {
      name: 'Thomas Visser',
      email: 'thomas@example.nl',
      phone: '06-55667788',
      address: 'Coolsingel 40, 3011 AD Rotterdam',
      city: 'Rotterdam',
      deadline: '2026-04-15',
      state: 'matched',
    },
  })

  payload.logger.info(
    'Seed complete: created operator (users), client (clients), mechanic, and 5 example leads',
  )
}
