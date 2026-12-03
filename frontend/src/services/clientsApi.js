import api from "./api";

// Studio side: get (or create) a client's portal link, or replace it with a new one.
export const getPortalToken = (clientId) =>
  api.get(`/admin/clients/${clientId}/portal/`).then((r) => r.data.token);
export const resetPortalToken = (clientId) =>
  api.post(`/admin/clients/${clientId}/portal/reset/`).then((r) => r.data.token);
