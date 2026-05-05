import client from './client';

export const uploadsApi = {
  uploadImage: async (file) => {
    const fd = new FormData();
    fd.append('image', file);
    const res = await client.post('/backoffice/uploads/image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },
};
