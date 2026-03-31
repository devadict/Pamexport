import { apiGet, apiPost } from './http.js';
export function listClients() {
    return apiGet('/api/clients');
}
export function createClient(body) {
    return apiPost('/api/clients', body);
}
