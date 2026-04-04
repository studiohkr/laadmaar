import type { CollectionConfig } from 'payload'
import { isOperator } from '../access/isOperator'
import { isOperatorOrSelf } from '../access/isOperatorOrSelf'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: {
    useAsTitle: 'email',
    hidden: ({ user }) => !(user && 'role' in user && user.role === 'operator'),
  },
  access: {
    admin: ({ req: { user } }) => user != null && 'role' in user && user.role === 'operator',
    create: isOperator,
    read: isOperatorOrSelf,
    update: isOperatorOrSelf,
    delete: isOperator,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'phone',
      type: 'text',
    },
    {
      name: 'role',
      type: 'select',
      options: [
        { label: 'Operator', value: 'operator' },
        { label: 'Client', value: 'client' },
      ],
      required: true,
      defaultValue: 'client',
      access: {
        update: ({ req: { user } }) => user != null && 'role' in user && user.role === 'operator',
      },
    },
  ],
}
