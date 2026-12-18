export default function VdacLogo({ light = false }) {
  return (
    <div className={`vdac-logo ${light ? "light" : ""}`}>
      <img
        src="/vdac-logo.png"
        alt="VDAC Logo"
        style={{ width: 42, height: 42, objectFit: "contain", borderRadius: 6 }}
      />
      <div className="vdac-logo-text">
        <span className="vdac-logo-title">VDAC</span>
        <span className="vdac-logo-sub">Initiate | Innovate | Inspire</span>
      </div>
    </div>
  );
}
