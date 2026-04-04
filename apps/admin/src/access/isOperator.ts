import type { Access } from 'payload'

export const isOperator: Access = ({ req: { user } }) => {
  return user != null && user.collection === 'users'
}
