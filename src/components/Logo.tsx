import { useId } from "react";

/**
 * MediLens brand mark: a lens (aperture rings) with a heartbeat/pulse line
 * running through it, on the app's teal → cyan → blue gradient.
 * Used as the in-app logo (sidebar, navbar, auth screen) and as the source
 * for the generated favicon (see public/favicon.svg).
 */
export function Logo({ className = "h-9 w-9" }: { className?: string }) {
  const gradientId = useId();

  return (
    <svg
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="MediLens logo"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="55%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <circle cx="32" cy="32" r="20" fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="13" fill="none" stroke="white" strokeOpacity="0.55" strokeWidth="2" />
      <path
        d="M14 33 H24 L28 24 L34 42 L38 33 H50"
        fill="none"
        stroke="white"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
