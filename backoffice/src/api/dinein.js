import client from './client.js';

export const dineinApi = {
  /** GET /api/dinein/cafe-qr — returns url, qrSvg, qrPng */
  getCafeQr: () => client.get('/dinein/cafe-qr').then((r) => r.data.data),

  /** GET /api/dinein/cafe-qr/download — returns SVG blob URL */
  downloadCafeQr: () =>
    client
      .get('/dinein/cafe-qr/download', { responseType: 'blob' })
      .then((r) => URL.createObjectURL(r.data)),

  /** GET /api/dinein/tables */
  listTables: () => client.get('/dinein/tables').then((r) => r.data.data),
};
