import { apiGet } from './http.js';
export function listTunnels() {
    return apiGet('/api/tunnels');
}
export function tunnelLabel(t) {
    const ch = t.chamber?.code ?? '?';
    return `${ch} / ${t.code}`;
}
