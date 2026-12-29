import React from 'react';

export function AppLogo({ size = 22 }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 9,
        userSelect: 'none',
      }}
    >
      <svg width={size * 1.1} height={size * 0.85} viewBox="0 0 28 22" fill="none" aria-hidden="true">
        <path d="M5.5 2L0.5 20H6.2L11.2 2H5.5Z" fill="#FF504D" />
        <path d="M13.5 2L8.5 20H14.2L19.2 2H13.5Z" fill="#FF504D" />
        <path d="M21.5 2L17.8 20H24L27.5 2H21.5Z" fill="#FF504D" opacity="0.88" />
      </svg>
      <span
        style={{
          fontSize: size * 0.78,
          fontWeight: 900,
          letterSpacing: '0.04em',
          color: '#F8F6FC',
        }}
      >
        TOSMERL
      </span>
    </span>
  );
}

export function LandingLogo() {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 14,
        userSelect: 'none',
      }}
    >
      <svg width="42" height="48" viewBox="0 0 42 48" fill="none" aria-hidden="true">
        <path
          d="M11 6C11 4.89543 11.8954 4 13 4H26L33 9V40L15 44C12.7909 44 11 42.2091 11 40V6Z"
          fill="#FF006E"
        />
        <rect x="16" y="10" width="4" height="5" rx="1" fill="#0A0A0F" />
        <rect x="16" y="18" width="4" height="5" rx="1" fill="#0A0A0F" />
        <rect x="16" y="26" width="4" height="5" rx="1" fill="#0A0A0F" />
        <rect x="16" y="34" width="4" height="5" rx="1" fill="#0A0A0F" />
        <rect x="23" y="12" width="6" height="4" rx="1" fill="#0A0A0F" />
        <rect x="23" y="20" width="6" height="4" rx="1" fill="#0A0A0F" />
        <rect x="23" y="28" width="6" height="4" rx="1" fill="#0A0A0F" />
        <path d="M5 38C5 38 7.5 44 14 44" stroke="#FF006E" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      <span
        style={{
          fontSize: 32,
          fontWeight: 500,
          letterSpacing: '0.09em',
          color: '#F8F6FC',
        }}
      >
        TOSMERL
      </span>
    </span>
  );
}
