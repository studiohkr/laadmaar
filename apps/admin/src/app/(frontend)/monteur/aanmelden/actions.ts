'use server'

import { getPayload } from 'payload'
import config from '@/payload.config'

export type SignupState = {
  success: boolean
  error: string | null
}

export async function registerMechanic(
  prevState: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const latitude = formData.get('latitude') ? Number(formData.get('latitude')) : undefined
  const longitude = formData.get('longitude') ? Number(formData.get('longitude')) : undefined

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
    contactpersoon: formData.get('contactpersoon') as string,
    telefoon: formData.get('telefoon') as string,
    kvkNummer: formData.get('kvkNummer') as string,
    bedrijfsnaam: formData.get('bedrijfsnaam') as string,
    adres: formData.get('adres') as string,
    straal: Number(formData.get('straal')) || 25,
    ...(latitude !== undefined && { latitude }),
    ...(longitude !== undefined && { longitude }),
  }

  if (
    !data.email ||
    !data.password ||
    !data.contactpersoon ||
    !data.kvkNummer ||
    !data.bedrijfsnaam ||
    !data.adres
  ) {
    return { success: false, error: 'Vul alle verplichte velden in.' }
  }

  try {
    const payload = await getPayload({ config: await config })
    await payload.create({
      collection: 'mechanics',
      data: { ...data, status: 'pending' },
      draft: false,
    })
    return { success: true, error: null }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Er is een fout opgetreden.'
    if (message.includes('duplicate') || message.includes('unique')) {
      return { success: false, error: 'Dit KVK nummer of e-mailadres is al geregistreerd.' }
    }
    return { success: false, error: message }
  }
}
