import React from "react";

const PATHS: Record<string, React.ReactNode> = {
  lock: (
    <>
      <rect x="3.5" y="10.5" width="17" height="10.5" rx="2.5" />
      <path d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5" />
    </>
  ),
  unlock: (
    <>
      <rect x="3.5" y="10.5" width="17" height="10.5" rx="2.5" />
      <path d="M7.5 10.5V7a4.5 4.5 0 0 1 8.6-1.8" />
    </>
  ),
  shield: <path d="M12 2.5 4.5 5.8v5.7c0 4.7 3.1 8.3 7.5 10 4.4-1.7 7.5-5.3 7.5-10V5.8L12 2.5Z" />,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  cross: <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />,
  cpu: (
    <>
      <rect x="4.5" y="4.5" width="15" height="15" rx="2.5" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
      <path d="M9 2.5v2M15 2.5v2M9 19.5v2M15 19.5v2M2.5 9h2M2.5 15h2M19.5 9h2M19.5 15h2" />
    </>
  ),
  gpu: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
      <circle cx="9" cy="12" r="3.2" />
      <path d="M15 9.5h4M15 12h4M15 14.5h4" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <ellipse cx="12" cy="12" rx="4.2" ry="9" />
    </>
  ),
  bolt: <path d="M13.5 2.5 4.5 14h6.5l-1 7.5L19.5 10H13l.5-7.5Z" />,
  mic: (
    <>
      <rect x="9" y="2.5" width="6" height="11.5" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M2.5 20c0-3.6 2.9-6.2 6.5-6.2s6.5 2.6 6.5 6.2" />
      <circle cx="17.6" cy="8.6" r="2.5" />
      <path d="M17.2 14c2.6.2 4.3 2.5 4.3 5.6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6.8v5.6l3.6 2.1" />
    </>
  ),
  sliders: (
    <>
      <path d="M3.5 7.5h10M18.5 7.5h2M3.5 16.5h4M12.5 16.5h8" />
      <circle cx="16" cy="7.5" r="2.4" />
      <circle cx="10" cy="16.5" r="2.4" />
    </>
  ),
  sparkle: (
    <>
      <path d="M11 2.5 12.9 8 18.5 10 12.9 12 11 17.5 9.1 12 3.5 10 9.1 8 11 2.5Z" />
      <path d="M18.5 14.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z" />
    </>
  ),
  download: <path d="M12 3v12M7 10.5l5 5 5-5M4 20.5h16" />,
  server: (
    <>
      <rect x="3" y="4" width="18" height="7" rx="2" />
      <rect x="3" y="13" width="18" height="7" rx="2" />
      <path d="M7 7.5h.6M7 16.5h.6" />
    </>
  ),
  dollar: (
    <path d="M12 2.5v19M16.8 6.6c-1-1.6-2.6-2.4-4.6-2.4-2.8 0-4.7 1.4-4.7 3.6 0 4.8 9.6 2.6 9.6 7.7 0 2.4-2 4-5 4-2.4 0-4.4-.9-5.5-2.6" />
  ),
  fingerprint: (
    <>
      <path d="M12 21.5c-1.4-2.1-2-4.6-2-7.4a2 2 0 1 1 4 0c0 3 .5 5.2 1.6 6.9" />
      <path d="M6.4 17.6C5.8 15.6 5.5 13.8 5.5 12a6.5 6.5 0 0 1 13 0c0 1.6-.2 3.1-.5 4.6" />
      <path d="M8.8 8.8A4.6 4.6 0 0 1 16 12c0 2.1-.2 3.9-.7 5.6" />
    </>
  ),
  ear: (
    <>
      <path d="M7 9a5 5 0 0 1 10 0c0 3-2.5 3.8-3.6 5.4-.8 1.2-.4 3.1-2.4 3.1-1.3 0-2-1-2-2.1" />
      <path d="M7 18.5c-1.4-1.2-2-3-2-5" />
    </>
  ),
  layers: (
    <path d="M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5M3 17.5 12 22l9-4.5" />
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  branch: (
    <>
      <circle cx="6.5" cy="5.5" r="2.5" />
      <circle cx="6.5" cy="18.5" r="2.5" />
      <circle cx="17.5" cy="8.5" r="2.5" />
      <path d="M6.5 8v8M17.5 11v1.5a4 4 0 0 1-4 4H9" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5.5" rx="7.5" ry="3" />
      <path d="M4.5 5.5v13c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-13" />
      <path d="M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3" />
    </>
  ),
  chart: (
    <>
      <path d="M3.5 20.5h17" />
      <path d="M6.5 17V11M11 17V5.5M15.5 17v-4M20 17V8.5" />
    </>
  ),
  flask: (
    <>
      <path d="M9.5 2.5v6.2L4.2 18a2.5 2.5 0 0 0 2.2 3.5h11.2a2.5 2.5 0 0 0 2.2-3.5l-5.3-9.3V2.5" />
      <path d="M8 2.5h8M7.2 14.5h9.6" />
    </>
  ),
  box: (
    <>
      <path d="M12 2.8 3.5 7.2v9.6L12 21.2l8.5-4.4V7.2L12 2.8Z" />
      <path d="M3.5 7.2 12 11.6l8.5-4.4M12 11.6v9.6" />
    </>
  ),
  repeat: (
    <>
      <path d="M4 11.5a7.5 7.5 0 0 1 12.8-5.3L20 9" />
      <path d="M20 12.5a7.5 7.5 0 0 1-12.8 5.3L4 15" />
      <path d="M20 4.5V9h-4.5M4 19.5V15h4.5" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.2 2.8 19.4a1.5 1.5 0 0 0 1.3 2.3h15.8a1.5 1.5 0 0 0 1.3-2.3L12 3.2Z" />
      <path d="M12 9.5v5M12 17.8h.01" />
    </>
  ),
  cloud: <path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.1 4.7 4.7 0 0 0 7 18.5Z" />,
  bell: (
    <>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2Z" />
      <path d="M10 21h4" />
    </>
  ),
  chat: (
    <path d="M4.5 5h15A1.5 1.5 0 0 1 21 6.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17h-1A1.5 1.5 0 0 1 3 15.5v-9A1.5 1.5 0 0 1 4.5 5Z" />
  ),
  thumb: (
    <>
      <path d="M7 10.5v10H4.5A1.5 1.5 0 0 1 3 19v-7a1.5 1.5 0 0 1 1.5-1.5H7Z" />
      <path d="M7 10.5 10.6 3.3a2.1 2.1 0 0 1 3.4 2.3L13 9.5h5.6a2 2 0 0 1 2 2.4l-1.4 7a2 2 0 0 1-2 1.6H7" />
    </>
  ),
  file: (
    <>
      <path d="M6 2.5h8l4.5 4.5v14.5H6Z" />
      <path d="M14 2.5V7h4.5M9 12h6M9 15.5h6" />
    </>
  ),
  link: (
    <>
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2" />
      <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  cookie: (
    <>
      <path d="M12 3a9 9 0 1 0 9 9 3 3 0 0 1-3.5-3A3 3 0 0 1 14 5.5 3 3 0 0 1 12 3Z" />
      <path d="M8.5 9.5h.01M8 14.5h.01M12.5 12.5h.01M15.5 16h.01M11.5 17.5h.01" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="m21 15.5-5-5-9 9" />
    </>
  ),
  mail: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <path d="m3 6.5 9 6.5 9-6.5" />
    </>
  ),
  phone: (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  code: <path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 4.5l-3 15" />,
  keyboard: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <path d="M6 10h1M9.5 10h1M13 10h1M16.5 10h1M7 14h10" />
    </>
  ),
  folder: <path d="M3 7.5a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />,
  terminal: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
      <path d="M7 10l3 2.5L7 15M12.5 15H17" />
    </>
  ),
  pointer: <path d="M5 3.5v15l4-3.8 3 6.8 2.6-1.2-3-6.6H17Z" />,
  flag: <path d="M5 21V4M5 4.5h11l-2 3.5 2 3.5H5" />,
};

export type IconName = keyof typeof PATHS;

/** Minimal line-icon set, all stroke-based and inheriting the given color. */
export const Icon: React.FC<{
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}> = ({ name, size = 40, color = "currentColor", strokeWidth = 1.5, style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={style}
  >
    {PATHS[name]}
  </svg>
);
