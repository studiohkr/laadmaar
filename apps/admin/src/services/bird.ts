import type {
  BirdConfig,
  BirdContact,
  BirdCreateContactPayload,
  BirdMessage,
  BirdSendMessagePayload,
} from './bird.types'

const BASE_URL = 'https://api.bird.com'

export class BirdService {
  private config: BirdConfig

  constructor(config: BirdConfig) {
    this.config = config
  }

  private get headers(): Record<string, string> {
    return {
      Authorization: `AccessKey ${this.config.apiKey}`,
      'Content-Type': 'application/json',
    }
  }

  private get workspacePath(): string {
    return `${BASE_URL}/workspaces/${this.config.workspaceId}`
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      let errorMessage = `Bird API error: ${response.status} ${response.statusText}`
      try {
        const errorBody = await response.json()
        if (errorBody?.message) {
          errorMessage = `Bird API error: ${errorBody.message} (${errorBody.code ?? response.status})`
        }
      } catch {
        // Could not parse error body, use default message
      }
      throw new Error(errorMessage)
    }

    // DELETE responses may have no body
    if (response.status === 204) {
      return undefined as T
    }

    return response.json() as Promise<T>
  }

  async createContact(data: {
    name: string
    email?: string
    phone?: string
    city?: string
    payloadClientId: string
  }): Promise<BirdContact> {
    const identifiers: BirdCreateContactPayload['identifiers'] = []

    if (data.email) {
      identifiers.push({ key: 'emailaddress', value: data.email })
    }
    if (data.phone) {
      identifiers.push({ key: 'phonenumber', value: data.phone })
    }
    identifiers.push({ key: 'externalid', value: data.payloadClientId })

    const payload: BirdCreateContactPayload = {
      displayName: data.name,
      identifiers,
      attributes: {
        city: data.city ?? null,
        payloadClientId: data.payloadClientId,
      },
    }

    const response = await fetch(`${this.workspacePath}/contacts`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(payload),
    })

    return this.handleResponse<BirdContact>(response)
  }

  async updateContact(
    contactId: string,
    data: { name?: string; email?: string; phone?: string; city?: string },
  ): Promise<BirdContact> {
    const body: Record<string, unknown> = {}

    if (data.name !== undefined) {
      body.displayName = data.name
    }

    if (data.city !== undefined) {
      body.attributes = { city: data.city }
    }

    const response = await fetch(`${this.workspacePath}/contacts/${contactId}`, {
      method: 'PATCH',
      headers: this.headers,
      body: JSON.stringify(body),
    })

    return this.handleResponse<BirdContact>(response)
  }

  async deleteContact(contactId: string): Promise<void> {
    const response = await fetch(`${this.workspacePath}/contacts/${contactId}`, {
      method: 'DELETE',
      headers: this.headers,
    })

    await this.handleResponse<void>(response)
  }

  async sendMessage(
    channelId: string,
    identifierValue: string,
    body: { type: 'text'; text: string },
  ): Promise<BirdMessage> {
    const payload: BirdSendMessagePayload = {
      receiver: {
        contacts: [{ identifierValue }],
      },
      body: {
        type: body.type,
        text: {
          text: body.text,
        },
      },
    }

    const response = await fetch(`${this.workspacePath}/channels/${channelId}/messages`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(payload),
    })

    return this.handleResponse<BirdMessage>(response)
  }
}

export function getBirdService(): BirdService | null {
  const apiKey = process.env.BIRD_API_KEY
  const workspaceId = process.env.BIRD_WORKSPACE_ID
  const organizationId = process.env.BIRD_ORGANIZATION_ID

  if (!apiKey || !workspaceId || !organizationId) {
    return null
  }

  return new BirdService({
    apiKey,
    workspaceId,
    organizationId,
    smsChannelId: process.env.BIRD_SMS_CHANNEL_ID,
    whatsappChannelId: process.env.BIRD_WHATSAPP_CHANNEL_ID,
    emailChannelId: process.env.BIRD_EMAIL_CHANNEL_ID,
  })
}
