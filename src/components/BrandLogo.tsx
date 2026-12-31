export function BrandLogo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 4L56 12V31C56 45.5 45.6 55.9 32 60C18.4 55.9 8 45.5 8 31V12L32 4Z"
        fill="#E0A526"
        stroke="#050A12"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="18" y="35" width="7" height="6" fill="#0F2A47" />
      <path
        d="M22 41L27 33"
        stroke="#0F2A47"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect
        x="20"
        y="23"
        width="22"
        height="12"
        rx="2.5"
        fill="#FFFFFF"
        stroke="#0F2A47"
        strokeWidth="2.5"
      />
      <path d="M19 22.5H45L47 25.5H19V22.5Z" fill="#0F2A47" />
      <circle
        cx="43.5"
        cy="29"
        r="5.5"
        fill="#0F2A47"
        stroke="#FFFFFF"
        strokeWidth="1.5"
      />
      <circle cx="44.5" cy="27.8" r="1.6" fill="#FFFFFF" />
    </svg>
  );
}
