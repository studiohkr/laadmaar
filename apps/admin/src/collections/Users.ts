import type { CollectionConfig } from 'payload'
import { isOperator } from '../access/isOperator'
import { isOperatorOrSelf } from '../access/isOperatorOrSelf'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: {
    useAsTitle: 'email',
    hidden: false,
  },
  access: {
    admin: () => true,
    create: isOperator,
    read: isOperator,
    update: isOperatorOrSelf,
    delete: isOperator,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
    },
  ],
}
