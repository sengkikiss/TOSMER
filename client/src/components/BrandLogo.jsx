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
      <img
        src="/images/tosmerl-logo.png"
        alt=""
        style={{
          height: size * 1.3,
          width: 'auto',
          objectFit: 'contain',
          display: 'block',
        }}
      />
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
        gap: 12,
        userSelect: 'none',
      }}
    >
      <img
        src="/images/tosmerl-logo.png"
        alt=""
        style={{
          height: 42,
          width: 'auto',
          objectFit: 'contain',
          display: 'block',
        }}
      />
      <span
        style={{
          fontSize: 27,
          fontWeight: 600,
          letterSpacing: '0.1em',
          color: '#F8F6FC',
        }}
      >
        TOSMERL
      </span>
    </span>
  );
}
