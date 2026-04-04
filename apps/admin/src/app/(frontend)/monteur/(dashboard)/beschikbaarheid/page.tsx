import { redirect } from 'next/navigation'
import { getMechanic } from '@/lib/mechanic-auth'
import { AvailabilityCalendar } from './availability-calendar'
import './styles.css'

export default async function BeschikbaarheidPage() {
  const mechanic = await getMechanic()
  if (!mechanic) redirect('/monteur/inloggen')

  return (
    <div className="availability">
      <h1>Beschikbaarheid</h1>
      <p className="availability-subtitle">Klik op een datum om je beschikbaarheid aan te geven.</p>
      <AvailabilityCalendar />
    </div>
  )
}
