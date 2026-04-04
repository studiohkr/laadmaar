'use server'

import { getPayload } from 'payload'
import config from '@/payload.config'

export type LeadFormState = {
  success: boolean
  error: string | null
}

export async function submitLead(
  prevState: LeadFormState,
  formData: FormData,
): Promise<LeadFormState> {
  const latitude = formData.get('latitude') ? Number(formData.get('latitude')) : undefined
  const longitude = formData.get('longitude') ? Number(formData.get('longitude')) : undefined
  const addressValue = formData.get('address') as string

  // Extract city from address (typically last part: "Straat 1, 1234 AB Plaats" -> "Plaats")
  const parts = addressValue?.split(',').map((p) => p.trim()) ?? []
  const lastPart = parts[parts.length - 1] ?? ''
  const city = lastPart.replace(/^\d{4}\s?[A-Z]{2}\s*/, '').trim()

  const availabilityFrom = (formData.get('availabilityFrom') as string) || undefined
  const availabilityTo = (formData.get('availabilityTo') as string) || undefined
  const deadline = (formData.get('deadline') as string) || undefined

  const data = {
    name: formData.get('name') as string,
    email: formData.get('email') as string,
    phone: (formData.get('phone') as string) || undefined,
    address: addressValue,
    city: city || '',
    ...(latitude !== undefined && { latitude }),
    ...(longitude !== undefined && { longitude }),
    ...(availabilityFrom || availabilityTo
      ? {
          availability: {
            ...(availabilityFrom && { from: availabilityFrom }),
            ...(availabilityTo && { to: availabilityTo }),
          },
        }
      : {}),
    ...(deadline && { deadline }),
  }

  if (!data.name || !data.email || !data.address) {
    return { success: false, error: 'Vul alle verplichte velden in.' }
  }

  try {
    const payload = await getPayload({ config: await config })
    await payload.create({
      collection: 'leads',
      data: { ...data, state: 'new' },
      draft: false,
    })
    return { success: true, error: null }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Er is een fout opgetreden.'
    return { success: false, error: message }
  }
}
