import { apiGet, apiPost } from './http.js'

export type ClientRow = {
  id: number
  name: string
  email: string | null
  phone: string | null
}

export function listClients(): Promise<ClientRow[]> {
  return apiGet<ClientRow[]>('/api/clients')
}

export function createClient(body: {
  name: string
  email?: string
  phone?: string
}): Promise<ClientRow> {
  return apiPost<ClientRow>('/api/clients', body)
}
