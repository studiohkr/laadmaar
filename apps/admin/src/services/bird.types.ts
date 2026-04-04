export interface BirdIdentifier {
  id: string
  key: string
  value: string
}

export interface BirdContact {
  id: string
  displayName: string
  identifiers: BirdIdentifier[]
  attributes: Record<string, unknown>
}

export interface BirdMessage {
  id: string
  status: string
}

export interface BirdCreateContactPayload {
  displayName: string
  identifiers: Array<{
    key: string
    value: string
  }>
  attributes?: Record<string, unknown>
}

export interface BirdSendMessagePayload {
  receiver: {
    contacts: Array<{
      identifierValue: string
    }>
  }
  body: {
    type: 'text'
    text: {
      text: string
    }
  }
}

export interface BirdConfig {
  apiKey: string
  workspaceId: string
  organizationId: string
  smsChannelId?: string
  whatsappChannelId?: string
  emailChannelId?: string
}

export interface BirdApiError {
  code: string
  message: string
}
