'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { getMechanic } from '@/lib/mechanic-auth'
import type { Mechanic } from '@/payload-types'

export type ProfileState = {
  success: boolean
  error: string | null
  mechanic: Mechanic | null
}

export async function updateProfile(
  prevState: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const mechanic = await getMechanic()
  if (!mechanic) return { success: false, error: 'Niet ingelogd.', mechanic: null }

  const data = {
    bedrijfsnaam: formData.get('bedrijfsnaam') as string,
    contactpersoon: formData.get('contactpersoon') as string,
    telefoon: formData.get('telefoon') as string,
    adres: formData.get('adres') as string,
    straal: Number(formData.get('straal')) || 25,
  }

  if (!data.bedrijfsnaam || !data.contactpersoon || !data.adres) {
    return { success: false, error: 'Vul alle verplichte velden in.', mechanic: prevState.mechanic }
  }

  if (data.straal < 1 || data.straal > 200) {
    return {
      success: false,
      error: 'Werkgebied moet tussen 1 en 200 km zijn.',
      mechanic: prevState.mechanic,
    }
  }

  try {
    const payload = await getPayload({ config: await config })
    const updated = await payload.update({
      collection: 'mechanics',
      id: mechanic.id,
      data,
      overrideAccess: true,
    })
    return { success: true, error: null, mechanic: updated }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Er is een fout opgetreden.'
    return { success: false, error: message, mechanic: prevState.mechanic }
  }
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete('mechanic-token')
  redirect('/monteur/inloggen')
}
