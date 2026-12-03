import api from "./api";

export const listStorage = (refresh = false) =>
  api.get("/admin/storage/", { params: refresh ? { refresh: 1 } : {} }).then((r) => r.data);
export const addStorage = (data) => api.post("/admin/storage/", data).then((r) => r.data);
export const activateStorage = (id) => api.post(`/admin/storage/${id}/activate/`).then((r) => r.data);
export const removeStorage = (id) => api.delete(`/admin/storage/${id}/`);
