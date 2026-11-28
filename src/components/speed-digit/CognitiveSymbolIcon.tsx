import React from 'react';

interface SymbolIconProps {
  symbolId: string;
  className?: string;
}

/**
 * High-contrast, minimal geometric cognitive sports icons for Image & Smart Challenges.
 * Crisp single-weight strokes engineered for instant peripheral recognition under orbital motion.
 */
export const CognitiveSymbolIcon: React.FC<SymbolIconProps> = ({ symbolId, className = 'w-6 h-6' }) => {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };

  switch (symbolId) {
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" fillOpacity="0.2" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <path d="M3 18h18l-2-11-4.5 4.5L12 5l-2.5 6.5L5 7l-2 11z" fill="currentColor" fillOpacity="0.18" />
          <line x1="4" y1="20.5" x2="20" y2="20.5" />
        </svg>
      );
    case 'prism':
      return (
        <svg {...common}>
          <polygon points="12 3 21 19 3 19 12 3" fill="currentColor" fillOpacity="0.16" />
          <line x1="12" y1="3" x2="12" y2="19" />
        </svg>
      );
    case 'anchor':
      return (
        <svg {...common}>
          <circle cx="12" cy="5" r="2.2" />
          <line x1="12" y1="7.2" x2="12" y2="20" />
          <path d="M5 13a7 7 0 0 0 14 0" />
          <line x1="8" y1="10" x2="16" y2="10" />
        </svg>
      );
    case 'crescent':
      return (
        <svg {...common}>
          <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="currentColor" fillOpacity="0.2" />
        </svg>
      );
    case 'hourglass':
      return (
        <svg {...common}>
          <path d="M6 3h12M6 21h12" />
          <path d="M7 3v4l5 5 5-5V3M7 21v-4l5-5 5 5v4" fill="currentColor" fillOpacity="0.15" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" fill="currentColor" fillOpacity="0.18" />
          <path d="M12 7v10" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...common}>
          <polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" fill="currentColor" fillOpacity="0.22" />
        </svg>
      );
    case 'diamond':
      return (
        <svg {...common}>
          <polygon points="12 2.5 21 12 12 21.5 3 12 12 2.5" fill="currentColor" fillOpacity="0.2" />
          <polygon points="12 7.5 16.5 12 12 16.5 7.5 12 12 7.5" />
        </svg>
      );
    case 'orbit':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-35 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(35 12 12)" />
        </svg>
      );
    case 'cube':
      return (
        <svg {...common}>
          <path d="M12 2.5l8 4.5v10l-8 4.5-8-4.5V7l8-4.5z" fill="currentColor" fillOpacity="0.15" />
          <path d="M12 12l8-5M12 12v9.5M12 12L4 7" />
        </svg>
      );
    case 'key':
      return (
        <svg {...common}>
          <circle cx="8" cy="15" r="4.5" fill="currentColor" fillOpacity="0.16" />
          <path d="M11.3 11.7L20 3M16.5 6.5l2.5 2.5M14 9l2 2" />
        </svg>
      );
    case 'star':
      return (
        <svg {...common}>
          <polygon
            points="12 2.5 14.9 8.6 21.5 9.5 16.7 14.1 17.9 20.8 12 17.5 6.1 20.8 7.3 14.1 2.5 9.5 9.1 8.6 12 2.5"
            fill="currentColor"
            fillOpacity="0.2"
          />
        </svg>
      );
    case 'hexagon':
      return (
        <svg {...common}>
          <polygon points="12 2.5 20.2 7.2 20.2 16.8 12 21.5 3.8 16.8 3.8 7.2 12 2.5" fill="currentColor" fillOpacity="0.16" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case 'target':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3.5" />
          <line x1="12" y1="2" x2="12" y2="5.5" />
          <line x1="12" y1="18.5" x2="12" y2="22" />
          <line x1="2" y1="12" x2="5.5" y2="12" />
          <line x1="18.5" y1="12" x2="22" y2="12" />
        </svg>
      );
    case 'wave':
    default:
      return (
        <svg {...common}>
          <polyline points="2 12 6 12 9 4 14 20 17 12 22 12" />
        </svg>
      );
  }
};
