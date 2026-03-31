import { apiDelete, apiGet, apiPost } from './http.js';
export async function listStorageEntries(params) {
    const q = new URLSearchParams();
    if (params?.clientId != null)
        q.set('clientId', String(params.clientId));
    if (params?.active === true)
        q.set('active', 'true');
    if (params?.active === false)
        q.set('active', 'false');
    if (params?.pickable === true)
        q.set('pickable', 'true');
    if (params?.serviceType)
        q.set('serviceType', params.serviceType);
    const qs = q.toString();
    const path = qs ? `/api/storage-entries?${qs}` : '/api/storage-entries';
    return apiGet(path);
}
export function quoteStorageCharge(body) {
    return apiPost('/api/storage-entries/quote', body);
}
export function createStorageEntry(body) {
    return apiPost('/api/storage-entries', body);
}
export function deleteStorageEntry(id) {
    return apiDelete(`/api/storage-entries/${id}`);
}
