import { useState } from "react";
import useLoad from "../hooks/useLoad";
import { errorMessage } from "../services/api";
import { activateStorage, addStorage, listStorage, removeStorage } from "../services/storageApi";
import "../styles/upload.css"; // progress bar and message styles

const blank = { name: "", cloud_name: "", api_key: "", api_secret: "", make_active: true };

export default function StoragePanel() {
  const [fresh, setFresh] = useState(0); // bumping this asks Cloudinary for new numbers
  const { data: accounts, loading, error, reload } = useLoad(() => listStorage(fresh > 0), [fresh]);
  const [form, setForm] = useState(blank);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const active = accounts?.find((a) => a.is_active);
  const nearlyFull = Number(active?.usage?.percent) >= 80;
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function run(action, successText) {
    setMessage(null);
    try {
      await action();
      if (successText) setMessage({ type: "success", text: successText });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err) });
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    setSaving(true);
    await run(async () => {
      await addStorage(form);
      setForm(blank);
      setShowForm(false);
    }, "Storage account added.");
    setSaving(false);
  }

  return (
    <>
      <div className="page-head" style={{ marginTop: 40 }}>
        <h2 className="section-title" style={{ margin: 0 }}>Photo storage</h2>
        <div className="actions" style={{ margin: 0 }}>
          <button className="btn" onClick={() => setFresh((n) => n + 1)}>Refresh usage</button>
          <button className="btn btn-gold" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "Add storage account"}
          </button>
        </div>
      </div>

      {loading && !accounts && <p className="notice">Checking storage…</p>}
      {error && <p className="error">{error}</p>}
      {message && <p className={`message ${message.type}`}>{message.text}</p>}
      {nearlyFull && (
        <p className="message error">
          The account receiving uploads is {Math.round(active.usage.percent)}% full. Add another account and make it active
          before it runs out.
        </p>
      )}

      {showForm && (
        <form className="form-card" onSubmit={handleAdd} style={{ margin: "16px 0" }}>
          <div className="form-grid">
            <label className="field">Name
              <input value={form.name} onChange={set("name")} placeholder="Storage 2" />
            </label>
            <label className="field">Cloud name
              <input value={form.cloud_name} onChange={set("cloud_name")} autoComplete="off" />
            </label>
            <label className="field">API key
              <input value={form.api_key} onChange={set("api_key")} autoComplete="off" />
            </label>
            <label className="field">API secret
              <input type="password" value={form.api_secret} onChange={set("api_secret")} autoComplete="new-password" />
              <span className="hint">Stored encrypted. It is never shown again.</span>
            </label>
          </div>
          <label className="field" style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox" checked={form.make_active} style={{ width: "auto", margin: 0 }}
              onChange={(e) => setForm({ ...form, make_active: e.target.checked })}
            />
            Use it for new uploads right away
          </label>
          <div className="actions">
            <button className="btn btn-gold" disabled={saving}>{saving ? "Checking with Cloudinary…" : "Add account"}</button>
          </div>
        </form>
      )}

      <div className="stats" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
        {(accounts || []).map((a) => (
          <div className="stat-card" key={a.id}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <strong>{a.name}</strong>
              {a.is_active && <span className="badge badge-submitted">Receiving uploads</span>}
            </div>
            <p className="stat-label">{a.cloud_name} · {a.photo_count} photos</p>
            {a.usage.error ? (
              <p className="error" style={{ marginTop: 12 }}>{a.usage.error}</p>
            ) : (
              <>
                <div className="progress" style={{ marginTop: 14 }}>
                  <div style={{ width: `${Math.min(100, a.usage.percent || 0)}%` }} />
                </div>
                <p className="stat-label" style={{ marginTop: 6 }}>
                  {a.usage.percent != null ? `${Math.round(a.usage.percent)}% of plan used` : "Usage unknown"}
                  {" · "}{a.usage.storage_mb} MB stored{a.usage.plan ? ` · ${a.usage.plan}` : ""}
                </p>
              </>
            )}
            <div className="actions" style={{ marginTop: 14 }}>
              {!a.is_active && (
                <button className="btn" onClick={() => run(() => activateStorage(a.id), "New uploads will go to this account.")}>
                  Use for new uploads
                </button>
              )}
              {!a.is_default && !a.is_active && (
                <button
                  className="btn btn-danger"
                  onClick={() => window.confirm(`Remove ${a.name}?`) && run(() => removeStorage(a.id), "Account removed.")}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="hint" style={{ marginTop: 10 }}>
        Cloudinary measures usage in credits (storage, bandwidth and transformations together). Photos already uploaded stay
        in the account they were uploaded to, and keep working after you switch.
      </p>
    </>
  );
}
