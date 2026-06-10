import type { CSSProperties, ReactNode } from 'react';
import { COLORS, theme } from '../styles/theme';

interface ChipProps {
  label: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  activeColor?: string;
  size?: 'sm' | 'md';
  style?: CSSProperties;
}

export function Chip({
  label,
  selected = false,
  onClick,
  activeColor = COLORS.primary,
  size = 'md',
  style,
}: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: size === 'sm' ? '6px 10px' : '9px 14px',
        borderRadius: theme.radius.pill,
        fontSize: size === 'sm' ? theme.font.sm : theme.font.md,
        border: `1px solid ${selected ? activeColor : COLORS.border}`,
        background: selected ? activeColor : 'transparent',
        color: selected ? '#15171c' : COLORS.text,
        fontWeight: selected ? 700 : 500,
        whiteSpace: 'nowrap',
        transition: 'all .12s ease',
        ...style,
      }}
    >
      {label}
    </button>
  );
}
