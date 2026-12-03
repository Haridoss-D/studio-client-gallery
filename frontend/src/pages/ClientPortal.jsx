import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Brand from "../components/Brand";
import { clientError } from "../services/clientApi";
import { loadPortal } from "../services/portalApi";
import { formatDate } from "./Galleries";
import "../styles/client.css";
import "../styles/portal.css";

function describe(g) {
  if (g.expired) return { text: "Expired", cls: "expired", button: "Expired", open: false };
  if (g.photo_count === 0) return { text: "Photos not ready yet", cls: "", button: "Not ready", open: false };
  if (g.status === "completed") return { text: "Completed", cls: "done", button: "View gallery", open: true };
  if (g.status === "submitted") return { text: "Submitted", cls: "done", button: "View gallery", open: true };
  if (g.status === "reopened") return { text: "Reopened: you can make changes", cls: "", button: "Update selection", open: true };
  return { text: "Ready for your choices", cls: "", button: g.selected_count ? "Continue choosing" : "Start choosing", open: true };
}

export default function ClientPortal() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    loadPortal(token).then(setData).catch((err) => setError(clientError(err)));
  }, [token]);

  if (error) return <div className="client-message"><h1>{error}</h1></div>;
  if (!data) return <div className="client-message"><p>Loading your galleries…</p></div>;

  return (
    <div className="client" style={{ paddingBottom: 48 }}>
      <header className="client-header">
        <div className="client-brand"><Brand onLight /></div>
        <h1>Welcome, {data.client_name}</h1>
        <p className="client-sub">Your galleries are below. Open one to choose your favourite photos.</p>
      </header>

      {data.galleries.length === 0 ? (
        <div className="client-message"><p>Your galleries will appear here once they are ready.</p></div>
      ) : (
        <div className="portal-list">
          {data.galleries.map((g) => {
            const info = describe(g);
            const percent = Math.min(100, (g.selected_count / g.selection_limit) * 100);
            return (
              <div className="portal-card" key={g.gallery_token}>
                <div className="portal-row" style={{ marginTop: 0, alignItems: "flex-start" }}>
                  <div>
                    <h2>{g.title}</h2>
                    <p className="portal-meta">
                      {g.photoshoot_date && `${formatDate(g.photoshoot_date)} · `}{g.photo_count} photos
                      {g.expiry_date && !g.expired && ` · open until ${formatDate(g.expiry_date)}`}
                    </p>
                  </div>
                  <span className={`portal-tag ${info.cls}`}>{info.text}</span>
                </div>
                {g.description && <p className="portal-meta" style={{ marginTop: 10 }}>{g.description}</p>}

                <div className="portal-bar"><div style={{ width: `${percent}%` }} /></div>
                <p className="portal-count">
                  {g.selected_count} of {g.selection_limit} photos chosen
                  {g.submitted_at && ` · submitted ${new Date(g.submitted_at).toLocaleDateString()}`}
                </p>

                <div className="portal-row">
                  <span />
                  <Link to={`/gallery/${g.gallery_token}`} className={`portal-open ${info.open ? "" : "off"}`}>
                    {info.button}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
