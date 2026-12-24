// PTP Learn logo: PTP with the T as an open book, two graduates on top, LEARN on a ribbon.
export default function Logo({ className = 'brand-logo' }) {
  return (
    <svg className={className} viewBox="486 66 120 104" role="img" aria-label="PTP Learn">
      <circle cx="537" cy="81" r="6" fill="#60A5FA" />
      <circle cx="557" cy="81" r="6" fill="#2563EB" />
      <rect x="533" y="73" width="8" height="4" fill="#2563EB" />
      <polygon points="529,73 537,70 545,73 537,76" fill="#2563EB" />
      <rect x="553" y="73" width="8" height="4" fill="#60A5FA" />
      <polygon points="549,73 557,70 565,73 557,76" fill="#60A5FA" />
      <text className="lg-ink" x="491" y="128" fill="#fff" fontFamily="'IBM Plex Sans', Arial, sans-serif" fontWeight="700" fontSize="40">P</text>
      <path d="M547 95 Q535 87 521 90 L521 100 Q535 97 547 104 Z" fill="#60A5FA" />
      <path d="M547 95 Q559 87 573 90 L573 100 Q559 97 547 104 Z" fill="#2563EB" />
      <rect className="lg-ink" x="544" y="103" width="6" height="25" fill="#fff" />
      <text className="lg-ink" x="576" y="128" fill="#fff" fontFamily="'IBM Plex Sans', Arial, sans-serif" fontWeight="700" fontSize="40">P</text>
      <path d="M497 140 H597 L590 153 L597 166 H497 L504 153 Z" fill="#2563EB" />
      <text x="550" y="158" fill="#fff" fontFamily="'IBM Plex Sans', Arial, sans-serif" fontWeight="700" fontSize="13" letterSpacing="4" textAnchor="middle">LEARN</text>
    </svg>
  );
}
