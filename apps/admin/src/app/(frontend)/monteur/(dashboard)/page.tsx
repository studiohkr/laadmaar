import { redirect } from 'next/navigation'
import { getMechanic } from '@/lib/mechanic-auth'
import { ProfileForm } from './profile-form'

const statusLabels: Record<string, string> = {
  pending: 'In afwachting',
  active: 'Actief',
  rejected: 'Afgewezen',
}

export default async function ProfielPage() {
  const mechanic = await getMechanic()
  if (!mechanic) redirect('/monteur/inloggen')

  return (
    <div className="profile">
      <h1>Profiel</h1>

      <div className="profile-card">
        <div className="profile-field">
          <span className="profile-label">Status</span>
          <span className={`profile-badge profile-badge-${mechanic.status}`}>
            {statusLabels[mechanic.status] || mechanic.status}
          </span>
        </div>
        <div className="profile-field">
          <span className="profile-label">E-mailadres</span>
          <span className="profile-value">{mechanic.email}</span>
        </div>
        <div className="profile-field">
          <span className="profile-label">KVK Nummer</span>
          <span className="profile-value">{mechanic.kvkNummer}</span>
        </div>
      </div>

      <ProfileForm mechanic={mechanic} />
    </div>
  )
}
