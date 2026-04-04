'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@/payload.config'

export type LoginState = {
  error: string | null
}

export async function loginMechanic(
  prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: 'Vul alle velden in.' }
  }

  let token: string | undefined

  try {
    const payload = await getPayload({ config: await config })
    const result = await payload.login({
      collection: 'mechanics',
      data: { email, password },
    })
    token = result.token ?? undefined
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : ''
    if (message.includes('Account is niet actief')) {
      return { error: 'Account is niet actief. Wacht op goedkeuring van een beheerder.' }
    }
    return { error: 'Ongeldige inloggegevens.' }
  }

  if (token) {
    const cookieStore = await cookies()
    cookieStore.set('mechanic-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      sameSite: 'lax',
    })
    redirect('/monteur')
  }

  return { error: 'Er is een fout opgetreden.' }
}
