import { apiGet, apiPost } from './http.js';
export function listAccountingCategories() {
    return apiGet('/api/accounting/categories');
}
export function listAccountingTransactions(params) {
    const q = new URLSearchParams();
    if (params?.from)
        q.set('from', params.from);
    if (params?.to)
        q.set('to', params.to);
    const s = q.toString();
    return apiGet(`/api/accounting/transactions${s ? `?${s}` : ''}`);
}
export function createAccountingTransaction(body) {
    return apiPost('/api/accounting/transactions', body);
}
/** Capture relevé (JPEG / PNG / WebP). L’OCR peut prendre 15–60 s. */
export async function postAccountingOcrPreview(file) {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/accounting/import/ocr-preview', {
        method: 'POST',
        body: fd,
    });
    const data = (await res.json().catch(() => ({})));
    if (!res.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : res.statusText);
    }
    return data;
}
export function batchCreateAccountingTransactions(lines) {
    return apiPost('/api/accounting/transactions/batch', { lines });
}
