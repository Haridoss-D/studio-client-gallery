import api from "./api";

export const getMe = () => api.get("/auth/me/").then((r) => r.data);

// Returns a new login token, which we keep so you stay signed in on this device.
export async function changePassword(currentPassword, newPassword) {
  const res = await api.post("/auth/change-password/", {
    current_password: currentPassword,
    new_password: newPassword,
  });
  localStorage.setItem("sf_token", res.data.token);
}
