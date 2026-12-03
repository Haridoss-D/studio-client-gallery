import axios from "axios";

// No admin token here: clients open their portal with the secret link only.
const client = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL });

export const loadPortal = (token) => client.get(`/portal/${token}/`).then((r) => r.data);
