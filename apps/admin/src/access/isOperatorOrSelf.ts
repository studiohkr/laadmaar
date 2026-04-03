import type { Access } from 'payload'

export const isOperatorOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'operator') return true
  return { id: { equals: user.id } }
}
