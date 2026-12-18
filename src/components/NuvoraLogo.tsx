import React from 'react';

interface NuvoraLogoProps {
  size?: number;
  className?: string;
}

export const NuvoraLogo: React.FC<NuvoraLogoProps> = ({ size = 28, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#0d221a" stroke="rgba(52, 211, 153, 0.3)" strokeWidth="1" />
      <path
        d="M11.5 18C11.5 14.41 14.41 11.5 18 11.5C21.59 11.5 24.5 14.41 24.5 18C24.5 21.59 21.59 24.5 18 24.5C15.9 24.5 14.03 23.5 12.84 21.95"
        stroke="#34d399"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M13 21.5C15.6 19.6 19.4 17.8 23.6 13.4C22.9 18.6 19.3 21.8 14.3 22.1"
        fill="rgba(16, 185, 129, 0.25)"
        stroke="#b6e35c"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="11.5" cy="18" r="2" fill="#f2f6f4" />
      <circle cx="24" cy="12.5" r="1.5" fill="#b6e35c" />
    </svg>
  );
};
