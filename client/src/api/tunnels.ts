import { apiGet } from './http.js'

export type TunnelListItem = {
  id: number
  code: string
  chamberId: number
  chamber?: { id: number; code: string }
}

export function listTunnels(): Promise<TunnelListItem[]> {
  return apiGet<TunnelListItem[]>('/api/tunnels')
}

export function tunnelLabel(t: TunnelListItem): string {
  const ch = t.chamber?.code ?? '?'
  return `${ch} / ${t.code}`
}
