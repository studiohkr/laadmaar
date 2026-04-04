import { redirect } from 'next/navigation'
import { getMechanic } from '@/lib/mechanic-auth'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { OpdrachtenView } from './opdrachten-view'
import './styles.css'

export default async function OpdrachtenPage() {
  const mechanic = await getMechanic()
  if (!mechanic) redirect('/monteur/inloggen')

  const payload = await getPayload({ config: await config })
  const leads = await payload.find({
    collection: 'leads',
    where: { state: { equals: 'qualified' } },
    limit: 100,
    overrideAccess: false,
    user: mechanic,
  })

  return <OpdrachtenView leads={leads.docs} />
}
