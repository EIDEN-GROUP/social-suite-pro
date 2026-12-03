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

/* Modal icons, same duotone language as the sidebar. */
export function IcRocket({ className }: P) {
  return (
    <Svg className={className}>
      <path
        d="M14.5 4.5c2.8-.9 5-.6 5-.6s.3 2.2-.6 5c-.9 2.7-3.2 5.3-6.4 7.1l-4.5-4.5c1.8-3.2 4.4-5.5 6.5-7Z"
        {...S}
      />
      <circle cx="15" cy="9" r="1.8" fill={C} />
      <path d="M8 11.5 5 11l2.5-3.5h3.5M12.5 16l.5 3 3.5-2.5V13" {...S} />
      <path d="M6.5 15.5c-1.5.5-2 2.5-2 4 1.5 0 3.5-.5 4-2Z" fill={C} />
    </Svg>
  );
}

export function IcApproved({ className }: P) {
  return (
    <Svg className={className}>
      <circle cx="12" cy="12" r="8.5" {...S} />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill={C} opacity={0.9} />
      <path d="m8.3 12.2 2.5 2.5 4.9-5" {...S} strokeWidth={2.2} />
    </Svg>
  );
}

export function IcEdit({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M4 20h16" {...S} />
      <path d="M14.5 5.5 18 9l-8.5 8.5H6V14Z" {...S} />
      <path d="m14.5 5.5 1.8-1.8a1.6 1.6 0 0 1 2.3 0l1.2 1.2a1.6 1.6 0 0 1 0 2.3L18 9Z" fill={C} />
    </Svg>
  );
}

