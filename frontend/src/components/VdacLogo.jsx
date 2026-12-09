export default function VdacLogo({ light = false }) {
  return (
    <div className={`vdac-logo ${light ? "light" : ""}`}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <polygon points="18,4 34,12 18,20 2,12" fill={light ? "#ffffff" : "#0f2a57"} />
        <path
          d="M8 16.5V24.5C8 27 12.5 29 18 29C23.5 29 28 27 28 24.5V16.5L18 21.5L8 16.5Z"
          fill="#1668e3"
        />
        <rect x="30" y="13" width="2.5" height="10" fill="#f59e0b" />
        <circle cx="31.25" cy="24.5" r="2" fill="#f59e0b" />
      </svg>
      <div className="vdac-logo-text">
        <span className="vdac-logo-title">VDAC</span>
        <span className="vdac-logo-sub">for Tech Hunters</span>
      </div>
    </div>
  );
}
