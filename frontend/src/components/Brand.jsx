import { BRAND } from "../brand";

// The logo mark with the studio name. Use onLight on white pages (client side).
export default function Brand({ size = "md", onLight = false }) {
    return (
        <div className={`brand-lockup ${size} ${onLight ? "on-light" : ""}`}>
            <img src={BRAND.logo} alt="" />
            <div>
                <div className="brand-name">{BRAND.name}</div>
                <div className="brand-tagline">{BRAND.tagline}</div>
            </div>
        </div>
    );
}