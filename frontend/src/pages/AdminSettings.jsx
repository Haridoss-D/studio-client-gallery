import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import useLoad from "../hooks/useLoad";
import { errorMessage } from "../services/api";
import { changePassword, getMe } from "../services/accountApi";
import "../styles/upload.css"; // message styles

const empty = { current: "", next: "", confirm: "" };

export default function AdminSettings() {
  const { logout } = useAuth();
  const { data: me, loading, error } = useLoad(getMe);
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.current || !form.next) {
      return setMessage({ type: "error", text: "Fill in your current and new password." });
    }
    if (form.next !== form.confirm) {
      return setMessage({ type: "error", text: "The new passwords don't match." });
    }
    setSaving(true);
    setMessage(null);
    try {
      await changePassword(form.current, form.next);
      setForm(empty);
      setMessage({ type: "success", text: "Password changed. Other devices have been signed out." });
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1 className="page-title">Settings</h1>
      {loading && <p className="notice">Loading…</p>}
      {error && <p className="error">{error}</p>}

      {me && (
        <>
          <h2 className="section-title" style={{ marginTop: 0 }}>Account</h2>
          <div className="detail-grid" style={{ marginTop: 0 }}>
            <div className="detail-item"><span>Username</span><strong>{me.username}</strong></div>
            <div className="detail-item"><span>Email</span><strong>{me.email || "—"}</strong></div>
            <div className="detail-item"><span>Role</span><strong>{me.is_superuser ? "Owner" : "Staff"}</strong></div>
          </div>

          <h2 className="section-title">Change password</h2>
          <form className="form-card" onSubmit={handleSubmit} style={{ maxWidth: 480 }}>
            <label className="field">Current password
              <input type="password" autoComplete="current-password" value={form.current} onChange={set("current")} />
            </label>
            <label className="field">New password
              <input type="password" autoComplete="new-password" value={form.next} onChange={set("next")} />
              <span className="hint">At least 8 characters. Avoid common passwords and all-number passwords.</span>
            </label>
            <label className="field">Confirm new password
              <input type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
            </label>
            {message && <p className={`message ${message.type}`} style={{ marginTop: 0 }}>{message.text}</p>}
            <div className="actions">
              <button className="btn btn-gold" disabled={saving}>{saving ? "Saving…" : "Change password"}</button>
            </div>
          </form>

          <h2 className="section-title">Uploads and storage</h2>
          <div className="detail-grid" style={{ marginTop: 0 }}>
            <div className="detail-item"><span>Allowed photo types</span><strong>JPG, PNG, WebP</strong></div>
            <div className="detail-item"><span>Maximum size per photo</span><strong>25 MB</strong></div>
            <div className="detail-item"><span>Photo storage</span><strong>Cloudinary (private originals)</strong></div>
            <div className="detail-item"><span>Server</span><strong>{import.meta.env.VITE_API_BASE_URL}</strong></div>
          </div>

          <h2 className="section-title">Session</h2>
          <button className="btn btn-danger" onClick={logout}>Sign out</button>
        </>
      )}
    </>
  );
}
