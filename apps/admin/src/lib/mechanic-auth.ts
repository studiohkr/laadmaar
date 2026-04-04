import { cookies } from 'next/headers'
import { getPayload } from 'payload'
import config from '@/payload.config'
import type { Mechanic } from '@/payload-types'

export async function getMechanic(): Promise<Mechanic | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('mechanic-token')?.value
  if (!token) return null

  try {
    const payload = await getPayload({ config: await config })
    const { user } = await payload.auth({
      headers: new Headers({ Authorization: `JWT ${token}` }),
    })
    if (!user || !('kvkNummer' in user)) return null
    return user as Mechanic
  } catch {
    return null
  }
}
