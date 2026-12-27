import React, { useId } from 'react';

export interface MhsPulseIconProps {
  size?: number;
  className?: string;
  variant?: 'color' | 'monochrome' | 'light';
}

/**
 * MHS Pulse Brand Mark
 * Rounded military-grade shield + subtle medical cross + emerald ECG pulse line
 * with minimalist scheduling timeline ticks on a crisp 64x64 viewBox.
 */
export const MhsPulseIcon: React.FC<MhsPulseIconProps> = ({
  size = 32,
  className = '',
  variant = 'color',
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `mhs-shield-grad-${uid}`;

  const isColor = variant === 'color';
  const isMono = variant === 'monochrome';
  const isLight = variant === 'light';

  const shieldFill = isColor
    ? `url(#${gradId})`
    : isMono
    ? '#0F172A'
    : 'rgba(255, 255, 255, 0.14)';

  const shieldStroke = isColor
    ? '#38BDF8'
    : isMono
    ? '#0F172A'
    : 'rgba(255, 255, 255, 0.85)';

  const crossFill = isColor
    ? 'rgba(255, 255, 255, 0.12)'
    : isMono
    ? 'rgba(255, 255, 255, 0.16)'
    : 'rgba(255, 255, 255, 0.22)';

  const pulseStroke = isColor ? '#10B981' : '#FFFFFF';
  const tickStroke = isColor
    ? 'rgba(148, 163, 184, 0.45)'
    : isMono
    ? 'rgba(255, 255, 255, 0.45)'
    : 'rgba(255, 255, 255, 0.55)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="MHS Pulse logo"
    >
      {isColor && (
        <defs>
          <linearGradient id={gradId} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E40AF" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
      )}

      {/* Rounded Military Shield Silhouette */}
      <path
        d="M32 4.5L53.5 12.2C54.98 12.73 56 14.13 56 15.7V30.8C56 44.35 46.15 54.45 33.42 59.05C32.5 59.38 31.5 59.38 30.58 59.05C17.85 54.45 8 44.35 8 30.8V15.7C8 14.13 9.02 12.73 10.5 12.2L32 4.5Z"
        fill={shieldFill}
        stroke={shieldStroke}
        strokeWidth={isLight ? 2.5 : 1.75}
        strokeOpacity={isColor ? 0.5 : 1}
      />

      {/* Subtle Medical Cross Silhouette */}
      <path
        d="M27.5 15H36.5V26.5H48V35.5H36.5V47H27.5V35.5H16V26.5H27.5V15Z"
        fill={crossFill}
      />

      {/* Minimal Scheduling Timeline / Grid Ticks */}
      <g stroke={tickStroke} strokeWidth="2" strokeLinecap="round">
        <line x1="16" y1="44" x2="16" y2="47" />
        <line x1="24" y1="44" x2="24" y2="47" />
        <line x1="32" y1="44" x2="32" y2="48" />
        <line x1="40" y1="44" x2="40" y2="47" />
        <line x1="48" y1="44" x2="48" y2="47" />
      </g>

      {/* Crisp Heartbeat / ECG Pulse Line */}
      <path
        d="M12 32H21.5L25.5 23.5L31 41.5L36.5 19L41 32H52"
        stroke={pulseStroke}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Peak Pulse Node */}
      <circle
        cx="36.5"
        cy="19"
        r="2.4"
        fill={isColor ? '#34D399' : '#FFFFFF'}
      />
    </svg>
  );
};
