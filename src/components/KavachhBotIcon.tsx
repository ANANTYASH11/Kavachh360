export function KavachhBotIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Navy CCTV bullet camera */}
      <rect x="3" y="15" width="16" height="9" rx="2" fill="#050A12" />
      <path d="M2 14.5H20L21.5 16.5H2V14.5Z" fill="#0F2A47" />
      <circle cx="19" cy="19.5" r="3.8" fill="#0F2A47" stroke="#E0A526" strokeWidth="1.2" />
      <circle cx="19.5" cy="19" r="1.2" fill="#FFFFFF" />
      <path d="M7 24V28H12" stroke="#050A12" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Small speech bubble */}
      <path
        d="M21 5H32C33.1 5 34 5.9 34 7V13C34 14.1 33.1 15 32 15H26L22.5 18V15H21C19.9 15 19 14.1 19 13V7C19 5.9 19.9 5 21 5Z"
        fill="#050A12"
        stroke="#E0A526"
        strokeWidth="1.2"
      />
      <circle cx="24" cy="10" r="1" fill="#E0A526" />
      <circle cx="26.8" cy="10" r="1" fill="#E0A526" />
      <circle cx="29.6" cy="10" r="1" fill="#E0A526" />
    </svg>
  );
}
