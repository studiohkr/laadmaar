import type { CollectionConfig } from 'payload'
import { isOperator } from '../access/isOperator'

export const Leads: CollectionConfig = {
  slug: 'leads',
  admin: {
    useAsTitle: 'name',
    group: 'Leads',
  },
  access: {
    create: isOperator,
    read: isOperator,
    update: isOperator,
    delete: isOperator,
  },
  fields: [
    {
      name: 'name',
      label: 'Naam',
      type: 'text',
      required: true,
    },
    {
      name: 'city',
      label: 'Plaats',
      type: 'text',
      required: true,
    },
    {
      name: 'state',
      label: 'Status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: [
        { label: 'Nieuw', value: 'new' },
        { label: 'Gecontacteerd', value: 'contacted' },
        { label: 'Gekwalificeerd', value: 'qualified' },
        { label: 'Gekoppeld', value: 'matched' },
        { label: 'Ingepland', value: 'scheduled' },
        { label: 'Geinstalleerd', value: 'installed' },
        { label: 'Afgerond', value: 'closed_won' },
        { label: 'Verloren', value: 'closed_lost' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
  ],
}
