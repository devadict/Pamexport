import { apiDelete, apiGet, apiPost } from './http.js';
export function listInvoices() {
    return apiGet('/api/invoices');
}
export function getInvoice(id) {
    return apiGet(`/api/invoices/${id}`);
}
export function createInvoice(body) {
    return apiPost('/api/invoices', body);
}
export function validateInvoice(id) {
    return apiPost(`/api/invoices/${id}/validate`, {});
}
export function deleteInvoiceDraft(id) {
    return apiDelete(`/api/invoices/${id}`);
}
export function previewInvoiceFifoCongelation(body) {
    return apiPost('/api/invoices/fifo-congelation/preview', body);
}
export function createInvoiceFifoCongelation(body) {
    return apiPost('/api/invoices/fifo-congelation', body);
}
