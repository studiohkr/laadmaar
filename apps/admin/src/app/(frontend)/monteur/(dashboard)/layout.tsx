import { redirect } from 'next/navigation'
import { getMechanic } from '@/lib/mechanic-auth'
import { logout } from './actions'
import { SidebarNav } from './sidebar-nav'
import './styles.css'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const mechanic = await getMechanic()
  if (!mechanic) redirect('/monteur/inloggen')

  return (
    <div className="dashboard">
      <aside className="dashboard-sidebar">
        <div className="sidebar-header">
          <span className="sidebar-brand">Laadmaar</span>
          <span className="sidebar-company">{mechanic.bedrijfsnaam}</span>
        </div>
        <SidebarNav />
        <div className="sidebar-footer">
          <form action={logout}>
            <button type="submit" className="sidebar-logout">
              Uitloggen
            </button>
          </form>
        </div>
      </aside>
      <section className="dashboard-content">{children}</section>
    </div>
  )
}