export function IcTrash({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M4.5 7h15M9.5 7V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v2" {...S} />
      <path d="M6.5 7l.9 11.6A2 2 0 0 0 9.4 20.5h5.2a2 2 0 0 0 2-1.9L17.5 7Z" {...S} />
      <path d="M10 11v5.5M14 11v5.5" stroke={C} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

export function IcWorkspace({ className }: P) {
  return (
    <Svg className={className}>
      <rect x="3.5" y="5" width="17" height="14" rx="3" {...S} />
      <path d="M3.5 9.5h17" {...S} />
      <circle cx="6.3" cy="7.3" r=".9" fill={C} />
      <rect x="7" y="12.5" width="6" height="4" rx="1.2" fill={C} />
      <path d="M15.5 13h2M15.5 16h2" {...S} />
    </Svg>
  );
}

export function IcPlug({ className }: P) {
  return <IcConnect className={className} />;
}

/* Workspace (SaaS) icons */
export function IcBilling({ className }: P) {
  return (
    <Svg className={className}>
      <rect x="3" y="5.5" width="18" height="13" rx="3" {...S} />
      <path d="M3 9.8h18" {...S} />
      <g className="si-pop">
        <rect x="6" y="13" width="5" height="2.6" rx="1.3" fill={C} />
      </g>
      <path d="M15 14.3h3" {...S} />
    </Svg>
  );
}

export function IcTeam({ className }: P) {
  return (
    <Svg className={className}>
      <circle cx="9" cy="8.5" r="3.2" {...S} />
      <path d="M3.5 19.5c.5-3.3 2.7-5.5 5.5-5.5s5 2.2 5.5 5.5" {...S} />
      <g className="si-nod">
        <circle cx="17" cy="9.5" r="2.6" fill={C} />
        <path d="M14.6 19.5c.3-2.6 1.4-4.4 3-4.4 1.7 0 2.7 1.8 2.9 4.4Z" fill={C} />
      </g>
    </Svg>
  );
}

export function IcGear({ className }: P) {
  return (
    <Svg className={className}>
      <path
        d="M12 3.5l1.6 1.9 2.4-.5.8 2.3 2.3.8-.5 2.4 1.9 1.6-1.9 1.6.5 2.4-2.3.8-.8 2.3-2.4-.5L12 20.5l-1.6-1.9-2.4.5-.8-2.3-2.3-.8.5-2.4L3.5 12l1.9-1.6-.5-2.4 2.3-.8.8-2.3 2.4.5Z"
        {...S}
      />
      <g className="si-spin">
        <circle cx="12" cy="12" r="3" fill={C} />
      </g>
    </Svg>
  );
}

export function IcPlatform({ className }: P) {
  return (
    <Svg className={className}>
      <circle cx="12" cy="12" r="8.5" {...S} />
      <path
        d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5s1.2-6.2 3.6-8.5Z"
        {...S}
      />
      <g className="si-pop">
        <circle cx="18.5" cy="5.5" r="2.6" fill={C} />
      </g>
    </Svg>
  );
}

/* Team and platform pages: same charcoal outline + one coral shape. */
export function IcTrend({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M3.5 20.5h17" {...S} />
      <path d="M4.5 16l4.5-4.5 3.5 3 6.5-7" {...S} />
      <g className="si-pop">
        <path d="M15 6.5h4.5V11Z" fill={C} />
      </g>
    </Svg>
  );
}

export function IcInbox({ className }: P) {
  return (
    <Svg className={className}>
      <path
        d="M3.5 13.5 6 5.8A2 2 0 0 1 7.9 4.5h8.2A2 2 0 0 1 18 5.8l2.5 7.7v4a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3Z"
        {...S}
      />
      <g className="si-pop">
        <path d="M3.5 13.5h4.3l1.2 2.5h6l1.2-2.5h4.3v4a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3Z" fill={C} />
      </g>
    </Svg>
  );
}

export function IcAlert({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M10.3 4.4a2 2 0 0 1 3.4 0l7 12.2a2 2 0 0 1-1.7 3H5a2 2 0 0 1-1.7-3Z" {...S} />
      <path d="M12 9.5v4" stroke={C} strokeWidth={2.2} strokeLinecap="round" />
      <circle cx="12" cy="16.6" r="1.2" fill={C} />
    </Svg>
  );
}

export function IcMail({ className }: P) {
  return (
    <Svg className={className}>
      <rect x="3" y="5.5" width="18" height="13" rx="3" {...S} />
      <path d="m4 7.5 8 6 8-6" {...S} />
      <g className="si-pop">
        <circle cx="18.5" cy="6" r="2.6" fill={C} />
      </g>
    </Svg>
  );
}

export function IcLink({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M10.5 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" {...S} />
      <path
        d="M13.5 10.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"
        stroke={C}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

export function IcCopy({ className }: P) {
  return (
    <Svg className={className}>
      <rect x="8.5" y="8.5" width="12" height="12" rx="2.8" {...S} />
      <path
        d="M15.5 5.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h.5"
        {...S}
      />
      <rect x="11.5" y="11.5" width="6" height="2.2" rx="1.1" fill={C} />
    </Svg>
  );
}

export function IcChat({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M20.5 11.5a8 8 0 0 1-11.7 7.1L3.5 20l1.4-4.8A8 8 0 1 1 20.5 11.5Z" {...S} />
      <g className="si-pop">
        <circle cx="8.5" cy="11.5" r="1.3" fill={C} />
        <circle cx="12.5" cy="11.5" r="1.3" fill={C} />
        <circle cx="16.5" cy="11.5" r="1.3" fill={C} />
      </g>
    </Svg>
  );
}

export function IcUserPlus({ className }: P) {
  return (
    <Svg className={className}>
      <circle cx="9.5" cy="8.5" r="3.5" {...S} />
      <path d="M3.5 20c.5-3.6 2.9-6 6-6 1.6 0 3 .6 4.1 1.7" {...S} />
      <g className="si-pop">
        <circle cx="18" cy="17" r="4" fill={C} />
        <path d="M18 15v4M16 17h4" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
      </g>
    </Svg>
  );
}

export function IcCrown({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M4 8.5 7.8 12 12 5.5l4.2 6.5L20 8.5l-1.5 9h-13Z" {...S} />
      <path d="M5.5 17.5h13v1.5a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19Z" fill={C} />
    </Svg>
  );
}

export function IcShield({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M12 3.5 19.5 6v5.5c0 4.5-3.2 7.9-7.5 9-4.3-1.1-7.5-4.5-7.5-9V6Z" {...S} />
      <path
        d="m8.8 12 2.2 2.2 4.4-4.6"
        stroke={C}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

export function IcMember({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M5 20.5c.6-3.9 3.4-6.5 7-6.5s6.4 2.6 7 6.5" {...S} />
      <circle cx="12" cy="8" r="4" fill={C} />
    </Svg>
  );
}

export function IcSearch({ className }: P) {
  return (
    <Svg className={className}>
      <circle cx="10.5" cy="10.5" r="6.5" {...S} />
      <path d="m15.5 15.5 5 5" stroke={C} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

export function IcCamera({ className }: P) {
  return (
    <Svg className={className}>
      <path
        d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8l1.4-2h4.6l1.4 2h1.8A2.5 2.5 0 0 1 20 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5Z"
        {...S}
      />
      <g className="si-pop">
        <circle cx="12" cy="13" r="3.4" fill={C} />
      </g>
    </Svg>
  );
}

export function IcKey({ className }: P) {
  return (
    <Svg className={className}>
      <path d="m11 13 8.5-8.5M16.5 7.5l2 2M14.5 9.5l1.5 1.5" {...S} />
      <circle cx="8" cy="16" r="4.5" fill={C} />
      <circle cx="8" cy="16" r="1.4" fill="#fff" />
    </Svg>
  );
}

export function IcEye({ className, off }: P & { off?: boolean }) {
  return (
    <Svg className={className}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" {...S} />
      <circle cx="12" cy="12" r="3" fill={C} />
      {off && <path d="m4 4 16 16" {...S} />}
    </Svg>
  );
}

export function IcUpload({ className }: P) {
  return (
    <Svg className={className}>
      <path
        d="M7 18.5H6a3.5 3.5 0 0 1-.6-6.9 5.5 5.5 0 0 1 10.7-1.4A4 4 0 1 1 17.5 18.5H17"
        {...S}
      />
      <g className="si-pop">
        <path d="M12 11.5 8.8 15h2.2v5.5h2V15h2.2Z" fill={C} />
      </g>
    </Svg>
  );
}

export function IcClock({ className }: P) {
  return (
    <Svg className={className}>
      <circle cx="12" cy="12" r="8.5" {...S} />
      <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12H12Z" fill={C} opacity={0.9} />
      <path d="M12 7.5V12l3 2" {...S} strokeWidth={2.2} />
    </Svg>
  );
}

export function IcChart({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M3.5 20.5h17" {...S} />
      <rect x="5" y="12" width="3.5" height="6" rx="1.2" {...S} />
      <rect x="10.25" y="7.5" width="3.5" height="10.5" rx="1.2" {...S} />
      <g className="si-pop">
        <rect x="15.5" y="4" width="3.5" height="14" rx="1.2" fill={C} />
      </g>
    </Svg>
  );
}

export function IcHeart({ className }: P) {
  return (
    <Svg className={className}>
      <path
        d="M12 20s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z"
        fill={C}
      />
    </Svg>
  );
}
