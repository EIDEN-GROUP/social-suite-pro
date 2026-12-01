/*
 * Twino studio icons, drawn for the sidebar: charcoal outline plus one coral
 * shape. Each has a small hover/active motion (see .si-* in styles.css), and
 * goes still with prefers-reduced-motion.
 */
type P = { className?: string };
const S = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};
const C = "var(--tw-coral)";

function Svg({ className, children }: P & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} width={24} height={24}>
      {children}
    </svg>
  );
}

export function IcDashboard({ className }: P) {
  return (
    <Svg className={className}>
      <rect x="3.5" y="3.5" width="7" height="9" rx="2.2" {...S} />
      <g className="si-pop">
        <rect x="13.5" y="3.5" width="7" height="5.5" rx="2.2" fill={C} />
      </g>
      <rect x="13.5" y="12" width="7" height="8.5" rx="2.2" {...S} />
      <rect x="3.5" y="15.5" width="7" height="5" rx="2.2" {...S} />
    </Svg>
  );
}

export function IcClients({ className }: P) {
  return (
    <Svg className={className}>
      <circle cx="15.5" cy="8" r="3" {...S} />
      <path d="M11 20c.4-3 2.3-5 4.5-5s4.1 2 4.5 5" {...S} />
      <g className="si-nod">
        <circle cx="8.5" cy="9" r="3.4" fill={C} />
        <path d="M2.8 20.5c.5-3.6 2.9-6 5.7-6s5.2 2.4 5.7 6Z" fill={C} />
      </g>
    </Svg>
  );
}

export function IcPublishing({ className }: P) {
  return (
    <Svg className={className}>
      <g className="si-fly">
        <path d="M20.5 3.5 3.5 10.2l6.6 2.6 2.6 6.7Z" {...S} />
        <path d="M20.5 3.5 10.1 12.8l2.6 6.7Z" fill={C} />
      </g>
      <path d="M4 20.5h3.5" {...S} className="si-trail" />
    </Svg>
  );
}

export function IcCalendar({ className }: P) {
  return (
    <Svg className={className}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" {...S} />
      <path d="M3.5 9.5h17" {...S} />
      <path d="M8 3v3.5M16 3v3.5" {...S} />
      <g className="si-tick">
        <rect x="12.5" y="12.5" width="5" height="5" rx="1.4" fill={C} />
      </g>
      <path d="M7 13.5h2.5M7 16.8h2.5" {...S} />
    </Svg>
  );
}

export function IcConnect({ className }: P) {
  return (
    <Svg className={className}>
      <g transform="rotate(-45 12 12)">
        <rect x="15" y="8" width="5" height="8" rx="2" {...S} />
        <path d="M20 12h2.5" {...S} />
        <g className="si-plug">
          <path d="M1.5 12H5" {...S} />
          <rect x="5" y="9" width="6.5" height="6" rx="2" fill={C} />
          <path d="M11.5 10.6h2.2M11.5 13.4h2.2" {...S} />
        </g>
      </g>
    </Svg>
  );
}

export function IcSocial({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M12 3.5a8.5 8.5 0 1 0 4.3 15.8" {...S} />
      <g className="si-spin">
        <circle cx="12" cy="12" r="3.3" fill={C} />
      </g>
      <path d="M15.3 9.5v3.8a2.4 2.4 0 0 0 4.8 0V12a8.1 8.1 0 0 0-1.1-4.2" {...S} />
    </Svg>
  );
}

export function IcAdmins({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6Z" {...S} />
      <path d="M12 3v18c4.4-1.3 7.5-4.9 7.5-9.5V6Z" fill={C} opacity={0.9} />
      <path d="m8.5 12 2.3 2.3 4.7-4.8" {...S} className="si-check" />
    </Svg>
  );
}

export function IcLogout({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M13.5 4h-6A2.5 2.5 0 0 0 5 6.5v11A2.5 2.5 0 0 0 7.5 20h6" {...S} />
      <g className="si-exit">
        <path d="M10.5 12H20" {...S} />
        <path d="m16.5 8.5 3.5 3.5-3.5 3.5" {...S} />
      </g>
    </Svg>
  );
}

export function IcPlus({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M12 5v14M5 12h14" {...S} strokeWidth={2.4} />
    </Svg>
  );
}
