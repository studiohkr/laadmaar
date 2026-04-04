import type { Access } from 'payload'

export const isOperator: Access = ({ req: { user } }) => {
  return user != null && 'role' in user && user.role === 'operator'
}
